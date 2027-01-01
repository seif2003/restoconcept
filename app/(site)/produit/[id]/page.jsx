import { notFound, permanentRedirect } from 'next/navigation';
import Product from '@/components/Product';
import { meta, productMeta } from '@/lib/seo';
import { productUrl } from '@/lib/shop';
import { getProduct, getStore } from '@/lib/store';

// Products created in the back office. Those of the former site keep their own address.
export const generateStaticParams = () => [];

async function find({ params }) {
  const product = (await getProduct((await params).id, 'id')) || notFound();
  if (product.path) permanentRedirect(productUrl(product));
  return product;
}

export async function generateMetadata(props) { const [{ site }, p] = await Promise.all([getStore(), find(props)]); return meta(site, productMeta(p)); }

export default async function Page(props) { return <Product product={await find(props)} />; }
