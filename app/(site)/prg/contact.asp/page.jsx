import Agencies from '@/components/Agencies';
import { Crumbs, JsonLd, PageHead } from '@/components/ui';
import { breadcrumb, contactMeta, meta, offices, pageCrumbs } from '@/lib/seo';
import { CONTACT } from '@/lib/shop';
import { getStore } from '@/lib/store';

export async function generateMetadata() { const { site, agencies } = await getStore(); return meta(site, contactMeta(agencies)); }

export default async function Contact() {
  const { site, agencies } = await getStore();
  const crumbs = pageCrumbs('Contact et agences', CONTACT);
  return <>
    <JsonLd data={[...offices(site, agencies), breadcrumb(crumbs)]} />
    <Crumbs items={crumbs} />
    <PageHead title="Contact et agences" text="Appelez, écrivez ou passez nous voir : choisissez l’agence la plus proche sur la carte." />
    <section className="wrap block" id="agencies-box" aria-label="Nos agences"><Agencies /></section>
  </>;
}
