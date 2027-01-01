import crypto from 'node:crypto';
import { bad, list, need, str } from '@/lib/clean';
import { addQuote } from '@/lib/db';
import { json, route } from '@/lib/http';
import { limit } from '@/lib/limit';
import { linePrice } from '@/lib/shop';
import { getProduct, getStore } from '@/lib/store';

// Names and prices come from the catalogue, never from the visitor's browser.
async function item(i) {
  const p = typeof i?.id === 'string' && (await getProduct(i.id, 'id'));
  if (!p) return [];
  const options = list(i.options ?? [], 60).map((o) => {
    const found = p.options[o?.g]?.items[o?.i];
    if (!found || !str(o.name).startsWith(found.name.slice(0, 200))) bad(`Les options de « ${p.name} » ont changé. Retirez ce produit de votre liste et ajoutez-le à nouveau.`);
    return found;
  });
  return [{ id: p.id, name: p.name, ref: p.ref, dept: p.cats[0] ?? '', price: p.price == null ? null : linePrice({ price: p.price, options }), options: options.map((o) => o.name), qty: Math.min(999, Math.max(1, Math.trunc(Number(i.qty)) || 1)) }];
}

export const POST = route(async (req) => {
  await limit('quote', 8, 3600, req);
  const [q, store] = [await json(req), await getStore()];
  const phone = str(q.phone, 40);
  const email = str(q.email, 120);
  if (!phone && !email) bad('Indiquez un téléphone ou un e-mail pour recevoir la réponse.');
  const items = (await Promise.all(list(q.items, 60).map(item))).flat();
  const quote = { id: crypto.randomUUID(), date: new Date().toISOString(), status: 'nouvelle', amount: null, answered: null, demo: false, name: need(q.name, 'nom', 100), phone, email, message: str(q.message, 2000), agency: store.agencies.find((a) => a.name === q.agency)?.name ?? '', items };
  if (!items.length && !quote.message) bad('Ajoutez un produit ou décrivez votre besoin.');
  await addQuote(quote);
  return { ok: true };
});
