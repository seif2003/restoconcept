'use client';
import { useState } from 'react';
import { Confirm, I, useAdmin } from './ui';
import { money, plain, tel } from '@/lib/shop';
import { CHASE, isLate, isNews, STATUS, toChase } from '@/lib/stats';

export const when = (date) => new Date(date).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
const whatsapp = (phone) => /^\s*(\+|00)/.test(phone) && `https://wa.me/${phone.replace(/\D/g, '').replace(/^00/, '')}`;

// A cell starting with = + - @ runs as a formula in Excel, so it is neutralised. Phone numbers are left alone.
const cell = (v) => `"${(/^[=+\-@\t\r]/.test(v) && !/^\+?[\d ().-]+$/.test(v) ? `'${v}` : v).replaceAll('"', '""')}"`;
function download(quotes) {
  const rows = [['Date', 'Statut', 'Montant', 'Nom', 'Téléphone', 'E-mail', 'Agence', 'Produits', 'Message', 'Exemple'], ...quotes.map((q) => [when(q.date), STATUS[q.status], String(q.amount ?? ''), q.name, q.phone, q.email, q.agency, q.items.map((i) => `${i.qty} x ${i.name}${i.ref ? ` (${i.ref})` : ''}${i.options?.length ? ` + ${i.options.join(' + ')}` : ''}`).join(', '), q.message, q.demo ? 'oui' : ''])];
  const url = URL.createObjectURL(new Blob([`\ufeff${rows.map((r) => r.map((v) => cell(v || '')).join(';')).join('\r\n')}`], { type: 'text/csv' }));
  Object.assign(document.createElement('a'), { href: url, download: 'demandes.csv' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const is = (status) => (q) => q.status === status && !isNews(q);
const TABS = { '': ['À traiter', is('nouvelle')], relance: ['À relancer', (q) => toChase(q)], devis: ['Devis envoyés', is('devis')], gagnees: ['Gagnées', is('gagnee')], perdues: ['Perdues', is('perdue')], toutes: ['Toutes', (q) => !isNews(q)], newsletter: ['Newsletter', isNews] };

// Saved when the field is left, not at each key.
function Amount({ value, save, currency }) {
  const [text, setText] = useState(value ?? '');
  const send = () => { const n = text === '' ? null : Number(text); if (n !== (value ?? null)) save(n); };
  return <label className="amount"><span>Montant ({currency || 'devise'})</span><input type="number" min="0" step="any" value={text} onChange={(e) => setText(e.target.value)} onBlur={send} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} /></label>;
}

export default function Requests({ filter }) {
  const { store, quotes, setQuotes, api } = useAdmin();
  const [query, setQuery] = useState('');
  const [failed, setFailed] = useState('');
  const [most, setMost] = useState(40);
  const tab = TABS[filter] ? filter : '';
  const words = plain(query).split(/\s+/).filter(Boolean);
  const shown = quotes.filter((q) => TABS[tab][1](q) && words.every((w) => plain([q.name, q.phone, q.email, q.agency, q.message, ...q.items.flatMap((i) => [i.name, i.ref])].join(' ')).includes(w)));
  const act = async (data) => { setFailed(''); try { setQuotes((await api('POST', '/api/admin/quote', data)).quotes); } catch (e) { setFailed(e.message); } };
  return <>
    <header className="head"><div><h1>Demandes de devis</h1><p className="soft">Le statut et le montant alimentent le tableau de bord.</p></div><button className="b" disabled={!shown.length} onClick={() => download(shown)}><I id="download" />Exporter pour Excel</button></header>
    <div className="tools">
      <label className="search"><I id="search" /><span className="sr">Rechercher</span><input type="search" placeholder="Nom, téléphone, produit…" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
      <nav className="chips" aria-label="Filtres">{Object.entries(TABS).map(([k, [name, test]]) => <a key={k} href={`#demandes${k && `/${k}`}`} aria-current={k === tab || undefined}>{name} <b>{quotes.filter((q) => test(q)).length}</b></a>)}</nav>
    </div>
    {tab === 'relance' && <p className="soft">Devis envoyés depuis plus de {CHASE} jours, sans décision du client.</p>}
    {failed && <p className="bad" role="alert">{failed}</p>}
    {!shown.length && <div className="empty"><I id="inbox" /><p>{query ? 'Aucune demande ne correspond.' : tab ? 'Aucune demande ici.' : 'Aucune demande en attente.'}</p></div>}
    <div className="stack">{shown.slice(0, most).map((q) => (
      <article className="card request" key={q.id}>
        <header><div><h2>{q.name}</h2><small>{when(q.date)}{q.agency && ` · Agence ${q.agency}`}</small></div><div className="bar">{q.demo && <span className="tag">Exemple</span>}{isLate(q) && <span className="tag late"><I id="triangle-alert" />En retard</span>}</div></header>
        <div className="bar">
          {q.phone && <a className="b" href={tel(q.phone)}><I id="phone" />{q.phone}</a>}
          {q.phone && whatsapp(q.phone) && <a className="b" href={whatsapp(q.phone)} target="_blank" rel="noopener"><I id="message-circle" />WhatsApp</a>}
          {q.email && <a className="b" href={`mailto:${q.email}?subject=${encodeURIComponent('Votre demande de devis')}`}><I id="mail" />{q.email}</a>}
        </div>
        {q.items.length > 0 && <ul>{q.items.map((i, n) => <li key={n}><b>{i.qty} ×</b> {i.id ? <a href={`#produits/${i.id}`}>{i.name}</a> : i.name}{i.ref && <small>Réf. {i.ref}</small>}{i.options?.map((o) => <small key={o}>+ {o}</small>)}{i.price != null && <small>{money(i.price * i.qty, store.site)} HT au catalogue</small>}</li>)}</ul>}
        {q.message && <blockquote>{q.message}</blockquote>}
        <footer className="bar">
          {!isNews(q) && <div className="choice" role="group" aria-label="Statut"><div>{Object.entries(STATUS).map(([k, name]) => <button key={k} aria-pressed={k === q.status} onClick={() => k !== q.status && act({ id: q.id, status: k })}>{name}</button>)}</div></div>}
          {!isNews(q) && q.status !== 'nouvelle' && <Amount key={q.amount} value={q.amount} currency={store.site.currency} save={(amount) => act({ id: q.id, amount })} />}
          <Confirm className="b danger last" sure="Supprimer définitivement" onConfirm={() => act({ id: q.id, remove: true })}><I id="trash-2" />Supprimer</Confirm>
        </footer>
      </article>
    ))}</div>
    {shown.length > most && <p><button className="b" onClick={() => setMost(most + 40)}>Afficher plus ({shown.length - most})</button></p>}
  </>;
}
