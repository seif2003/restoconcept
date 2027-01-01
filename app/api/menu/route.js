import { route } from '@/lib/http';
import { getTree } from '@/lib/store';

// The sub-sections of each department, for the big menu.
export const GET = route(async () => {
  const tree = await getTree();
  return Object.fromEntries(tree.filter((s) => !s.parent).map((d) => [d.id, tree.filter((s) => s.parent === d.id).map(({ id, name, path }) => ({ id, name, path }))]));
});
