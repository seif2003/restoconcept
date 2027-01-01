import crypto from 'node:crypto';
import { cookies } from 'next/headers';

const HOURS = 12;
const hash = (s) => crypto.createHash('sha256').update(String(s)).digest();
// The session is a signed expiry date, so every server copy can check it. Changing the password ends all sessions.
const sign = (expires) => crypto.createHmac('sha256', `session ${process.env.ADMIN_PASSWORD} ${process.env.SUPABASE_SECRET_KEY}`).update(expires).digest('base64url');

export const passwordOk = (password) => !!process.env.ADMIN_PASSWORD && crypto.timingSafeEqual(hash(password), hash(process.env.ADMIN_PASSWORD));

export async function isAdmin() {
  const [expires, signature] = ((await cookies()).get('sid')?.value || '').split('.');
  return !!process.env.ADMIN_PASSWORD && !!signature && Number(expires) > Date.now() && crypto.timingSafeEqual(hash(signature), hash(sign(expires)));
}

export async function openSession() {
  const expires = String(Date.now() + HOURS * 3600e3);
  (await cookies()).set('sid', `${expires}.${sign(expires)}`, { httpOnly: true, sameSite: 'strict', path: '/', maxAge: HOURS * 3600, secure: !!process.env.VERCEL });
}
export const closeSession = async () => { (await cookies()).delete('sid'); };
