import crypto from 'node:crypto';
import * as db from './db.js';
import { HttpError } from './http.js';

// Counts are shared by all server copies. Visitors' addresses are hashed, never stored as they are.
export async function limit(name, max, seconds, req) {
  const ip = req ? req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local' : '';
  const key = crypto.createHmac('sha256', `limit ${process.env.ADMIN_PASSWORD}`).update(`${name} ${ip}`).digest('base64url');
  if (!(await db.hit(key, max, seconds))) throw new HttpError(429, 'Trop de demandes. Réessayez dans quelques minutes.');
}
