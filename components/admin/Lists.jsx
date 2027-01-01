'use client';
// One screen for the short lists of the site: brands, trades, agencies, services, links.
import { useState } from 'react';
import { Arrows, Area, Confirm, Drawer, I, ImageField, MapField, ProductField, swap, Text, useAdmin } from './ui';
import { onMap } from '@/lib/map';
import { plain } from '@/lib/shop';

export const LISTS = {
  marques: {
    key: 'brands', title: 'Marques', add: 'Ajouter une marque', first: true, grid: true, intro: 'Les 24 premières sont affichées sur la page d’accueil.',
    blank: () => ({ name: '', image: '', path: '' }),
    filters: { 'sans-logo': ['Sans logo', (b) => !b.image] }, row: (b) => ({ image: b.image }),
    Form: ({ o, set }) => <><Text label="Nom" value={o.name} maxLength="60" onChange={(v) => set({ name: v })} /><ImageField label="Logo" hint="Sans logo, le nom de la marque s’affiche." value={o.image} onChange={(v) => set({ image: v })} /></>,
  },
  metiers: {
    key: 'sectors', title: 'Métiers', add: 'Ajouter un métier', intro: 'La rubrique « Vous ouvrez… » propose une sélection de matériel par métier.',
    blank: () => ({ name: '', products: [] }), filters: { vides: ['Sans produit', (s) => !s.products.length] }, row: (s) => ({ sub: s.products.length ? `${s.products.length} produits` : 'Aucun produit choisi : ce métier n’apparaît pas' }),
    Form: ({ o, set }) => <>
      <Text label="Nom, avec son article" placeholder="une pizzeria" maxLength="60" value={o.name} onChange={(v) => set({ name: v })} />
      <ProductField label="Matériel proposé" hint="Cinq produits tiennent sur une ligne." max={12} value={o.products} onChange={(v) => set({ products: v })} />
    </>,
  },
  agences: {
    key: 'agencies', title: 'Agences', add: 'Ajouter une agence', intro: 'La première agence est choisie par défaut pour un nouveau visiteur.',
    blank: () => ({ name: '', phone: '', whatsapp: '', email: '', address: '', lat: null, lng: null }),
    filters: { 'sans-position': ['Absentes de la carte', (a) => !onMap(a)], 'sans-adresse': ['Sans adresse', (a) => !a.address] },
    row: (a, store) => ({ sub: a.address || 'Adresse à compléter', tag: a.phone || store.site.phone }),
    Form: ({ o, set, store: { site } }) => <>
      <Text label="Ville ou pays" maxLength="60" value={o.name} onChange={(v) => set({ name: v })} />
      <p className="soft">Un champ vide reprend les coordonnées générales du site.</p>
      <div className="two"><Text label="Téléphone" type="tel" placeholder={site.phone} value={o.phone} onChange={(v) => set({ phone: v })} /><Text label="WhatsApp" type="tel" placeholder={site.whatsapp} value={o.whatsapp} onChange={(v) => set({ whatsapp: v })} /></div>
      <Text label="E-mail" type="email" placeholder={site.email} value={o.email} onChange={(v) => set({ email: v })} />
      <Area label="Adresse" rows={2} value={o.address} onChange={(v) => set({ address: v })} />
      <MapField value={o} onChange={set} />
    </>,
  },
  services: {
    key: 'services', title: 'Services', add: 'Ajouter un service', intro: 'Les engagements affichés sous le haut de la page d’accueil.',
    label: 'title', blank: () => ({ title: '', text: '' }), row: (s) => ({ sub: s.text }),
    Form: ({ o, set }) => <><Text label="Titre" maxLength="80" value={o.title} onChange={(v) => set({ title: v })} /><Area label="Texte" maxLength="400" value={o.text} onChange={(v) => set({ text: v })} /></>,
  },
  conseils: {
    key: 'advice', title: 'Conseils', add: 'Ajouter un conseil', intro: 'La rubrique « Bien choisir votre matériel » de la page d’accueil. Ces textes aident aussi Google à comprendre le site.',
    label: 'title', blank: () => ({ title: '', text: '' }), row: (s) => ({ sub: s.text }),
    Form: ({ o, set }) => <><Text label="Titre" maxLength="120" value={o.title} onChange={(v) => set({ title: v })} /><Area label="Texte" rows={8} maxLength="1500" value={o.text} onChange={(v) => set({ text: v })} /></>,
  },
  informations: {
    key: 'pages', title: 'Informations', add: 'Ajouter un lien', intro: 'Les liens du bas de page : conditions de vente, livraison, leasing…',
    label: 'title', blank: () => ({ title: '', url: '' }), row: (p) => ({ sub: p.url }),
    Form: ({ o, set }) => <><Text label="Titre" maxLength="120" value={o.title} onChange={(v) => set({ title: v })} /><Text label="Adresse" type="url" placeholder="https://" value={o.url} onChange={(v) => set({ url: v })} />{/^https:\/\/\S+$/.test(o.url) && <a className="b ghost" href={o.url} target="_blank" rel="noopener"><I id="external-link" />Ouvrir ce lien</a>}</>,
  },
};

export default function List({ section, filter }) {
  const { store, update, notify } = useAdmin();
  const { key, title, add, intro, blank, filters = {}, row, Form, grid, first, label = 'name' } = LISTS[section];
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(-1);
  const all = store[key] ?? [];
  const words = plain(query).split(/\s+/).filter(Boolean);
  const shown = all.map((o, i) => [o, i]).filter(([o]) => (!filters[filter] || filters[filter][1](o, store)) && words.every((w) => plain(`${o[label]} ${row(o, store).sub || ''}`).includes(w)));
  const partial = shown.length !== all.length;
  const change = (fn) => update(key, (l = []) => fn(l));
  const insert = (o) => { change((l) => (first ? [o, ...l] : [...l, o])); setOpen(first ? 0 : all.length); };
  const close = () => { if (!all[open][label].trim()) change((l) => l.filter((_, i) => i !== open)); setOpen(-1); };
  const remove = () => {
    const [o, at] = [all[open], open];
    change((l) => l.filter((_, i) => i !== at)); setOpen(-1);
    notify(`« ${o[label] || 'Sans nom'} » supprimé.`, () => change((l) => [...l.slice(0, at), o, ...l.slice(at)]));
  };
  const item = all[open];

  return <>
    <header className="head"><div><h1>{title}</h1><p className="soft">{intro}</p></div><button className="b main" onClick={() => insert(blank())}><I id="plus" />{add}</button></header>
    <div className="tools">
      <label className="search"><I id="search" /><span className="sr">Rechercher</span><input type="search" placeholder={`Rechercher parmi ${all.length}`} value={query} onChange={(e) => setQuery(e.target.value)} /></label>
      {Object.keys(filters).length > 0 && <nav className="chips" aria-label="Filtres"><a href={`#${section}`} aria-current={!filters[filter] || undefined}>Tout</a>{Object.entries(filters).map(([k, [name, test]]) => <a key={k} href={`#${section}/${k}`} aria-current={k === filter || undefined}>{name} <b>{all.filter((o) => test(o, store)).length}</b></a>)}</nav>}
    </div>
    {!shown.length && <div className="empty"><I id="search" /><p>{all.length ? 'Rien ne correspond à cette recherche.' : 'La liste est vide.'}</p></div>}
    <ul className={grid ? 'grid' : 'lines'}>{shown.map(([o, i]) => {
      const { image, sub, tag } = row(o, store);
      return (
        <li key={i}>
          <button className="line" onClick={() => setOpen(i)}>
            {'image' in row(o, store) && <span className="thumb">{image ? <img src={image} alt="" loading="lazy" /> : <I id="image" />}</span>}
            <span className="what"><strong>{o[label] || 'Sans nom'}</strong>{sub && <small>{sub}</small>}</span>
            {tag && <span className="tag">{tag}</span>}{!grid && <I id="chevron-right" />}
          </button>
          {!partial && !grid && <span className="order"><Arrows i={i} last={all.length - 1} name={o[label]} move={(a, b) => change((l) => swap(l, a, b))} /></span>}
        </li>
      );
    })}</ul>
    {item && <Drawer title={item[label] || add} fresh={!item[label]} close={close} actions={<>
      {open > 0 && <button className="b ghost" onClick={() => { change((l) => [l[open], ...l.filter((_, i) => i !== open)]); setOpen(0); }}><I id="arrow-up" />Mettre en premier</button>}
      <Confirm sure="Confirmer la suppression" onConfirm={remove}><I id="trash-2" />Supprimer</Confirm>
    </>}><Form key={open} o={item} store={store} set={(patch) => change((l) => l.map((o, i) => (i === open ? { ...o, ...patch } : o)))} /></Drawer>}
  </>;
}
