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
  photos?: unknown[];
};

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : "");

function heroSubjectForCategory(category: string): string {
  const c = category.toLocaleLowerCase("pt-PT");
  if (/pizzaria|pizza/.test(c)) return "pizzas reais, ingredientes, forno ou ambiente da pizzaria";
  if (/restaurante|hamburg|comida/.test(c))
    return "pratos reais, apresentação gastronómica e ambiente do restaurante";
  if (/café|pastelaria|padaria/.test(c))
    return "produtos reais, balcão, pastelaria, café e ambiente do espaço";
  if (/oficina|automóvel|mecânic|pneus/.test(c))
    return "veículos, reparações, equipamentos e instalações reais da oficina";
  if (/cabeleire|barbear|salão|estética/.test(c))
    return "trabalhos reais de cabelo, barba ou estética e o ambiente do espaço";
  if (/clínica|dent|médic|fisioter|saúde/.test(c))
    return "instalações e equipamentos reais, sem imagens clínicas sensíveis ou tratamentos inventados";
  if (/ginásio|fitness|crossfit|yoga|pilates/.test(c))
    return "espaço, equipamentos e treino real do ginásio ou estúdio";
  if (/florista/.test(c)) return "flores, arranjos e produtos reais da florista";
  return `produtos, serviços, instalações e ambiente reais de ${category}`;
}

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
  const hours =
    Array.isArray(lead.hours) && lead.hours.length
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
  const heroSubject = heroSubjectForCategory(str(lead.category) || "o negócio local");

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
    "DIREÇÃO DE ANIMAÇÃO E EXPERIÊNCIA CINEMATOGRÁFICA",
    "Cria uma experiência imersiva ao nível de websites premiados, com movimento elegante e deliberado, adaptado à identidade e ao setor deste negócio. Não copies um tema escuro/dourado nem uma identidade gastronómica quando não fizerem sentido.",
    "• HERO ANIMADO: cria uma abertura cinematográfica em ecrã inteiro, com fotografia real em grande escala, recorte cuidado, profundidade subtil e vinheta/gradiente apenas para garantir legibilidade. Revela o título por linhas ou palavras, seguido de subtítulo e CTAs em sequência. A imagem deve continuar protagonista, sem overlays pesados.",
    "• ENTRADAS AO SCROLL: implementa GSAP com ScrollTrigger, ou tecnologia equivalente já disponível, para revelar títulos, textos, imagens e blocos quando entram no viewport. Usa fade + translateY curto, máscaras de texto e stagger entre elementos, com durações normalmente entre 0,8 e 1,6 s e easing power3.out/power4.out.",
    "• MOVIMENTO DAS IMAGENS: aplica parallax subtil em imagens de ambiente, zoom lento em fotografias de destaque e transições suaves entre secções. O movimento deve reforçar a narrativa e nunca dificultar leitura ou navegação.",
    "• RITMO DAS SECÇÕES: cada secção principal entra de forma intencional, mas não repitas sempre o mesmo efeito. Alterna reveals, máscaras, parallax e stagger; reserva os movimentos mais marcantes para hero, galeria e destaques. Evita animações rápidas, saltitantes ou excessivas.",
    "• ELEMENTOS INTERATIVOS: botões com hover/focus cuidados, cartões com elevação ou zoom moderado, galeria com lightbox fluido e modais com transições suaves. Modais devem bloquear o scroll de fundo, fechar por Escape, gerir o foco e devolver o foco ao elemento de origem.",
    "• NAVEGAÇÃO E SCROLL: cabeçalho sticky com transparência/blur apenas se combinar com o conceito, mudando subtilmente ao fazer scroll. Lenis pode ser usado para scroll suave se for compatível com a stack, sem prejudicar âncoras, formulários, teclado ou acessibilidade.",
    "• MICROINTERAÇÕES DE MARCA: cria pequenos detalhes ligados ao setor e à identidade visual, sem efeitos caricatos. Carrosséis só quando melhoram a navegação e sempre com controlos visíveis e acessíveis.",
    "• CURSOR PERSONALIZADO: opcional e discreto, apenas em desktop com rato, com Framer Motion ou equivalente; desativado em touch e com prefers-reduced-motion, sem prejudicar o cursor nativo nem a usabilidade.",
    "• IMPLEMENTAÇÃO OBRIGATÓRIA: implementa efetivamente as animações no código — estados iniciais, triggers, transições e hover/focus — em vez de apenas as descrever. A hero anima ao carregar e as secções revelam-se ao percorrer a página. Se GSAP/ScrollTrigger não estiver disponível, usa CSS/JavaScript ou a biblioteca existente para obter a mesma experiência.",
    "• PERFORMANCE E ACESSIBILIDADE: anima sobretudo transform e opacity, evita animações contínuas em grandes áreas e mantém o site leve em telemóveis. Respeita prefers-reduced-motion com alternativa estática, nunca deixes conteúdo invisível ou cliques bloqueados e mantém foco visível.",
    "• TESTE FINAL: valida desktop e telemóvel; confirma animação da hero, reveals ao entrar no viewport, resposta de botões/cartões, funcionamento de modais e ausência de saltos de layout ou erros de consola.",
    "",
    "IMAGENS E VÍDEO DA HERO — ADAPTADOS AO NEGÓCIO",
    `A imagem principal deve representar especificamente ${heroSubject}. Seleciona primeiro as melhores fotografias reais disponíveis no Google Maps indicadas neste prompt. Numa pizzaria mostra pizzas; numa oficina mostra veículos ou reparações; num cabeleireiro mostra trabalhos reais; aplica este princípio a qualquer setor.`,
    "Escolhe uma fotografia horizontal de alta qualidade ou uma composição editorial de várias imagens do mesmo negócio. Se não existir uma imagem adequada, pesquisa no Google Maps e usa apenas imagens relevantes, verificáveis e autorizadas; qualquer imagem ilustrativa externa deve ser identificada como tal. Nunca uses imagens de outro setor, URLs partidos ou bancos de imagens aleatórios.",
    "Só usa vídeo na hero se existir um vídeo real, pertinente e autorizado do negócio; deve ser muted, loop, playsinline e ter poster/fallback estático. Caso contrário, usa apenas fotografia. Otimiza formatos, dimensões e aspect ratios para desktop/mobile, com lazy loading abaixo da dobra e sem prejudicar o Largest Contentful Paint.",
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
    "• SEO local: palavras-chave '" +
      (str(lead.category) || "serviço") +
      " + localidade', dados estruturados LocalBusiness com morada, telefone, horário e coordenadas confirmados.",
    "• Imagens WebP/AVIF, lazy loading, fontes otimizadas, Lighthouse ≥ 90 e bons Core Web Vitals.",
    "• Navegação por teclado, foco visível, labels nos formulários e contraste AA.",
    "• Testado em telemóvel, tablet e desktop.",
    "",
    "ENTREGA E CRITÉRIOS DE ACEITAÇÃO",
    "Website funcional, coerente e com acabamento premium, sem links mortos, sem conteúdo fictício e sem erros na consola. Lista final de todos os campos [A CONFIRMAR] para validar com o proprietário (serviços, contactos, horários, fotografias, logótipo e textos) antes de publicar.",
  ].join("\n");
}
