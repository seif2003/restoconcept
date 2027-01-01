// Where the data lives: Supabase when SUPABASE_URL is set, otherwise a JSON file (tests, work offline).
import fs from 'node:fs';
import path from 'node:path';

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
const FILE = path.join(/* turbopackIgnore: true */ process.env.DATA_DIR || path.join(process.cwd(), 'data'), 'store.json');

async function call(url, method = 'GET', data, type = 'application/json') {
  const r = await fetch(SUPABASE_URL + url, {
    method, cache: 'no-store', signal: AbortSignal.timeout(15000),
    headers: { apikey: SUPABASE_SECRET_KEY, 'content-type': type },
    body: data === undefined || Buffer.isBuffer(data) ? data : JSON.stringify(data),
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`Supabase ${method} ${url.split('?')[0]} ${r.status}: ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

const byId = (id) => `/rest/v1/quotes?id=eq.${encodeURIComponent(id)}`;
const supabase = {
  load: () => call('/rest/v1/rpc/load_store', 'POST', {}),
  save: (doc) => call('/rest/v1/rpc/save_store', 'POST', { doc }),
  // shortcut: the back office shows the latest 1000 requests, add paging when there are more
  quotes: () => call('/rest/v1/quotes?select=*&order=date.desc&limit=1000'),
  addQuote: (quote) => call('/rest/v1/quotes', 'POST', quote),
  async setQuote(id, patch) {
    await call(byId(id), 'PATCH', patch);
    if (patch.status && patch.status !== 'nouvelle') await call(`${byId(id)}&answered=is.null`, 'PATCH', { answered: new Date().toISOString() });
  },
  removeDemo: () => call('/rest/v1/quotes?demo=is.true', 'DELETE'),
  removeQuote: (id) => call(byId(id), 'DELETE'),
  hit: (k, max_hits, secs) => call('/rest/v1/rpc/hit', 'POST', { k, max_hits, secs }),
  async upload(name, type, data) {
    await call(`/storage/v1/object/uploads/${name}`, 'POST', data, type);
    return `${SUPABASE_URL}/storage/v1/object/public/uploads/${name}`;
  },
};

const read = () => JSON.parse(fs.readFileSync(FILE, 'utf8'));
const write = (store) => { fs.writeFileSync(FILE + '.tmp', JSON.stringify(store, null, 2)); fs.renameSync(FILE + '.tmp', FILE); };
const hits = new Map();
const file = {
  async load() { const { quotes, ...doc } = read(); return doc; },
  async save(doc) { write({ ...doc, quotes: read().quotes }); },
  async quotes() { return read().quotes; },
  async addQuote(quote) { const s = read(); write({ ...s, quotes: [quote, ...s.quotes] }); },
  async setQuote(id, patch) { const s = read(); write({ ...s, quotes: s.quotes.map((q) => (q.id === id ? { ...q, answered: patch.status && patch.status !== 'nouvelle' ? q.answered || new Date().toISOString() : q.answered, ...patch } : q)) }); },
  async removeDemo() { const s = read(); write({ ...s, quotes: s.quotes.filter((q) => !q.demo) }); },
  async removeQuote(id) { const s = read(); write({ ...s, quotes: s.quotes.filter((q) => q.id !== id) }); },
  async hit(key, max, seconds) {
    const h = hits.get(key);
    if (!h || h.until < Date.now()) { hits.set(key, { n: 1, until: Date.now() + seconds * 1000 }); return max >= 1; }
    return ++h.n <= max;
  },
  async upload() { throw new Error('Les images demandent Supabase : ajoutez SUPABASE_URL.'); },
};

export const { load, save, quotes, addQuote, setQuote, removeQuote, removeDemo, hit, upload } = SUPABASE_URL ? supabase : file;
