import { HANDOFFS, LANGUAGES, LENGTHS, TONES, readBot } from './bot.js';
import { HttpError } from './http.js';

const bad = (message) => { throw new HttpError(400, message); };
export const str = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
export const need = (v, label, max) => str(v, max) || bad(`Champ obligatoire : ${label}.`);
export const list = (v, max = 2000) => (Array.isArray(v) && v.length <= max ? v : bad('Liste invalide.'));
const pick = (o, keys, max) => Object.fromEntries(keys.map((k) => [k, str(o?.[k], max)]));

function cleanImage(v, label) {
  const image = str(v, 500);
  return !image || /^(\/img\/[\w.-]+|https:\/\/\S+)$/.test(image) ? image : bad(`Image invalide pour « ${label} ».`);
}
const link = (v, label) => { const url = str(v, 400); return !url || /^https:\/\/\S+$/.test(url) ? url : bad(`Adresse invalide pour « ${label} » : elle doit commencer par https://`); };
const degrees = (v, max) => (v === null || v === undefined || v === '' ? null : Number.isFinite(Number(v)) && Math.abs(v) <= max ? Number(v) : bad('Position sur la carte invalide.'));
const cleanPath = (v, label) => { const p = str(v, 200); return !p || (/^\/[a-z0-9-]+(\/[a-z0-9.-]+)*$/.test(p) && !/^\/(admin|api|img|_next|fonts|produit|prg|credits)(\/|$)/.test(p)) ? p : bad(`Adresse de page invalide pour « ${label} ».`); };
const color = (v) => (/^#[0-9a-f]{6}$/i.test(v) ? v : bad('Couleur invalide.'));

export function cleanBot(saved) {
  const b = readBot(saved);
  const oneOf = (choices, v, label) => (Object.hasOwn(choices, v) ? v : bad(`Choix invalide : ${label}.`));
  const whole = (v, min, max, label) => (Number.isInteger(v) && v >= min && v <= max ? v : bad(`${label} : un nombre entre ${min} et ${max}.`));
  const texts = (v, n, size) => list(v, n).map((x) => str(x, size)).filter(Boolean);
  return {
    enabled: b.enabled === true, name: need(b.name, "nom de l'assistant", 60), model: need(b.model, 'modèle', 80), welcome: str(b.welcome, 600),
    suggestions: texts(b.suggestions, 8, 120), tone: oneOf(TONES, b.tone, 'ton'), length: oneOf(LENGTHS, b.length, 'longueur'), language: oneOf(LANGUAGES, b.language, 'langue'),
    questions: texts(b.questions, 12, 120), maxProducts: whole(b.maxProducts, 1, 5, 'Produits par réponse'), showPrices: b.showPrices === true, handoff: oneOf(HANDOFFS, b.handoff, 'contact humain'),
    faq: list(b.faq, 60).map((f) => ({ q: str(f?.q, 300), a: str(f?.a, 1500) })).filter((f) => f.q && f.a), avoid: texts(b.avoid, 30, 120),
    instructions: str(b.instructions, 8000), dailyLimit: whole(b.dailyLimit, 1, 100000, 'Messages par jour'),
  };
}

// Everything the back office sends goes through here before it is stored.
export function cleanStore(s) {
  const id = (o) => (/^[\w-]{1,40}$/.test(o?.id) ? o.id : bad('Identifiant invalide.'));
  const categories = list(s.categories).map((c) => ({ id: id(c), name: need(c.name, 'nom de la catégorie'), items: str(c.items, 300), subs: str(c.subs, 5000), title: str(c.title, 120), text: str(c.text, 2000), path: cleanPath(c.path, c.name) }));
  const ids = new Set(categories.map((c) => c.id));
  const products = list(s.products).map((p) => {
    const name = need(p.name, 'nom du produit');
    if (!ids.has(p.category)) bad(`« ${name} » n'a pas de catégorie. Choisissez-en une avant d'enregistrer.`);
    const empty = p.price === null || p.price === '' || p.price === undefined;
    const price = empty ? null : Number(p.price);
    if (!empty && !(Number.isFinite(price) && price >= 0)) bad(`Prix invalide pour « ${name} ».`);
    const image = cleanImage(p.image, name);
    return { id: id(p), name, category: p.category, description: str(p.description, 600), specs: str(p.specs, 300), price, image };
  });
  const paths = categories.map((c) => c.path).filter(Boolean);
  if (new Set(paths).size !== paths.length) bad('Deux catégories ont la même adresse de page.');
  for (const l of [categories, products]) if (new Set(l.map((x) => x.id)).size !== l.length) bad('Identifiant en double.');
  return {
    site: { ...pick(s.site, ['tagline', 'intro', 'phone', 'whatsapp', 'email', 'address', 'currency', 'featured', 'spotlight', 'slogan', 'seoTitle', 'seoText'], 400), facebook: link(s.site?.facebook, 'Facebook'), youtube: link(s.site?.youtube, 'YouTube'), brand: need(s.site?.brand, 'nom du site', 60), logo: cleanImage(s.site.logo, 'logo'), mainColor: color(s.site.mainColor), accentColor: color(s.site.accentColor) },
    chatbot: cleanBot(s.chatbot),
    categories, products,
    sectors: list(s.sectors, 50).map((x) => ({ name: need(x.name, 'nom du métier', 60), categories: list(x.categories).filter((c) => ids.has(c)) })),
    agencies: list(s.agencies ?? [], 50).map((x) => ({ name: need(x.name, "nom de l'agence", 60), ...pick(x, ['phone', 'whatsapp', 'email', 'address'], 300), lat: degrees(x.lat, 85), lng: degrees(x.lng, 180) })),
    pages: list(s.pages ?? [], 60).map((x) => { const title = need(x.title, 'titre du lien', 120); return { title, url: link(x.url, title) || bad(`Adresse manquante pour « ${title} ».`) }; }),
    brands: list(s.brands ?? [], 600).map((x) => { const name = need(x.name, 'nom de la marque', 60); return { name, image: cleanImage(x.image, name) }; }),
    services: list(s.services, 20).map((x) => ({ title: need(x.title, 'titre du service', 80), text: str(x.text, 400) })),
  };
}
export { bad };
