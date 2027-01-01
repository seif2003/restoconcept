'use client';
// The tree of sections, one level at a time. Each section is saved on its own.
import { useEffect, useState } from 'react';
import { Area, Arrows, Confirm, Drawer, GooglePreview, I, ImageField, swap, Text, useAdmin } from './ui';
import { uid } from './Products';
import { categoryMeta } from '@/lib/seo';
import { catUrl, plain, slug, small } from '@/lib/shop';

const many = (n, word) => `${n.toLocaleString('fr-FR')} ${word}${n > 1 ? 's' : ''}`;

function Editor({ id, parent, line, close }) {
  const { api, store, tree, setTree } = useAdmin();
  const fresh = !id;
  const [o, setO] = useState(fresh ? { id: uid(), parent, name: '', items: '', title: '', text: '', image: '', path: '' } : null);
  const [saved, setSaved] = useState('');
  const [state, setState] = useState({ saving: false, error: '' });
  useEffect(() => { if (!fresh) api('GET', `/api/admin/section?id=${id}`).then((s) => { setO(s); setSaved(JSON.stringify(s)); }, (e) => setState({ saving: false, error: e.message })); }, [id, fresh, api]);
  const dirty = !!o && JSON.stringify(o) !== saved;
  const set = (patch) => setO((x) => ({ ...x, ...patch }));
  const run = async (work) => { setState({ saving: true, error: '' }); try { await work(); setState({ saving: false, error: '' }); } catch (e) { setState({ saving: false, error: e.message }); } };
  const save = () => run(async () => { const s = { ...o, path: o.path || `/rayon/${slug(o.name)}` }; setTree((await api('PUT', '/api/admin/section', s)).tree); if (fresh) close(); else { setO(s); setSaved(JSON.stringify(s)); } });
  const me = tree.find((s) => s.id === id);
  const stop = me?.n ? 'Cette catégorie contient des produits : déplacez-les avant de la supprimer.' : tree.some((s) => s.parent === id) && 'Cette catégorie contient des sous-catégories : supprimez-les d’abord.';
  return (
    <Drawer title={o?.name || (fresh ? 'Nouvelle catégorie' : 'Catégorie')} fresh={fresh} close={() => { if (!dirty || !o?.name || confirm('Cette catégorie a des modifications non enregistrées. Les abandonner ?')) close(); }} own={{ ...state, dirty: dirty && !!o.name.trim(), save }} actions={!fresh && o && <>
      <a className="b ghost" href={catUrl(o)} target="_blank" rel="noopener"><I id="external-link" />Voir sur le site</a>
      {stop ? <small>{stop}</small> : <Confirm sure="Supprimer définitivement" onConfirm={() => run(async () => { setTree((await api('DELETE', `/api/admin/section?id=${id}`)).tree); close(); })}><I id="trash-2" />Supprimer</Confirm>}
    </>}>
      {!o ? <p className="soft">{state.error || 'Chargement…'}</p> : <>
        {line.length > 0 && <p className="soft">Dans : {line.map((s) => s.name).join(' › ')}</p>}
        <Text label="Nom" value={o.name} onChange={(name) => set({ name })} />
        <ImageField label="Image" value={o.image} onChange={(image) => set({ image })} />
        {!o.parent && <Text label="Exemples, en quelques mots" value={o.items} maxLength="300" onChange={(items) => set({ items })} />}
        <Text label="Titre de la page" hint="Repris par Google. Vide : le nom de la catégorie." maxLength="160" value={o.title} onChange={(title) => set({ title })} />
        <Area label="Texte de la page" rows={6} maxLength="6000" value={o.text} onChange={(text) => set({ text })} />
        <GooglePreview site={store.site} page={categoryMeta({ ...o, path: o.path || `/rayon/${slug(o.name)}` }, [...line, o])} />
        <details><summary>Adresse de la page</summary><Text label="Adresse" placeholder={`/rayon/${slug(o.name)}`} hint="Ne la changez pas si la page est déjà connue de Google : l’ancienne adresse ne fonctionnerait plus." value={o.path} onChange={(path) => set({ path })} /></details>
      </>}
    </Drawer>
  );
}

export default function Sections({ filter }) {
  const { api, tree, setTree } = useAdmin();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(null);
  const [failed, setFailed] = useState('');
  const byId = new Map(tree.map((s) => [s.id, s]));
  const here = byId.get(filter);
  const lineOf = (s) => { const line = []; for (let x = s; x && line.length < 12; x = byId.get(x.parent)) line.unshift(x); return line; };
  const line = lineOf(here);
  const words = plain(query).split(/\s+/).filter(Boolean);
  const level = tree.filter((s) => s.parent === (here?.id ?? ''));
  const shown = words.length ? tree.filter((s) => words.every((w) => plain(s.name).includes(w))).slice(0, 100) : level;
  const children = new Map(); for (const s of tree) children.set(s.parent, (children.get(s.parent) || 0) + 1);
  const move = async (a, b) => {
    const next = swap(level, a, b);
    setTree([...tree.filter((s) => s.parent !== (here?.id ?? '')), ...next]);
    try { await api('POST', '/api/admin/section', { order: next.map((s) => s.id) }); setFailed(''); } catch (e) { setTree(tree); setFailed(e.message); }
  };
  return <>
    <header className="head"><div><h1>{here ? here.name : 'Catégories'}</h1>
      {here ? <nav className="soft trail" aria-label="Chemin"><a href="#categories">Catégories</a>{line.slice(0, -1).map((s) => <a key={s.id} href={`#categories/${s.id}`}>{s.name}</a>)}<span>{here.name}</span></nav> : <p className="soft">{level.length} rayons et {tree.length - level.length} sous-catégories. Leur ordre est celui des menus du site.</p>}</div>
      <button className="b main" onClick={() => setOpen({ parent: here?.id ?? '', line })}><I id="plus" />{here ? 'Ajouter une sous-catégorie' : 'Ajouter un rayon'}</button></header>
    <div className="tools"><label className="search"><I id="search" /><span className="sr">Rechercher</span><input type="search" placeholder={`Rechercher parmi ${tree.length}`} value={query} onChange={(e) => setQuery(e.target.value)} /></label>{here && <button className="b" onClick={() => setOpen({ id: here.id, line: line.slice(0, -1) })}><I id="pencil" />Modifier « {here.name} »</button>}</div>
    {failed && <p className="bad" role="alert">{failed}</p>}
    {!shown.length && <div className="empty"><I id="layout-grid" /><p>{words.length ? 'Aucune catégorie ne correspond.' : 'Pas de sous-catégorie. Les produits sont rangés directement ici.'}</p></div>}
    <ul className="lines">{shown.map((s, i) => {
      const inside = children.get(s.id);
      const edit = () => setOpen({ id: s.id, line: lineOf(byId.get(s.parent)) });
      const face = <><span className="thumb">{s.image ? <img src={small(s.image)} alt="" loading="lazy" /> : <I id="image" />}</span><span className="what"><strong>{s.name}</strong><small>{[words.length && lineOf(byId.get(s.parent)).map((x) => x.name).join(' › '), many(s.n, 'produit'), inside && many(inside, 'sous-catégorie')].filter(Boolean).join(' · ')}</small></span></>;
      return <li key={s.id}>{inside ? <a className="line" href={`#categories/${s.id}`} onClick={() => setQuery('')}>{face}<I id="chevron-right" /></a> : <button className="line" onClick={edit}>{face}</button>}
        <span className="order"><button className="ib" aria-label={`Modifier ${s.name}`} onClick={edit}><I id="pencil" /></button>{!words.length && <Arrows i={i} last={level.length - 1} name={s.name} move={move} />}</span></li>;
    })}</ul>
    {open && <Editor key={open.id || 'new'} {...open} close={() => setOpen(null)} />}
  </>;
}
