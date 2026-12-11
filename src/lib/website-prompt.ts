export type WebsitePromptLead = {
  name?: string;
  category?: string;
  address?: string;
  phone?: string;
  rating?: number | null;
  reviews?: number;
  website?: string | null;
  mapsUrl?: string;
  hours?: string[];
  location?: { latitude?: number; longitude?: number } | null;
  photos?: Array<{
    name?: string;
    url?: string;
    attributions?: Array<{ displayName?: string; uri?: string }>;
  }>;
};

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : "");

/**
 * Deterministic premium website brief. Every Google Maps field we have is
 * included; every missing field becomes an explicit "search on Google Maps" task.
 */
export function buildWebsitePrompt(lead: WebsitePromptLead): string {
  const name = str(lead.name) || "Não identificado";
  const mapsUrl = str(lead.mapsUrl);
  const search = (what: string) =>
    `NÃO DISPONÍVEL — pesquisar no Google Maps (${what})${mapsUrl ? `: ${mapsUrl}` : ` por "${name}"`}`;
  const category = str(lead.category) || search("categoria");
  const address = str(lead.address) || search("morada");
  const phone = str(lead.phone) || search("telefone");
  const website = str(lead.website) || "Não foi devolvido qualquer website pelo Google Places";
  const rating =
    typeof lead.rating === "number"
      ? `${lead.rating.toFixed(1)}/5 (${typeof lead.reviews === "number" ? lead.reviews : 0} avaliações)`
      : search("avaliação e número de avaliações");
  const hours = Array.isArray(lead.hours) && lead.hours.length
    ? lead.hours.map((h) => `   - ${h}`).join("\n")
    : `   - ${search("horário de funcionamento")}`;
  const loc = lead.location;
  const coords =
    loc && typeof loc.latitude === "number" && typeof loc.longitude === "number"
      ? `${loc.latitude}, ${loc.longitude}`
      : search("coordenadas");
  const photoCount = Array.isArray(lead.photos) ? lead.photos.length : 0;
  const photos = photoCount
    ? `${photoCount} fotografias disponíveis no Google Maps — consultar as referências reais apresentadas na secção de fotografias abaixo`
    : search("fotografias do espaço, produtos e serviços");
  const photoReferences = photoCount
    ? lead.photos!.map((photo, index) => {
        const url = str(photo.url);
        const attribution = Array.isArray(photo.attributions)
          ? photo.attributions.map((item) => str(item.displayName)).filter(Boolean).join(", ")
          : "";
        return url
          ? String(index + 1) + ". " + url + (attribution ? " — atribuição: " + attribution : "")
          : String(index + 1) + ". Fotografia referenciada no Google Maps, mas o endereço da imagem não foi resolvido.";
      }).join("\n")
    : "Não foram devolvidas fotografias para esta ficha. Pesquisar imagens reais na ficha Google Maps antes de criar a galeria.";

  return [
    `PROMPT DE CRIAÇÃO DE WEBSITE — ${name}`,
    "",
    "Assume o papel de diretor criativo de uma agência premium, UX/UI designer sénior, copywriter de conversão, especialista em SEO local e programador full-stack. Cria um website de nível agência (valor de mercado acima de 400 €), visualmente impressionante, rápido, acessível e totalmente responsivo. Deve parecer feito à medida, nunca um template genérico.",
    "",
    "DADOS CONFIRMADOS DO GOOGLE MAPS",
    `• Nome: ${name}`,
    `• Categoria: ${category}`,
    `• Localização: ${address}`,
    `• Coordenadas: ${coords}`,
    `• Telefone: ${phone}`,
    `• Website atual: ${website}`,
    `• Avaliação Google: ${rating}`,
    `• Ficha Google Maps: ${mapsUrl || search("ficha do negócio")}`,
    "• Horário:",
    hours,
    `• Fotografias: ${photos}`,
    "",
    "FOTOGRAFIAS REAIS DO GOOGLE MAPS — REFERÊNCIAS",
    photoReferences,
    "Usa estas imagens como referências visuais reais do estabelecimento. Analisa o que está efetivamente visível e seleciona as melhores para hero, galeria e secções relevantes. Não substituas estas imagens por fotografias genéricas nem inventes produtos/serviços. Se o construtor não conseguir abrir diretamente os endereços, volta a obter as fotografias pela ficha Google Maps usando o nome do negócio. Respeita as atribuições e as condições de utilização das imagens; não removas créditos obrigatórios.",
    "",
    "INFORMAÇÃO A PESQUISAR NO GOOGLE MAPS ANTES DE CRIAR",
    `Abre a ficha${mapsUrl ? ` (${mapsUrl})` : ` de "${name}"`} e recolhe: serviços/produtos e menu reais, preços se publicados, fotografias de qualidade, texto das avaliações mais elogiadas (para extrair os pontos fortes), atributos (estacionamento, acessibilidade, esplanada, takeaway, reservas, pagamentos), redes sociais e e-mail. Tudo o que não for encontrado fica como campo editável marcado [A CONFIRMAR]. Nunca inventes serviços, preços, prémios, certificações, testemunhos ou horários.`,
    "",
    "OBJETIVO",
    "Transformar visitantes locais em contactos, reservas ou pedidos de orçamento. Em 5 segundos o visitante deve perceber o que o negócio faz, onde fica, porque confiar e como contactar.",
    "",
    "DIREÇÃO VISUAL PREMIUM — DESIGN À MEDIDA",
    "Antes de desenhar, interpreta o setor, o posicionamento provável e as fotografias reais fornecidas. Cria um conceito visual próprio para este negócio; não uses a mesma composição, paleta ou estilo em todos os websites.",
    "• Define um conceito criativo concreto (ex.: editorial gastronómico, atelier contemporâneo, oficina técnica robusta, wellness minimalista), explicando em 2–3 frases a atmosfera e a sensação que deve transmitir.",
    "• Escolhe uma paleta específica com 3–5 cores e códigos HEX: fundo, superfície, texto, cor principal e acento. Garante contraste WCAG AA e usa as cores com intenção, não como decoração aleatória.",
    "• Escolhe duas famílias tipográficas complementares disponíveis na web: uma fonte de títulos com personalidade e uma fonte de leitura. Define escala clara para H1, H2, corpo, legendas e botões.",
    "• Cria um sistema visual consistente: grelha, largura máxima, espaçamento, raios, sombras, bordas, estilo de botões, estados hover/focus e iconografia. Evita que todos os blocos pareçam cartões repetidos.",
    "• Hero com composição marcante e hierarquia forte: fotografia real do negócio em destaque, overlay apenas se melhorar a leitura, título específico, texto curto e CTA principal visível. Não uses um hero genérico com gradiente.",
    "• Usa composições variadas e intencionais: secções editoriais assimétricas, grelhas de imagem, faixas de destaque, blocos de texto curtos e áreas de prova social quando existirem dados reais.",
    "• Define uma direção fotográfica coerente: proporções, recortes, tratamento de cor, enquadramentos e regras para desktop/mobile. Dá prioridade às fotografias reais do Google Maps listadas neste prompt.",
    "• Inclui detalhes de acabamento: microinterações discretas, transições de 180–300 ms, estados de hover/focus, feedback de formulários e respeito por prefers-reduced-motion.",
    "• O resultado deve parecer um projeto de estúdio/agência feito especificamente para este negócio. Proíbe layouts genéricos, excesso de cartões iguais, gradientes sem propósito, ícones decorativos em excesso, imagens de stock irrelevantes e secções vazias.",
    "• Entrega uma composição responsiva com personalidade: desktop não deve ser apenas uma versão alargada do mobile; adapta grelha, escala e hierarquia a cada breakpoint.",
    "",
    "ESTRUTURA E PÁGINAS",
    "1. Início: hero, faixa de confiança (avaliação Google real, anos/atributos confirmados), destaques de serviços, galeria curta, avaliações reais, localização e CTA final.",
    "2. Serviços/Menu: cada serviço ou produto real com descrição persuasiva, imagem e CTA; preços apenas se confirmados.",
    "3. Sobre: história, valores e equipa com conteúdo a validar.",
    "4. Galeria/portefólio: grelha tipo masonry com lightbox e imagens otimizadas.",
    "5. Avaliações: citações reais do Google com nome e ligação para a ficha; omitir se não houver autorização.",
    "6. Contactos: telefone clicável, WhatsApp (se confirmado), formulário, morada, mapa incorporado, horário e botão 'Como chegar'.",
    "7. Privacidade e cookies conforme o RGPD e as ferramentas usadas.",
    "",
    "COPYWRITING",
    "Texto em português de Portugal, direto, caloroso e orientado a benefícios. Títulos curtos, frases simples, CTAs de ação ('Reservar mesa', 'Pedir orçamento', 'Ligar agora'). Usar os pontos fortes repetidos nas avaliações reais como argumentos.",
    "",
    "FUNCIONALIDADES",
    "• Cabeçalho fixo compacto com CTA, menu mobile elegante e botão de chamada flutuante em telemóvel.",
    "• Formulário com validação, mensagens de sucesso/erro e proteção anti-spam; pedidos enviados ao proprietário.",
    "• Reservas, encomendas ou marcações apenas se o negócio as oferecer.",
    "• Indicador 'Aberto agora/Fechado' a partir do horário confirmado.",
    "• Estrutura fácil de atualizar (textos, serviços, imagens).",
    "",
    "SEO, DESEMPENHO E ACESSIBILIDADE",
    "• HTML semântico, um H1 por página, metadados únicos e Open Graph com imagem.",
    "• SEO local: palavras-chave '" + (str(lead.category) || "serviço") + " + localidade', dados estruturados LocalBusiness com morada, telefone, horário e coordenadas confirmados.",
    "• Imagens WebP/AVIF, lazy loading, fontes otimizadas, Lighthouse ≥ 90 e bons Core Web Vitals.",
    "• Navegação por teclado, foco visível, labels nos formulários e contraste AA.",
    "• Testado em telemóvel, tablet e desktop.",
    "",
    "ENTREGA E CRITÉRIOS DE ACEITAÇÃO",
    "Website funcional, coerente e com acabamento premium, sem links mortos, sem conteúdo fictício e sem erros na consola. Lista final de todos os campos [A CONFIRMAR] para validar com o proprietário (serviços, contactos, horários, fotografias, logótipo e textos) antes de publicar.",
  ].join("\n");
}
