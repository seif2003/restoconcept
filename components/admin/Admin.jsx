'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Assistant from './Assistant';
import Dashboard from './Dashboard';
import List, { LISTS } from './Lists';
import Products from './Products';
import Requests from './Requests';
import Sections from './Sections';
import Site from './Site';
import { Confirm, Ctx, I } from './ui';
import { isNews } from '@/lib/stats';

const MENU = [
  ['', [['accueil', 'Tableau de bord', 'house'], ['demandes', 'Demandes', 'inbox']]],
  ['Catalogue', [['produits', 'Produits', 'package'], ['categories', 'Catégories', 'layout-grid'], ['marques', 'Marques', 'award'], ['metiers', 'Métiers', 'store']]],
  ['Site', [['site', 'Identité et accueil', 'palette'], ['agences', 'Agences', 'map-pin'], ['services', 'Services', 'wrench'], ['conseils', 'Conseils', 'pencil'], ['informations', 'Informations', 'link']]],
  ['Conseil', [['assistant', 'Assistant IA', 'bot']]],
];

function Login({ again, done, api }) {
  const box = useRef();
  const [failed, setFailed] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { const d = box.current; d.showModal(); return () => d.close(); }, []);
  return (
    <dialog className="login" ref={box} aria-labelledby="login-title" onCancel={(e) => e.preventDefault()}>
      <form className="stack" onSubmit={async (e) => {
        e.preventDefault(); setBusy(true); setFailed('');
        try { await api('POST', '/api/login', { password: e.target.password.value }); await done(); } catch (err) { setFailed(err.message); }
        setBusy(false);
      }}>
        {!again && <img className="login-logo" src="/img/restoconcept-logo.webp" alt="Restoconcept" />}<h1 id="login-title">Back office</h1>{again && <p className="soft">Votre session a expiré. Reconnectez-vous : vos modifications sont toujours là.</p>}
        <label className="f"><span>Mot de passe</span><input type="password" name="password" required autoFocus autoComplete="current-password" /></label>
        {failed && <p className="bad" role="alert">{failed}</p>}<button className="b main" disabled={busy}>{busy ? 'Connexion…' : 'Se connecter'}</button>
      </form>
    </dialog>
  );
}

export default function Admin() {
  const [store, setStore] = useState(null);
  const [saved, setSaved] = useState(''); // JSON of what the server holds
  const [quotes, setQuotes] = useState([]);
  const [tree, setTree] = useState([]);
  const [counts, setCounts] = useState({});
  const [hasKey, setHasKey] = useState(true);
  const [locked, setLocked] = useState(false);
  const [broken, setBroken] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);
  const [version, setVersion] = useState(0); // redraws the forms after « Annuler »
  const [menu, setMenu] = useState(false);
  const [hash, setHash] = useState('');

  const api = useCallback(async (method, url, data, type = 'application/json') => {
    const r = await fetch(url, { method, headers: { 'content-type': type }, body: data instanceof Blob ? data : data && JSON.stringify(data) }).catch(() => { throw new Error('Serveur injoignable. Vos modifications sont encore à l’écran : réessayez.'); });
    const out = await r.json().catch(() => ({ error: 'Le serveur ne répond pas. Réessayez dans un instant.' }));
    if (r.status === 401 && url !== '/api/login') setLocked(true);
    if (!r.ok) throw new Error(out.error);
    return out;
  }, []);
  const load = useCallback(async (onlyQuotes) => {
    const { doc, quotes: q, tree: t, counts: c, hasKey: k } = await api('GET', '/api/admin/store');
    setQuotes(q); setTree(t); setCounts(c); setHasKey(k); setLocked(false); setError('');
    if (!onlyQuotes) { setStore(doc); setSaved(JSON.stringify(doc)); }
  }, [api]);

  const dirty = useMemo(() => !!store && JSON.stringify(store) !== saved, [store, saved]);
  const save = async () => {
    if (saving || !dirty) return;
    setSaving(true); setError(''); setNotice(null);
    try { await api('PUT', '/api/admin/store', store); setSaved(JSON.stringify(store)); setNotice({ text: 'Enregistré. Le site est à jour.' }); } catch (e) { setError(e.message); }
    setSaving(false);
  };
  const latest = useRef(); latest.current = { save, dirty, ready: !!store };

  useEffect(() => {
    load().catch((e) => setBroken(e.message));
    const go = () => { setHash(decodeURIComponent(location.hash.slice(1))); setMenu(false); };
    const moved = () => { go(); scrollTo({ top: 0, behavior: 'instant' }); };
    const keys = (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); latest.current.save(); } if (e.key === 'Escape') setMenu(false); };
    const leave = (e) => { if (latest.current.dirty) e.preventDefault(); };
    const back = () => { if (!document.hidden && latest.current.ready) load(true).catch(() => {}); }; // new requests
    go();
    addEventListener('hashchange', moved); addEventListener('keydown', keys); addEventListener('beforeunload', leave); document.addEventListener('visibilitychange', back);
    return () => { removeEventListener('hashchange', moved); removeEventListener('keydown', keys); removeEventListener('beforeunload', leave); document.removeEventListener('visibilitychange', back); };
  }, [load]);
  useEffect(() => { if (!notice) return; const t = setTimeout(() => setNotice(null), notice.undo ? 9000 : 4000); return () => clearTimeout(t); }, [notice]);

  const login = locked && <Login api={api} again={!!store} done={() => load(!!store)} />;
  if (!store) return <main className="bo wait">{login || <p>{broken || 'Chargement…'}</p>}</main>;

  const [section, filter = ''] = hash.split('/');
  const Page = { demandes: Requests, produits: Products, categories: Sections, site: Site, assistant: Assistant }[section] || (LISTS[section] ? List : Dashboard);
  const waiting = quotes.filter((q) => q.status === 'nouvelle' && !isNews(q)).length;
  const at = Page === Dashboard ? 'accueil' : section;
  const value = { store, saved, tree, setTree, counts, load, quotes, setQuotes, hasKey, api, dirty, saving, save, error, update: (key, fn) => setStore((s) => ({ ...s, [key]: fn(s[key]) })), notify: (text, undo) => setNotice({ text, undo }) };
  return (
    <Ctx.Provider value={value}>
      <div className="bo shell">
        <header className="phone-bar"><button className="ib" aria-expanded={menu} aria-controls="side" aria-label="Menu" onClick={() => setMenu(!menu)}><I id={menu ? 'x' : 'menu'} /></button><strong>{MENU.flatMap(([, l]) => l).find(([k]) => k === at)[1]}</strong></header>
        <nav id="side" className={`side ${menu ? 'open' : ''}`} aria-label="Rubriques">
          {store.site.logo ? <img className="side-logo" src={store.site.logo} alt={store.site.brand} /> : <strong className="side-logo">{store.site.brand}</strong>}
          {MENU.map(([group, links]) => <div key={group}>{group && <h2>{group}</h2>}{links.map(([k, name, icon]) => <a key={k} href={`#${k}`} aria-current={k === at ? 'page' : undefined}><I id={icon} />{name}{k === 'demandes' && waiting > 0 && <b>{waiting}</b>}</a>)}</div>)}
          <div className="side-end"><a href="/" target="_blank"><I id="external-link" />Voir le site</a><button onClick={async () => { await api('POST', '/api/admin/logout').catch(() => {}); location.reload(); }}><I id="log-out" />Se déconnecter</button></div>
        </nav>
        <main className="page" key={`${at}-${version}`}><Page section={section} filter={filter} /></main>
        <div className={`savebar ${dirty || notice || error ? 'up' : ''}`}>
          <p role="status">{error || notice?.text || (dirty ? 'Modifications non enregistrées' : '')}</p>
          {notice?.undo && <button className="b" onClick={() => { notice.undo(); setNotice(null); }}><I id="undo-2" />Rétablir</button>}
          {dirty && <><Confirm className="b" sure="Tout annuler ?" disabled={saving} onConfirm={() => { setStore(JSON.parse(saved)); setError(''); setNotice(null); setVersion(version + 1); }}>Annuler</Confirm><button className="b main" disabled={saving} onClick={save}>{saving ? 'Enregistrement…' : 'Enregistrer'}</button></>}
        </div>
      </div>
      {login}
    </Ctx.Provider>
  );
}
