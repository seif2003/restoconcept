import { bad, cleanProduct, str } from '@/lib/clean';
import { find, product, removeProduct, saveProduct, sections } from '@/lib/db';
import { HttpError, json, route } from '@/lib/http';
import { plain, words } from '@/lib/shop';
import { place, refresh } from '@/lib/store';

const params = (req) => Object.fromEntries(new URL(req.url).searchParams);

// One product (?id=), some by their ids (?ids=a,b) or a page of the list.
export const GET = route(async (req) => {
  const { id, ids, q, cat, missing, page } = params(req);
  if (id) return (await product(str(id))) || Promise.reject(new HttpError(404, 'Produit introuvable.'));
  if (ids) return find({ ids: ids.split(',').slice(0, 100), size: 100 });
  const w = words(str(q, 80));
  return find({ ...(w.length && { words: w }), ...(cat && { cat }), ...(['photo', 'texte', 'prix'].includes(missing) && { missing }), sort: w.length ? 'mots' : 'nom', page: Math.max(1, Math.trunc(Number(page)) || 1), size: 40 });
}, { admin: true });

export const PUT = route(async (req) => {
  const p = cleanProduct(await json(req));
  const [tree, before] = await Promise.all([sections(), product(p.id)]);
  const line = (cat) => { const s = tree.find((x) => x.id === cat); return s ? place(tree, s).line : []; };
  const main = line(p.category);
  if (!main.length) bad('Choisissez une catégorie.');
  // A product can sit in several sections: the other ones stay, with their own parents.
  const old = new Set(line(before?.category).map((s) => s.id));
  const others = (before?.cats ?? []).filter((c) => !old.has(c)).flatMap(line);
  const all = [...new Map([...main, ...others].map((s) => [s.id, s])).values()];
  await saveProduct({ ...p, path: before?.path ?? '', cats: all.map((s) => s.id), search: plain([p.name, p.ref, p.brand, ...all.map((s) => s.name)].join(' ')) });
  refresh();
  return product(p.id);
}, { admin: true });

export const DELETE = route(async (req) => { await removeProduct(str(params(req).id)); refresh(); return { ok: true }; }, { admin: true });
