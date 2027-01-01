import { cleanStore } from '@/lib/clean';
import { load, quotes } from '@/lib/db';
import { readBot } from '@/lib/bot';
import { json, route } from '@/lib/http';
import { saveStore } from '@/lib/store';

const withBot = (store) => ({ ...store, chatbot: readBot(store.chatbot) });

export const GET = route(async () => ({ ...withBot(await load()), quotes: await quotes(), hasKey: !!process.env.OPENAI_API_KEY }), { admin: true });
// shortcut: last save wins, add a version check when several people edit at once
export const PUT = route(async (req) => { await saveStore(cleanStore(await json(req))); return { ok: true }; }, { admin: true });
