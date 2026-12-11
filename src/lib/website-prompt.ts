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
    ? `${photoCount} fotografias disponíveis no Google Maps — descarregar/usar as autorizadas e observar nelas produtos, espaço e ambiente`
    : search("fotografias do espaço, produtos e serviços");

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
    "INFORMAÇÃO A PESQUISAR NO GOOGLE MAPS ANTES DE CRIAR",
    `Abre a ficha${mapsUrl ? ` (${mapsUrl})` : ` de "${name}"`} e recolhe: serviços/produtos e menu reais, preços se publicados, fotografias de qualidade, texto das avaliações mais elogiadas (para extrair os pontos fortes), atributos (estacionamento, acessibilidade, esplanada, takeaway, reservas, pagamentos), redes sociais e e-mail. Tudo o que não for encontrado fica como campo editável marcado [A CONFIRMAR]. Nunca inventes serviços, preços, prémios, certificações, testemunhos ou horários.`,
    "",
    "OBJETIVO",
    "Transformar visitantes locais em contactos, reservas ou pedidos de orçamento. Em 5 segundos o visitante deve perceber o que o negócio faz, onde fica, porque confiar e como contactar.",
    "",
    "DIREÇÃO VISUAL PREMIUM",
    "• Identidade própria e memorável adequada ao setor: paleta de 2–3 cores com um acento forte, contraste WCAG AA.",
    "• Tipografia de carácter: uma display elegante para títulos (ex.: serif moderna ou grotesk expressiva) e uma sans muito legível para texto; escala tipográfica generosa.",
    "• Hero de ecrã inteiro com fotografia real de alta qualidade, título curto e forte, subtítulo com a localização e dois CTAs (principal e secundário).",
    "• Layout editorial com bastante espaço em branco, grelha consistente, secções alternadas e cantos/sombras subtis.",
    "• Microinterações discretas: revelação suave ao fazer scroll, estados de hover e foco cuidados, transições de 200–300 ms; respeitar prefers-reduced-motion.",
    "• Ícones de linha coerentes, fotografias com tratamento de cor uniforme e texto alternativo descritivo.",
    "• Evitar clichés: gradientes genéricos, stock óbvio, excesso de cartões iguais.",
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
