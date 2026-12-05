import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { describeProviderError, diagnoseMapsKey } from "./leadfinder-errors";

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
  "places.id,places.displayName,places.primaryTypeDisplayName,places.formattedAddress,places.nationalPhoneNumber,places.rating,places.userRatingCount,places.websiteUri,places.googleMapsUri,places.regularOpeningHours.weekdayDescriptions,places.location,places.photos.name,places.photos.authorAttributions,places.priceLevel,places.priceRange,places.servesBreakfast,places.servesLunch,places.servesDinner,places.servesBrunch,places.servesBeer,places.servesWine,places.servesCocktails,places.servesCoffee,places.servesDessert,places.servesVegetarianFood,places.menuForChildren,places.takeout,places.delivery,places.dineIn,places.reservable,places.editorialSummary,places.reviews.text,places.reviews.originalText,nextPageToken";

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
        menu: {
          priceLevel: p.priceLevel || null,
          priceRange: p.priceRange
            ? { min: p.priceRange.startPrice ? `${p.priceRange.startPrice.units ?? ""} ${p.priceRange.startPrice.currencyCode ?? ""}`.trim() : null,
                max: p.priceRange.endPrice ? `${p.priceRange.endPrice.units ?? ""} ${p.priceRange.endPrice.currencyCode ?? ""}`.trim() : null }
            : null,
          categories: Object.entries({ "Pequeno-almoço": p.servesBreakfast, Brunch: p.servesBrunch, Almoço: p.servesLunch, Jantar: p.servesDinner, Cafés: p.servesCoffee, Sobremesas: p.servesDessert, Cervejas: p.servesBeer, Vinhos: p.servesWine, "Cocktails/Drinks": p.servesCocktails, Vegetariano: p.servesVegetarianFood, "Menu infantil": p.menuForChildren })
            .filter(([, v]) => v === true).map(([k]) => k),
          services: Object.entries({ "Take-away": p.takeout, Entrega: p.delivery, "Refeição no local": p.dineIn, Reservas: p.reservable }).filter(([, v]) => v === true).map(([k]) => k),
          summary: p.editorialSummary?.text || null,
          ...extractDishes(p.reviews),
        },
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

const DISH_WORDS = ["pizza","massa","pasta","lasanha","risotto","carbonara","bacalhau","polvo","francesinha","hambúrguer","hamburguer","burger","bitoque","picanha","bife","costeleta","frango","leitão","arroz de marisco","arroz","marisco","camarão","sardinhas","peixe","polvo","sushi","ramen","tacos","salada","sopa","caldo verde","cozido","feijoada","tiramisu","gelado","pastel de nata","pastéis de nata","croissant","bolo","cheesecake","brunch","panquecas","tosta","prego","bifana","sangria","cocktail","mojito","gin","vinho","cerveja","café","cappuccino","entrecosto","secretos","plumas","porco preto","polvo à lagareiro","cataplana","espetada","gnocchi","calzone","bruschetta","burrata","nachos","kebab","wrap","poke","açaí"];
function extractDishes(reviews: any): { dishes: string[]; reviewSnippets: string[] } {
  const texts: string[] = Array.isArray(reviews) ? reviews.map((r: any) => String(r?.originalText?.text || r?.text?.text || "")).filter(Boolean) : [];
  const all = texts.join(" \n ").toLocaleLowerCase("pt-PT");
  const dishes = [...new Set(DISH_WORDS.filter((w) => new RegExp(`(^|[^\\p{L}])${w}([^\\p{L}]|$)`, "u").test(all)))];
  return { dishes, reviewSnippets: texts.slice(0, 5).map((t) => t.slice(0, 400)) };
}

const INSTRUCTIONS: Record<z.infer<typeof AiSchema>["task"], string> = {
  analysis: "Analisa este negócio de forma específica ao setor: identidade, presença digital, reputação, público-alvo, produtos e serviços visíveis nas fotografias. Examina cada imagem. Usa obrigatoriamente os dados reais de Google Maps recebidos em negocio.menu (priceLevel, priceRange, categories, services, dishes, reviewSnippets e summary). Na própria resposta da análise, cria uma secção claramente visível chamada 'GOOGLE MAPS — MENU, PRATOS E PREÇOS' com estes subtítulos: 'Categorias e opções identificadas'; 'Pratos e bebidas mencionados nas avaliações'; 'Preços individuais encontrados'; 'Faixa geral de preços'; 'Informação não encontrada'. Apresenta todas as categorias/serviços que a ficha confirma. Lista pratos/bebidas encontrados nas avaliações apenas como menções de clientes, nunca como itens oficiais confirmados do menu. Verifica se há preços individuais nos dados fornecidos e transcreve-os exatamente, associados ao produto correto. Se só existir priceLevel ou priceRange, apresenta-os apenas como nível/faixa geral, não como preço individual. Se os dados não contiverem preços individuais, escreve 'Não foram encontrados preços individuais nos dados Google Maps disponíveis para este estabelecimento' — nunca afirmes que o Google Maps não fornece preços em geral. Distingue sempre encontrado, não encontrado e não verificável. Indica a origem de cada informação. Em restaurantes/cafés/pastelarias identifica pratos, bebidas, apresentação, estilo gastronómico e ambiente; não afirmes ingredientes ou alergénios sem evidência. Em oficinas identifica veículos, elevadores, ferramentas, pneus, motores e trabalhos visíveis; distingue serviços confirmados de hipóteses. Em salões observa cortes e tratamentos; em ginásios equipamentos e espaços; em clínicas descreve apenas instalações/equipamentos sem inferir diagnósticos ou especialidades. Distingue factos, observações visuais e hipóteses. Nunca inventes.",
  website: "Gera um PROMPT DE CRIAÇÃO DE WEBSITE completo, pronto a copiar para um construtor de websites com IA. Segue OBRIGATORIAMENTE esta estrutura editorial, o mesmo tipo de organização e o nível de detalhe do modelo indicado. Não devolvas uma análise sobre o que deveria ser feito: escreve instruções diretas para construir o website. Começa pelo título 'PROMPT DE CRIAÇÃO DE WEBSITE — [Nome do negócio]'.\n\nAssume o papel de diretor criativo, UX/UI designer, especialista em SEO local e programador full-stack. Cria um website profissional, rápido, acessível e totalmente responsivo para o negócio abaixo.\n\nCONTEXTO DO NEGÓCIO\nApresenta os dados disponíveis em linhas com marcadores: Nome, Categoria, Localização, Telefone, Email (se existir), Website atual, Avaliação Google e número de avaliações. Usa os valores reais recebidos em negocio. Se um campo não existir, escreve claramente 'Não disponibilizado nos dados recebidos' ou omite-o quando não for relevante. Nunca uses os dados do exemplo como se fossem os dados do negócio atual.\n\nOBJETIVO\nExplica que o objetivo é transformar visitantes locais em contactos e clientes, tornando claro o que a empresa oferece, onde opera e como pode ser contactada. Não inventes serviços, preços, certificações, prémios, testemunhos, horários, equipa ou história. Usa campos editáveis e assinala a informação por confirmar.\n\nDIREÇÃO VISUAL\nDefine uma proposta visual profissional, contemporânea e distinta, adequada ao setor e às fotografias reais disponíveis. Especifica paleta de cores, tipografia, hierarquia visual, grelha, espaçamento, botões, ícones e estilo fotográfico. A proposta deve ter personalidade e coerência, sem copiar concorrentes ou recorrer a um template genérico. Se não existir referência visual fornecida, identifica a direção como proposta inicial, não como identidade atual da empresa.\n\nESTRUTURA E PÁGINAS\nApresenta uma lista numerada de páginas/secções adequadas ao negócio, explicando o conteúdo e a finalidade de cada uma. Considera Início, Serviços/Produtos, Sobre, Galeria/Portefólio, Testemunhos, Contactos e Privacidade/Cookies, mas adapta a lista ao setor e não forces páginas desnecessárias. Serviços e produtos só podem ser apresentados como confirmados quando existirem dados que os comprovem. Testemunhos apenas com avaliações reais, verificáveis e usadas de forma apropriada; caso contrário, omite essa secção.\n\nPara restaurantes, cafés e negócios alimentares, inclui uma página Menu com categorias e subcategorias realmente identificadas nos dados Google Maps, pratos e bebidas observados nas fotografias ou mencionados nas avaliações (identificando corretamente a origem), e preços individuais apenas quando forem efetivamente encontrados. Usa negocio.menu e o contexto de análise anterior. Nunca inventes pratos, ingredientes ou preços; quando faltarem dados, cria campos editáveis assinalados para confirmação. Para outros setores, adapta esta secção aos produtos, serviços, instalações ou portefólio próprios do negócio.\n\nFUNCIONALIDADES\nEspecifica funcionalidades úteis e realistas para o setor: navegação simples, menu mobile, CTAs claros, formulário com validação e estados de envio/erro, botão de chamada, WhatsApp apenas se existir número confirmado, mapa quando útil, reservas, pedidos de orçamento, marcações ou encomendas apenas quando aplicáveis. Todos os botões e links devem ter uma ação real definida. Prevê uma forma simples de atualizar textos, serviços e imagens.\n\nSEO, DESEMPENHO E ACESSIBILIDADE\nInclui HTML semântico, títulos hierárquicos, metadados únicos, Open Graph, SEO local e dados estruturados LocalBusiness apenas com dados confirmados. Especifica imagens WebP/AVIF, lazy loading, fontes otimizadas, carregamento rápido, Core Web Vitals, contraste WCAG AA, navegação por teclado, foco visível e labels nos formulários.\n\nFOTOGRAFIAS E CONTEÚDO\nAnalisa todas as fotografias fornecidas e indica como aproveitar cada uma no website, sem atribuir às imagens elementos que não estejam visíveis. Prioriza fotografias autênticas do próprio negócio. Não uses imagens genéricas que representem produtos ou serviços não confirmados. Escreve em português de Portugal, com linguagem natural, clara e profissional.\n\nENTREGA E CRITÉRIOS DE ACEITAÇÃO\nInstrui o construtor a entregar o website funcional, sem links mortos, conteúdo fictício, texto lorem ipsum ou erros na consola. Verifica formulários, links, responsividade, acessibilidade básica e SEO técnico. Antes de publicar, pede confirmação dos serviços/produtos, contactos, horários, fotografias, logótipo e textos institucionais que estejam em falta.\n\nFORMATO DA RESPOSTA\nMantém exatamente os títulos de secção acima, com parágrafos curtos e listas com marcadores. O resultado deve ser um prompt completo, direto e pronto a copiar, semelhante a um briefing profissional de agência. Evita subdivisões técnicas excessivas, linguagem promocional vazia, explicações sobre o teu processo e instruções vagas como 'faz um site bonito'. Adapta sempre o conteúdo ao negócio recebido.",
  outreach: "Cria um GUIÃO COMERCIAL COMPLETO, humano e personalizado, como uma conversa real com o proprietário. Não devolvas apenas um parágrafo. Organiza obrigatoriamente: (1) primeira mensagem curta para abrir contacto e confirmar que falas com o responsável; (2) BLOCO DE PERGUNTAS SOBRE SERVIÇOS/PRODUTOS, integrado no diálogo logo após a abertura e antes da proposta: faz perguntas naturais e específicas ao nicho para conhecer em detalhe o menu e pratos/bebidas/especialidades (restauração), serviços e tipos de reparação/equipamentos (oficinas), cortes/tratamentos (beleza), especialidades e serviços (clínicas), modalidades/planos (ginásios) ou catálogo e serviços (lojas/outros); pergunta também quais são os serviços mais procurados, diferenças, opções, preços/menu atualizado e como funciona a marcação/encomenda/orçamento quando aplicável. Inclui falas do vendedor e respostas possíveis do cliente, sem transformar a conversa num interrogatório; (3) perguntas abertas sobre como chegam clientes e como recebem pedidos; (4) resposta consultiva que liga as necessidades que o proprietário revelar a um website, sem presumir problemas; (5) proposta concreta do próximo passo, explicando que podes preparar conceito visual e estrutura e depois apresentar âmbito, prazo e preço transparentes; (6) fecho com pergunta simples e duas opções de reunião ou envio de exemplos; (7) respostas naturais a pelo menos cinco objeções comuns, sem pressão; (8) mensagem de seguimento após 2-3 dias e último seguimento educado; (9) notas para personalizar. Inclui falas do vendedor e respostas possíveis do cliente, com início, meio e fim. Adapta canal, tom, setor e idioma. Personaliza com dados reais do lead, mas nunca inventes serviços, avaliações, resultados, preços, ausência de website ou problemas. Se faltar informação, faz perguntas em vez de afirmar.",
  translate: "Traduz integralmente o GUIÃO/MENSAGEM fornecido no contexto para o idioma selecionado. Preserva todas as secções, perguntas, respostas a objeções, chamadas à ação, placeholders e a estrutura de conversa. Não resumas, não substituas por uma nova abordagem e não alteres factos. Usa linguagem natural e adequada ao canal e ao país de destino. Devolve apenas a versão traduzida.",
};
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
    const key = readEnv("AI_API_KEY");
    if (!key) throw new Error("AI_API_KEY não está configurada nos Secrets do projeto.");
    const base = readEnv("AI_BASE_URL", "https://api.openai.com/v1").replace(/\/$/, "");
    const res = await fetch(base + "/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
      body: JSON.stringify({
        model: readEnv("AI_MODEL", "gpt-4o-mini"),
        temperature: data.task === "website" ? 0.65 : 0.45,
        messages: [
          {
            role: "system",
            content:
              "És consultor sénior de prospeção comercial e estratégia digital. Responde em português de Portugal, salvo indicação contrária. " +
              INSTRUCTIONS[data.task],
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
