// Small rules shared by the server pages and the browser.
export const PAGE = 24;
export const BRANDS = '/prg/marques.asp'; // addresses already known to search engines
export const CONTACT = '/prg/contact.asp';
export const SEARCH = '/recherche';

export const catUrl = (c) => c.path || `/rayon/${c.id}`;
export const productUrl = (p) => p.path || `/produit/${p.id}`;
// Same page addresses as the former site: …/c232-page2.aspx
export const pageUrl = (path, n) => (n < 2 ? path : path.endsWith('.aspx') ? path.replace(/\.aspx$/, `-page${n}.aspx`) : `${path}/page${n}`);
export const tel = (phone) => `tel:${phone.replace(/[^\d+]/g, '')}`;
export const money = (v, site) => `${Number(v).toLocaleString('fr-FR', { minimumFractionDigits: Number.isInteger(Number(v)) ? 0 : 2, maximumFractionDigits: 2 })} ${site.currency}`;
export const price = (p, site) => (p.price == null ? 'Prix sur devis' : `${p.starts ? 'À partir de ' : ''}${money(p.price, site)} HT`);
export const discount = (p) => (p.price != null && p.public_price > p.price ? Math.round((1 - p.price / p.public_price) * 100) : 0);
export const count = (n) => `${n.toLocaleString('fr-FR')} produit${n > 1 ? 's' : ''}`;
export const plain = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
// « fours mixtes » must find « four mixte ».
export const words = (s) => plain(s).split(/[^a-z0-9.,/-]+/).filter((w) => w.length > 1 && !['de', 'du', 'des', 'la', 'le', 'les', 'un', 'une', 'et', 'pour', 'avec'].includes(w)).map((w) => (w.length > 3 ? w.replace(/[sx]$/, '') : w)).slice(0, 8);
export const label = (p) => [p.brand, p.ref].filter(Boolean).join(' · ');
export const linesOf = (p) => (p.description || '').split('\n').filter(Boolean);
export const slug = (s) => plain(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Two sizes exist for each photo. Ours end in « -s », those still on the former site in « v ».
export const small = (url) => (/^(\/img\/(?!marque-|restoconcept).+|.*\/catalogue\/[\w-]+)\.webp$/.test(url) ? url.replace(/\.webp$/, '-s.webp') : url.replace(/^(https:\/\/www\.restoconcept\.com\/[^/]+\d)\.webp$/, '$1v.webp'));

// One line of the visitor's list: the same product with other options is another line.
export const lineKey = (id, options) => [id, ...options.map((o) => `${o.g}.${o.i}`)].join('|');
export const linePrice = (l) => (l.price ?? 0) + l.options.reduce((n, o) => n + (o.price ?? 0), 0);

const FLAGS = { france: 'fr', belgique: 'be', cameroun: 'cm', egypte: 'eg', emirats: 'ae', dubai: 'ae', italie: 'it', maroc: 'ma', senegal: 'sn', tunisie: 'tn' };
export const flag = (agency) => { const k = Object.keys(FLAGS).find((n) => plain(agency?.name).includes(n)); return FLAGS[k]; };

// Text on a brand colour turns dark or white, whichever reads better.
const textOn = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18 ? '#15183a' : '#ffffff';
};
export const colours = (site) => ({ '--enamel': site.mainColor, '--on-enamel': textOn(site.mainColor), '--ticket': site.accentColor, '--on-ticket': textOn(site.accentColor) });
