import { buildWebsitePrompt } from "./website-prompt";

export type OfflineTask = "analysis" | "website" | "outreach" | "translate";

export type OfflineLead = {
  name?: string;
  category?: string;
  address?: string;
  phone?: string;
  rating?: number | null;
  reviews?: number;
  website?: string | null;
  mapsUrl?: string;
  hours?: string[];
};

type OfflineInput = {
  task: OfflineTask;
  lead: OfflineLead;
  context?: string;
  tone?: string;
  channel?: string;
  language?: string;
};

const clean = (value: unknown, fallback = "Não identificado") =>
  typeof value === "string" && value.trim() ? value.trim() : fallback;

function outreachInLanguage(lead: OfflineLead, language: string, channel: string, tone: string) {
  const name = clean(lead.name, "a sua empresa");
  const business = clean(lead.category, "negócio local");
  const address = clean(lead.address, "localização não confirmada");
  const title = channel === "Email" ? "Assunto: Uma ideia para a presença online da empresa" : "GUIÃO DE CONVERSA — primeira mensagem até ao seguimento";
  if (language === "Inglês" || language === "English") {
    return [
      "Subject: An idea to strengthen your business online", "",
      "1. OPENING",
      "Hello! Am I speaking with the person responsible for " + name + "? My name is [YOUR NAME]. I came across your " + business + " business in " + address + ". Is this a good time for a quick minute?", "",
      "2. DISCOVERY",
      "How do most new customers find you today — Google, social media, referrals or walk-ins? When someone wants to check your services, see examples of your work or make an enquiry outside business hours, how do they do that? Is there a service you would particularly like to promote?", "",
      "3. CONNECT TO THEIR NEED",
      "A professional website could bring essential information together, highlight the services you actually provide, show genuine photos, answer common questions and make mobile enquiries easier. It should complement what already works for you, not replace it.", "",
      "4. PROPOSAL",
      "I can prepare an initial visual concept and page structure tailored to your business. If you like the direction, I will provide a written proposal with scope, features, timeline and transparent pricing before you commit.", "",
      "5. CLOSE",
      "Would a 10-minute call be convenient, or would you prefer that I send a few examples and an initial idea first?", "",
      "6. COMMON OBJECTIONS",
      "We already use social media — That is great. A website would complement your social channels, organise information and give customers one dedicated place to find you.",
      "How much does it cost? — It depends on the scope. I would first understand what you need and then send a clear, no-obligation quote.",
      "Send me information — Of course. What is the best email or contact? May I follow up next week?",
      "Not interested — Understood. Thank you for your time, and I wish you continued success.", "",
      "7. FOLLOW-UP",
      "After 2–3 days: Hello, this is [YOUR NAME] following up on my idea for a website. Would it help if I sent a short summary for you to review when convenient?",
      "Final follow-up: I do not want to bother you, so this will be my last message. If a more complete online presence becomes relevant in the future, I would be happy to talk. Thank you.", "",
      "PERSONALISE: replace [YOUR NAME], confirm you are speaking to the right person, never invent services, prices or results, and adapt each message to the owner's replies."
    ].join("\n");
  }
  if (language === "Espanhol" || language === "Español") {
    return [
      "GUIÓN DE CONVERSACIÓN — primer contacto y seguimiento", "",
      "1. APERTURA",
      "¡Hola! ¿Hablo con la persona responsable de " + name + "? Me llamo [TU NOMBRE]. He encontrado vuestro negocio de " + business + " en " + address + ". ¿Es buen momento para hablar un minuto?", "",
      "2. DESCUBRIMIENTO",
      "¿Cómo suelen encontraros los nuevos clientes: Google, redes sociales, recomendaciones o clientes habituales? ¿Dónde pueden consultar vuestros servicios y contactar fuera del horario? ¿Hay algún servicio que queráis promocionar especialmente?", "",
      "3. PROPUESTA ADAPTADA",
      "Una web profesional podría reunir la información, presentar los servicios reales, mostrar fotografías auténticas y facilitar consultas desde el móvil. Complementaría vuestra presencia actual, sin sustituir lo que ya funciona.", "",
      "4. SIGUIENTE PASO",
      "Puedo preparar una primera idea visual y una estructura de páginas sin compromiso. Si os gusta, enviaré una propuesta clara con alcance, plazo y precio antes de tomar ninguna decisión.", "",
      "5. CIERRE",
      "¿Os vendría bien una llamada de 10 minutos o preferís que os envíe primero algunos ejemplos?", "",
      "6. OBJECIONES",
      "Ya usamos redes sociales — Perfecto; la web las complementaría y reuniría la información en un espacio propio.",
      "¿Cuánto cuesta? — Depende del alcance. Primero conocería vuestras necesidades y después enviaría un presupuesto claro.",
      "Envíame información — Por supuesto. ¿Cuál es el mejor correo o contacto? ¿Puedo volver a escribiros la próxima semana?",
      "No nos interesa — Lo entiendo. Gracias por vuestro tiempo y mucho éxito.", "",
      "7. SEGUIMIENTO",
      "A los 2–3 días: Hola, soy [TU NOMBRE]. Solo quería saber si habéis podido revisar mi idea. Si os ayuda, puedo enviar un resumen breve.",
      "Último mensaje: No quiero molestar, así que este será mi último mensaje. Si en el futuro os interesa mejorar vuestra presencia online, estaré encantado de hablar.", "",
      "Personaliza [TU NOMBRE], confirma los datos y no inventes servicios, precios ni resultados. Adapta cada mensaje a las respuestas."
    ].join("\n");
  }
  const styleNote = "Estilo aplicado: " + tone + ". A voz e o ritmo devem refletir este estilo em todo o texto.";
  const isShort = tone === "Muito curto";
  const toneGreeting =
    tone === "Amigável" ? "Olá! Espero que esteja tudo bem convosco." :
    tone === "Direto" ? "Olá. Contacto-vos por causa da presença online da empresa." :
    tone === "Informal" ? "Olá! Tudo bem por aí?" :
    tone === "Persuasivo" ? "Olá! Tenho uma ideia que poderá ajudar a apresentar melhor o vosso negócio." :
    tone === "Muito curto" ? "Olá! Posso partilhar uma ideia rápida?" :
    "Bom dia. Espero que se encontrem bem.";
  const toneCTA =
    tone === "Amigável" ? "Se vos parecer útil, posso enviar uma ideia inicial sem qualquer compromisso." :
    tone === "Direto" ? "Podemos marcar 10 minutos para avaliar se faz sentido?" :
    tone === "Informal" ? "Que dizem? Posso enviar-vos uma ideia por aqui." :
    tone === "Persuasivo" ? "Faz sentido vermos como esta solução pode tornar mais simples a descoberta dos vossos serviços?" :
    tone === "Muito curto" ? "Posso enviar a ideia?" :
    "Faria sentido agendarmos uma breve conversa para avaliar esta possibilidade?";
  if (channel === "Email") {
    return [
      "ASSUNTO: Uma ideia para a presença online da " + name, "",
      (tone === "Amigável" ? "Olá! Espero que esteja tudo bem com a equipa da " + name + "." : tone === "Direto" ? "Exmos. Senhores," : tone === "Informal" ? "Olá, equipa da " + name + "! Tudo bem?" : tone === "Muito curto" ? "Olá, equipa da " + name + "," : "Olá, equipa da " + name + ","), "",
      (tone === "Persuasivo" ? "Tenho uma ideia que poderá ajudar a " + name + " a apresentar melhor os seus serviços e a transformar mais visitas online em contactos. " : tone === "Direto" ? "Contacto-vos para perceber se faz sentido melhorar a apresentação digital da vossa empresa de " + business + ". " : tone === "Muito curto" ? "Sou [O TEU NOME] e tenho uma ideia para a presença online da vossa empresa. " : "O meu nome é [O TEU NOME]. Encontrei a vossa empresa de " + business + " em " + address + " e gostaria de partilhar uma ideia para reforçar a forma como os clientes descobrem o vosso negócio. "),
      (tone === "Amigável" ? "Gostava de conhecer melhor o vosso trabalho: " : tone === "Informal" ? "Queria perceber melhor como funciona o vosso negócio: " : tone === "Direto" ? "Para avaliar a oportunidade, gostava de saber: " : "Gostava de perceber "), "quais são os principais produtos/serviços que pretendem destacar e como recebem atualmente pedidos de informação ou marcações.",
      (tone === "Persuasivo" ? "Um website bem pensado pode tornar essa informação mais fácil de encontrar, valorizar fotografias reais e simplificar o contacto de potenciais clientes. " : tone === "Muito curto" ? "Um website à medida pode organizar essa informação e facilitar os contactos. " : "Um website à medida poderia organizar essa informação, apresentar fotografias reais e facilitar contactos. "), "A proposta seria construída apenas com os serviços e dados que confirmarem.",
      "Posso preparar um conceito visual inicial e, caso faça sentido, enviar uma proposta com âmbito, funcionalidades, prazo e preço transparentes, sem compromisso.", "",
      (tone === "Direto" ? "Podemos agendar 10 minutos esta semana? " : tone === "Informal" ? "Que dizem? Falamos 10 minutos esta semana? " : tone === "Muito curto" ? "Posso enviar uma ideia inicial? " : tone === "Persuasivo" ? "Faria sentido vermos como esta solução pode ajudar a empresa? " : "Faria sentido uma breve chamada de 10 minutos esta semana? "), "Em alternativa, posso enviar primeiro alguns exemplos por email.", "",
      "Com os melhores cumprimentos,",
      "[O TEU NOME]",
      "[CONTACTO / PORTFÓLIO]", "",
      "SEGUIMENTO (2–3 dias depois): Olá, volto apenas a esta mensagem para saber se tiveram oportunidade de a consultar. Posso enviar um resumo breve da ideia, se for útil.",
      "ÚLTIMO SEGUIMENTO: Não quero insistir, por isso esta será a minha última mensagem. Obrigado pelo vosso tempo e continuação de bom trabalho.", "",
      styleNote
    ].join("\n");
  }
  if (channel === "Instagram") {
    return [
      "INSTAGRAM DM — sequência de mensagens", "",
      "1. PRIMEIRA DM",
      isShort
        ? "Olá! Sou [O TEU NOME]. Tenho uma ideia simples para apresentar melhor a " + name + " online. Posso explicar?"
        : toneGreeting + " Sou [O TEU NOME]. Encontrei a " + name + " (" + business + ") e gostava de colocar uma questão rápida sobre a vossa presença online. É com alguém responsável que estou a falar?", "",
      "2. SE RESPONDEREM",
      "Quais são os produtos ou serviços que gostariam que os clientes conhecessem melhor? Há algum detalhe do menu, catálogo, trabalhos ou processo de marcação que seja importante mostrar?",
      "3. PROPOSTA (só depois de perceber a necessidade)",
      "A minha ideia seria criar um website visual e simples, adaptado à identidade da " + name + ", para reunir informação confirmada e facilitar pedidos de contacto. Posso enviar um exemplo de direção visual, sem compromisso.",
      "4. FECHO",
      "Preferem que envie uma ideia por aqui ou que combinemos uma chamada curta?",
      "5. SEGUIMENTO",
      "Após 2–3 dias: Olá! Passo só para saber se faz sentido enviar-vos aquela ideia. Sem pressão.",
      "Última mensagem: Não quero incomodar. Fico disponível se quiserem retomar o assunto no futuro. Obrigado!",
      styleNote
    ].join("\n");
  }
  if (channel === "Facebook") {
    return [
      "FACEBOOK MESSENGER — conversa sugerida", "",
      "1. ABERTURA",
      toneGreeting + " Estou a falar com a pessoa responsável pela " + name + "? Chamo-me [O TEU NOME] e encontrei o vosso negócio de " + business + " em " + address + ". Gostava de partilhar uma ideia relacionada com a vossa presença online.",
      "2. PERGUNTAS NATURAIS",
      "Quais são os produtos/serviços que mais gostariam de destacar? Como é que os clientes consultam atualmente essa informação e vos contactam? Existe algum detalhe que seja importante explicar melhor?",
      "3. PROPOSTA",
      "Com essa informação, poderia preparar um conceito de website adaptado à " + name + ", com conteúdo confirmado, imagens relevantes e contactos fáceis de encontrar. O objetivo é complementar os canais que já utilizam.",
      "4. PRÓXIMO PASSO",
      "Faria sentido enviar-vos uma primeira ideia visual por aqui ou preferem uma chamada rápida? " + toneCTA,
      "5. SEGUIMENTO",
      "Após 2–3 dias: Olá! Só queria confirmar se conseguiram ver a minha mensagem. Posso enviar um resumo curto, se for conveniente.",
      "Última mensagem: Não quero insistir. Obrigado pela atenção e continuação de bom trabalho.",
      styleNote
    ].join("\n");
  }
  if (channel === "LinkedIn") {
    return [
      "LINKEDIN — contacto B2B", "",
      "1. NOTA DE LIGAÇÃO",
      isShort
        ? "Olá! Gostava de me ligar para trocar uma ideia sobre a presença digital da " + name + ". Obrigado."
        : toneGreeting + " Encontrei o perfil da " + name + " e gostaria de estabelecer contacto. Trabalho na criação de websites profissionais e seria interessante trocar algumas ideias sobre apresentação digital e captação de contactos.",
      "2. MENSAGEM APÓS ACEITAÇÃO",
      (tone === "Amigável" ? "Muito obrigado por aceitar! Espero que possamos trocar algumas ideias úteis para a " + name + "." : tone === "Direto" ? "Obrigado por aceitar. Gostaria de perceber se a presença digital é uma prioridade atual para a " + name + "." : tone === "Informal" ? "Obrigado por aceitar o convite! Gostava de conhecer um pouco melhor os planos da " + name + "." : "Obrigado por aceitar o contacto. Gostava de compreender as prioridades atuais da " + name + " na apresentação dos seus produtos/serviços e na comunicação com potenciais clientes."),
      "3. DESCOBERTA",
      (tone === "Persuasivo" ? "Que áreas têm maior potencial de crescimento? Que informação gostariam que um potencial cliente encontrasse logo ao conhecer a empresa? " : tone === "Direto" ? "Que serviços pretendem destacar? Como recebem atualmente pedidos de informação ou orçamento? " : tone === "Muito curto" ? "Que serviços querem destacar e como recebem novos contactos? " : "Que serviços ou áreas pretendem destacar? Como apresentam atualmente essa informação a novos clientes? "), "Há algum processo de pedido de informação, orçamento ou marcação que gostassem de simplificar?",
      "4. PROPOSTA DE VALOR",
      (tone === "Persuasivo" ? "Uma presença digital bem estruturada pode valorizar a oferta da empresa e facilitar a conversão de visitantes em contactos. " : tone === "Informal" ? "A ideia seria criar algo simples de usar, com a identidade da empresa e a informação que os clientes realmente procuram. " : "Com base nas prioridades que indicar, posso preparar um conceito de website à medida, com estrutura, conteúdo e funcionalidades adequados ao negócio. "), "Antes de qualquer decisão, apresentaria âmbito, prazo e investimento de forma transparente.",
      "5. FECHO",
      (tone === "Direto" ? "Podemos agendar 10 minutos para perceber se existe uma oportunidade concreta?" : tone === "Muito curto" ? "Faz sentido uma breve conversa?" : tone === "Informal" ? "Que lhe parece? Marcamos uma conversa rápida?" : tone === "Persuasivo" ? "Estaria disponível para explorar como isto poderia trazer valor à empresa?" : "Faria sentido uma conversa breve de 10–15 minutos, ou prefere receber primeiro um resumo da abordagem?"),
      "6. SEGUIMENTO",
      "Após 2–3 dias: Olá, retomo o contacto para saber se teve oportunidade de ver a minha mensagem. Terei todo o gosto em enviar um resumo objetivo.",
      "Último seguimento: Não quero ocupar mais o seu tempo. Obrigado pela atenção e fico disponível caso este tema seja relevante no futuro.",
      styleNote
    ].join("\n");
  }
  if (channel === "WhatsApp") {
    return [
      "WHATSAPP — abordagem curta", "",
      "1. PRIMEIRA MENSAGEM",
      toneGreeting + " Estou a falar com o responsável pela " + name + "? Sou [O TEU NOME]. " + (isShort ? "Tenho uma ideia para apresentar melhor o vosso negócio online." : "Encontrei o vosso negócio de " + business + " em " + address + " e gostava de perceber como apresentam os vossos serviços online.") + " " + toneCTA,
      "2. SE HOUVER INTERESSE",
      "Quais são os produtos/serviços que mais gostariam de destacar? Há algum detalhe importante que os clientes devam conseguir consultar facilmente?",
      "3. PROPOSTA",
      "Posso preparar um conceito visual de website adaptado à " + name + ", com informação confirmada e contactos simples. Depois envio âmbito, prazo e preço, sem compromisso.",
      "4. FECHO",
      "Preferem receber uma ideia por aqui ou marcar uma chamada rápida?",
      "5. SEGUIMENTO",
      "Após 2–3 dias: Olá! Ainda faz sentido enviar-vos aquela ideia? Sem pressão.",
      "Último contacto: Não quero incomodar. Obrigado pelo tempo e fico disponível no futuro.",
      styleNote
    ].join("\n");
  }
  return [
    title, "",
    "1. ABERTURA — primeira mensagem",
    "Olá! Estou a falar com a pessoa responsável pela " + name + "? Chamo-me [O TEU NOME]. Encontrei o vosso negócio de " + business + " em " + address + " e queria partilhar uma ideia que pode ser útil. É uma boa altura para falar durante um minuto?", "",
    "2. DESCOBERTA — ouvir antes de apresentar",
    "Como é que a maioria dos novos clientes vos encontra atualmente: Google, redes sociais, recomendações ou passagem na rua?",
    "Quando alguém quer conhecer os vossos serviços, ver exemplos do vosso trabalho ou pedir informações fora do horário, como costuma fazê-lo?",
    "Há algum serviço, produto ou tipo de cliente que gostassem de promover mais?", "",
    "3. LIGAÇÃO À NECESSIDADE — responder ao que o cliente disser",
    "Percebo. Um website poderia reunir a informação essencial, destacar os serviços que realmente disponibilizam, mostrar fotografias reais, responder a dúvidas frequentes e facilitar pedidos de contacto através do telemóvel.",
    "Não quero partir do princípio de que precisam disto: o objetivo é perceber se um canal próprio complementa aquilo que já fazem nas redes sociais e no Google.", "",
    "4. PROPOSTA DE VALOR",
    "Posso preparar uma primeira ideia visual e uma estrutura de páginas adaptadas ao negócio. Se gostarem da direção, apresento uma proposta escrita com páginas, funcionalidades, prazo e preço — tudo claro antes de assumirem qualquer compromisso.", "",
    "5. FECHO — pergunta simples e sem pressão",
    "Faria sentido marcarmos uma chamada de 10 minutos? Se preferir, posso primeiro enviar alguns exemplos e uma ideia inicial por mensagem. Qual das opções lhe dá mais jeito?", "",
    "6. RESPOSTAS A OBJEÇÕES",
    "Já temos Instagram/Facebook — Ótimo. O website não substitui as redes; complementa-as, organiza a informação e dá aos clientes um endereço próprio para consultarem os serviços.",
    "Já temos clientes suficientes — Compreendo. Talvez a prioridade seja facilitar o acesso à informação e reduzir perguntas repetidas. Se não for necessário, não há problema.",
    "Quanto custa? — Depende do que fizer sentido incluir. Primeiro percebo as necessidades e depois envio um orçamento discriminado, sem compromisso.",
    "Não temos tempo — Percebo. Numa conversa recolho a informação essencial e envio uma proposta organizada para validarem quando puderem.",
    "Envie informação — Claro. Qual é o melhor email ou contacto? Posso voltar a falar consigo na próxima semana?",
    "Não temos interesse — Sem problema. Agradeço a sinceridade e o tempo. Desejo-vos continuação de bom trabalho.", "",
    "7. SEGUIMENTO — após 2–3 dias sem resposta",
    "Olá! Daqui fala [O TEU NOME]. Estou só a retomar a mensagem sobre a ideia de website para a " + name + ". Faz sentido que lhe envie um pequeno resumo para consultar quando tiver disponibilidade?",
    "Último seguimento: Não quero incomodar, por isso esta será a minha última mensagem. Se um dia fizer sentido explorar uma presença online mais completa, terei todo o gosto em conversar. Obrigado e continuação de bom trabalho.", "",
    "8. PERSONALIZAÇÃO",
    "Substitui [O TEU NOME], confirma que estás a falar com o responsável e adapta as perguntas às respostas reais. Não inventes serviços, resultados, clientes, preços, prazos ou problemas. Envia uma mensagem de cada vez; não envies o guião inteiro ao cliente.",
    "Estilo: " + tone + ". Canal: " + channel + "."
  ].join("\n");
}

export function generateOfflineContent(input: OfflineInput): string {
  const lead = input.lead;
  const name = clean(lead.name);
  const category = clean(lead.category);
  const address = clean(lead.address);
  const phone = clean(lead.phone);
  const website = clean(lead.website, "Não foi devolvido qualquer website pelo Google Places");
  const rating = typeof lead.rating === "number" ? `${lead.rating.toFixed(1)}/5` : "Não identificado";
  const reviews = typeof lead.reviews === "number" ? String(lead.reviews) : "Não identificado";

  if (input.task === "analysis") {
    return [
      `ANÁLISE DO NEGÓCIO — ${name}`,
      "",
      "1. IDENTIFICAÇÃO",
      `• Nome: ${name}`,
      `• Atividade/categoria: ${category}`,
      `• Morada: ${address}`,
      `• Telefone: ${phone}`,
      `• Website devolvido pelo Google Maps: ${website}`,
      "",
      "2. REPUTAÇÃO E PROVA SOCIAL",
      `• Avaliação Google: ${rating}`,
      `• Número de avaliações: ${reviews}`,
      "• As avaliações e o seu conteúdo não foram recolhidos nesta análise; não devem ser presumidos.",
      "",
      "3. PRESENÇA DIGITAL E IDENTIDADE VISUAL",
      "• A informação disponível nesta pesquisa provém dos dados do Google Places.",
      "• Não foi feita uma inspeção visual do website nem das redes sociais nesta execução.",
      "• Logótipo, paleta cromática, tipografia, estilo fotográfico e consistência da marca: por confirmar.",
      "",
      "4. OPORTUNIDADES A VALIDAR",
      "• Criar uma página inicial clara com proposta de valor, serviços e chamadas à ação.",
      "• Apresentar morada, horário, telefone e mapa, depois de confirmar os dados.",
      "• Incluir testemunhos reais apenas com autorização e fonte verificável.",
      "• Melhorar SEO local com páginas e metadados específicos da atividade e localização.",
      "• Garantir experiência mobile, acessibilidade, rapidez e formulários protegidos.",
      "",
      "5. LIMITAÇÕES",
      "Esta análise foi gerada localmente porque o serviço de IA está temporariamente indisponível/limitado. Não substitui uma auditoria ao website, redes sociais ou avaliações. Confirma os dados com o proprietário antes de os usar numa proposta.",
    ].join("\n");
  }

  if (input.task === "website") return buildWebsitePrompt(lead);

  if (input.task === "outreach") {
    return outreachInLanguage(lead, input.language ?? "Português de Portugal", input.channel ?? "WhatsApp", input.tone ?? "Profissional");
  }
  if (input.task === "translate") {
    return "A tradução requer uma ligação funcional ao serviço de IA. A abordagem original foi preservada; tenta novamente quando a IA estiver disponível.";
  }

  return "Não foi possível gerar este conteúdo localmente.";
}

export function isAiRateLimitError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return /\b429\b|rate.?limit|quota|limite de pedidos/i.test(message);
}
