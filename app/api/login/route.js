import { openSession, passwordOk } from '@/lib/auth';
import { HttpError, json, route } from '@/lib/http';
import { limit } from '@/lib/limit';

export const POST = route(async (req) => {
  await limit('login', 10, 900, req);
  if (!passwordOk((await json(req)).password)) throw new HttpError(401, 'Mot de passe incorrect.');
  await openSession();
  return { ok: true };
});
