import { notFound, permanentRedirect } from 'next/navigation';
import { Catalogue } from '@/components/Home';
import { Crumbs, JsonLd, PageHead } from '@/components/ui';
import { breadcrumb, categoryCrumbs, categoryMeta, itemList, meta } from '@/lib/seo';
import { catUrl } from '@/lib/shop';
import { getStore } from '@/lib/store';
import former from '@/redirects.json';

// Every category address of the former site, by department, so old links and rankings are not lost.
const OLD = new Map(Object.entries(former).flatMap(([cat, ids]) => ids.map((id) => [String(id), cat])));

export const generateStaticParams = async () => (await getStore()).categories.map((c) => ({ slug: catUrl(c).slice(1).split('/') }));

async function find({ params }) {
  const url = `/${(await params).slug.join('/')}`;
  const store = await getStore();
  const category = store.categories.find((c) => catUrl(c) === url);
  const old = !category && store.categories.find((c) => c.id === OLD.get(/\/c(\d+)\.aspx$/i.exec(url)?.[1]));
  if (old) permanentRedirect(catUrl(old));
  if (!category) notFound();
  return { ...store, category };
}

export async function generateMetadata(props) { const { site, category, products } = await find(props); return meta(site, categoryMeta(category, products)); }

export default async function Category(props) {
  const { category: c, products } = await find(props);
  const own = products.filter((p) => p.category === c.id);
  const crumbs = categoryCrumbs(c);
  return <>
    <JsonLd data={[...(own.length ? [itemList(c.name, own)] : []), breadcrumb(crumbs)]} />
    <Crumbs items={crumbs} />
    <PageHead title={c.title || c.name} text={c.text || c.items} />
    <Catalogue key={c.id} category={c} />
  </>;
}
