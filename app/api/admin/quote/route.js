import { bad } from '@/lib/clean';
import { quotes, removeDemo, removeQuote, setQuote } from '@/lib/db';
import { json, route } from '@/lib/http';
import { STATUS } from '@/lib/stats';

export const POST = route(async (req) => {
  const { id, status, amount, remove, demo } = await json(req);
  if (demo === 'remove') await removeDemo();
  else {
    if (!/^[\da-f-]{36}$/.test(id)) bad('Demande introuvable.');
    if (status !== undefined && !Object.hasOwn(STATUS, status)) bad('Statut inconnu.');
    if (amount !== undefined && amount !== null && !(Number.isFinite(amount) && amount >= 0 && amount < 1e9)) bad('Montant invalide.');
    // Reopening a request starts the response time again.
    await (remove === true ? removeQuote(id) : setQuote(id, { ...(status && { status }), ...(status === 'nouvelle' && { answered: null }), ...(amount !== undefined && { amount }) }));
  }
  return { quotes: await quotes() };
}, { admin: true });
