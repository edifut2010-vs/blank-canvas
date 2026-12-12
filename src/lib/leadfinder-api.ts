import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { describeProviderError, diagnoseMapsKey } from "./leadfinder-errors";
import { buildWebsitePrompt } from "./website-prompt";

// Secrets are read ONLY inside .handler() bodies. On Cloudflare Workers (nodejs_compat)
// the runtime populates process.env per request; locally Vite loads .env. Never use VITE_ for these.
type EnvKey = "LOVABLE_API_KEY" | "GOOGLE_MAPS_API_KEY" | "AI_API_KEY" | "AI_BASE_URL" | "AI_MODEL";
function readEnv(key: EnvKey, fallback = ""): string {
  const v = typeof process !== "undefined" ? process.env?.[key] : undefined;
  return typeof v === "string" && v.trim() ? v.trim() : fallback;
}

const SearchSchema = z.object({
  country: z.string().trim().min(1).max(80),
  city: z.string().trim().min(1).max(80),
  region: z.string().trim().max(80).optional(),
  niche: z.string().trim().min(1).max(100),
  withoutWebsite: z.boolean().optional(),
  phoneOnly: z.boolean().optional(),
  minRating: z.number().min(0).max(5).optional(),
  minReviews: z.number().min(0).max(1e6).optional(),
  pageToken: z.string().min(1).max(4096).optional(),
});
const AiSchema = z.object({
  task: z.enum(["analysis", "website", "outreach", "translate"]),
  lead: z.record(z.string(), z.unknown()),
  context: z.string().max(8000).optional(),
  tone: z.string().max(100).optional(),
  channel: z.string().max(100).optional(),
  language: z.string().max(60).optional(),
});

const PLACES_URL = "https://connector-gateway.lovable.dev/google_maps/places/v1/places:searchText";
function mapsHeaders(fieldMask: string): Record<string, string> | null {
  const lovable = readEnv("LOVABLE_API_KEY"), conn = readEnv("GOOGLE_MAPS_API_KEY");
  if (!lovable || !conn) return null;
  return { "Content-Type": "application/json", Authorization: `Bearer ${lovable}`, "X-Connection-Api-Key": conn, "X-Goog-FieldMask": fieldMask };
}
async function safeJson(res: Response): Promise<any> {
  try {
    return await res.json();
  } catch {
    return {};
  }
}

export const getIntegrationStatus = createServerFn({ method: "GET" }).handler(async () => ({
  // The Lovable connector requires both the project gateway key and its Maps connection key.
  googleMaps: Boolean(readEnv("LOVABLE_API_KEY") && readEnv("GOOGLE_MAPS_API_KEY")),
  ai: Boolean(readEnv("AI_API_KEY")),
  aiModel: readEnv("AI_MODEL", "gpt-4o-mini"),
}));

const FIELD_MASK =
  "places.id,places.displayName,places.primaryTypeDisplayName,places.formattedAddress,places.nationalPhoneNumber,places.rating,places.userRatingCount,places.websiteUri,places.googleMapsUri,places.regularOpeningHours.weekdayDescriptions,places.location,places.photos.name,places.photos.authorAttributions,nextPageToken";

export const searchPlaces = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => SearchSchema.parse(d))
  .handler(async ({ data }) => {
    try {
      const headers = mapsHeaders(FIELD_MASK);
      if (!headers) {
        return {
          ok: false as const,
          error: "A ligação Google Maps não está totalmente configurada. Confirma os Secrets LOVABLE_API_KEY e GOOGLE_MAPS_API_KEY no alojamento.",
          leads: [],
          total: 0,
          nextPageToken: null,
          hasMore: false,
        };
      }
      const query = `${data.niche} em ${data.city}${data.region ? ", " + data.region : ""}, ${data.country}`;
      const res = await fetch(PLACES_URL, {
        method: "POST",
        headers,
        body: JSON.stringify({ textQuery: query, pageSize: 20, languageCode: "pt-PT", ...(data.pageToken ? { pageToken: data.pageToken } : {}) }),
      });
      const body = await safeJson(res);
      if (!res.ok) {
        console.error(`Places error ${res.status}: ${JSON.stringify(body).slice(0, 1500)}`);
        return {
          ok: false as const,
          error: describeProviderError("google", res.status, body),
          leads: [],
          total: 0,
          nextPageToken: null,
          hasMore: false,
        };
      }
      const places: any[] = Array.isArray(body.places) ? body.places : [];
      const leads = places.map((p) => ({
        id: p.id,
        name: p.displayName?.text || "Nome não identificado",
        category: p.primaryTypeDisplayName?.text || data.niche,
        address: p.formattedAddress || "Morada não identificada",
        phone: p.nationalPhoneNumber || "",
        rating: typeof p.rating === "number" ? p.rating : null,
        reviews: p.userRatingCount || 0,
        website: p.websiteUri || null,
        mapsUrl: p.googleMapsUri || "https://www.google.com/maps",
        hours: p.regularOpeningHours?.weekdayDescriptions || [],
        location: p.location,
        photos: Array.isArray(p.photos) ? p.photos.slice(0, 4).map((photo: any) => ({ name: photo.name, attributions: photo.authorAttributions || [] })) : [],
      }));
      const filtered = leads.filter(
        (l) =>
          (!data.withoutWebsite || !l.website) &&
          (!data.phoneOnly || Boolean(l.phone)) &&
          (l.rating || 0) >= (data.minRating || 0) &&
          l.reviews >= (data.minReviews || 0),
      );
      return { ok: true as const, leads: filtered, total: filtered.length, nextPageToken: body.nextPageToken || null, hasMore: Boolean(body.nextPageToken) };
    } catch (error) {
      console.error("Places search failed:", error);
      return {
        ok: false as const,
        error: error instanceof Error
          ? `Não foi possível concluir a pesquisa Google Places: ${error.message}`
          : "Não foi possível contactar o Google Places. Verifica a ligação e tenta novamente.",
        leads: [],
        total: 0,
        nextPageToken: null,
        hasMore: false,
      };
    }
  });

const INSTRUCTIONS: Record<z.infer<typeof AiSchema>["task"], string> = {
  analysis: "Analisa este negócio de forma específica ao setor: identidade, presença digital, reputação, público-alvo, produtos e serviços visíveis nas fotografias. Examina cada imagem. Em restaurantes/cafés/pastelarias identifica pratos, bebidas, apresentação, estilo gastronómico e ambiente; não afirmes ingredientes ou alergénios sem evidência. Em oficinas identifica veículos, elevadores, ferramentas, pneus, motores e trabalhos visíveis; distingue serviços confirmados de hipóteses a confirmar. Em salões observa cortes e tratamentos; em ginásios equipamentos e espaços; em clínicas descreve apenas instalações/equipamentos sem inferir diagnósticos ou especialidades. Distingue factos, observações visuais e hipóteses. Nunca inventes.",
  website: "Cria um prompt extremamente detalhado pronto a colar num construtor de websites. Analisa visualmente todas as fotografias anexadas e transforma observações em conteúdo, secções e direção visual. Restaurantes: menu e galeria com pratos/bebidas realmente visíveis, sem inventar preços, ingredientes ou alergénios. Oficinas: propõe páginas de serviços com base em equipamentos e trabalhos visíveis, mas marca como a confirmar tudo o que não esteja explicitamente comprovado. Adapta estrutura e funcionalidades ao setor. Inclui contexto, identidade visual, páginas, conteúdo, funcionalidades, SEO, acessibilidade, responsividade, segurança e critérios de aceitação. Não inventes factos.",
  outreach: "Cria um GUIÃO COMERCIAL COMPLETO, humano e personalizado, como uma conversa real com o proprietário. Não devolvas apenas um parágrafo. Organiza obrigatoriamente: (1) primeira mensagem curta para abrir contacto e confirmar que falas com o responsável; (2) BLOCO DE PERGUNTAS SOBRE SERVIÇOS/PRODUTOS, integrado no diálogo logo após a abertura e antes da proposta: faz perguntas naturais e específicas ao nicho para conhecer em detalhe o menu e pratos/bebidas/especialidades (restauração), serviços e tipos de reparação/equipamentos (oficinas), cortes/tratamentos (beleza), especialidades e serviços (clínicas), modalidades/planos (ginásios) ou catálogo e serviços (lojas/outros); pergunta também quais são os serviços mais procurados, diferenças, opções, preços/menu atualizado e como funciona a marcação/encomenda/orçamento quando aplicável. Inclui falas do vendedor e respostas possíveis do cliente, sem transformar a conversa num interrogatório; (3) perguntas abertas sobre como chegam clientes e como recebem pedidos; (4) resposta consultiva que liga as necessidades que o proprietário revelar a um website, sem presumir problemas; (5) proposta concreta do próximo passo, explicando que podes preparar conceito visual e estrutura e depois apresentar âmbito, prazo e preço transparentes; (6) fecho com pergunta simples e duas opções de reunião ou envio de exemplos; (7) respostas naturais a pelo menos cinco objeções comuns, sem pressão; (8) mensagem de seguimento após 2-3 dias e último seguimento educado; (9) notas para personalizar. Inclui falas do vendedor e respostas possíveis do cliente, com início, meio e fim. Adapta canal, tom, setor e idioma. Personaliza com dados reais do lead, mas nunca inventes serviços, avaliações, resultados, preços, ausência de website ou problemas. Se faltar informação, faz perguntas em vez de afirmar.",
  translate: "Traduz integralmente o GUIÃO/MENSAGEM fornecido no contexto para o idioma selecionado. Preserva todas as secções, perguntas, respostas a objeções, chamadas à ação, placeholders e a estrutura de conversa. Não resumas, não substituas por uma nova abordagem e não alteres factos. Usa linguagem natural e adequada ao canal e ao país de destino. Devolve apenas a versão traduzida.",
};
function outreachStyleInstructions(channel: string, tone: string): string {
  const channelRules: Record<string, string> = {
    WhatsApp: "CANAL WHATSAPP: escreve como uma conversa de telemóvel, natural e direta. Abre com uma mensagem curta (1–3 frases), usa parágrafos muito curtos, faz uma pergunta de cada vez e evita blocos longos, títulos de email, assunto, linguagem corporativa e listas extensas. Se apresentares um guião, divide-o em mensagens sequenciais que seriam enviadas ao longo da conversa. Termina com uma pergunta simples e fácil de responder.",
    Email: "CANAL EMAIL: entrega um email pronto a enviar com assunto específico, saudação, identificação do remetente, motivo concreto do contacto, referência contextual ao negócio, perguntas de descoberta adequadas ao setor, proposta de valor, próximo passo e assinatura. Inclui follow-up separado. Usa parágrafos e etiqueta próprios de email; nunca o formato de DM ou chat.",
    Instagram: "CANAL INSTAGRAM DM: cria uma sequência de DMs progressivas. A primeira mensagem deve ser curta, natural e despertar resposta, sem assunto, assinatura ou apresentação comercial longa. Depois da resposta, faz uma pergunta sobre os produtos/serviços prioritários; só então explica a ideia de website e pede autorização para enviar exemplo ou proposta. Divide em mensagens individuais curtas, próprias de Instagram. Nunca uses estrutura de email ou Messenger.",
    Facebook: "CANAL FACEBOOK MESSENGER: constrói uma conversa de atendimento pelo Messenger, com abertura contextual, pergunta para identificar o responsável, descoberta das necessidades, resposta às informações dadas pelo proprietário e convite para continuar a conversa. Divide por turnos de mensagem, incluindo possíveis respostas do proprietário. Sem assunto, assinatura formal ou formato de email; não copies o estilo de DM do Instagram.",
    LinkedIn: "CANAL LINKEDIN: estrutura a prospeção em etapas distintas: nota de convite curta e profissional, mensagem após aceitação, pergunta de contexto sobre objetivos da empresa, proposta de valor B2B e convite para uma conversa breve. Não coloques o pitch completo no convite inicial. Usa linguagem de networking profissional, sem emojis, sem assunto de email e sem formato de chat informal."
  };
  const toneRules: Record<string, string> = {
    Amigável: "ESTILO AMIGÁVEL: próximo, cordial e genuíno; usa linguagem simples, empática e calorosa, sem intimidade forçada.",
    Profissional: "ESTILO PROFISSIONAL: claro, confiante, educado e credível; evita gíria e exageros promocionais.",
    Direto: "ESTILO DIRETO: vai rapidamente ao motivo do contacto, usa frases objetivas e elimina rodeios, mantendo educação.",
    Informal: "ESTILO INFORMAL: linguagem descontraída e humana, como uma conversa natural, sem perder respeito nem clareza.",
    Persuasivo: "ESTILO PERSUASIVO: destaca benefícios relevantes e perguntas que ajudam o proprietário a reconhecer valor; usa persuasão ética, sem promessas, pressão ou falsa urgência.",
    "Muito curto": "ESTILO MUITO CURTO: reduz cada mensagem ao essencial, frases curtas e uma única chamada à ação. Não transformes a primeira mensagem num guião longo; mantém apenas a sequência mínima adequada ao canal.",
  };
  return [
    "PERSONALIZAÇÃO OBRIGATÓRIA DO CANAL E ESTILO:",
    channelRules[channel] || "CANAL: adapta rigorosamente o formato, comprimento, etiqueta e estrutura ao canal selecionado (" + channel + "). Não uses um modelo genérico de email ou WhatsApp.",
    toneRules[tone] || "ESTILO: respeita o estilo selecionado (" + tone + ") em todo o vocabulário, ritmo, formalidade e comprimento.",
    "O canal determina o FORMATO; o estilo determina a VOZ. Aplica ambos simultaneamente. Não basta escrever os nomes do canal e estilo no fim: o texto tem de mudar visivelmente. Não devolvas a mesma abordagem para canais ou estilos diferentes."
  ].join("\n");
}

function sectorInstructions(category: string): string {
  const c = category.toLocaleLowerCase("pt-PT");
  if (/restaurante|café|pastelaria|pizzaria|hamburg|padaria|bar|comida/.test(c)) return "SETOR ALIMENTAR: prioriza pratos, bebidas, apresentação, ambiente, menu visual, reservas ou takeaway apenas se confirmados.";
  if (/oficina|automóvel|mecânic|pneus|auto repair/.test(c)) return "SETOR AUTOMÓVEL: examina veículos, boxes, elevadores, ferramentas e equipamentos. Revisão, diagnóstico, travões, pneus, chapa/pintura ou eletrónica só são serviços confirmados se houver evidência explícita; caso contrário escreve a confirmar.";
  if (/cabeleire|barbear|salão|estética/.test(c)) return "SETOR BELEZA: observa cortes, penteados, unhas, tratamentos e ambiente; sugere galeria de trabalhos e marcação apenas se aplicável.";
  if (/clínica|dent|médic|fisioter|saúde/.test(c)) return "SETOR SAÚDE: não diagnostiques nem infiras especialidades; descreve apenas espaço e equipamentos visíveis.";
  if (/ginásio|fitness|crossfit|yoga|pilates/.test(c)) return "SETOR FITNESS: observa equipamentos, zonas de treino e ambiente; não inventes modalidades nem horários.";
  return "Adapta a análise ao setor real. Usa imagens para observar produtos, serviços, instalações, equipamentos e ambiente, distinguindo observações de hipóteses.";
}

export const generateWithAI = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => AiSchema.parse(d))
  .handler(async ({ data }) => {
    if (data.task === "website") return { text: buildWebsitePrompt(data.lead) };

    const key = readEnv("AI_API_KEY");
    if (!key) throw new Error("AI_API_KEY não está configurada nos Secrets do projeto.");
    const base = readEnv("AI_BASE_URL", "https://api.openai.com/v1").replace(/\/$/, "");
    const res = await fetch(base + "/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
      body: JSON.stringify({
        model: readEnv("AI_MODEL", "gpt-4o-mini"),
        temperature: 0.45,
        messages: [
          {
            role: "system",
            content:
              "És consultor sénior de prospeção comercial e estratégia digital. Responde em português de Portugal, salvo indicação contrária. " +
              INSTRUCTIONS[data.task] + (data.task === "outreach" ? "\n\n" + outreachStyleInstructions(data.channel || "WhatsApp", data.tone || "Profissional") : ""),
          },
          {
            role: "user",
            content: JSON.stringify(
              {
                negocio: data.lead,
                contexto: data.context,
                tom: data.tone,
                canal: data.channel,
                idioma: data.language,
              },
              null,
              2,
            ),
          },
        ],
      }),
    });
    const body = await safeJson(res);
    if (!res.ok) {
      console.error(`AI error ${res.status}`);
      throw new Error(describeProviderError("ai", res.status, body));
    }
    const text = body.choices?.[0]?.message?.content;
    if (!text) throw new Error("A IA não devolveu texto.");
    return { text };
  });

export const validateGoogleMaps = createServerFn({ method: "POST" }).handler(async () => {
  const headers = mapsHeaders("places.id");
  if (!headers) return diagnoseMapsKey(0, {});
  try {
    const res = await fetch(PLACES_URL, {
      method: "POST",
      headers,
      body: JSON.stringify({ textQuery: "café Lisboa", pageSize: 1 }),
    });
    const r = diagnoseMapsKey(res.status, await safeJson(res));
    if (!r.ok) console.error(`Maps validation ${res.status}: ${r.title}`);
    return r;
  } catch {
    return { ok: false, title: "Sem ligação ao Google", steps: ["Não foi possível contactar o Google Maps. Tenta novamente."] };
  }
});
