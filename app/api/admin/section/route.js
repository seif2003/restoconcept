import { bad, cleanSection, list, str } from '@/lib/clean';
import { orderSections, removeSection, saveSection, section, sections } from '@/lib/db';
import { HttpError, json, route } from '@/lib/http';
import { refresh } from '@/lib/store';

const asked = (req) => str(new URL(req.url).searchParams.get('id'));
const done = async () => { refresh(); return { tree: await sections() }; };

export const GET = route(async (req) => (await section(asked(req))) || Promise.reject(new HttpError(404, 'Catégorie introuvable.')), { admin: true });

// shortcut: a renamed section reaches the product search when each product is next saved; recompute « search » in SQL if that matters
export const PUT = route(async (req) => {
  const s = cleanSection(await json(req));
  const tree = await sections();
  if (tree.some((x) => x.path === s.path && x.id !== s.id)) bad('Une autre catégorie a déjà cette adresse de page.');
  const before = tree.find((x) => x.id === s.id);
  const parent = before ? before.parent : s.parent; // moving a section is not offered
  if (!before && parent && !tree.some((x) => x.id === parent)) bad('Catégorie parente introuvable.');
  await saveSection({ ...s, parent, ...(!before && { position: tree.filter((x) => x.parent === parent).length + 1 }) });
  return done();
}, { admin: true });

export const POST = route(async (req) => { await orderSections(list((await json(req)).order).map((x) => str(x, 40))); return done(); }, { admin: true });

export const DELETE = route(async (req) => {
  const s = (await sections()).find((x) => x.id === asked(req)) || bad('Catégorie introuvable.');
  if (s.n) bad('Cette catégorie contient des produits. Déplacez-les avant de la supprimer.');
  if ((await sections()).some((x) => x.parent === s.id)) bad('Cette catégorie contient des sous-catégories. Supprimez-les d’abord.');
  await removeSection(s.id);
  return done();
}, { admin: true });
