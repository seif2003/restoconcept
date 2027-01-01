// Where the data lives: Supabase when SUPABASE_URL is set, otherwise a JSON file (tests, work offline).
import fs from 'node:fs';
import path from 'node:path';

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
const FILE = path.join(/* turbopackIgnore: true */ process.env.DATA_DIR || path.join(process.cwd(), 'data'), 'store.json');

async function call(url, method = 'GET', data, type = 'application/json', prefer) {
  const r = await fetch(SUPABASE_URL + url, {
    method, cache: 'no-store', signal: AbortSignal.timeout(15000),
    headers: { apikey: SUPABASE_SECRET_KEY, 'content-type': type, ...(prefer && { prefer }) },
    body: data === undefined || Buffer.isBuffer(data) ? data : JSON.stringify(data),
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`Supabase ${method} ${url.split('?')[0]} ${r.status}: ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}
const rpc = (name, data = {}) => call(`/rest/v1/rpc/${name}`, 'POST', data);
const row = (table, key, value) => `/rest/v1/${table}?${key}=eq.${encodeURIComponent(value)}`;
const byId = (id) => row('quotes', 'id', id);
const upsert = (table, data) => call(`/rest/v1/${table}`, 'POST', data, undefined, 'resolution=merge-duplicates');
const one = async (table, key, value) => (await call(`${row(table, key, value)}&limit=1`))[0] ?? null;

const supabase = {
  load: () => rpc('load_site'),
  save: (doc) => rpc('save_site', { doc }),
  sections: () => rpc('all_sections'),
  section: (id) => one('sections', 'id', id),
  saveSection: (s) => upsert('sections', s),
  removeSection: (id) => call(row('sections', 'id', id), 'DELETE'),
  orderSections: (ids) => rpc('order_sections', { ids }),
  find: (f) => rpc('find_products', { f }),
  product: (value, key = 'id') => one('products', key, value),
  saveProduct: (p) => upsert('products', p),
  removeProduct: (id) => call(row('products', 'id', id), 'DELETE'),
  counts: () => rpc('catalogue_counts'),
  paths: () => rpc('all_paths'),
  // shortcut: the back office shows the latest 1000 requests, add paging when there are more
  quotes: () => call('/rest/v1/quotes?select=*&order=date.desc&limit=1000'),
  addQuote: (quote) => call('/rest/v1/quotes', 'POST', quote),
  async setQuote(id, patch) {
    await call(byId(id), 'PATCH', patch);
    if (patch.status && patch.status !== 'nouvelle') await call(`${byId(id)}&answered=is.null`, 'PATCH', { answered: new Date().toISOString() });
  },
  removeDemo: () => call('/rest/v1/quotes?demo=is.true', 'DELETE'),
  removeQuote: (id) => call(byId(id), 'DELETE'),
  hit: (k, max_hits, secs) => rpc('hit', { k, max_hits, secs }),
  async upload(name, type, data) {
    await call(`/storage/v1/object/uploads/${name}`, 'POST', data, type);
    return `${SUPABASE_URL}/storage/v1/object/public/uploads/${name}`;
  },
};

// The same answers from a file, for a small catalogue.
const read = () => JSON.parse(fs.readFileSync(FILE, 'utf8'));
const write = (store) => { fs.writeFileSync(FILE + '.tmp', JSON.stringify(store)); fs.renameSync(FILE + '.tmp', FILE); };
const change = (key, fn) => { const s = read(); write({ ...s, [key]: fn(s[key]) }); };
const put = (list, x) => (list.some((o) => o.id === x.id) ? list.map((o) => (o.id === x.id ? { ...o, ...x } : o)) : [...list, x]);
const tally = (values) => [...values.reduce((m, v) => m.set(v, (m.get(v) || 0) + 1), new Map())].sort((a, b) => (a[0] < b[0] ? -1 : 1));
const last = (p) => p.price ?? Infinity;
const ORDER = { cher: (a, b) => (b.price ?? -1) - (a.price ?? -1), nom: (a, b) => a.name.localeCompare(b.name), promo: (a, b) => (a.price / a.public_price || 1) - (b.price / b.public_price || 1) };
const hits = new Map();
const file = {
  async load() { const { quotes, sections, products, ...doc } = read(); return doc; },
  async save(doc) { const { quotes, sections, products } = read(); write({ ...doc, quotes, sections, products }); },
  async sections() { const s = read(); return s.sections.map(({ text, title, ...x }) => ({ ...x, hasText: !!text, n: s.products.filter((p) => p.cats.includes(x.id)).length })); },
  async section(id) { return read().sections.find((s) => s.id === id) ?? null; },
  async saveSection(x) { change('sections', (l) => put(l, x)); },
  async removeSection(id) { change('sections', (l) => l.filter((s) => s.id !== id)); },
  async orderSections(ids) { change('sections', (l) => [...l].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))); },
  async find({ cat, ids, words = [], brand, attrs = {}, max, missing, sort, page = 1, size = 24, facets }) {
    const base = read().products.filter((p) => (!cat || p.cats.includes(cat)) && (!ids || ids.includes(p.id)) && words.every((w) => p.search.includes(w)) && (max == null || (p.price != null && p.price <= max)) && (!missing || { photo: !p.image, texte: !p.description, prix: p.price == null }[missing]));
    const list = base.filter((p) => (!brand || p.brand === brand) && Object.entries(attrs).every(([k, v]) => p.attrs[k] === v)).sort(ORDER[sort] || ((a, b) => (last(a) === last(b) ? 0 : last(a) - last(b))));
    const keys = [...new Set(list.flatMap((p) => Object.keys(p.attrs)))];
    return {
      total: list.length, items: list.slice((page - 1) * size, page * size).map(({ id, path, name, ref, brand: b, price, public_price, starts, image, category, cats, options }) => ({ id, path, name, ref, brand: b, price, public_price, starts, image, category, dept: cats[0], opts: options.length > 0 })),
      brands: facets ? tally(base.map((p) => p.brand).filter(Boolean)) : [], attrs: facets ? keys.map((name) => ({ name, values: tally(list.map((p) => p.attrs[name]).filter(Boolean)) })).filter((a) => a.values.length > 1) : [],
    };
  },
  async product(value, key = 'id') { return read().products.find((p) => p[key] === value) ?? null; },
  async saveProduct(p) { change('products', (l) => put(l, p)); },
  async removeProduct(id) { change('products', (l) => l.filter((p) => p.id !== id)); },
  async counts() { const l = read().products; return { products: l.length, noPhoto: l.filter((p) => !p.image).length, noText: l.filter((p) => !p.description).length, noPrice: l.filter((p) => p.price == null).length }; },
  async paths() { return read().products.map((p) => p.path || `/produit/${p.id}`); },
  async quotes() { return read().quotes; },
  async addQuote(quote) { change('quotes', (l) => [quote, ...l]); },
  async setQuote(id, patch) { change('quotes', (l) => l.map((q) => (q.id === id ? { ...q, answered: patch.status && patch.status !== 'nouvelle' ? q.answered || new Date().toISOString() : q.answered, ...patch } : q))); },
  async removeDemo() { change('quotes', (l) => l.filter((q) => !q.demo)); },
  async removeQuote(id) { change('quotes', (l) => l.filter((q) => q.id !== id)); },
  async hit(key, max, seconds) {
    const h = hits.get(key);
    if (!h || h.until < Date.now()) { hits.set(key, { n: 1, until: Date.now() + seconds * 1000 }); return max >= 1; }
    return ++h.n <= max;
  },
  async upload() { throw new Error('Les images demandent Supabase : ajoutez SUPABASE_URL.'); },
};

export const { load, save, sections, section, saveSection, removeSection, orderSections, find, product, saveProduct, removeProduct, counts, paths, quotes, addQuote, setQuote, removeQuote, removeDemo, hit, upload } = SUPABASE_URL ? supabase : file;
