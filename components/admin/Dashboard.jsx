'use client';
import { useMemo } from 'react';
import { when } from './Requests';
import { Confirm, I, useAdmin } from './ui';
import { onMap } from '@/lib/map';
import { CHASE, isNews, LATE, PERIODS, STATUS, stats } from '@/lib/stats';

const n = (count, one, more) => `${count.toLocaleString('fr-FR')} ${count > 1 ? more : one}`;
const percent = (r) => (r === null ? '–' : `${Math.round(r * 100)} %`);
const delay = (h) => (h === null ? '–' : h < 1 ? 'Moins d’1 h' : h < 48 ? `${Math.round(h)} h` : `${Math.round(h / 24)} jours`);
const day = (t) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

// change: « + » is good unless less is better. Colour never stands alone: an arrow and words say it too.
function Tile({ label, value, change, less, unit = ' %', note }) {
  const flat = !change || Math.abs(change) < 0.5;
  return <div className="tile"><span>{label}</span><strong>{value}</strong>
    {change === null || change === undefined ? <small>{note}</small> : <small className={flat ? '' : change > 0 === !less ? 'up' : 'down'}>{!flat && <I id={change > 0 ? 'arrow-up' : 'arrow-down'} />}{flat ? 'Stable' : `${change > 0 ? '+' : '−'}${Math.abs(Math.round(change))}${unit}`} par rapport à avant</small>}
  </div>;
}

const Table = ({ head, rows }) => <div className="table"><table><thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map((r) => <tr key={r[0]}>{r.map((c, i) => (i ? <td key={i}>{c}</td> : <th key={i} scope="row">{c}</th>))}</tr>)}</tbody></table></div>;

function Columns({ series }) {
  const most = Math.max(...series.map((s) => s.count), 1);
  const step = [1, 2, 5, 10, 20, 50, 100, 200, 500].find((s) => most / s <= 4) || 1000;
  const top = Math.ceil(most / step) * step;
  const every = Math.ceil(series.length / 7);
  const name = (s) => (s.to - s.from > 1.5 * 864e5 ? `Du ${day(s.from)} au ${day(s.to)}` : day(s.to));
  return <>
    <div className="columns" aria-hidden="true">
      {Array.from({ length: top / step + 1 }, (_, i) => <i className="rule" key={i} style={{ bottom: `${(i * step * 100) / top}%` }}><b>{i * step}</b></i>)}
      <div className="plot">{series.map((s, i) => <div className={`col ${i > series.length / 2 ? 'end' : ''}`} key={s.from}><span style={{ height: `${(s.count * 100) / top}%` }} />{i % every === 0 && <em>{day(s.to - s.from > 1.5 * 864e5 ? s.from : s.to)}</em>}<div className="tip"><strong>{n(s.count, 'demande', 'demandes')}</strong>{name(s)}</div></div>)}</div>
    </div>
    <details><summary>Voir en tableau</summary><Table head={['Période', 'Demandes']} rows={series.map((s) => [name(s), s.count])} /></details>
  </>;
}

// One bar per row, its number at the tip, the detail on hover or focus.
function Bars({ rows, empty }) {
  const most = Math.max(...rows.map((r) => r.count), 1);
  if (!rows.length) return <p className="soft">{empty}</p>;
  return <ul className="bars">{rows.map((r) => <li key={r.key ?? r.name}><a href={r.href}><span>{r.name}</span><span className="track"><i style={{ width: `${(r.count / most) * 85}%` }} /><b>{r.count}</b></span><div className="tip"><strong>{n(r.count, 'demande', 'demandes')}</strong>{r.detail}</div></a></li>)}</ul>;
}

export default function Dashboard({ filter }) {
  const { store, quotes, setQuotes, hasKey, api, notify, tree, counts } = useAdmin();
  const { brands, agencies, site, chatbot } = store;
  const categories = useMemo(() => tree.filter((s) => !s.parent), [tree]);
  const days = PERIODS[filter] ? Number(filter) : 91;
  const s = useMemo(() => stats(quotes, { categories, agencies }, days), [quotes, categories, agencies, days]);
  const money = (v) => `${Math.round(v).toLocaleString('fr-FR')} ${site.currency}`;
  const change = (k) => (s.before?.[k] && s.now[k] !== null ? ((s.now[k] - s.before[k]) / s.before[k]) * 100 : null);
  const demo = quotes.filter((q) => q.demo).length;
  const waiting = quotes.filter((q) => q.status === 'nouvelle' && !isNews(q));
  const topSale = s.perAgency.filter((a) => a.sales).sort((a, b) => b.sales - a.sales)[0];

  const decide = [
    s.late > 0 && [`Répondre à ${n(s.late, 'demande en retard', 'demandes en retard')}`, `Sans réponse depuis plus de ${LATE} h`, 'demandes'],
    s.chase.count > 0 && [`Relancer ${n(s.chase.count, 'devis', 'devis')}`, `${money(s.chase.amount)} en attente depuis plus de ${CHASE} jours`, 'demandes/relance'],
    s.weak && [`Aider l’agence ${s.weak.name} à conclure`, `${percent(s.weak.rate)} de demandes gagnées, contre ${percent(s.now.rate)} en moyenne`, 'agences'],
    s.rising && [`Mettre en avant le rayon ${s.rising.category.name}`, `${s.rising.count} demandes, contre ${s.rising.before} sur la période d’avant`, 'site'],
  ].filter(Boolean);
  const miss = (list, test, one, more, to) => { const c = list.filter(test).length; return c > 0 && [n(c, one, more), to]; };
  const todo = [
    !hasKey && ['L’assistant n’a pas de clé OpenAI', 'assistant'], hasKey && !chatbot.enabled && ['L’assistant est masqué sur le site', 'assistant'],
    !site.email && !site.phone && ['Le site n’a ni téléphone ni e-mail', 'site'],
    counts.noPhoto > 0 && [n(counts.noPhoto, 'produit sans photo', 'produits sans photo'), 'produits/sans-photo'], counts.noText > 0 && [n(counts.noText, 'produit sans description', 'produits sans description'), 'produits/sans-texte'], counts.noPrice > 0 && [n(counts.noPrice, 'produit sans prix', 'produits sans prix'), 'produits/sans-prix'],
    miss(categories, (c) => !c.n, 'rayon sans produit', 'rayons sans produit', 'categories'), miss(categories, (c) => !c.hasText, 'rayon sans texte pour Google', 'rayons sans texte pour Google', 'categories'),
    miss(brands, (b) => !b.image, 'marque sans logo', 'marques sans logo', 'marques/sans-logo'), miss(agencies, (a) => !a.address, 'agence sans adresse', 'agences sans adresse', 'agences/sans-adresse'), miss(agencies, (a) => !onMap(a), 'agence absente de la carte', 'agences absentes de la carte', 'agences/sans-position'),
  ].filter(Boolean);

  return <>
    <header className="head"><div><h1>Tableau de bord</h1><p className="soft">Toutes les demandes reçues par le site, comparées à la période d’avant.</p></div></header>
    {demo > 0 && <div className="warn"><I id="triangle-alert" /><p><strong>Chiffres fictifs.</strong> {n(demo, 'demande inventée est mélangée', 'demandes inventées sont mélangées')} aux vraies pour montrer ce tableau. Ne décidez rien avec avant de les avoir supprimées.</p><Confirm className="b" sure="Supprimer les exemples ?" onConfirm={() => api('POST', '/api/admin/quote', { demo: 'remove' }).then((r) => setQuotes(r.quotes), (e) => notify(e.message))}>Supprimer</Confirm></div>}
    <nav className="chips period" aria-label="Période">{Object.entries(PERIODS).map(([k, p]) => <a key={k} href={`#accueil/${k}`} aria-current={Number(k) === days || undefined}>{p.name}</a>)}</nav>
    <div className="tiles">
      <Tile label="Demandes" value={s.now.count.toLocaleString('fr-FR')} change={change('count')} note="Pas encore de comparaison" />
      <Tile label="Ventes gagnées" value={money(s.now.sales)} change={change('sales')} note="Montant des demandes gagnées" />
      <Tile label="Taux de réussite" value={percent(s.now.rate)} unit=" points" change={s.before && s.before.rate !== null && s.now.rate !== null ? (s.now.rate - s.before.rate) * 100 : null} note="Parmi celles qui sont décidées" />
      <Tile label="Délai de réponse" value={delay(s.now.hours)} change={change('hours')} less note="Délai médian" />
    </div>
    <div className="board">
      <section className="card wide"><h2>Demandes reçues</h2><Columns series={s.series} /></section>
      <section className="card"><h2>À décider</h2>{decide.length ? <ul className="links">{decide.map(([text, why, to]) => <li key={text}><a href={`#${to}`}><span><strong>{text}</strong><small>{why}</small></span><I id="chevron-right" /></a></li>)}</ul> : <p className="soft">Rien d’urgent. Les conseils apparaissent ici quand les demandes arrivent.</p>}</section>
    </div>
    <div className="cards">
      <section className="card"><h2>Produits les plus demandés</h2><p className="soft">Nombre de demandes qui contiennent le produit.</p><Bars empty="Aucun produit demandé sur cette période." rows={s.topProducts.slice(0, 8).map((p) => ({ key: p.id, name: p.name, count: p.count, detail: `${n(p.qty, 'appareil', 'appareils')} au total`, href: `#produits/${p.id}` }))} /></section>
      <section className="card"><h2>Rayons les plus demandés</h2><p className="soft">Nombre de demandes qui touchent le rayon.</p><Bars empty="Aucun rayon demandé sur cette période." rows={s.topCategories.slice(0, 8).map((c) => ({ name: c.category.name, count: c.count, detail: `${c.before} sur la période d’avant`, href: `#categories/${c.category.id}` }))} /></section>
      <div className="stack">
      <section className="card"><h2>Où en sont les demandes</h2><p className="soft">Demandes de la période, par statut.</p><Bars rows={s.pipeline.map((p) => ({ name: STATUS[p.status], count: p.count, detail: p.status === 'nouvelle' ? 'Pas encore chiffrées' : money(p.amount), href: `#demandes${{ nouvelle: '', devis: '/devis', gagnee: '/gagnees', perdue: '/perdues' }[p.status]}` }))} /></section>
      <section className="card"><h2>En attente de réponse</h2>
        {waiting.length ? <ul className="links">{waiting.slice(0, 5).map((q) => <li key={q.id}><a href="#demandes"><span><strong>{q.name}</strong><small>{when(q.date)}{q.items.length > 0 && ` · ${n(q.items.length, 'produit', 'produits')}`}</small></span><I id="chevron-right" /></a></li>)}</ul> : <p className="soft">Aucune demande en attente.</p>}</section>
      </div>
      <div className="stack">
      <section className="card"><h2>Agences</h2><p className="soft">{topSale ? `${topSale.name} réalise le plus de ventes.` : 'Aucune vente gagnée sur cette période.'}</p><Table head={['Agence', 'Demandes', 'Gagnées', 'Réponse', 'Ventes']} rows={s.perAgency.map((a) => [a.name, a.count, percent(a.rate), delay(a.hours), money(a.sales)])} /></section>
      <section className="card"><h2>Site à compléter</h2>
        {todo.length ? <ul className="links">{todo.map(([text, to]) => <li key={to + text}><a href={`#${to}`}><span>{text}</span><I id="chevron-right" /></a></li>)}</ul> : <p className="soft">Tout est renseigné.</p>}</section>
      </div>
    </div>
  </>;
}
