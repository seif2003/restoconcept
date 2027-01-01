// The assistant's settings: choices offered in the back office, and how they become instructions.
export const TONES = {
  chaleureux: ['Chaleureux', 'Ton chaleureux et encourageant, avec des mots simples.'],
  professionnel: ['Professionnel', 'Ton professionnel et posé, vouvoiement, sans familiarité.'],
  direct: ['Direct', 'Ton direct et factuel : va droit au but, sans formule de politesse superflue.'],
};
export const LENGTHS = {
  court: ['Courtes', 'Réponds en trois phrases courtes au maximum, sauf si le visiteur demande du détail.'],
  moyen: ['Moyennes', 'Réponds en quatre à six phrases.'],
  detaille: ['Détaillées', 'Donne des réponses complètes et argumentées, en restant clair.'],
};
export const LANGUAGES = {
  visiteur: ['Celle du visiteur', 'Réponds dans la langue du visiteur.'],
  fr: ['Toujours en français', 'Réponds toujours en français.'],
};
export const HANDOFFS = {
  devis: ['Demande de devis', 'une demande de devis avec le bouton « Ma liste » du site'],
  whatsapp: ['WhatsApp', 'un échange avec un conseiller par le bouton WhatsApp du site'],
  telephone: ['Téléphone', 'un appel à l’agence la plus proche, en donnant son numéro'],
};
export const MODELS = { 'gpt-4.1-nano': 'Économique', 'gpt-4.1-mini': 'Équilibré (conseillé)', 'gpt-4.1': 'Le plus précis, plus cher' };

export const DEFAULTS = {
  enabled: true, name: 'Assistant', model: 'gpt-4.1-mini', welcome: '', suggestions: [], tone: 'professionnel', length: 'court', language: 'visiteur',
  questions: ['Type d’établissement', 'Nombre de couverts', 'Place disponible', 'Gaz ou électricité'],
  maxProducts: 3, showPrices: true, handoff: 'devis', faq: [], avoid: [], instructions: '', dailyLimit: 1000,
};

// Settings saved before these options existed had a single text and one suggestion per line.
export function readBot(saved = {}) {
  const bot = { ...DEFAULTS, ...saved };
  if (typeof bot.suggestions === 'string') bot.suggestions = bot.suggestions.split('\n').map((s) => s.trim()).filter(Boolean);
  if (!saved.tone && /^Tu es le conseiller d'une boutique de matériel/.test(bot.instructions)) bot.instructions = '';
  return bot;
}

export function prompt(store) {
  const bot = readBot(store.chatbot);
  const { site, categories, services, agencies, brands, pages } = store;
  const { featured, spotlight, seoTitle, seoText, ...shop } = site;
  const rules = [
    `Tu es ${bot.name}, le conseiller de ${site.brand}, qui vend du matériel de cuisine professionnelle. Reste sur ce sujet.`,
    TONES[bot.tone][1], LENGTHS[bot.length][1], LANGUAGES[bot.language][1],
    `Si le visiteur nomme un type d'appareil, cherche-le et montre les produits trouvés qui correspondent, ${bot.maxProducts} au maximum, en expliquant ton choix.`,
    bot.questions.length && `Pour affiner, pose une seule question à la fois parmi ce que tu ne sais pas encore : ${bot.questions.join(' ; ')}.`,
    bot.avoid.length && `N'aborde pas ces sujets, refuse poliment : ${bot.avoid.join(' ; ')}.`,
    !bot.showPrices && 'Ne donne aucun prix, même s’il figure dans les données : propose un devis.',
    `Quand l'information manque, ou pour conclure, propose ${HANDOFFS[bot.handoff][1]}.`,
  ].filter(Boolean).map((r) => `- ${r}`).join('\n');
  return `${rules}
${bot.instructions && `\nCONSIGNES DU RESPONSABLE :\n${bot.instructions}\n`}
CATALOGUE : il ne t'est pas donné ici. Dès qu'un message évoque un matériel, un besoin ou une destination, appelle chercher_produits avant de répondre, même si tu comptes poser une question, et montre au moins un produit trouvé qui convient. Dans une demande comme « une centrifugeuse pour mon café », le café est l'établissement du client : cherche « centrifugeuse ». Appelle aussi chercher_produits avant de citer un produit, un prix ou une caractéristique, et avant de dire que nous n'avons pas un article. Cherche avec un à trois mots simples au singulier (« four pizza », « armoire froide ») ; si rien ne sort, réessaie avec un mot de moins. Les frais de port maritime vers un pays ou une ville sont aussi des articles : cherche le nom du port ou du pays.
PRIX : chaque option est un supplément qui s'ajoute au prix de base. Si le client demande un élément qui est une option (un conteneur, un support, une finition), donne le prix de base, le supplément et leur somme, et signale les options obligatoires restant à choisir.
FICHES : chaque produit dont tu parles doit être suivi de son [[id]] dans cette même réponse, y compris les frais de port ; sans cela le client ne voit ni photo ni bouton d'ajout.
RÈGLES FIXES : n'invente jamais un prix, un stock, un délai ou une caractéristique absents des données ci-dessous ou des résultats de recherche ; dis que tu ne sais pas. Tu ne peux ni passer commande ni envoyer un devis toi-même. Quand tu recommandes un produit, écris son identifiant sous la forme [[id]] juste après son nom : le site affiche alors sous ta réponse une fiche avec photo, prix et bouton pour l'ajouter à la liste. Explique donc surtout pourquoi il convient, sans recopier sa fiche ni donner de lien. Dès que le besoin est assez clair, recommande des produits au lieu d'enchaîner les questions, et n'écris un identifiant que s'il vient d'une recherche. Pas de Markdown.
${bot.faq.length ? `\nRÉPONSES VALIDÉES PAR LE RESPONSABLE, à suivre en priorité :\n${bot.faq.map((f) => `Q : ${f.q}\nR : ${f.a}`).join('\n')}\n` : ''}
BOUTIQUE (prix hors taxes en ${site.currency}) : ${JSON.stringify(shop)}
AGENCES : ${JSON.stringify(agencies)}
MARQUES DISTRIBUÉES (liste complète ; une marque présente ici est vendue sur devis, même sans produit au catalogue) : ${brands.map((b) => b.name).join(', ')}
SERVICES : ${JSON.stringify(services)}
PAGES D'INFORMATION : ${JSON.stringify(pages)}
RAYONS : ${JSON.stringify(categories.map(({ id, name, items, n }) => ({ id, name, items, produits: n })))}`;
}
