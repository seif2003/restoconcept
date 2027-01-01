import crypto from 'node:crypto';
import { bad, list, need, str } from '@/lib/clean';
import { addQuote } from '@/lib/db';
import { json, route } from '@/lib/http';
import { limit } from '@/lib/limit';
import { getStore } from '@/lib/store';

export const POST = route(async (req) => {
  await limit('quote', 8, 3600, req);
  const [q, store] = [await json(req), await getStore()];
  const phone = str(q.phone, 40);
  const email = str(q.email, 120);
  if (!phone && !email) bad('Indiquez un téléphone ou un e-mail pour recevoir la réponse.');
  const items = list(q.items, 100).flatMap((i) => {
    const p = store.products.find((x) => x.id === i?.id);
    return p ? [{ id: p.id, name: p.name, qty: Math.min(999, Math.max(1, Math.trunc(Number(i.qty)) || 1)) }] : [];
  });
  const quote = { id: crypto.randomUUID(), date: new Date().toISOString(), status: 'nouvelle', amount: null, answered: null, demo: false, name: need(q.name, 'nom', 100), phone, email, message: str(q.message, 2000), agency: store.agencies.find((a) => a.name === q.agency)?.name ?? '', items };
  if (!items.length && !quote.message) bad('Ajoutez un produit ou décrivez votre besoin.');
  await addQuote(quote);
  return { ok: true };
});
