'use client';
// Form pieces of the back office.
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { locate, onMap, place } from '@/lib/map';
import { meta } from '@/lib/seo';
import { label as brandRef, plain, small } from '@/lib/shop';

export const Ctx = createContext();
export const useAdmin = () => useContext(Ctx);

export const I = ({ id }) => <svg className="i" aria-hidden="true"><use href={`/img/admin-icons.svg#${id}`} /></svg>;

export const Field = ({ label, hint, children }) => <label className="f"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
export const Text = ({ label, hint, value, onChange, ...rest }) => <Field label={label} hint={hint}><input value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest} /></Field>;
export const Area = ({ label, hint, value, onChange, rows = 3, ...rest }) => <Field label={label} hint={hint}><textarea rows={rows} value={value ?? ''} onChange={(e) => onChange(e.target.value)} {...rest} /></Field>;
export const Num = ({ label, hint, value, onChange, ...rest }) => <Field label={label} hint={hint}><input type="number" step="any" value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))} {...rest} /></Field>;
export const Select = ({ label, hint, value, onChange, options }) => <Field label={label} hint={hint}><select value={value ?? ''} onChange={(e) => onChange(e.target.value)}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></Field>;
export const Card = ({ title, text, children }) => <section className="card"><h2>{title}</h2>{text && <p className="soft">{text}</p>}<div className="stack">{children}</div></section>;
export const Switch = ({ label, hint, value, onChange }) => <label className="switch"><input type="checkbox" role="switch" checked={!!value} onChange={(e) => onChange(e.target.checked)} /><span>{label}{hint && <small>{hint}</small>}</span></label>;

export function Choice({ label, hint, value, onChange, options }) {
  return (
    <fieldset className="choice"><legend>{label}</legend>
      <div>{options.map(([v, t]) => <button type="button" key={v} aria-pressed={v === value} onClick={() => onChange(v)}>{t}</button>)}</div>
      {hint && <small>{hint}</small>}
    </fieldset>
  );
}

// A first click arms the button, a second one within four seconds acts.
export function Confirm({ children, sure = 'Confirmer ?', onConfirm, className = 'b danger', ...rest }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(false), 4000); return () => clearTimeout(t); }, [armed]);
  return <button type="button" className={`${className} ${armed ? 'armed' : ''}`} onClick={() => { if (armed) onConfirm(); setArmed(!armed); }} {...rest}>{armed ? sure : children}</button>;
}

export const swap = (list, i, j) => { const next = [...list]; [next[i], next[j]] = [next[j], next[i]]; return next; };
export const Arrows = ({ i, last, move, name }) => <>
  <button type="button" className="ib" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={`Monter ${name}`}><I id="arrow-up" /></button>
  <button type="button" className="ib" disabled={i === last} onClick={() => move(i, i + 1)} aria-label={`Descendre ${name}`}><I id="arrow-down" /></button>
</>;

// Short texts edited one by one. Pasting several lines fills several rows.
export function Rows({ label, hint, value, onChange, max = 50, placeholder, add = 'Ajouter', maxLength = 200 }) {
  const [rows, setRows] = useState(value);
  const box = useRef();
  const focus = useRef(-1);
  useEffect(() => { if (focus.current >= 0) box.current.querySelectorAll('input')[focus.current]?.focus(); focus.current = -1; }, [rows]);
  const apply = (next, at = -1) => { focus.current = at; setRows(next); onChange(next.map((r) => r.trim()).filter(Boolean)); };
  const insert = (i) => { if (rows.length < max) apply([...rows.slice(0, i), '', ...rows.slice(i)], i); };
  return (
    <fieldset className="rows" ref={box}><legend>{label} <span>{rows.length}/{max}</span></legend>
      {hint && <small>{hint}</small>}
      {rows.map((row, i) => (
        <div className="row-edit" key={i}>
          <input aria-label={`${label}, ligne ${i + 1}`} value={row} placeholder={placeholder} maxLength={maxLength}
            onChange={(e) => apply(rows.map((r, n) => (n === i ? e.target.value : r)))}
            onKeyDown={(e) => {
              if (e.key === 'Enter') { e.preventDefault(); insert(i + 1); }
              if (e.key === 'Backspace' && !row) { e.preventDefault(); apply(rows.filter((_, n) => n !== i), Math.max(0, i - 1)); }
            }}
            onPaste={(e) => {
              const lines = e.clipboardData.getData('text').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
              if (lines.length > 1) { e.preventDefault(); apply([...rows.slice(0, i), ...(row ? [row] : []), ...lines, ...rows.slice(i + 1)].slice(0, max)); }
            }} />
          <Arrows i={i} last={rows.length - 1} name={row || 'la ligne'} move={(a, b) => apply(swap(rows, a, b))} />
          <button type="button" className="ib" onClick={() => apply(rows.filter((_, n) => n !== i))} aria-label={`Retirer ${row || 'la ligne'}`}><I id="x" /></button>
        </div>
      ))}
      <button type="button" className="b ghost" disabled={rows.length >= max} onClick={() => insert(rows.length)}><I id="plus" />{add}</button>
    </fieldset>
  );
}

// Phone photos are several megabytes: shrink them in the browser before sending.
async function shrink(file) {
  const picture = await createImageBitmap(file).catch(() => { throw new Error('Cette image ne peut pas être lue. Utilisez un fichier JPG, PNG ou WebP.'); });
  const ratio = Math.min(1, 1600 / Math.max(picture.width, picture.height));
  if (ratio === 1 && file.size < 400e3 && /^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(picture.width * ratio), height: Math.round(picture.height * ratio) });
  canvas.getContext('2d').drawImage(picture, 0, 0, canvas.width, canvas.height);
  const as = (type) => new Promise((done) => canvas.toBlob(done, type, 0.86));
  const light = await as('image/webp'); // Safari answers with a PNG, which can stay too heavy
  return light.size < 3.5e6 ? light : as('image/jpeg');
}

export function ImageField({ label, hint, value, onChange }) {
  const { api } = useAdmin();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState('');
  const latest = useRef(); latest.current = onChange;
  const send = async (file) => {
    if (!file) return;
    setBusy(true); setFailed('');
    try { const light = await shrink(file); latest.current((await api('POST', '/api/admin/upload', light, light.type)).url); } catch (e) { setFailed(e.message); }
    setBusy(false);
  };
  return (
    <div className="f"><span>{label}</span>
      <div className="image-field" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); send(e.dataTransfer.files[0]); }}>
        <div className="preview">{value ? <img src={value} alt="Image actuelle" /> : <I id="image" />}</div>
        <div><label className="b"><input className="sr" type="file" accept="image/*" disabled={busy} onChange={(e) => { send(e.target.files[0]); e.target.value = ''; }} />{busy ? 'Envoi…' : value ? 'Remplacer' : 'Choisir une image'}</label>
          {value && <button type="button" className="b ghost" onClick={() => onChange('')}>Retirer</button>}
          <small>{hint || 'Ou déposez l’image ici. Elle est réduite automatiquement.'}</small>
          {failed && <p className="bad" role="alert">{failed}</p>}</div>
      </div>
    </div>
  );
}

export function MapField({ value, onChange }) {
  return (
    <div className="f"><span>Position sur la carte</span>
      <button type="button" className="picker" aria-label="Cliquez sur la carte pour placer l’agence. Au clavier, utilisez les champs latitude et longitude." onClick={(e) => {
        if (!e.detail) return; // keyboard press: there is no position
        const box = e.currentTarget.getBoundingClientRect();
        onChange(locate((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height));
      }}><img src="/img/carte.svg" alt="" width="910" height="727" />{onMap(value) && <i style={place(value)} />}</button>
      <small>{value.lat == null || value.lng == null ? 'Cliquez sur la carte pour placer l’agence. Sans position, elle apparaît seulement dans la liste.' : onMap(value) ? 'Cliquez ailleurs pour la déplacer.' : 'Cette position est en dehors de la carte : l’agence apparaît seulement dans la liste.'}</small>
      <div className="two"><Num label="Latitude" value={value.lat} onChange={(lat) => onChange({ lat })} /><Num label="Longitude" value={value.lng} onChange={(lng) => onChange({ lng })} /></div>
    </div>
  );
}

const Meter = ({ name, n, max }) => <small className={n > max ? 'over' : ''}>{name} : {n} caractères sur {max} conseillés</small>;
// What the page's own tags will say, built by the same code as the site.
export function GooglePreview({ site, page }) {
  const m = meta(site, page);
  return (
    <div className="f"><span>Aperçu dans Google</span>
      <div className="google"><cite>{m.alternates.canonical.replace('https://', '').replaceAll('/', ' › ')}</cite><strong>{m.title}</strong><p>{m.description}</p></div>
      <Meter name="Titre" n={m.title.length} max={60} />{page.description.length > 155 && <small>Google n’affiche qu’environ les 155 premiers caractères de la description.</small>}
    </div>
  );
}

// own: the saving state of a page edited on its own, instead of the site's.
export function Drawer({ title, fresh, close, actions, own, children }) {
  const admin = useAdmin();
  const { dirty, saving, save, error } = own || admin;
  const box = useRef();
  useEffect(() => { const d = box.current; d.showModal(); d.querySelector(fresh ? '.drawer-body input' : 'h2').focus(); return () => d.close(); }, []);
  return (
    <dialog className="drawer" ref={box} aria-label={title} onKeyDown={(e) => { if (own && (e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); if (dirty && !saving) save(); } }} onCancel={(e) => { if (e.target === box.current) { e.preventDefault(); close(); } }} onClick={(e) => { if (e.target === box.current) close(); }}>
      <div className="drawer-in">
        <header><h2 tabIndex="-1">{title}</h2><button className="ib" onClick={close} aria-label="Fermer"><I id="x" /></button></header>
        <div className="stack drawer-body">{children}<div className="bar">{actions}</div></div>
        <footer>{error && <p className="bad" role="alert">{error}</p>}<button className="b ghost" onClick={close}>Fermer</button><button className="b main" disabled={!dirty || saving} onClick={save}>{saving ? 'Enregistrement…' : dirty ? 'Enregistrer' : 'Enregistré'}</button></footer>
      </div>
    </dialog>
  );
}

// Two linked texts per row: a feature and its value, a document and its address.
export function Pairs({ names, hint, value, onChange }) {
  const [rows, setRows] = useState(value);
  const apply = (next) => { setRows(next); onChange(next.filter(([a, b]) => a.trim() && b.trim())); };
  const edit = (i, at, v) => apply(rows.map((r, n) => (n === i ? r.map((x, k) => (k === at ? v : x)) : r)));
  return (
    <div className="rows">{hint && <small>{hint}</small>}
      {rows.map((r, i) => <div className="row-edit" key={i}>{names.map((name, at) => <input key={name} aria-label={`${name}, ligne ${i + 1}`} placeholder={name} value={r[at]} onChange={(e) => edit(i, at, e.target.value)} />)}
        <button type="button" className="ib" aria-label={`Retirer ${r[0] || 'la ligne'}`} onClick={() => apply(rows.filter((_, n) => n !== i))}><I id="x" /></button></div>)}
      <button type="button" className="b ghost" onClick={() => setRows([...rows, ['', '']])}><I id="plus" />Ajouter</button>
    </div>
  );
}

// Type a few letters, pick in the list. Used for sections and products.
function Finder({ label, hint, placeholder, results, query, setQuery, pick }) {
  return (
    <div className="f"><span>{label}</span>
      <div className="finder"><input aria-label={label} type="search" placeholder={placeholder} value={query} onChange={(e) => setQuery(e.target.value)} />
        {query && <ul>{results?.map(({ key, name, sub, image }) => <li key={key}><button type="button" onClick={() => { pick(key); setQuery(''); }}>{image !== undefined && <span className="thumb">{image ? <img src={small(image)} alt="" /> : <I id="image" />}</span>}<span className="what"><strong>{name}</strong>{sub && <small>{sub}</small>}</span></button></li>)}{results && !results.length && <li><small>Rien ne correspond.</small></li>}</ul>}</div>
      {hint && <small>{hint}</small>}
    </div>
  );
}

export function SectionField({ label, tree, value, onChange }) {
  const [query, setQuery] = useState('');
  const byId = new Map(tree.map((s) => [s.id, s]));
  const line = (s) => { const l = []; for (let x = s; x && l.length < 12; x = byId.get(x.parent)) l.unshift(x.name); return l.join(' › '); };
  const words = plain(query).split(/\s+/).filter(Boolean);
  const results = tree.filter((s) => words.every((w) => plain(line(s)).includes(w))).slice(0, 30).map((s) => ({ key: s.id, name: s.name, sub: line(byId.get(s.parent)) }));
  return <div><Finder label={label} placeholder={value ? 'Chercher une autre catégorie…' : 'Chercher une catégorie…'} query={query} setQuery={setQuery} results={results} pick={onChange} />{byId.has(value) && <p className="picked">{line(byId.get(value))}</p>}</div>;
}

// max = 1: one product. Otherwise an ordered selection.
export function ProductField({ label, hint, value, onChange, max = 1 }) {
  const { api } = useAdmin();
  const [query, setQuery] = useState('');
  const [found, setFound] = useState(null);
  const [known, setKnown] = useState({});
  const ids = value.join(',');
  const learn = (items) => setKnown((k) => ({ ...k, ...Object.fromEntries(items.map((p) => [p.id, p])) }));
  useEffect(() => { if (ids) api('GET', `/api/admin/product?ids=${ids}`).then((d) => learn(d.items), () => {}); }, [ids, api]);
  useEffect(() => {
    if (!query.trim()) { setFound(null); return; }
    let live = true;
    const t = setTimeout(() => api('GET', `/api/admin/product?${new URLSearchParams({ q: query })}`).then((d) => { if (live) { learn(d.items); setFound(d.items); } }, () => {}), 250);
    return () => { live = false; clearTimeout(t); };
  }, [query, api]);
  const pick = (id) => onChange(max === 1 ? [id] : value.includes(id) ? value : [...value, id].slice(0, max));
  return (
    <div>
      {value.length < max || max === 1 ? <Finder label={label} hint={hint} placeholder="Nom, référence, marque…" query={query} setQuery={setQuery} results={found?.slice(0, 20).map((p) => ({ key: p.id, name: p.name, sub: brandRef(p), image: p.image }))} pick={pick} /> : <div className="f"><span>{label}</span><small>{max} produits au maximum.</small></div>}
      <ul className="lines chosen">{value.map((id, i) => { const p = known[id]; return <li key={id}><div className="line"><span className="thumb">{p?.image ? <img src={small(p.image)} alt="" /> : <I id="image" />}</span><span className="what"><strong>{p?.name || 'Produit introuvable'}</strong>{p && <small>{brandRef(p)}</small>}</span></div>
        <span className="order">{max > 1 && <Arrows i={i} last={value.length - 1} name={p?.name || id} move={(a, b) => onChange(swap(value, a, b))} />}<button type="button" className="ib" aria-label={`Retirer ${p?.name || id}`} onClick={() => onChange(value.filter((x) => x !== id))}><I id="x" /></button></span></li>; })}</ul>
    </div>
  );
}
