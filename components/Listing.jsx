'use client';
import { useEffect, useRef, useState } from 'react';
import { A, Picture } from './ui';
import { useShop, Want } from './Shop';
import { count, discount, label, money, PAGE, pageUrl, price, productUrl } from '@/lib/shop';

export function Card({ product: p }) {
  const { site, cart, add } = useShop();
  const off = discount(p);
  const inList = cart.filter((l) => l.id === p.id).reduce((n, l) => n + l.qty, 0);
  return (
    <article>
      <div className="photo"><Picture item={p} alt={p.name} />{off > 0 && <b className="off">−{off} %</b>}</div>
      <small>{label(p)}</small>
      <h3><A href={productUrl(p)}>{p.name}</A></h3>
      <div className="buy"><span>{price(p, site)}{off > 0 && <s>{money(p.public_price, site)}</s>}</span>
        {p.opts ? <A className="btn small" href={productUrl(p)} aria-label={`Choisir les options de ${p.name}`}>Options</A> : <button className="btn small" onClick={() => add(p)} aria-label={`Ajouter ${p.name} à ma liste`}><span key={inList}>{inList ? `Ajouté (${inList})` : 'Ajouter'}</span></button>}</div>
    </article>
  );
}

const SORTS = [['promo', 'Meilleures offres'], ['prix', 'Prix croissant'], ['cher', 'Prix décroissant'], ['nom', 'Nom']];

// The first page comes ready from the server, at its own address. Filters then ask for the rest without leaving the page.
export default function Listing({ first, base, page = 1, path, sort: usual = 'promo', title = 'Produits', want = '' }) {
  const [filters, setFilters] = useState({ marque: '', tri: '', f: {}, page: 1 });
  const [data, setData] = useState(first);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const top = useRef();
  const used = !!(filters.marque || filters.tri || Object.keys(filters.f).length || filters.page > 1);
  const { q = '', cat = '', marque: fixed = '' } = base;

  useEffect(() => {
    if (!used) { setData(first); setFailed(false); return; }
    let live = true;
    setBusy(true);
    const ask = new URLSearchParams({ q, cat, marque: filters.marque || fixed, tri: filters.tri || (q ? '' : usual), page: filters.page, f: JSON.stringify(filters.f) });
    fetch(`/api/products?${ask}`).then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => { if (live) { setData(d); setFailed(false); } }, () => { if (live) setFailed(true); }).finally(() => { if (live) setBusy(false); });
    return () => { live = false; };
  }, [filters, used, first, q, cat, fixed, usual]);

  const change = (patch) => setFilters({ ...filters, page: 1, ...patch });
  const turn = (n) => { change({ page: n }); top.current.scrollIntoView(); };
  const pages = Math.ceil(data.total / PAGE);
  const at = used ? filters.page : page;
  const near = [...new Set([1, at - 2, at - 1, at, at + 1, at + 2, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  const link = (n, text, more) => (used || !path ? <button key={text} onClick={() => turn(n)} {...more}>{text}</button> : <A key={text} href={pageUrl(path, n)} {...more}>{text}</A>);
  const brands = first.brands;
  const attrs = data.attrs;
  const shownFilters = brands.length > 1 || attrs.length > 0;

  if (!first.total) return <section className="wrap block" id="catalogue"><div className="empty"><p>{q ? `Aucun produit ne correspond à « ${q} ». Essayez un autre mot, ou décrivez votre besoin.` : 'Ce rayon se traite sur demande. Décrivez votre besoin, nous revenons vers vous.'}</p><Want className="btn" value={want || q}>Demander un devis</Want></div></section>;
  return (
    <section className="wrap block listing" id="catalogue" aria-labelledby="results-title" ref={top}>
      <div className="results-head"><h2 id="results-title">{title}</h2><p role="status"><span key={data.total}>{count(data.total)}</span></p>
        <label className="sort"><span>Trier par</span><select value={filters.tri || (q ? '' : usual)} onChange={(e) => change({ tri: e.target.value === usual && !q ? '' : e.target.value })}>{q && <option value="">Pertinence</option>}{SORTS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
        {shownFilters && <button className="btn filters-open" aria-expanded={open} onClick={() => setOpen(!open)}>Filtrer</button>}</div>
      <div className={shownFilters ? 'with-filters' : ''}>
        {shownFilters && <div className={`filters ${open ? 'open' : ''}`}>
          {brands.length > 1 && <label>Marque<select value={filters.marque} onChange={(e) => change({ marque: e.target.value })}><option value="">Toutes</option>{brands.map(([b, n]) => <option key={b} value={b}>{b} ({n})</option>)}</select></label>}
          {attrs.map((a) => <label key={a.name}>{a.name}<select value={filters.f[a.name] || ''} onChange={(e) => { const { [a.name]: _, ...rest } = filters.f; change({ f: e.target.value ? { ...rest, [a.name]: e.target.value } : rest }); }}><option value="">Tous</option>{a.values.map(([v, n]) => <option key={v} value={v}>{v} ({n})</option>)}</select></label>)}
          {used && <button className="link" onClick={() => setFilters({ marque: '', tri: '', f: {}, page: 1 })}>Effacer les filtres</button>}
        </div>}
        <div>
          {failed && <p className="form-status" role="alert">La liste n’a pas pu être mise à jour. Réessayez.</p>}
          <div id="products" aria-busy={busy}>{data.items.map((p) => <Card key={p.id} product={p} />)}{!data.items.length && <p>Aucun produit avec ces filtres.</p>}</div>
          {pages > 1 && <nav className="pages" aria-label="Pages">{at > 1 && link(at - 1, 'Précédente')}{near.map((n, i) => [i > 0 && n - near[i - 1] > 1 && <span key={`gap${n}`}>…</span>, link(n, String(n), { 'aria-current': n === at ? 'page' : undefined })])}{at < pages && link(at + 1, 'Suivante')}</nav>}
        </div>
      </div>
    </section>
  );
}
