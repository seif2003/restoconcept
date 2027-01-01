'use client';
// Thousands of products: the list is searched on the server, and each product is saved on its own.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Area, Arrows, Confirm, Drawer, Field, GooglePreview, I, ImageField, Num, Pairs, SectionField, swap, Switch, Text, useAdmin } from './ui';
import { productMeta } from '@/lib/seo';
import { count, label, price, productUrl, small } from '@/lib/shop';

const SIZE = 40;
const FILTERS = { 'sans-photo': ['photo', 'Sans photo', 'noPhoto'], 'sans-texte': ['texte', 'Sans description', 'noText'], 'sans-prix': ['prix', 'Prix sur devis', 'noPrice'] };
export const uid = () => `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const blank = (category) => ({ id: uid(), name: '', category, ref: '', brand: '', origin: '', availability: '', description: '', price: null, public_price: null, starts: false, image: '', images: [], attrs: {}, options: [], docs: [] });

function Options({ value, onChange, currency }) {
  const group = (i, patch) => onChange(value.map((g, n) => (n === i ? { ...g, ...patch } : g)));
  const option = (i, k, patch) => group(i, { items: value[i].items.map((o, n) => (n === k ? { ...o, ...patch } : o)) });
  return (
    <div className="stack">
      {value.map((g, i) => <div className="faq" key={i}>
        <Text label="Groupe d’options" placeholder="Par exemple : Support" maxLength="200" value={g.name} onChange={(name) => group(i, { name })} />
        <div className="bar"><Switch label="Choix obligatoire" value={g.required} onChange={(required) => group(i, { required })} /><Switch label="Plusieurs choix possibles" value={g.many} onChange={(many) => group(i, { many })} /></div>
        {g.items.map((o, k) => <div className="option-edit" key={k}>
          <input aria-label="Nom de l’option" placeholder="Nom de l’option" maxLength="300" value={o.name} onChange={(e) => option(i, k, { name: e.target.value })} />
          <input aria-label={`Supplément (${currency})`} placeholder={`+ ${currency}`} type="number" min="0" step="any" value={o.price ?? ''} onChange={(e) => option(i, k, { price: e.target.value === '' ? null : Number(e.target.value) })} />
          <Arrows i={k} last={g.items.length - 1} name={o.name} move={(a, b) => group(i, { items: swap(g.items, a, b) })} />
          <button type="button" className="ib" aria-label={`Retirer ${o.name || 'l’option'}`} onClick={() => group(i, { items: g.items.filter((_, n) => n !== k) })}><I id="x" /></button>
        </div>)}
        <div className="bar"><button type="button" className="b ghost" onClick={() => group(i, { items: [...g.items, { name: '', ref: '', text: '', price: null }] })}><I id="plus" />Ajouter une option</button>
          <Confirm className="b ghost" sure="Confirmer la suppression" onConfirm={() => onChange(value.filter((_, n) => n !== i))}><I id="trash-2" />Supprimer le groupe</Confirm></div>
      </div>)}
      <button type="button" className="b ghost" onClick={() => onChange([...value, { name: '', required: false, many: true, items: [{ name: '', ref: '', text: '', price: null }] }])}><I id="plus" />Ajouter un groupe d’options</button>
    </div>
  );
}

function Photos({ value, onChange }) {
  return <div className="stack">{[...value, ''].map((url, i) => <ImageField key={url || `new${i}`} label={url ? `Autre photo ${i + 1}` : 'Ajouter une photo'} value={url} onChange={(v) => onChange(v ? [...value.slice(0, i), v, ...value.slice(i + 1)] : value.filter((_, n) => n !== i))} />)}</div>;
}

function Editor({ id, start, done, copy }) {
  const { api, store, tree } = useAdmin();
  const [o, setO] = useState(start);
  const [saved, setSaved] = useState(start && !start.name ? JSON.stringify(start) : '');
  const [state, setState] = useState({ saving: false, error: '' });
  useEffect(() => { if (!start) api('GET', `/api/admin/product?id=${encodeURIComponent(id)}`).then((p) => { setO(p); setSaved(JSON.stringify(p)); }, (e) => setState({ saving: false, error: e.message })); }, [id, start, api]);
  const dirty = !!o && JSON.stringify(o) !== saved;
  const known = !start || (!!saved && !dirty && !!o.name); // the product exists on the site
  const set = (patch) => setO((x) => ({ ...x, ...patch }));
  const save = async () => {
    setState({ saving: true, error: '' });
    try { const p = await api('PUT', '/api/admin/product', o); setO(p); setSaved(JSON.stringify(p)); setState({ saving: false, error: '' }); } catch (e) { setState({ saving: false, error: e.message }); }
  };
  const close = () => { if (!dirty || !o?.name || confirm('Ce produit a des modifications non enregistrées. Les abandonner ?')) done(); };
  const remove = async () => { try { await api('DELETE', `/api/admin/product?id=${encodeURIComponent(o.id)}`); done(`« ${o.name} » supprimé.`); } catch (e) { setState({ saving: false, error: e.message }); } };
  const { currency } = store.site;
  return (
    <Drawer title={o?.name || (start ? 'Nouveau produit' : 'Produit')} fresh={!!start && !start.name} close={close} own={{ ...state, dirty, save }} actions={o && <>
      {known && <a className="b ghost" href={productUrl(o)} target="_blank" rel="noopener"><I id="external-link" />Voir sur le site</a>}
      <button className="b ghost" disabled={dirty} title={dirty ? 'Enregistrez d’abord' : undefined} onClick={() => copy({ ...o, id: uid(), path: '', name: `${o.name} (copie)` })}><I id="copy" />Dupliquer</button>
      {known && <Confirm sure="Supprimer définitivement" onConfirm={remove}><I id="trash-2" />Supprimer</Confirm>}
    </>}>
      {!o ? <p className="soft">{state.error || 'Chargement…'}</p> : <>
        <Text label="Nom" maxLength="300" value={o.name} onChange={(name) => set({ name })} />
        <SectionField label="Catégorie" tree={tree} value={o.category} onChange={(category) => set({ category })} />
        <div className="two"><Num label={`Prix HT (${currency})`} hint="Vide : « Prix sur devis »" min="0" value={o.price} onChange={(v) => set({ price: v })} /><Num label={`Prix public HT (${currency})`} hint="Plus élevé que le prix, il s’affiche barré." min="0" value={o.public_price} onChange={(v) => set({ public_price: v })} /></div>
        <Switch label="Afficher « À partir de »" value={o.starts} onChange={(starts) => set({ starts })} />
        <div className="two"><Text label="Référence" maxLength="200" value={o.ref} onChange={(ref) => set({ ref })} /><Field label="Marque"><input list="known-brands" maxLength="200" value={o.brand} onChange={(e) => set({ brand: e.target.value })} /><datalist id="known-brands">{store.brands.map((b) => <option key={b.name} value={b.name} />)}</datalist></Field></div>
        <div className="two"><Text label="Origine" maxLength="200" value={o.origin} onChange={(origin) => set({ origin })} /><Text label="Disponibilité" maxLength="200" value={o.availability} onChange={(availability) => set({ availability })} /></div>
        <ImageField label="Photo principale" value={o.image} onChange={(image) => set({ image })} />
        <details><summary>Autres photos ({o.images.length})</summary><Photos value={o.images} onChange={(images) => set({ images })} /></details>
        <Area label="Description" hint="Chaque retour à la ligne devient un point de la liste sur le site." rows={6} value={o.description} onChange={(description) => set({ description })} />
        <details open={Object.keys(o.attrs).length > 0}><summary>Caractéristiques ({Object.keys(o.attrs).length})</summary><Pairs key={saved} names={['Caractéristique', 'Valeur']} hint="Elles servent aussi de filtres dans les rayons." value={Object.entries(o.attrs)} onChange={(l) => set({ attrs: Object.fromEntries(l) })} /></details>
        <details open={o.options.length > 0}><summary>Options ({o.options.length})</summary><Options value={o.options} currency={currency} onChange={(options) => set({ options })} /></details>
        <details><summary>Documents ({o.docs.length})</summary><Pairs key={saved} names={['Nom', 'Adresse https://']} value={o.docs.map((d) => [d.name, d.url])} onChange={(l) => set({ docs: l.map(([name, url]) => ({ name, url })) })} /></details>
        <GooglePreview site={store.site} page={productMeta(o)} />
      </>}
    </Drawer>
  );
}

export default function Products({ filter }) {
  const { api, store, tree, counts, notify, load } = useAdmin();
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState('');
  const [open, setOpen] = useState(null); // { id } or { id, start } for a new one
  const asked = useRef(0);
  const missing = FILTERS[filter]?.[0] || '';
  const read = useCallback(async () => {
    const mine = ++asked.current;
    try { const d = await api('GET', `/api/admin/product?${new URLSearchParams({ q: query, cat, missing, page })}`); if (mine === asked.current) { setData(d); setFailed(''); } } catch (e) { if (mine === asked.current) setFailed(e.message); }
  }, [api, query, cat, missing, page]);
  useEffect(() => { const t = setTimeout(read, 250); return () => clearTimeout(t); }, [read]);
  useEffect(() => { setPage(1); if (filter && !FILTERS[filter]) setOpen({ id: filter }); }, [filter]);
  const done = (message) => { setOpen(null); if (message) notify(message); read(); load(true).catch(() => {}); if (filter && !FILTERS[filter]) location.hash = 'produits'; };
  const pages = data ? Math.ceil(data.total / SIZE) : 1;
  const names = new Map(tree.map((s) => [s.id, s.name]));
  return <>
    <header className="head"><div><h1>Produits</h1><p className="soft">{count(counts.products)} au catalogue. Chaque produit s’enregistre séparément.</p></div><button className="b main" onClick={() => { const start = blank(cat); setOpen({ id: start.id, start }); }}><I id="plus" />Ajouter un produit</button></header>
    <div className="tools">
      <label className="search"><I id="search" /><span className="sr">Rechercher</span><input type="search" maxLength="80" placeholder="Nom, référence, marque…" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} /></label>
      <select aria-label="Rayon" value={cat} onChange={(e) => { setCat(e.target.value); setPage(1); }}><option value="">Tous les rayons</option>{tree.filter((s) => !s.parent).map((d) => <option key={d.id} value={d.id}>{d.name} ({d.n})</option>)}</select>
      <nav className="chips" aria-label="Filtres"><a href="#produits" aria-current={!missing || undefined}>Tout</a>{Object.entries(FILTERS).map(([k, [, name, n]]) => <a key={k} href={`#produits/${k}`} aria-current={k === filter || undefined}>{name} <b>{counts[n]}</b></a>)}</nav>
    </div>
    {failed && <p className="bad" role="alert">{failed}</p>}
    {data && !data.total && <div className="empty"><I id="search" /><p>Aucun produit ne correspond.</p></div>}
    {data?.total > 0 && <p className="soft count-line" role="status">{count(data.total)}{pages > 1 && `, page ${page} sur ${pages}`}</p>}
    <ul className="lines">{data?.items.map((p) => <li key={p.id}><button className="line" onClick={() => setOpen({ id: p.id })}>
      <span className="thumb">{p.image ? <img src={small(p.image)} alt="" loading="lazy" /> : <I id="image" />}</span>
      <span className="what"><strong>{p.name}</strong><small>{[label(p), names.get(p.category)].filter(Boolean).join(' · ')}</small></span><span className="tag">{price(p, store.site)}</span><I id="chevron-right" />
    </button></li>)}</ul>
    {pages > 1 && <div className="bar turn"><button className="b" disabled={page === 1} onClick={() => { setPage(page - 1); scrollTo(0, 0); }}>Précédente</button><span>{page} / {pages}</span><button className="b" disabled={page >= pages} onClick={() => { setPage(page + 1); scrollTo(0, 0); }}>Suivante</button></div>}
    {open && <Editor key={open.id} id={open.id} start={open.start} done={done} copy={(start) => setOpen({ id: start.id, start })} />}
  </>;
}
