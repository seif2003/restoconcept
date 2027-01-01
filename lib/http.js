import { isAdmin } from './auth.js';

export class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }

export async function body(req, max = 1e6) {
  const chunks = [];
  let size = 0;
  for await (const c of req.body ?? []) {
    if ((size += c.length) > max) throw new HttpError(413, 'Fichier ou message trop volumineux.');
    chunks.push(c);
  }
  return Buffer.concat(chunks);
}

export async function json(req) {
  let value;
  try { value = JSON.parse(await body(req)); } catch (e) { if (e.status) throw e; }
  if (!value || typeof value !== 'object') throw new HttpError(400, 'JSON invalide.');
  return value;
}

// Wraps an API handler: errors become JSON, and admin routes refuse anyone not logged in.
export const route = (handler, { admin = false } = {}) => async (req) => {
  const reply = (data, status) => Response.json(data, { status, headers: { 'cache-control': 'no-store' } });
  try {
    if (admin && !(await isAdmin())) throw new HttpError(401, 'Connectez-vous.');
    return reply(await handler(req), 200);
  } catch (e) {
    if (!e.status) console.error(e);
    return reply({ error: e.status ? e.message : 'Erreur du serveur.' }, e.status || 500);
  }
};
