import Buy from './Buy';
import { Card } from './Listing';
import { A, Crumbs, JsonLd, Picture } from './ui';
import { breadcrumb, productCrumbs, productData } from '@/lib/seo';
import { catUrl, linesOf } from '@/lib/shop';
import { findProducts, getStore, getTree, place } from '@/lib/store';

export default async function Product({ product: p }) {
  const [{ site, brands }, tree] = await Promise.all([getStore(), getTree()]);
  const { line } = place(tree, tree.find((s) => s.id === p.category));
  const category = line.at(-1);
  const related = category ? (await findProducts({ cat: category.id, sort: 'promo', size: 5 })).items.filter((x) => x.id !== p.id).slice(0, 4) : [];
  const crumbs = productCrumbs(p, line);
  const brand = brands.find((b) => b.name === p.brand);
  const facts = [['Référence', p.ref], ['Marque', p.brand && (brand?.path ? <A href={brand.path}>{p.brand}</A> : p.brand)], ['Origine', p.origin], ['Disponibilité', p.availability], ...Object.entries(p.attrs)].filter(([, v]) => v);
  const lines = linesOf(p);
  return <>
    <JsonLd data={[...productData(site, p, category), breadcrumb(crumbs)]} />
    <Crumbs items={crumbs} />
    <section className="wrap product-page">
      <div className="product-main">
        <div className="product-photos"><div className="photo"><Picture item={p} alt={p.name} first big /></div>
          {p.images.length > 0 && <div className="more-photos">{p.images.map((src) => <a key={src} href={src} target="_blank" rel="noopener"><Picture item={{ image: src }} alt={`${p.name}, autre vue`} /></a>)}</div>}</div>
        <div>{brand?.image && <img className="brand-logo" src={brand.image} alt={brand.name} width="120" height="60" />}<h1>{p.name}</h1><Buy key={p.id} product={p} /></div>
      </div>
      <div className="product-info">
        {lines.length > 0 && <div><h2>Description</h2>{lines.length > 2 ? <ul>{lines.map((l, i) => <li key={i}>{l}</li>)}</ul> : lines.map((l, i) => <p key={i}>{l}</p>)}</div>}
        {facts.length > 0 && <div><h2>Caractéristiques</h2><dl>{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></div>}
        {p.docs.length > 0 && <div><h2>Documents</h2><ul>{p.docs.map((d) => <li key={d.url}><a href={d.url} target="_blank" rel="noopener">{d.name} (PDF)</a></li>)}</ul></div>}
      </div>
      {related.length > 0 && <><h2 className="related-title">Dans le même rayon</h2><div id="products">{related.map((r) => <Card key={r.id} product={r} />)}</div><A className="btn more" href={catUrl(category)}>Voir tout : {category.name}</A></>}
    </section>
  </>;
}
