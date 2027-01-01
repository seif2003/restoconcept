import { str } from './clean.js';
import { PAGE, words } from './shop.js';

// Reads a product request from an address: ?q=four&marque=Bongard&tri=cher&page=2&f={"Tension":"400"}
export function readQuery(params) {
  const q = str(params.q, 80);
  let attrs = {};
  try { attrs = Object.fromEntries(Object.entries(JSON.parse(params.f || '{}')).slice(0, 6).map(([k, v]) => [str(k, 80), str(v, 80)])); } catch { /* unreadable filter: none */ }
  const w = words(q);
  return {
    ...(w.length && { words: w }), ...(/^[\w-]{1,40}$/.test(params.cat) && { cat: params.cat }), ...(str(params.marque, 80) && { brand: str(params.marque, 80) }),
    ...(Object.keys(attrs).length && { attrs }), sort: ['prix', 'cher', 'nom', 'promo'].includes(params.tri) ? params.tri : w.length ? 'mots' : 'promo',
    page: Math.min(700, Math.max(1, Math.trunc(Number(params.page)) || 1)), size: PAGE, facets: true,
  };
}
