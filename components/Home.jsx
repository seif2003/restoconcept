'use client';
import { useEffect, useRef, useState } from 'react';
import { CatLinks, Picture, Tile } from './ui';
import { ProductLink, useShop, Want } from './Shop';
import { count, kitProducts, PAGE, plain, price, subsOf } from '@/lib/shop';

export function Featured() {
  const { site, products, byId } = useShop();
  const lead = byId[site.featured] || products.find((p) => p.image);
  return lead ? <div id="lead-photo"><Picture item={lead} sizes="(max-width: 860px) 100vw, 510px" alt={lead.name} first /><ProductLink product={lead}><strong>{lead.name}</strong>{price(lead, site)}</ProductLink></div> : null;
}
export function Spotlight() {
  const { site, products, byId } = useShop();
  const lead = byId[site.featured] || products.find((p) => p.image);
  const spot = byId[site.spotlight] || products.find((p) => p.image && p !== lead);
  return spot ? <div id="spot"><ProductLink className="cell" product={spot}><Picture item={spot} sizes="(max-width: 860px) 50vw, 390px" alt={spot.name} /><span><strong>{spot.name}</strong>{price(spot, site)}</span></ProductLink></div> : null;
}

export function Tiles() {
  const { categories, products } = useShop();
  const [open, setOpen] = useState(false);
  const photo = (c) => products.some((p) => p.category === c.id && p.image);
  const others = categories.filter((c) => !photo(c));
  return <>
    <div id="tiles">{categories.filter(photo).map((c) => <Tile key={c.id} category={c} products={products} />)}</div>
    {others.length > 0 && <>
      <div id="tiles-more" className={open ? 'open' : ''} inert={!open}><div>{others.map((c) => <Tile key={c.id} category={c} products={products} />)}</div></div>
      <button className="btn more" id="more-tiles" aria-expanded={open} aria-controls="tiles-more" onClick={() => setOpen(!open)}>{open ? 'Voir moins' : `Voir ${others.length} autres rayons`}</button>
    </>}
  </>;
}

export function Kit() {
  const { sectors, products, add, openList } = useShop();
  const [chosen, setChosen] = useState(0);
  if (!sectors.length) return null;
  const items = kitProducts(sectors[chosen], products);
  return (
    <section className="kit" aria-labelledby="kit-title"><div className="wrap">
      <div className="kit-head"><h2 id="kit-title">Vous ouvrez…</h2><div id="sectors">{sectors.map((s, i) => <button key={s.name} aria-pressed={i === chosen} onClick={() => setChosen(i)}>{s.name}</button>)}</div></div>
      <div id="kit-items">{items.map((p) => <ProductLink key={p.id} product={p}><Picture item={p} sizes="(max-width: 600px) 210px, 400px" /><strong>{p.name}</strong><span>{p.specs}</span></ProductLink>)}</div>
      <div className="kit-foot"><p role="status">{count(items.length)} pour démarrer. Ajustez ensuite votre liste.</p><button className="btn" disabled={!items.length} onClick={() => { add(items.map((p) => p.id)); openList(); }}>Tout ajouter à ma liste</button></div>
    </div></section>
  );
}

function Card({ product: p }) {
  const { site, categories, cart, add } = useShop();
  return (
    <article>
      <div className="photo"><Picture item={p} alt={p.name} /></div>
      <small>{categories.find((c) => c.id === p.category).name}</small>
      <h3><ProductLink product={p}>{p.name}</ProductLink></h3><p>{p.specs}</p>
      <div className="buy"><span>{price(p, site)}</span><button className="btn small" onClick={() => add([p.id])} aria-label={`Ajouter ${p.name} à ma liste`}>{cart[p.id] ? `Ajouté (${cart[p.id]})` : 'Ajouter'}</button></div>
    </article>
  );
}

// On the home page: everything, searchable. On a department page: that department only.
export function Catalogue({ category }) {
  const { categories, products, query, setQuery } = useShop();
  const [all, setAll] = useState(!!category);
  const grid = useRef();
  useEffect(() => {
    const asked = !category && new URLSearchParams(location.search).get('q')?.trim();
    setQuery(asked || '');
    if (asked) document.getElementById('catalogue').scrollIntoView();
  }, [category, setQuery]);

  const words = category ? [] : plain(query).split(/\s+/).filter(Boolean);
  const shown = products.filter((p) => {
    if (category) return p.category === category.id;
    const c = categories.find((x) => x.id === p.category);
    return words.every((w) => plain(`${p.name} ${p.specs} ${p.description} ${c.name} ${c.items} ${c.subs}`).includes(w));
  });
  const visible = all ? shown : shown.slice(0, PAGE);
  const more = () => { setAll(true); requestAnimationFrame(() => grid.current.children[PAGE]?.querySelector('h3 a').focus()); };
  const empty = category ? `Ce rayon se traite sur demande${category.subs ? ' : choisissez un type de matériel ci-dessus ou décrivez votre besoin' : '. Décrivez votre besoin, nous revenons vers vous'}.` : 'Aucun équipement ne correspond. Essayez un autre mot, ou décrivez votre besoin.';
  return (
    <section className={`wrap block ${category ? 'in-category' : ''}`} id="catalogue" aria-labelledby="results-title">
      <div className="results-head"><h2 id="results-title" tabIndex="-1">{category ? 'Nos modèles' : words.length ? `« ${query.trim()} »` : 'Tout le matériel'}</h2><p role="status">{shown.length || !category ? count(shown.length) : ''}</p></div>
      {!category && <nav id="cats" aria-label="Voir un rayon"><CatLinks categories={categories} /></nav>}
      {category?.subs && <div id="subs">{subsOf(category).map((s) => <Want key={s} value={s}>{s}</Want>)}</div>}
      <div id="products" ref={grid} className={all && !category ? 'enter' : ''}>{visible.map((p) => <Card key={p.id} product={p} />)}
        {!shown.length && <div className="empty"><p>{empty}</p><Want className="btn" value={category?.name || query}>Demander un devis</Want></div>}</div>
      {visible.length < shown.length && <button className="btn more" onClick={more}>Afficher les {shown.length - visible.length} autres</button>}
    </section>
  );
}
