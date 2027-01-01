import Brands from '@/components/Brands';
import { Crumbs, JsonLd, PageHead } from '@/components/ui';
import { brandsMeta, breadcrumb, meta, pageCrumbs } from '@/lib/seo';
import { BRANDS } from '@/lib/shop';
import { getStore } from '@/lib/store';

export async function generateMetadata() { const { site, brands } = await getStore(); return meta(site, brandsMeta(brands)); }

export default async function AllBrands() {
  const { brands } = await getStore();
  const crumbs = pageCrumbs('Nos marques', BRANDS);
  return <>
    <JsonLd data={[breadcrumb(crumbs)]} />
    <Crumbs items={crumbs} />
    <PageHead title="Nos marques de matériel professionnel" text={`${brands.length} marques de matériel de cuisine, de boulangerie, de froid et de lavage. Choisissez une marque pour demander un devis.`} />
    <section className="wrap block" aria-label="Nos marques"><Brands brands={brands} /></section>
  </>;
}
