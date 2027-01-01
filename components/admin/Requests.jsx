'use client';
import { useState } from 'react';
import { Confirm, I, useAdmin } from './ui';
import { plain, tel } from '@/lib/shop';

export const when = (date) => new Date(date).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' });
const whatsapp = (phone) => /^\s*(\+|00)/.test(phone) && `https://wa.me/${phone.replace(/\D/g, '').replace(/^00/, '')}`;

// A cell starting with = + - @ runs as a formula in Excel, so it is neutralised. Phone numbers are left alone.
const cell = (v) => `"${(/^[=+\-@\t\r]/.test(v) && !/^\+?[\d ().-]+$/.test(v) ? `'${v}` : v).replaceAll('"', '""')}"`;
function download(quotes) {
  const rows = [['Date', 'État', 'Nom', 'Téléphone', 'E-mail', 'Agence', 'Produits', 'Message'], ...quotes.map((q) => [when(q.date), q.done ? 'Traitée' : 'À traiter', q.name, q.phone, q.email, q.agency, q.items.map((i) => `${i.qty} x ${i.name}`).join(', '), q.message])];
  const url = URL.createObjectURL(new Blob([`\ufeff${rows.map((r) => r.map((v) => cell(v || '')).join(';')).join('\r\n')}`], { type: 'text/csv' }));
  Object.assign(document.createElement('a'), { href: url, download: 'demandes.csv' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const TABS = { '': ['À traiter', (q) => !q.done], traitees: ['Traitées', (q) => q.done], toutes: ['Toutes', () => true] };

export default function Requests({ filter }) {
  const { quotes, setQuotes, api } = useAdmin();
  const [query, setQuery] = useState('');
  const [failed, setFailed] = useState('');
  const tab = TABS[filter] ? filter : '';
  const words = plain(query).split(/\s+/).filter(Boolean);
  const shown = quotes.filter((q) => TABS[tab][1](q) && words.every((w) => plain([q.name, q.phone, q.email, q.agency, q.message, ...q.items.map((i) => i.name)].join(' ')).includes(w)));
  const act = async (data) => { setFailed(''); try { setQuotes((await api('POST', '/api/admin/quote', data)).quotes); } catch (e) { setFailed(e.message); } };
  return <>
    <header className="head"><div><h1>Demandes de devis</h1><p className="soft">Envoyées par les visiteurs depuis le site.</p></div><button className="b" disabled={!shown.length} onClick={() => download(shown)}><I id="download" />Exporter pour Excel</button></header>
    <div className="tools">
      <label className="search"><I id="search" /><span className="sr">Rechercher</span><input type="search" placeholder="Nom, téléphone, produit…" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
      <nav className="chips" aria-label="Filtres">{Object.entries(TABS).map(([k, [name, test]]) => <a key={k} href={`#demandes${k && `/${k}`}`} aria-current={k === tab || undefined}>{name} <b>{quotes.filter(test).length}</b></a>)}</nav>
    </div>
    {failed && <p className="bad" role="alert">{failed}</p>}
    {!shown.length && <div className="empty"><I id="inbox" /><p>{query ? 'Aucune demande ne correspond.' : tab ? 'Aucune demande ici.' : 'Aucune demande en attente.'}</p></div>}
    <div className="stack">{shown.map((q) => (
      <article className={`card request ${q.done ? 'done' : ''}`} key={q.id}>
        <header><div><h2>{q.name}</h2><small>{when(q.date)}{q.agency && ` · Agence ${q.agency}`}</small></div><span className={`tag ${q.done ? '' : 'new'}`}>{q.done ? 'Traitée' : 'À traiter'}</span></header>
        <div className="bar">
          {q.phone && <a className="b" href={tel(q.phone)}><I id="phone" />{q.phone}</a>}
          {q.phone && whatsapp(q.phone) && <a className="b" href={whatsapp(q.phone)} target="_blank" rel="noopener"><I id="message-circle" />WhatsApp</a>}
          {q.email && <a className="b" href={`mailto:${q.email}?subject=${encodeURIComponent('Votre demande de devis')}`}><I id="mail" />{q.email}</a>}
        </div>
        {q.items.length > 0 && <ul>{q.items.map((i, n) => <li key={n}><b>{i.qty} ×</b> {i.name}</li>)}</ul>}
        {q.message && <blockquote>{q.message}</blockquote>}
        <footer className="bar"><button className="b main" onClick={() => act({ id: q.id, done: !q.done })}><I id={q.done ? 'undo-2' : 'check'} />{q.done ? 'Rouvrir' : 'Marquer traitée'}</button><Confirm sure="Supprimer définitivement" onConfirm={() => act({ id: q.id, remove: true })}><I id="trash-2" />Supprimer</Confirm></footer>
      </article>
    ))}</div>
  </>;
}
