import { revalidateTag, unstable_cache } from 'next/cache';
import { readBot } from './bot.js';
import * as db from './db.js';

// Pages are built from these copies. Saving in the back office drops them, on every server at once.
const cached = (fn, name) => unstable_cache(fn, [name], { tags: ['store'], revalidate: 3600 });
export const refresh = () => revalidateTag('store', { expire: 0 });

export const getTree = cached(() => db.sections(), 'tree');
export const getSection = cached((id) => db.section(id), 'section');
export const getProduct = cached((value, key) => db.product(value, key), 'product');
export const findProducts = cached((f) => db.find(f), 'find');

const CHILD = ({ id, name, path, image, n }) => ({ id, name, path, image, n });
// Site content, the departments, and the few products chosen for the home page.
export const getStore = cached(async () => {
  const [doc, tree] = await Promise.all([db.load(), db.sections()]);
  const ids = [...new Set([doc.site.featured, doc.site.spotlight, ...doc.sectors.flatMap((s) => s.products ?? [])].filter(Boolean))];
  const chosen = ids.length ? (await db.find({ ids, size: 100 })).items : [];
  const categories = tree.filter((s) => !s.parent).map((c) => ({ ...CHILD(c), items: c.items }));
  return { ...doc, categories, chosen: Object.fromEntries(chosen.map((p) => [p.id, p])) };
}, 'store');

// A section with its parents (from the department down), its children and its texts.
export function place(tree, section) {
  const byId = new Map(tree.map((s) => [s.id, s]));
  const line = [];
  for (let s = section; s && line.length < 12; s = byId.get(s.parent)) line.unshift(s);
  return { line, children: tree.filter((s) => s.parent === section.id).map(CHILD) };
}

export async function saveStore(doc) { await db.save(doc); refresh(); }

// What the browser may know: never the chatbot's instructions.
export function publicStore({ site, categories, sectors, agencies, chatbot, chosen }) {
  const b = readBot(chatbot);
  return { site, categories, sectors, agencies, chosen, chatbot: { enabled: b.enabled && !!process.env.OPENAI_API_KEY, name: b.name, welcome: b.welcome, suggestions: b.suggestions, showPrices: b.showPrices } };
}
