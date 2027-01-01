import { readBot } from '@/lib/bot';
import { cleanStore } from '@/lib/clean';
import { counts, load, quotes, sections } from '@/lib/db';
import { json, route } from '@/lib/http';
import { saveStore } from '@/lib/store';

export const GET = route(async () => {
  const [doc, asked, tree, totals] = await Promise.all([load(), quotes(), sections(), counts()]);
  return { doc: { ...doc, chatbot: readBot(doc.chatbot) }, quotes: asked, tree, counts: totals, hasKey: !!process.env.OPENAI_API_KEY };
}, { admin: true });
// shortcut: last save wins, add a version check when several people edit at once
export const PUT = route(async (req) => { await saveStore(cleanStore(await json(req))); return { ok: true }; }, { admin: true });
