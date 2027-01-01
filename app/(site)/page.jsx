import Agencies from '@/components/Agencies';
import Brands from '@/components/Brands';
import { QuoteButton } from '@/components/Frame';
import { Kit, Tiles } from '@/components/Home';
import { Card } from '@/components/Listing';
import { A, glue, Icon, JsonLd, Picture } from '@/components/ui';
import { homeMeta, meta, organisation, website } from '@/lib/seo';
import { BRANDS, catUrl, price, productUrl, SEARCH } from '@/lib/shop';
import { findProducts, getStore } from '@/lib/store';

export async function generateMetadata() { const { site } = await getStore(); return meta(site, homeMeta(site)); }

export default async function Home() {
  const [{ site, categories, services, advice = [], brands, agencies, chosen }, found] = await Promise.all([getStore(), findProducts({ sort: 'promo', size: 100 })]);
  // One per category, or the sizes of a single product fill the page.
  const deals = { total: found.total, items: [...new Map(found.items.toReversed().map((p) => [p.category, p])).values()].toReversed() };
  const half = Math.ceil(advice.length / 2);
  const freight = categories.find((c) => c.id === 'maritime');
  const lead = chosen[site.featured] || deals.items[8];
  const spot = chosen[site.spotlight] || deals.items[9];
  return <>
    <JsonLd data={[organisation(site), website(site)]} />
    <section className="wrap bento">
      <div className="lead"><div className="lead-text"><h1>{site.tagline}</h1><p>{site.intro}</p><div className="lead-actions"><A className="btn" href={SEARCH}>Voir le matériel</A>{freight && <A className="btn line-btn" href={catUrl(freight)}><Icon id="s4" />{freight.name}</A>}</div></div>
        {lead && <div id="lead-photo"><Picture item={lead} alt={lead.name} first big /><A href={productUrl(lead)}><strong>{lead.name}</strong>{price(lead, site)}</A></div>}</div>
      <QuoteButton className="cell advice"><img src="/img/hero.webp" srcSet="/img/hero-s.webp 480w, /img/hero.webp 960w" sizes="(max-width: 860px) 50vw, 390px" alt="Chef dans une cuisine professionnelle" width="960" height="640" /><span><strong>Un projet complet ?</strong>Demander un devis</span></QuoteButton>
      {spot && <div id="spot"><A className="cell" href={productUrl(spot)}><Picture item={spot} alt={spot.name} big /><span><strong>{spot.name}</strong>{price(spot, site)}</span></A></div>}
    </section>
    <section className="wrap" aria-label="Nos services"><dl id="services">{services.map((s, i) => <div key={s.title}><Icon id={`s${i % 8}`} /><dt>{s.title}</dt><dd>{s.text}</dd></div>)}</dl></section>
    <section className="wrap block" aria-labelledby="tiles-title"><h2 id="tiles-title">Les rayons</h2><Tiles /></section>
    <Kit />
    {deals.items.length > 0 && <section className="wrap block" aria-labelledby="deals-title"><h2 id="deals-title">Bonnes affaires</h2><div id="products">{deals.items.slice(0, 8).map((p) => <Card key={p.id} product={p} />)}</div><A className="btn more" href={SEARCH}>Voir les {deals.total.toLocaleString('fr-FR')} produits</A></section>}
    {brands.length > 0 && <section className="wrap block" aria-labelledby="brands-title"><h2 id="brands-title">Sélection de nos marques</h2><Brands brands={brands.slice(0, 24)} /><A className="btn more" href={BRANDS}>Voir les {brands.length} marques</A></section>}
    {advice.length > 0 && <section className="wrap block" aria-labelledby="advice-title"><h2 id="advice-title">Bien choisir votre matériel</h2><div id="advice">{[advice.slice(0, half), advice.slice(half)].map((column, i) => <div key={i}>{column.map((a) => <details key={a.title} name="advice"><summary><h3>{glue(a.title)}</h3></summary><p>{a.text}</p></details>)}</div>)}</div></section>}
    {agencies.length > 0 && <section className="wrap block" id="agencies-box" aria-labelledby="agencies-title"><h2 id="agencies-title">Nos agences</h2><Agencies /></section>}
  </>;
}
