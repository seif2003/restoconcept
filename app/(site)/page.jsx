import Agencies from '@/components/Agencies';
import Brands from '@/components/Brands';
import { QuoteButton } from '@/components/Frame';
import { Catalogue, Featured, Kit, Spotlight, Tiles } from '@/components/Home';
import { A, Icon, JsonLd } from '@/components/ui';
import { homeMeta, meta, organisation, website } from '@/lib/seo';
import { BRANDS } from '@/lib/shop';
import { getStore } from '@/lib/store';

export async function generateMetadata() { const { site } = await getStore(); return meta(site, homeMeta(site)); }

export default async function Home() {
  const { site, services, brands, agencies } = await getStore();
  return <>
    <JsonLd data={[organisation(site), website(site)]} />
    <section className="wrap bento">
      <div className="lead"><div className="lead-text"><h1>{site.tagline}</h1><p>{site.intro}</p><a className="btn" href="#catalogue">Voir le matériel</a></div><Featured /></div>
      <QuoteButton className="cell advice"><img src="/img/hero.webp" srcSet="/img/hero-s.webp 480w, /img/hero.webp 960w" sizes="(max-width: 860px) 50vw, 390px" alt="" width="960" height="640" /><span><strong>Un projet complet ?</strong>Demander un devis</span></QuoteButton>
      <Spotlight />
    </section>
    <section className="wrap" aria-label="Nos services"><dl id="services">{services.map((s, i) => <div key={s.title}><Icon id={`s${i % 8}`} /><dt>{s.title}</dt><dd>{s.text}</dd></div>)}</dl></section>
    <section className="wrap block" aria-labelledby="tiles-title"><h2 id="tiles-title">Les rayons</h2><Tiles /></section>
    <Kit />
    <Catalogue />
    {brands.length > 0 && <section className="wrap block" aria-labelledby="brands-title"><h2 id="brands-title">Sélection de nos marques</h2><Brands brands={brands.slice(0, 24)} /><A className="btn more" href={BRANDS}>Voir les {brands.length} marques</A></section>}
    {agencies.length > 0 && <section className="wrap block" id="agencies-box" aria-labelledby="agencies-title"><h2 id="agencies-title">Nos agences</h2><Agencies /></section>}
  </>;
}
