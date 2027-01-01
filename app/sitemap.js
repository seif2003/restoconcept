import { SITE_URL } from '@/lib/seo';
import { BRANDS, CONTACT, catUrl, productUrl } from '@/lib/shop';
import { getStore } from '@/lib/store';

export default async function sitemap() {
  const { categories, products } = await getStore();
  return ['/', ...categories.map(catUrl), ...products.map(productUrl), BRANDS, CONTACT].map((p) => ({ url: SITE_URL + p }));
}
