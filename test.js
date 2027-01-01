// Builds the site on a copy of the seed data, starts it and checks it from outside.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { invent } from './demo.js';
import { stats } from './lib/stats.js';

const PORT = 4173;
const base = `http://127.0.0.1:${PORT}`;
const DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'restoconcept-'));
const seed = JSON.parse(fs.readFileSync('seed.json', 'utf8'));
// SUPABASE_URL is emptied on purpose: never the real database. Same for the OpenAI key: no paid call.
const env = { ...process.env, DATA_DIR, NEXT_DIST: '.next-test', ADMIN_PASSWORD: 'test-password', SUPABASE_URL: '', OPENAI_API_KEY: '' };
const next = ['node_modules/next/dist/bin/next'];
let server;

before(async () => {
  fs.writeFileSync(path.join(DATA_DIR, 'store.json'), JSON.stringify({ ...seed, quotes: [] }));
  execFileSync(process.execPath, [...next, 'build'], { env, stdio: ['ignore', 'ignore', 'inherit'] });
  server = spawn(process.execPath, [...next, 'start', '-p', PORT], { env, stdio: ['ignore', 'ignore', 'inherit'] });
  for (let i = 0; i < 100; i++) { if (await fetch(base).then(() => true, () => false)) return; await new Promise((ok) => setTimeout(ok, 200)); }
  throw new Error('The site did not start.');
});
after(() => { server?.kill(); fs.rmSync(DATA_DIR, { recursive: true }); });

const call = (method, url, data, cookie = '') => fetch(base + url, { method, headers: { cookie }, body: data && JSON.stringify(data) });
const get = (url) => fetch(base + url, { redirect: 'manual' });

const { sections, products } = seed;
const dakar = products.find((p) => p.cats.includes('maritime') && p.options.some((g) => g.required));

test('search engines get full pages, old addresses and no test domain', async () => {
  const freight = sections.find((c) => c.id === 'maritime');
  const html = await (await get(freight.path)).text();
  assert.match(html, /<link rel="canonical" href="https:\/\/www\.restoconcept\.com\/frais-de-port-maritime\/c2775\.aspx"/);
  for (const p of products.filter((p) => p.cats.includes('maritime'))) assert.ok(html.includes(`href="${p.path}"`), p.id);
  for (const s of sections.filter((s) => s.parent === 'maritime')) assert.ok(html.includes(`href="${s.path}"`), s.id);
  assert.equal((await get(freight.path)).headers.get('x-robots-tag'), 'noindex');
  for (const [old, now] of [['/ancien-nom/c2775.aspx', freight.path], [`/ancien-nom/${dakar.id}.aspx`, dakar.path], [`/produit/${dakar.id}`, dakar.path]]) {
    const r = await get(old);
    assert.equal(r.status, 308, old);
    assert.equal(r.headers.get('location'), now);
  }
  for (const url of ['/nowhere', '/produit/nope', '/a/b/c', '/x/p999999.aspx', '/frais-de-port-maritime/c2775-page9.aspx']) assert.equal((await get(url)).status, 404, url);
  const urls = [...(await (await get('/sitemap.xml')).text()).matchAll(/<loc>https:\/\/www\.restoconcept\.com([^<]*)/g)].map((m) => m[1]);
  assert.equal(new Set(urls).size, 1 + sections.length + products.length + seed.brands.filter((b) => b.path).length + 2);
  for (const u of urls) {
    const r = await get(u);
    const page = await r.text();
    assert.equal(r.status, 200, u);
    assert.equal(page.match(/<h1/g)?.length, 1, u);
    for (const m of page.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) JSON.parse(m[1]);
  }
});

test('home page has its advice text and describes every picture', async () => {
  const html = await (await get('/')).text();
  for (const a of seed.advice) for (const s of [a.title, a.text]) assert.ok(html.replaceAll('\u00a0', ' ').includes(s), s);
  assert.doesNotMatch(html, /<img[^>]* alt=""/);
});

test('catalogue search, filters and order', async () => {
  const ask = async (q) => (await get(`/api/products?${new URLSearchParams(q)}`)).json();
  assert.deepEqual((await ask({ q: dakar.ref })).items[0].id, dakar.id);
  const all = await ask({ tri: 'cher' });
  assert.equal(all.total, products.length);
  const prices = all.items.map((p) => p.price ?? -1);
  assert.deepEqual(prices, [...prices].sort((a, b) => b - a));
  const [brand, n] = all.brands[0];
  assert.equal((await ask({ marque: brand })).total, n);
  assert.equal((await ask({ q: 'zzzzz' })).total, 0);
  assert.equal((await get('/api/products?f={{&page=-3&cat=%27')).status, 200);
});

test('admin, quotes and private data', async () => {
  for (const [method, url] of [['GET', 'store'], ['PUT', 'store'], ['POST', 'quote'], ['POST', 'upload'], ['POST', 'chat'], ['POST', 'logout'], ['GET', 'product'], ['PUT', 'product'], ['DELETE', 'product'], ['GET', 'section'], ['PUT', 'section'], ['POST', 'section'], ['DELETE', 'section']]) assert.equal((await call(method, `/api/admin/${url}`, method === 'GET' ? null : {})).status, 401, url);
  assert.equal((await call('GET', '/api/admin/store', null, `sid=${Date.now() + 1e6}.forged`)).status, 401);
  assert.equal((await call('POST', '/api/login', { password: 'wrong' })).status, 401);
  const cookie = (await call('POST', '/api/login', { password: 'test-password' })).headers.get('set-cookie').split(';')[0];
  const admin = async () => { const { doc, quotes } = await (await call('GET', '/api/admin/store', null, cookie)).json(); return { ...doc, quotes }; };
  const put = async (s) => (await call('PUT', '/api/admin/store', s, cookie)).status;

  assert.equal((await call('POST', '/api/quotes', { name: 'A', items: [], message: 'x' })).status, 400);
  assert.equal((await call('POST', '/api/quotes', { name: 'Client Secret', phone: '1', agency: 'Tunisie', items: [{ id: dakar.id, qty: -4, options: [{ g: 0, i: 0, name: dakar.options[0].items[0].name, price: 0 }] }, { id: 'nope', qty: 1 }] })).status, 200);
  assert.equal((await call('POST', '/api/quotes', { name: 'B', phone: '1', items: [{ id: dakar.id, qty: 1, options: [{ g: 0, i: 0, name: 'Autre chose' }] }] })).status, 400);
  const s = await admin();
  assert.equal(s.quotes[0].agency, 'Tunisie');
  assert.deepEqual(s.quotes[0].items.map((i) => [i.qty, i.dept, i.price]), [[1, 'maritime', dakar.price + dakar.options[0].items[0].price]], 'the price comes from the catalogue');

  // Assistant settings saved by the former version become lists, and its stock instructions are dropped.
  assert.equal(s.chatbot.suggestions.length, 3);
  assert.equal(s.chatbot.instructions, '');

  s.site.brand = '</script><script>alert(1)</script>';
  s.chatbot.instructions = 'Marge secrète 30 %';
  s.chatbot.faq = [{ q: 'Livraison ?', a: 'Réponse interne' }, { q: '', a: '' }];
  assert.equal(await put({ ...s, quotes: [] }), 200);
  const html = await (await call('GET', '/')).text();
  assert.ok(html.includes('alert(1)'), 'a save shows at once');
  for (const secret of ['<script>alert', 'Client Secret', 'Marge secrète', 'Réponse interne']) assert.ok(!html.includes(secret), secret);
  const again = await admin();
  assert.equal(again.quotes.length, 1);
  assert.equal(again.chatbot.faq.length, 1);

  const { id } = s.quotes[0];
  const follow = async (data) => (await (await call('POST', '/api/admin/quote', { id, ...data }, cookie)).json()).quotes[0];
  const sent = await follow({ status: 'devis', amount: 1200 });
  assert.equal(sent.amount, 1200);
  assert.ok(sent.answered);
  assert.equal((await follow({ status: 'gagnee' })).answered, sent.answered, 'the first answer counts');
  assert.equal((await follow({ status: 'nouvelle' })).answered, null);
  for (const wrong of [{ status: 'constructor' }, { amount: -1 }, { amount: 'x' }]) assert.equal((await call('POST', '/api/admin/quote', { id, ...wrong }, cookie)).status, 400);
  assert.equal((await (await call('POST', '/api/admin/quote', { demo: 'remove' }, cookie)).json()).quotes.length, 1, 'real requests stay');
  assert.equal((await call('POST', '/api/admin/quote', { id: 'x', remove: true }, cookie)).status, 400);

  for (const b of s.brands.filter((b) => b.image)) assert.ok(fs.existsSync(`public${b.image}`), b.name);
  const broken = { colour: (x) => { x.site.mainColor = 'red;}'; }, link: (x) => { x.pages[0].url = 'javascript:alert(1)'; }, position: (x) => { x.agencies[0].lat = 'north'; }, image: (x) => { x.brands[0].image = 'javascript:alert(1)'; }, tone: (x) => { x.chatbot.tone = 'constructor'; }, limit: (x) => { x.chatbot.dailyLimit = null; } };
  for (const [name, spoil] of Object.entries(broken)) { const copy = structuredClone(s); spoil(copy); assert.equal(await put(copy), 400, name); }

  // Products and sections are saved one by one, and show at once.
  const page = async (url) => (await get(url)).text();
  await page(dakar.path);
  const full = await (await call('GET', `/api/admin/product?id=${dakar.id}`, null, cookie)).json();
  const saved = await (await call('PUT', '/api/admin/product', { ...full, name: 'Port de Dakar', path: '/pirate', cats: [] }, cookie)).json();
  assert.deepEqual([saved.path, saved.cats[0]], [dakar.path, 'maritime'], 'address and sections are kept');
  assert.match(await page(dakar.path), /Port de Dakar/);
  for (const wrong of [{ category: 'missing' }, { price: -1 }, { name: '' }, { image: 'javascript:alert(1)' }, { docs: [{ name: 'x', url: 'http://x' }] }]) assert.equal((await call('PUT', '/api/admin/product', { ...full, ...wrong }, cookie)).status, 400, JSON.stringify(wrong));
  assert.equal((await call('PUT', '/api/admin/product', { ...full, id: 'nouveau', name: 'Nouveau four', options: [] }, cookie)).status, 200);
  assert.match(await page('/produit/nouveau'), /Nouveau four/);
  assert.equal((await call('DELETE', '/api/admin/product?id=nouveau', null, cookie)).status, 200);
  assert.equal((await get('/produit/nouveau')).status, 404);
  const section = { id: 'neuf', parent: 'maritime', name: 'Europe', path: '/rayon/europe' };
  assert.equal((await call('PUT', '/api/admin/section', section, cookie)).status, 200);
  assert.match(await page('/rayon/europe'), /Europe/);
  assert.equal((await call('PUT', '/api/admin/section', { ...section, id: 'autre' }, cookie)).status, 400, 'an address belongs to one section');
  assert.equal((await call('DELETE', '/api/admin/section?id=maritime', null, cookie)).status, 400, 'a section in use stays');
  assert.equal((await call('DELETE', '/api/admin/section?id=neuf', null, cookie)).status, 200);
});

test('dashboard figures', () => {
  const now = Date.parse('2027-01-01T12:00:00Z');
  const ago = (days, hours = 0) => new Date(now - days * 864e5 + hours * 36e5).toISOString();
  const [a, b] = seed.products.map((p) => ({ id: p.id, name: p.name, dept: p.cats[0] }));
  const site = { categories: sections.filter((c) => !c.parent), agencies: seed.agencies };
  const q = (o) => ({ items: [], message: '', agency: 'France', status: 'nouvelle', amount: null, answered: null, ...o });
  const s = stats([
    q({ date: ago(1) }), q({ date: ago(3), items: [{ ...a, qty: 2 }, { ...a, qty: 1 }] }),
    q({ date: ago(5), status: 'gagnee', amount: 1000, answered: ago(5, 10) }), q({ date: ago(6), status: 'perdue', amount: 9000, answered: ago(6, 20), items: [{ ...b, qty: 1 }] }),
    q({ date: ago(29.99), status: 'devis', amount: 500, answered: ago(20) }),
    q({ date: ago(40), status: 'gagnee', amount: 500, answered: ago(40, 5) }),
    q({ date: ago(2), message: 'Inscription à la newsletter' }),
  ], site, 30, now);
  assert.deepEqual([s.now.count, s.now.sales, s.now.rate, s.late, s.chase.count, s.chase.amount], [5, 1000, 0.5, 1, 1, 500]);
  assert.equal(s.now.hours, 20);
  assert.equal(s.before.count, 1);
  assert.equal(s.series.reduce((n, x) => n + x.count, 0), 5);
  assert.equal(s.series[0].count, 1);
  assert.deepEqual(s.topProducts.find((p) => p.id === a.id), { id: a.id, name: a.name, count: 1, qty: 3 });
  assert.equal(s.topCategories[0].category.id, 'maritime');
  assert.equal(stats([], site, 91, now).now.rate, null);

  const demo = invent({ products: products.map((p) => ({ ...p, dept: p.cats[0] })), agencies: seed.agencies }, now);
  assert.ok(demo.every((d) => d.demo && d.email.endsWith('@example.com') && d.phone.startsWith('+33 6 39 98') && new Date(d.date) <= now && (!d.answered || new Date(d.answered) <= now)));
});
