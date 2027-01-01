import { paths } from '@/lib/db';
import { SITE_URL } from '@/lib/seo';
import { BRANDS, CONTACT, catUrl } from '@/lib/shop';
import { getStore, getTree } from '@/lib/store';

export const revalidate = 86400;

export default async function sitemap() {
  const [{ brands }, tree, products] = await Promise.all([getStore(), getTree(), paths()]);
  return ['/', ...tree.map(catUrl), ...products, ...brands.map((b) => b.path).filter(Boolean), BRANDS, CONTACT].map((p) => ({ url: SITE_URL + p }));
}
