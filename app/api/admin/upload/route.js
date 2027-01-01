import crypto from 'node:crypto';
import { bad } from '@/lib/clean';
import { upload } from '@/lib/db';
import { body, route } from '@/lib/http';

const IMAGES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export const POST = route(async (req) => {
  const type = req.headers.get('content-type');
  const ext = IMAGES[type] || bad('Formats acceptés : JPG, PNG ou WebP.');
  return { url: await upload(`${crypto.randomUUID()}.${ext}`, type, await body(req, 4e6)) };
}, { admin: true });
