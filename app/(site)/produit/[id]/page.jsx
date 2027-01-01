import { notFound } from 'next/navigation';
import { ProductView } from '@/components/Shop';
import { Crumbs, JsonLd } from '@/components/ui';
import { breadcrumb, meta, productCrumbs, productData, productMeta } from '@/lib/seo';
import { getStore } from '@/lib/store';

export const generateStaticParams = async () => (await getStore()).products.slice(0, 200).map((p) => ({ id: p.id }));

async function find({ params }) {
  const { id } = await params;
  const store = await getStore();
  const product = store.products.find((p) => p.id === id) || notFound();
  return { ...store, product, category: store.categories.find((c) => c.id === product.category) };
}

export async function generateMetadata(props) { const { site, product } = await find(props); return meta(site, productMeta(product)); }

export default async function Product(props) {
  const { site, product, category } = await find(props);
  const crumbs = productCrumbs(product, category);
  return <>
    <JsonLd data={[...productData(site, product, category), breadcrumb(crumbs)]} />
    <Crumbs items={crumbs} />
    <section className="wrap product-page"><ProductView key={product.id} product={product} full /></section>
  </>;
}
