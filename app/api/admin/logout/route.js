import { closeSession } from '@/lib/auth';
import { route } from '@/lib/http';

export const POST = route(async () => { await closeSession(); return { ok: true }; }, { admin: true });
