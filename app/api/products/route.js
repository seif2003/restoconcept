import { find } from '@/lib/db';
import { readQuery } from '@/lib/query';

export async function GET(req) {
  try {
    return Response.json(await find(readQuery(Object.fromEntries(new URL(req.url).searchParams))), { headers: { 'cache-control': 'public, s-maxage=300' } });
  } catch (e) { console.error(e); return Response.json({ error: 'Erreur du serveur.' }, { status: 500 }); }
}
