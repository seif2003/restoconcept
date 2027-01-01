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

const id = (v) => (typeof v === 'string' && /^[\w-]{1,40}$/.test(v) ? v : bad('Identifiant invalide.'));
const amount = (v, label) => (v === null || v === undefined || v === '' ? null : Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) < 1e8 ? Number(v) : bad(`Prix invalide pour « ${label} ».`));

export function cleanProduct(p) {
  const name = need(p.name, 'nom du produit', 300);
  return {
    id: id(p.id), name, category: id(p.category || bad(`« ${name} » n’a pas de catégorie.`)), ...pick(p, ['ref', 'brand', 'origin', 'availability'], 200), description: str(p.description, 20000),
    price: amount(p.price, name), public_price: amount(p.public_price, name), starts: p.starts === true, image: cleanImage(p.image, name), images: list(p.images ?? [], 30).map((i) => cleanImage(i, name)).filter(Boolean),
    attrs: Object.fromEntries(Object.entries(p.attrs ?? {}).slice(0, 60).map(([k, v]) => [str(k, 120), str(v, 1000)]).filter(([k, v]) => k && v)),
    options: list(p.options ?? [], 40).map((g) => ({
      name: need(g?.name, 'nom du groupe d’options', 200), required: g.required === true, many: g.many === true,
      items: list(g.items, 200).map((o) => ({ name: need(o?.name, `option de « ${g.name} »`, 300), ref: str(o.ref, 100), text: str(o.text, 2000), price: amount(o.price, o.name), ...(o.fixed === true && { fixed: true }), ...(o.image && { image: cleanImage(o.image, o.name) }) })),
    })).filter((g) => g.items.length),
    docs: list(p.docs ?? [], 30).map((d) => ({ name: need(d?.name, 'nom du document', 200), url: link(d.url, d.name) || bad(`Adresse manquante pour « ${d.name} ».`) })),
  };
}

export const cleanSection = (s) => { const name = need(s.name, 'nom de la catégorie'); return { id: id(s.id), parent: s.parent ? id(s.parent) : '', name, items: str(s.items, 300), title: str(s.title, 160), text: str(s.text, 6000), image: cleanImage(s.image, name), path: cleanPath(s.path, name) || bad('Indiquez l’adresse de la page.') }; };

// The site's own content: everything but the catalogue.
export function cleanStore(s) {
  return {
    site: { ...pick(s.site, ['tagline', 'intro', 'phone', 'whatsapp', 'email', 'address', 'currency', 'featured', 'spotlight', 'slogan', 'seoTitle', 'seoText'], 400), facebook: link(s.site?.facebook, 'Facebook'), youtube: link(s.site?.youtube, 'YouTube'), brand: need(s.site?.brand, 'nom du site', 60), logo: cleanImage(s.site.logo, 'logo'), mainColor: color(s.site.mainColor), accentColor: color(s.site.accentColor) },
    chatbot: cleanBot(s.chatbot),
    sectors: list(s.sectors, 50).map((x) => ({ name: need(x.name, 'nom du métier', 60), products: list(x.products ?? [], 12).map(id) })),
    agencies: list(s.agencies ?? [], 50).map((x) => ({ name: need(x.name, "nom de l'agence", 60), ...pick(x, ['phone', 'whatsapp', 'email', 'address'], 300), lat: degrees(x.lat, 85), lng: degrees(x.lng, 180) })),
    pages: list(s.pages ?? [], 60).map((x) => { const title = need(x.title, 'titre du lien', 120); return { title, url: link(x.url, title) || bad(`Adresse manquante pour « ${title} ».`) }; }),
    brands: list(s.brands ?? [], 800).map((x) => { const name = need(x.name, 'nom de la marque', 60); return { name, image: cleanImage(x.image, name), path: cleanPath(x.path, name) }; }),
    advice: list(s.advice ?? [], 12).map((x) => ({ title: need(x.title, 'titre du conseil', 120), text: str(x.text, 1500) })),
    services: list(s.services, 20).map((x) => ({ title: need(x.title, 'titre du service', 80), text: str(x.text, 400) })),
  };
}
export { bad };
