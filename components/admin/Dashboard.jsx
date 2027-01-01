'use client';
import { when } from './Requests';
import { I, useAdmin } from './ui';
import { onMap } from '@/lib/map';

const n = (count, one, more) => (count === 1 ? `1 ${one}` : `${count} ${more}`);

export default function Dashboard() {
  const { store, quotes, hasKey } = useAdmin();
  const { products, categories, brands, agencies, site, chatbot } = store;
  const waiting = quotes.filter((q) => !q.done);
  const miss = (list, test, one, more, to) => { const c = list.filter(test).length; return c > 0 && [n(c, one, more), to]; };
  const todo = [
    !hasKey && ['L’assistant n’a pas de clé OpenAI', 'assistant'], hasKey && !chatbot.enabled && ['L’assistant est masqué sur le site', 'assistant'],
    !site.email && !site.phone && ['Le site n’a ni téléphone ni e-mail', 'site'],
    miss(products, (p) => !p.image, 'produit sans photo', 'produits sans photo', 'produits/sans-photo'), miss(products, (p) => !p.description, 'produit sans description', 'produits sans description', 'produits/sans-texte'),
    miss(categories, (c) => !products.some((p) => p.category === c.id), 'catégorie sans produit', 'catégories sans produit', 'categories/vides'), miss(categories, (c) => !c.text, 'catégorie sans texte pour Google', 'catégories sans texte pour Google', 'categories/sans-texte'),
    miss(brands, (b) => !b.image, 'marque sans logo', 'marques sans logo', 'marques/sans-logo'), miss(agencies, (a) => !a.address, 'agence sans adresse', 'agences sans adresse', 'agences/sans-adresse'), miss(agencies, (a) => !onMap(a), 'agence absente de la carte', 'agences absentes de la carte', 'agences/sans-position'),
  ].filter(Boolean);
  return <>
    <header className="head"><div><h1>Tableau de bord</h1></div><a className="b" href="/" target="_blank"><I id="external-link" />Voir le site</a></header>
    <div className="stats">{[['demandes', waiting.length, 'Demandes à traiter'], ['produits', products.length, 'Produits'], ['categories', categories.length, 'Catégories'], ['marques', brands.length, 'Marques']].map(([to, count, name]) => <a key={to} href={`#${to}`}><strong>{count}</strong>{name}</a>)}</div>
    <div className="cards">
      <section className="card"><h2>Dernières demandes</h2>
        {waiting.length ? <ul className="links">{waiting.slice(0, 5).map((q) => <li key={q.id}><a href="#demandes"><span><strong>{q.name}</strong><small>{when(q.date)}{q.items.length > 0 && ` · ${n(q.items.length, 'produit', 'produits')}`}</small></span><I id="chevron-right" /></a></li>)}</ul> : <p className="soft">Aucune demande en attente.</p>}</section>
      <section className="card"><h2>À compléter</h2>
        {todo.length ? <ul className="links">{todo.map(([text, to]) => <li key={to + text}><a href={`#${to}`}><span>{text}</span><I id="chevron-right" /></a></li>)}</ul> : <p className="soft">Tout est renseigné.</p>}</section>
    </div>
  </>;
}
