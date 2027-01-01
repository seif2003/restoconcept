import { bad } from '@/lib/clean';
import { quotes, removeQuote, setQuote } from '@/lib/db';
import { json, route } from '@/lib/http';

export const POST = route(async (req) => {
  const { id, done, remove } = await json(req);
  if (!/^[\da-f-]{36}$/.test(id)) bad('Demande introuvable.');
  await (remove === true ? removeQuote(id) : setQuote(id, done === true));
  return { quotes: await quotes() };
}, { admin: true });
