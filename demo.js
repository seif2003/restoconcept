// Fills Supabase with invented requests to show the dashboard: node --env-file=.env demo.js
// Every row has demo = true, and the back office deletes them in one click. Running it again replaces them.
import crypto from 'node:crypto';

const { SUPABASE_URL: url, SUPABASE_SECRET_KEY: apikey } = process.env;
const call = async (path, method, data) => {
  const r = await fetch(`${url}/rest/v1/${path}`, { method, headers: { apikey, 'content-type': 'application/json' }, body: data && JSON.stringify(data) });
  const text = await r.text();
  if (!r.ok) throw new Error(`${r.status} ${text}`);
  return text && JSON.parse(text);
};

export function invent({ products, agencies }, now = Date.now(), total = 320) {
  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const pick = (weights) => { let r = random() * Object.values(weights).reduce((a, b) => a + b); for (const [k, w] of Object.entries(weights)) if ((r -= w) <= 0) return k; return Object.keys(weights)[0]; };
  const trades = { Pizzeria: { pizza: 6, froid: 4, lavage: 2, boulangerie: 1 }, Restaurant: { cuisson: 6, froid: 5, lavage: 3, stock: 1, preparation: 3 }, Boulangerie: { boulangerie: 7, froid: 2 }, Snack: { snack: 6, froid: 3, cuisson: 2 }, Café: { bar: 6, lavage: 3, froid: 1 }, Boucherie: { boucherie: 6, froid: 4 } };
  const places = Object.fromEntries(agencies.map((a, i) => [a.name, Math.max(1, 12 - i * 2)]));
  const habits = Object.fromEntries(agencies.map((a, i) => [a.name, { win: [0.46, 0.41, 0.22, 0.38, 0.5][i % 5], hours: [9, 15, 40, 20, 7][i % 5] }]));
  return Array.from({ length: total }, (_, n) => {
    const age = 729 * random() ** 1.7; // more and more requests as time goes by
    const trade = pick({ Pizzeria: 5, Restaurant: 6, Boulangerie: age < 91 ? 6 : 3, Snack: 4, Café: 3, Boucherie: 2 });
    const agency = pick(places);
    const items = new Map();
    for (let i = 0; i < 1 + Math.floor(random() * 3); i++) { const c = pick(trades[trade]); const own = products.filter((p) => p.dept === c); const p = own[Math.floor(own.length * random() ** 2)]; if (p) items.set(p.id, { id: p.id, name: p.name, ref: p.ref, dept: p.dept, price: p.price, options: [], qty: random() < 0.8 ? 1 : 2 }); }
    const date = now - age * 864e5;
    const wait = habits[agency].hours * (0.3 + 1.9 * random()) * 36e5;
    const open = date + wait > now || (age < 9 && random() < 0.35);
    const status = open ? 'nouvelle' : random() < (age < 20 ? 0.6 : age < 60 ? 0.25 : 0.04) ? 'devis' : random() < habits[agency].win ? 'gagnee' : 'perdue';
    const two = (x) => String(Math.floor(x * 100)).padStart(2, '0');
    return {
      id: crypto.randomUUID(), demo: true, date: new Date(date).toISOString(), status, answered: open ? null : new Date(date + wait).toISOString(),
      amount: open ? null : Math.round(([...items.values()].reduce((n, i) => n + (i.price ?? 1500) * i.qty, 0) || 2500) * (0.88 + 0.12 * random()) / 10) * 10,
      // +33 6 39 98 is a range kept for fiction, and example.com belongs to nobody.
      name: `${trade} Démo ${n + 1}`, phone: `+33 6 39 98 ${two(random())} ${two(random())}`, email: `demo${n + 1}@example.com`, agency, items: [...items.values()],
      message: items.size ? ['', '', 'Ouverture dans deux mois.', 'Remplacement d’un appareil en panne.', 'Pouvez-vous livrer et installer ?'][Math.floor(random() * 5)] : 'Je souhaite un conseil pour équiper ma cuisine.',
    };
  });
}

if (import.meta.main) {
  const find = (cat) => call('rpc/find_products', 'POST', { f: { cat, max: 9000, sort: 'promo', size: 25 } }).then((d) => d.items);
  const depts = (await call('sections?parent=eq.&select=id', 'GET')).map((s) => s.id);
  const rows = invent({ products: (await Promise.all(depts.map(find))).flat(), agencies: (await call('rpc/load_site', 'POST', {})).agencies });
  await call('quotes?demo=is.true', 'DELETE');
  await call('quotes', 'POST', rows);
  console.log(`${rows.length} demandes fictives ajoutées.`);
}
