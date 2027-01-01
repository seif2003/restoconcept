// Figures of the dashboard, computed from the requests. No storage, no dates of its own: easy to test.
const DAY = 864e5;
export const STATUS = { nouvelle: 'À traiter', devis: 'Devis envoyé', gagnee: 'Gagnée', perdue: 'Perdue' };
export const PERIODS = { 30: { name: '30 jours', bars: 30 }, 91: { name: '3 mois', bars: 13 }, 365: { name: '12 mois', bars: 12 } };
export const LATE = 48; // hours before an unanswered request is called late
export const CHASE = 14; // days before a quote without an answer should be chased

export const isNews = (q) => !q.items.length && q.message === 'Inscription à la newsletter';
export const isLate = (q, now = Date.now()) => q.status === 'nouvelle' && !isNews(q) && now - new Date(q.date) > LATE * 36e5;
export const toChase = (q, now = Date.now()) => q.status === 'devis' && now - new Date(q.answered || q.date) > CHASE * DAY;

const sum = (list) => list.reduce((n, q) => n + (Number(q.amount) || 0), 0);
const median = (l) => { if (!l.length) return null; const s = [...l].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

export function figures(list) {
  const won = list.filter((q) => q.status === 'gagnee');
  const decided = won.length + list.filter((q) => q.status === 'perdue').length;
  return { count: list.length, decided, rate: decided ? won.length / decided : null, sales: sum(won), hours: median(list.filter((q) => q.answered).map((q) => (new Date(q.answered) - new Date(q.date)) / 36e5)) };
}

export function stats(all, { products, categories, agencies }, days, now = Date.now()) {
  const quotes = all.filter((q) => !isNews(q)).map((q) => ({ ...q, age: (now - new Date(q.date)) / DAY }));
  const list = quotes.filter((q) => q.age < days);
  const before = quotes.filter((q) => q.age >= days && q.age < 2 * days);
  const { bars } = PERIODS[days];
  const size = days / bars;
  const series = Array.from({ length: bars }, (_, i) => ({ from: now - (bars - i) * size * DAY, to: now - (bars - i - 1) * size * DAY, count: 0 }));
  for (const q of list) series[bars - 1 - Math.min(bars - 1, Math.max(0, Math.floor(q.age / size)))].count++;

  const byId = Object.fromEntries(products.map((p) => [p.id, p]));
  const byName = Object.fromEntries(products.map((p) => [p.name, p]));
  const find = (i) => byId[i.id] || byName[i.name];
  // Requests naming each thing: one request asking for three ovens counts once.
  const rank = (from, keys) => { const n = new Map(); for (const q of from) for (const k of new Set(q.items.flatMap(keys))) n.set(k, (n.get(k) || 0) + 1); return [...n].map(([k, count]) => ({ k, count })).sort((a, b) => b.count - a.count); };
  const topProducts = rank(list, (i) => find(i)?.id || []).map(({ k, count }) => ({ product: byId[k], count, qty: list.reduce((n, q) => n + q.items.filter((i) => find(i)?.id === k).reduce((m, i) => m + i.qty, 0), 0) }));
  const category = (i) => find(i)?.category || [];
  const earlier = new Map(rank(before, category).map(({ k, count }) => [k, count]));
  const topCategories = rank(list, category).map(({ k, count }) => ({ category: categories.find((c) => c.id === k), count, before: earlier.get(k) || 0 })).filter((c) => c.category);
  const names = [...new Set([...agencies.map((a) => a.name), ...list.map((q) => q.agency)])];
  const perAgency = names.map((name) => ({ name: name || 'Sans agence', ...figures(list.filter((q) => q.agency === name)) })).filter((a) => a.count).sort((a, b) => b.count - a.count);
  const late = quotes.filter((q) => isLate(q, now));
  const chase = quotes.filter((q) => toChase(q, now));
  const now_ = figures(list);
  return {
    now: now_, before: before.length ? figures(before) : null, series, topProducts, topCategories, perAgency,
    pipeline: Object.keys(STATUS).map((status) => { const l = list.filter((q) => q.status === status); return { status, count: l.length, amount: sum(l) }; }),
    late: late.length, chase: { count: chase.length, amount: sum(chase) },
    noPhoto: topProducts.find((p) => !p.product.image), rising: topCategories.filter((c) => c.before >= 5 && c.count >= c.before * 1.25).sort((a, b) => b.count / b.before - a.count / a.before)[0],
    // Fewer than eight decided requests say nothing reliable about an agency.
    weak: now_.rate !== null && perAgency.filter((a) => a.decided >= 8 && a.rate < now_.rate - 0.1).sort((a, b) => a.rate - b.rate)[0],
  };
}
