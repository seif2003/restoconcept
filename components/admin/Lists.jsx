'use client';
// One screen for every list of the site: products, categories, brands, trades, agencies, services, links.
import { useState } from 'react';
import { Arrows, Area, Confirm, Drawer, Field, GooglePreview, I, ImageField, MapField, Num, Rows, Select, swap, Text, useAdmin } from './ui';
import { onMap } from '@/lib/map';
import { categoryMeta, productMeta } from '@/lib/seo';
import { catUrl, kitProducts, plain, price, productUrl, specsOf, subsOf } from '@/lib/shop';

const uid = () => `n${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const inCategory = (store, c) => store.products.filter((p) => p.category === c.id).length;
const many = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`;

export const LISTS = {
  produits: {
    key: 'products', title: 'Produits', add: 'Ajouter un produit', first: true, copy: true, url: productUrl,
    intro: 'Le premier produit de chaque catégorie sert aussi dans les sélections par métier.',
    blank: (store, category) => ({ id: uid(), name: '', category: category || store.categories[0]?.id, description: '', specs: '', price: null, image: '' }),
    filters: { 'sans-photo': ['Sans photo', (p) => !p.image], 'sans-texte': ['Sans description', (p) => !p.description], 'sans-prix': ['Prix sur devis', (p) => p.price == null] },
    row: (p, store) => ({ image: p.image, sub: store.categories.find((c) => c.id === p.category)?.name || 'Sans catégorie', tag: price(p, store.site) }),
    Form: ({ o, set, store }) => <>
      <Text label="Nom" value={o.name} onChange={(v) => set({ name: v })} autoFocus={!o.name} />
      <div className="two">
        <Select label="Catégorie" value={o.category} onChange={(v) => set({ category: v })} options={store.categories.map((c) => [c.id, c.name])} />
        <Num label={`Prix (${store.site.currency || 'devise à définir'})`} hint="Vide : « Prix sur devis »" min="0" value={o.price} onChange={(v) => set({ price: v })} />
      </div>
      <ImageField label="Photo" value={o.image} onChange={(v) => set({ image: v })} />
      <Area label="Description" value={o.description} maxLength="600" onChange={(v) => set({ description: v })} />
      <Rows label="Caractéristiques" add="Ajouter une caractéristique" placeholder="Par exemple : 1 400 L" max={12} maxLength={80} value={specsOf(o)} onChange={(v) => set({ specs: v.map((s) => s.replaceAll('·', '-')).join(' · ') })} />
      <GooglePreview site={store.site} page={productMeta(o)} />
    </>,
  },
  categories: {
    key: 'categories', title: 'Catégories', add: 'Ajouter une catégorie', url: catUrl, intro: 'L’ordre de cette liste est celui des menus du site.',
    blank: () => ({ id: uid(), name: '', items: '', subs: '', title: '', text: '', path: '' }),
    filters: { 'sans-texte': ['Sans texte', (c) => !c.text], vides: ['Sans produit', (c, store) => !inCategory(store, c)] },
    row: (c, store) => ({ image: store.products.find((p) => p.category === c.id && p.image)?.image, sub: c.items, tag: many(inCategory(store, c), 'produit') }),
    locked: (c, store) => inCategory(store, c) > 0 && 'Cette catégorie contient des produits. Déplacez-les avant de la supprimer.',
    Form: ({ o, set, store }) => <>
      <Text label="Nom" value={o.name} onChange={(v) => set({ name: v })} autoFocus={!o.name} />
      <Text label="Exemples affichés sous le nom" value={o.items} maxLength="300" onChange={(v) => set({ items: v })} />
      <Rows label="Sous-rayons" add="Ajouter un sous-rayon" max={80} value={subsOf(o)} onChange={(v) => set({ subs: v.join('\n') })} />
      <Text label="Titre de la page" hint="Repris par Google. Vide : le nom de la catégorie." maxLength="120" value={o.title} onChange={(v) => set({ title: v })} />
      <Area label="Texte de la page" rows={6} maxLength="2000" value={o.text} onChange={(v) => set({ text: v })} />
      <GooglePreview site={store.site} page={categoryMeta(o, store.products)} />
      <details><summary>Adresse de la page</summary><Text label="Adresse" placeholder={`/rayon/${o.id}`} hint="Ne la changez pas si la page est déjà connue de Google : l’ancienne adresse ne fonctionnerait plus." value={o.path} onChange={(v) => set({ path: v })} /></details>
    </>,
  },
  marques: {
    key: 'brands', title: 'Marques', add: 'Ajouter une marque', first: true, grid: true, intro: 'Les 24 premières sont affichées sur la page d’accueil.',
    blank: () => ({ name: '', image: '' }),
    filters: { 'sans-logo': ['Sans logo', (b) => !b.image] }, row: (b) => ({ image: b.image }),
    Form: ({ o, set }) => <><Text label="Nom" value={o.name} maxLength="60" onChange={(v) => set({ name: v })} autoFocus={!o.name} /><ImageField label="Logo" hint="Sans logo, le nom de la marque s’affiche." value={o.image} onChange={(v) => set({ image: v })} /></>,
  },
  metiers: {
    key: 'sectors', title: 'Métiers', add: 'Ajouter un métier', intro: 'La rubrique « Vous ouvrez… » propose une sélection de matériel par métier.',
    blank: () => ({ name: '', categories: [] }), row: (s, store) => ({ sub: s.categories.map((id) => store.categories.find((c) => c.id === id)?.name).filter(Boolean).join(', ') || 'Aucune catégorie choisie' }),
    Form: ({ o, set, store }) => {
      const kit = kitProducts(o, store.products);
      return <>
        <Text label="Nom, avec son article" placeholder="une pizzeria" maxLength="60" value={o.name} onChange={(v) => set({ name: v })} autoFocus={!o.name} />
        <fieldset className="pills"><legend>Catégories à proposer</legend>{store.categories.map((c) => { const on = o.categories.includes(c.id); return <button type="button" key={c.id} aria-pressed={on} onClick={() => set({ categories: on ? o.categories.filter((x) => x !== c.id) : [...o.categories, c.id] })}>{c.name}</button>; })}</fieldset>
        <div className="f"><span>Le visiteur verra</span>{kit.length ? <div className="kit-view">{kit.map((p) => <figure key={p.id}>{p.image ? <img src={p.image} alt="" /> : <I id="image" />}<figcaption>{p.name}</figcaption></figure>)}</div> : <small>Choisissez des catégories qui contiennent des produits.</small>}</div>
      </>;
    },
  },
  agences: {
    key: 'agencies', title: 'Agences', add: 'Ajouter une agence', intro: 'La première agence est choisie par défaut pour un nouveau visiteur.',
    blank: () => ({ name: '', phone: '', whatsapp: '', email: '', address: '', lat: null, lng: null }),
    filters: { 'sans-position': ['Absentes de la carte', (a) => !onMap(a)], 'sans-adresse': ['Sans adresse', (a) => !a.address] },
    row: (a, store) => ({ sub: a.address || 'Adresse à compléter', tag: a.phone || store.site.phone }),
    Form: ({ o, set, store: { site } }) => <>
      <Text label="Ville ou pays" maxLength="60" value={o.name} onChange={(v) => set({ name: v })} autoFocus={!o.name} />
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
    Form: ({ o, set }) => <><Text label="Titre" maxLength="80" value={o.title} onChange={(v) => set({ title: v })} autoFocus={!o.title} /><Area label="Texte" maxLength="400" value={o.text} onChange={(v) => set({ text: v })} /></>,
  },
  informations: {
    key: 'pages', title: 'Informations', add: 'Ajouter un lien', intro: 'Les liens du bas de page : conditions de vente, livraison, leasing…',
    label: 'title', blank: () => ({ title: '', url: '' }), row: (p) => ({ sub: p.url }),
    Form: ({ o, set }) => <><Text label="Titre" maxLength="120" value={o.title} onChange={(v) => set({ title: v })} autoFocus={!o.title} /><Text label="Adresse" type="url" placeholder="https://" value={o.url} onChange={(v) => set({ url: v })} />{/^https:\/\/\S+$/.test(o.url) && <a className="b ghost" href={o.url} target="_blank" rel="noopener"><I id="external-link" />Ouvrir ce lien</a>}</>,
  },
};

export default function List({ section, filter }) {
  const { store, update, saved, notify } = useAdmin();
  const { key, title, add, intro, blank, filters = {}, row, Form, url, locked, grid, first, copy, label = 'name' } = LISTS[section];
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [open, setOpen] = useState(-1);
  const all = store[key];
  const words = plain(query).split(/\s+/).filter(Boolean);
  const shown = all.map((o, i) => [o, i]).filter(([o]) => (!filters[filter] || filters[filter][1](o, store)) && (!category || o.category === category) && words.every((w) => plain(`${o[label]} ${row(o, store).sub || ''}`).includes(w)));
  const partial = shown.length !== all.length;
  const change = (fn) => update(key, fn);
  const insert = (o) => { change((l) => (first ? [o, ...l] : [...l, o])); setOpen(first ? 0 : all.length); };
  const close = () => { if (!all[open][label].trim()) change((l) => l.filter((_, i) => i !== open)); setOpen(-1); };
  const remove = () => {
    const [o, at] = [all[open], open];
    change((l) => l.filter((_, i) => i !== at)); setOpen(-1);
    notify(`« ${o[label] || 'Sans nom'} » supprimé.`, () => change((l) => [...l.slice(0, at), o, ...l.slice(at)]));
  };
  const item = all[open];
  const stop = item && locked?.(item, store);
  const live = item && url && JSON.parse(saved)[key].find((o) => o.id === item.id);

  return <>
    <header className="head"><div><h1>{title}</h1><p className="soft">{intro}</p></div><button className="b main" onClick={() => insert(blank(store, category))}><I id="plus" />{add}</button></header>
    <div className="tools">
      <label className="search"><I id="search" /><span className="sr">Rechercher</span><input type="search" placeholder={`Rechercher parmi ${all.length}`} value={query} onChange={(e) => setQuery(e.target.value)} /></label>
      {section === 'produits' && <select aria-label="Catégorie" value={category} onChange={(e) => setCategory(e.target.value)}><option value="">Toutes les catégories</option>{store.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>}
      {Object.keys(filters).length > 0 && <nav className="chips" aria-label="Filtres"><a href={`#${section}`} aria-current={!filters[filter] || undefined}>Tout</a>{Object.entries(filters).map(([k, [name, test]]) => <a key={k} href={`#${section}/${k}`} aria-current={k === filter || undefined}>{name} <b>{all.filter((o) => test(o, store)).length}</b></a>)}</nav>}
    </div>
    {!shown.length && <div className="empty"><I id="search" /><p>{all.length ? 'Rien ne correspond à cette recherche.' : 'La liste est vide.'}</p></div>}
    <ul className={grid ? 'grid' : 'lines'}>{shown.map(([o, i]) => {
      const { image, sub, tag } = row(o, store);
      return (
        <li key={o.id ?? i}>
          <button className="line" onClick={() => setOpen(i)}>
            {'image' in row(o, store) && <span className="thumb">{image ? <img src={image.replace(/^(\/img\/(?!marque-|restoconcept).+)\.webp$/, '$1-s.webp')} alt="" loading="lazy" /> : <I id="image" />}</span>}
            <span className="what"><strong>{o[label] || 'Sans nom'}</strong>{sub && <small>{sub}</small>}</span>
            {tag && <span className="tag">{tag}</span>}{!grid && <I id="chevron-right" />}
          </button>
          {!partial && !grid && <span className="order"><Arrows i={i} last={all.length - 1} name={o[label]} move={(a, b) => change((l) => swap(l, a, b))} /></span>}
        </li>
      );
    })}</ul>
    {item && <Drawer title={item[label] || add} close={close} actions={<>
      {live && <a className="b ghost" href={url(live)} target="_blank" rel="noopener"><I id="external-link" />Voir sur le site</a>}
      {open > 0 && <button className="b ghost" onClick={() => { change((l) => [l[open], ...l.filter((_, i) => i !== open)]); setOpen(0); }}><I id="arrow-up" />Mettre en premier</button>}
      {copy && <button className="b ghost" onClick={() => insert({ ...item, id: uid(), name: `${item.name} (copie)` })}><I id="copy" />Dupliquer</button>}
      {stop ? <small>{stop}</small> : <Confirm sure="Confirmer la suppression" onConfirm={remove}><I id="trash-2" />Supprimer</Confirm>}
    </>}><Form key={item.id ?? open} o={item} store={store} set={(patch) => change((l) => l.map((o, i) => (i === open ? { ...o, ...patch } : o)))} /></Drawer>}
  </>;
}
