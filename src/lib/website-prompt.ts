export type WebsitePromptLead = {
  name?: string;
  category?: string;
  address?: string;
  phone?: string;
  rating?: number | null;
  reviews?: number;
  website?: string | null;
};

const clean = (value: unknown, fallback = "Não identificado") =>
  typeof value === "string" && value.trim() ? value.trim() : fallback;

/**
 * Fixed website brief requested for every lead. Keeping this deterministic
 * prevents the AI provider from changing the structure or inventing details.
 */
export function buildWebsitePrompt(lead: WebsitePromptLead): string {
  const name = clean(lead.name);
  const category = clean(lead.category);
  const address = clean(lead.address);
  const phone = clean(lead.phone);
  const website = clean(lead.website, "Não foi devolvido qualquer website pelo Google Places");
  const rating =
    typeof lead.rating === "number" ? `${lead.rating.toFixed(1)}/5` : "Não identificado";
  const reviews = typeof lead.reviews === "number" ? String(lead.reviews) : "Não identificado";

  return [
    `PROMPT DE CRIAÇÃO DE WEBSITE — ${name}`,
    "",
    "Assume o papel de diretor criativo, UX/UI designer, especialista em SEO local e programador full-stack. Cria um website profissional, rápido, acessível e totalmente responsivo para o negócio abaixo.",
    "",
    "CONTEXTO DO NEGÓCIO",
    `• Nome: ${name}`,
    `• Categoria: ${category}`,
    `• Localização: ${address}`,
    `• Telefone: ${phone}`,
    `• Website atual: ${website}`,
    `• Avaliação Google: ${rating} (${reviews} avaliações)`,
    "",
    "OBJETIVO",
    "Transformar visitantes locais em contactos e clientes. Tornar imediatamente claro o que a empresa oferece, onde opera e como pode ser contactada. Não inventes serviços, preços, certificações, prémios, testemunhos ou horários: usa campos editáveis e assinala informação por confirmar.",
    "",
    "DIREÇÃO VISUAL",
    "Desenvolve uma identidade visual coerente com o setor, contemporânea e distinta. Define uma paleta acessível, tipografia legível, grelha consistente, espaçamento generoso, ícones coerentes e fotografia autêntica relacionada com a atividade. Não copies marcas concorrentes. Se não existir referência visual fornecida, apresenta uma proposta inicial e identifica-a como sugestão, não como identidade atual da empresa.",
    "",
    "ESTRUTURA E PÁGINAS",
    "1. Início: hero com proposta de valor clara, localização e CTA de contacto.",
    "2. Serviços: cartões e páginas/descrições detalhadas, preenchidos apenas após confirmação dos serviços reais.",
    "3. Sobre: apresentação da empresa, equipa e experiência com conteúdo a validar.",
    "4. Galeria/portefólio: imagens otimizadas, legendas e texto alternativo.",
    "5. Testemunhos: apenas avaliações reais autorizadas e verificáveis; caso contrário, omitir.",
    "6. Contactos: telefone clicável, formulário, morada, mapa e horários confirmados.",
    "7. Privacidade e cookies: informação adequada ao RGPD e às ferramentas efetivamente usadas.",
    "",
    "FUNCIONALIDADES",
    "• Navegação simples, menu mobile e CTAs persistentes sem intrusão.",
    "• Formulário com validação, estados de envio/erro e proteção anti-spam.",
    "• Botão de chamada e, se aplicável, ligação WhatsApp com número confirmado.",
    "• Mapa incorporado apenas se necessário e com atenção à privacidade.",
    "• CMS ou estrutura simples para atualizar textos, serviços e imagens.",
    "",
    "SEO, DESEMPENHO E ACESSIBILIDADE",
    "• HTML semântico, títulos hierárquicos, metadados únicos e Open Graph.",
    "• SEO local e dados estruturados LocalBusiness apenas com dados confirmados.",
    "• Imagens WebP/AVIF, lazy loading, fontes otimizadas e Core Web Vitals.",
    "• Contraste WCAG AA, navegação por teclado, foco visível e labels em formulários.",
    "• Layout testado em telemóvel, tablet e desktop.",
    "",
    "ENTREGA E CRITÉRIOS DE ACEITAÇÃO",
    "Entrega o website funcional, sem links mortos, sem conteúdo fictício e sem erros na consola. Verifica formulários, links, responsividade, acessibilidade básica e SEO técnico. Antes de publicar, pede confirmação dos serviços, contactos, horários, fotografias, logótipo e textos institucionais.",
  ].join("\n");
}
