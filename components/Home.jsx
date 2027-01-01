'use client';
import { useState } from 'react';
import { A, Picture, Tile } from './ui';
import { useShop } from './Shop';
import { count, price, productUrl } from '@/lib/shop';

export function Kit() {
  const { site, sectors, chosen, addAll, openList } = useShop();
  const [at, setAt] = useState(0);
  const kits = sectors.map((s) => ({ name: s.name, items: s.products.map((id) => chosen[id]).filter(Boolean) })).filter((s) => s.items.length);
  if (!kits.length) return null;
  const { items } = kits[Math.min(at, kits.length - 1)];
  return (
    <section className="kit" aria-labelledby="kit-title"><div className="wrap">
      <div className="kit-head"><h2 id="kit-title">Vous ouvrez…</h2><div id="sectors">{kits.map((s, i) => <button key={s.name} aria-pressed={i === at} onClick={() => setAt(i)}>{s.name}</button>)}</div></div>
      <div id="kit-items">{items.map((p) => <A key={p.id} href={productUrl(p)}><Picture item={p} alt={p.name} aria-hidden /><strong>{p.name}</strong><span>{price(p, site)}</span></A>)}</div>
      <div className="kit-foot"><p role="status">{count(items.length)} pour démarrer. Ajustez ensuite votre liste.</p><button className="btn" onClick={() => { addAll(items); openList(); }}>Tout ajouter à ma liste</button></div>
    </div></section>
  );
}

const SHOWN = 12;
export function Tiles() {
  const { categories } = useShop();
  const [open, setOpen] = useState(false);
  const others = categories.slice(SHOWN);
  return <>
    <div id="tiles">{categories.slice(0, SHOWN).map((c) => <Tile key={c.id} category={c} />)}</div>
    {others.length > 0 && <>
      <div id="tiles-more" className={open ? 'open' : ''} inert={!open}><div>{others.map((c) => <Tile key={c.id} category={c} />)}</div></div>
      <button className="btn more" id="more-tiles" aria-expanded={open} aria-controls="tiles-more" onClick={() => setOpen(!open)}>{open ? 'Voir moins' : `Voir ${others.length} autres rayons`}</button>
    </>}
  </>;
}
