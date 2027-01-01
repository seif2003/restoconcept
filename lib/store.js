import { revalidateTag, unstable_cache } from 'next/cache';
import { readBot } from './bot.js';
import * as db from './db.js';

// Pages are built from this copy. Saving in the back office drops it, on every server at once.
// shortcut: the cache holds 2 MB at most, read products page by page once the real catalogue is imported
export const getStore = unstable_cache(() => db.load(), ['store'], { tags: ['store'], revalidate: 3600 });

export async function saveStore(doc) {
  await db.save(doc);
  revalidateTag('store', { expire: 0 });
}

// What the browser may know: never the chatbot's instructions.
export function publicStore({ site, categories, products, sectors, agencies, chatbot }) {
  const b = readBot(chatbot);
  return { site, categories, products, sectors, agencies, chatbot: { enabled: b.enabled && !!process.env.OPENAI_API_KEY, name: b.name, welcome: b.welcome, suggestions: b.suggestions } };
}
