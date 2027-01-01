// Small rules shared by the server pages and the browser.
export const PAGE = 12;
export const BRANDS = '/prg/marques.asp'; // addresses already known to search engines
export const CONTACT = '/prg/contact.asp';

export const catUrl = (c) => c.path || `/rayon/${c.id}`;
export const productUrl = (p) => `/produit/${p.id}`;
export const tel = (phone) => `tel:${phone.replace(/[^\d+]/g, '')}`;
export const price = (p, site) => (p.price == null ? 'Prix sur devis' : `${p.price.toLocaleString('fr-FR')} ${site.currency}`);
export const count = (n) => `${n} équipement${n > 1 ? 's' : ''}`;
export const plain = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const specsOf = (p) => p.specs.split('·').map((s) => s.trim()).filter(Boolean);
export const subsOf = (c) => (c.subs || '').split('\n').filter(Boolean);
// A starter kit is the first product of each category linked to the trade.
export const kitProducts = (kit, products) => kit.categories.map((id) => products.find((p) => p.category === id)).filter(Boolean);

// Text on a brand colour turns dark or white, whichever reads better.
const textOn = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18 ? '#15183a' : '#ffffff';
};
export const colours = (site) => ({ '--enamel': site.mainColor, '--on-enamel': textOn(site.mainColor), '--ticket': site.accentColor, '--on-ticket': textOn(site.accentColor) });
