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
    const opening = tone === "Direto"
      ? "Escrevo-vos porque acredito que existe uma oportunidade concreta para melhorar a forma como os clientes encontram e conhecem a " + name + "."
      : tone === "Informal"
      ? "Estive a conhecer um pouco melhor a " + name + " e surgiu-me uma ideia que gostava de vos apresentar."
      : tone === "Amigável"
      ? "Espero que esteja tudo bem convosco. Gostava de vos apresentar uma ideia que poderá ser útil para a " + name + "."
      : tone === "Muito curto"
      ? "Tenho uma ideia simples para melhorar a apresentação online da " + name + "."
      : tone === "Persuasivo"
      ? "Acredito que a " + name + " pode valorizar ainda mais a forma como apresenta os seus produtos e serviços online, tornando mais simples o primeiro contacto de novos clientes."
      : "O meu nome é [O TEU NOME] e estou a contactar-vos com uma proposta para reforçar a presença digital da " + name + ".";
    const value = tone === "Muito curto"
      ? "Um website profissional pode reunir informação essencial, apresentar os serviços confirmados e facilitar pedidos de contacto."
      : "A proposta passa por criar um website pensado para a realidade da empresa: uma apresentação clara da oferta, imagens relevantes, informação prática e formas simples de contacto. Antes de avançar, gostaria de perceber o que é mais importante para vocês e que serviços ou produtos querem destacar.";
    return [
      "EMAIL COMERCIAL — proposta personalizada", "",
      "ASSUNTO: Uma ideia para dar maior visibilidade à " + name, "",
      "Olá, equipa da " + name + ",", "",
      opening, "",
      "Gostava de vos colocar duas questões: quais são os produtos ou serviços que gostariam de dar mais destaque? E quando um potencial cliente procura essa informação online, qual é a melhor forma de a encontrar e entrar em contacto convosco?", "",
      value, "",
      "Se houver interesse, posso preparar uma primeira proposta visual com estrutura, funcionalidades, prazo e investimento discriminados. Assim conseguem avaliar a ideia com toda a informação, sem qualquer compromisso.", "",
      tone === "Direto" ? "Podemos falar durante 10 minutos esta semana? Se preferirem, enviem-me apenas o melhor contacto para dar seguimento." : tone === "Muito curto" ? "Posso enviar uma primeira ideia para analisarem?" : tone === "Informal" ? "Que vos parece? Preferem trocar algumas ideias por email ou marcar uma chamada rápida?" : "Faria sentido agendarmos uma breve conversa de 10 minutos? Em alternativa, posso enviar-vos primeiro uma ideia inicial por email.", "",
      "Com os melhores cumprimentos,",
      "[O TEU NOME]",
      "[CONTACTO / PORTFÓLIO]", "",
      "SEGUIMENTO — 2 a 3 dias depois",
      "Olá, equipa da " + name + ". Retomo o contacto para saber se tiveram oportunidade de ler a minha proposta. Caso seja útil, posso enviar um resumo com um exemplo de estrutura adaptada ao vosso negócio.", "",
      "ÚLTIMO CONTACTO",
      "Volto apenas uma última vez para não ser insistente. Se melhorar a presença online da empresa for uma prioridade no futuro, terei todo o gosto em conversar. Obrigado pela atenção.", "",
      styleNote
    ].join("\n");
  }
  if (channel === "Instagram") {
    const first = tone === "Muito curto"
      ? "Olá! Tenho uma ideia para a " + name + " que gostava de vos mostrar. Posso enviar?"
      : tone === "Direto"
      ? "Olá! Sou [O TEU NOME]. Estou a contactar-vos porque posso ajudar a apresentar melhor a oferta da " + name + " online. Quem será a pessoa certa para falar sobre isso?"
      : tone === "Informal"
      ? "Olá! Tudo bem? Sou [O TEU NOME]. Queria fazer-vos uma pergunta rápida sobre a forma como mostram o vosso trabalho online."
      : tone === "Persuasivo"
      ? "Olá! A " + name + " tem uma oportunidade interessante para valorizar a sua apresentação online. Posso explicar-vos uma ideia em poucas palavras?"
      : tone === "Amigável"
      ? "Olá! Espero que esteja tudo bem por aí 😊 Sou [O TEU NOME] e gostava de vos fazer uma pergunta rápida sobre a " + name + "."
      : "Olá! Sou [O TEU NOME]. Gostaria de falar com a pessoa responsável pela presença online da " + name + ".";
    return [
      "INSTAGRAM — abordagem por DM", "",
      "1. PRIMEIRA MENSAGEM",
      first, "",
      "2. SE RESPONDEREM COM INTERESSE",
      "Obrigado pela resposta! Para não vos enviar uma proposta genérica, gostava de perceber: que produtos, serviços ou trabalhos querem que os novos clientes conheçam primeiro? Há alguma informação que vos perguntem frequentemente por mensagem?", "",
      "3. APRESENTAR A IDEIA",
      "A minha sugestão é criar uma página/website próprio, visual e adaptado à identidade da " + name + ", onde a informação importante esteja organizada e seja fácil de consultar no telemóvel. As redes sociais continuam a ter o seu papel; o website funcionaria como um ponto central com os detalhes que os clientes precisam de encontrar.", "",
      "4. PEDIR PERMISSÃO PARA O PRÓXIMO PASSO",
      tone === "Direto" ? "Posso enviar-vos uma proposta visual inicial?" : tone === "Muito curto" ? "Querem ver um exemplo?" : "Se fizer sentido, posso enviar-vos um exemplo de direção visual pensado para o vosso negócio. Preferem receber por aqui ou por email?", "",
      "5. SE PEDIREM MAIS INFORMAÇÕES",
      "Claro! Posso explicar o processo e preparar uma proposta com o que está incluído, prazo e preço. Para a adaptar corretamente, só preciso de saber quais são as áreas que querem destacar.", "",
      "6. SE NÃO RESPONDEREM",
      "Após 2–3 dias: Olá! Passo só para confirmar se viram a minha mensagem. Se não for uma prioridade neste momento, não há qualquer problema.", "",
      "Última mensagem: Não volto a incomodar. Se quiserem explorar esta ideia mais tarde, estou disponível. Obrigado!", "",
      styleNote
    ].join("\n");
  }
  if (channel === "Facebook") {
    const opener = tone === "Direto"
      ? "Boa tarde. Contacto a " + name + " para apresentar uma possível melhoria na vossa presença digital. Podem indicar-me quem acompanha este assunto?"
      : tone === "Informal"
      ? "Olá! Tudo bem convosco? Queria fazer-vos uma pergunta rápida sobre a página e a presença online da " + name + "."
      : tone === "Muito curto"
      ? "Olá! Posso enviar-vos uma ideia para a presença online da " + name + "?"
      : tone === "Persuasivo"
      ? "Olá! Tenho uma sugestão que pode ajudar mais pessoas a conhecerem a oferta da " + name + " e a entrar em contacto convosco."
      : tone === "Amigável"
      ? "Olá! Espero que esteja tudo bem com a equipa da " + name + ". Gostava de partilhar convosco uma ideia que talvez vos seja útil."
      : "Olá, boa tarde. O meu nome é [O TEU NOME] e gostaria de falar com a pessoa responsável pela comunicação da " + name + ".";
    return [
      "FACEBOOK MESSENGER — conversa comercial", "",
      "1. ABERTURA",
      opener, "",
      "2. PERCEBER A NECESSIDADE",
      "Obrigado! Gostava de perceber como apresentam atualmente os vossos produtos ou serviços a quem ainda não conhece a empresa. Que informação é mais importante para os clientes? E que tipo de perguntas recebem mais vezes através do Facebook?", "",
      "3. LIGAR A IDEIA AO NEGÓCIO",
      "Com base no que me disserem, posso propor um website que complemente a página de Facebook: uma apresentação organizada da empresa, uma área dedicada aos serviços/produtos confirmados, informação prática e um caminho simples para pedidos de contacto.", "",
      "4. CONVIDAR A CONTINUAR",
      tone === "Direto" ? "Quem será a pessoa indicada para analisar uma proposta deste género?" : tone === "Muito curto" ? "Posso enviar-vos um exemplo?" : "Se estiverem disponíveis, posso preparar uma ideia inicial e enviá-la por aqui. Será mais cómodo continuar a conversa no Messenger ou preferem email?", "",
      "5. QUANDO DEMONSTRAREM INTERESSE",
      "Perfeito. Para preparar algo adequado, digam-me quais são os serviços/produtos prioritários, que público pretendem alcançar e se existe alguma funcionalidade importante, como pedidos de orçamento, reservas ou marcações — apenas as que realmente utilizam.", "",
      "6. SEGUIMENTO",
      "Após 2–3 dias: Olá! Estou só a retomar a nossa conversa para saber se faz sentido enviar a ideia que referi. Posso fazê-lo sem compromisso.", "",
      "Último contacto: Não quero ser insistente. Obrigado pelo vosso tempo; fico disponível se quiserem retomar o assunto.", "",
      styleNote
    ].join("\n");
  }
  if (channel === "LinkedIn") {
    const invite = tone === "Muito curto"
      ? "Olá. Gostava de adicionar a " + name + " à minha rede para partilhar uma ideia sobre presença digital."
      : tone === "Informal"
      ? "Olá! Encontrei o vosso perfil e achei interessante conhecer melhor o trabalho da " + name + ". Gostava de me ligar convosco."
      : tone === "Direto"
      ? "Olá. Trabalho em soluções web para empresas e gostaria de estabelecer contacto com a pessoa responsável pela presença digital da " + name + "."
      : tone === "Persuasivo"
      ? "Olá. Gostava de me ligar para partilhar uma perspetiva sobre como uma presença digital mais estruturada pode apoiar a visibilidade e aquisição de clientes da " + name + "."
      : tone === "Amigável"
      ? "Olá! Espero que esteja tudo bem. Gostava de estabelecer contacto e conhecer melhor o percurso da " + name + "."
      : "Olá. Gostaria de adicionar-vos à minha rede para uma possível troca de ideias sobre comunicação e presença digital.";
    return [
      "LINKEDIN — prospeção B2B", "",
      "1. NOTA DE LIGAÇÃO",
      invite, "",
      "2. MENSAGEM APÓS ACEITAÇÃO",
      "Obrigado por aceitar o convite. O motivo do meu contacto é perceber se a " + name + " tem atualmente algum objetivo relacionado com a apresentação dos seus serviços, geração de oportunidades ou simplificação do contacto com novos clientes.", "",
      "3. PERGUNTAS DE CONTEXTO",
      "Quais são as áreas de negócio que pretendem desenvolver? Como é que um potencial cliente conhece hoje a vossa oferta e encontra informação detalhada? Existe algum passo do processo comercial que gostassem de tornar mais simples?", "",
      "4. PROPOSTA DE VALOR",
      "Desenvolvo conceitos de websites profissionais ajustados ao posicionamento e às necessidades de cada empresa. A ideia não é propor apenas uma página visual: é estruturar a informação, destacar a oferta confirmada e criar percursos claros para pedidos de contacto, orçamento ou marcação, quando aplicável.", "",
      "5. PRÓXIMO PASSO",
      tone === "Direto" ? "Se este tema estiver na vossa agenda, podemos marcar uma conversa de 10 minutos para avaliar a pertinência?" : tone === "Muito curto" ? "Faz sentido conversarmos brevemente?" : "Caso seja uma prioridade, terei todo o gosto em partilhar uma proposta inicial. Seria conveniente uma conversa breve de 10 a 15 minutos?", "",
      "6. SE NÃO HOUVER RESPOSTA",
      "Após 3–4 dias: Olá. Retomo brevemente o contacto para saber se teve oportunidade de ver a minha mensagem. Se não for uma prioridade atual, compreendo perfeitamente.", "",
      "Último seguimento: Não pretendo ocupar mais o seu tempo. Obrigado pela atenção e fico disponível caso este tema venha a ser relevante.", "",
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
