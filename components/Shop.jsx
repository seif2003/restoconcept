'use client';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { A, Icon, Picture } from './ui';
import Chat from './Chat';
import { lineKey, linePrice, money, productUrl } from '@/lib/shop';

const Ctx = createContext();
export const useShop = () => useContext(Ctx);

export async function post(url, data) {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) })
    .catch(() => { throw new Error('Connexion impossible. Vérifiez votre réseau et réessayez.'); });
  const out = await r.json().catch(() => ({ error: 'Le serveur ne répond pas. Réessayez dans un instant.' }));
  if (!r.ok) throw new Error(out.error);
  return out;
}

const saved = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const keep = (key, value) => { try { localStorage.setItem(key, value); } catch { /* private browsing: nothing is kept */ } };

// What the list keeps of a product: enough to show it again without asking the server.
const lineOf = (p, qty, options) => ({ key: lineKey(p.id, options), id: p.id, name: p.name, ref: p.ref, path: p.path, image: p.image, price: p.price, starts: p.starts, qty, options });
const isLine = (l) => l && typeof l.key === 'string' && typeof l.id === 'string' && typeof l.name === 'string' && Number.isInteger(l.qty) && Array.isArray(l.options);

export default function Shop({ shop, children }) {
  const { site, agencies, chatbot } = shop;
  const [cart, setCart] = useState([]);
  const [agencyIndex, setAgencyIndex] = useState(0);
  const [list, setList] = useState(null); // { message } while the quote form is open
  const [chat, setChat] = useState({ open: false, question: '' });

  // The visitor's list and agency live in their browser, so they are read after the first display.
  useEffect(() => {
    try { setCart(JSON.parse(saved('liste')).filter(isLine)); } catch { /* none, or unreadable: start empty */ }
    setAgencyIndex(Math.max(0, agencies.findIndex((a) => a.name === saved('agence'))));
  }, [agencies]);

  const changeCart = (next) => { setCart(next); keep('liste', JSON.stringify(next)); };
  const limit = (n) => Math.min(999, Math.max(1, Math.trunc(n) || 1));
  const join = (lines, line) => (lines.some((l) => l.key === line.key) ? lines.map((l) => (l.key === line.key ? { ...line, qty: limit(l.qty + line.qty) } : l)) : [...lines, line]);
  const value = {
    ...shop, cart, agencyIndex, agency: agencies[agencyIndex],
    contact: (k) => agencies[agencyIndex]?.[k] || site[k],
    chooseAgency: (i) => { setAgencyIndex(i); keep('agence', agencies[i].name); },
    // Gives back how many of this product the list now holds.
    add: (p, qty = 1, options = []) => { const next = join(cart, lineOf(p, qty, options)); changeCart(next); return next.filter((l) => l.id === p.id).reduce((n, l) => n + l.qty, 0); },
    addAll: (products) => changeCart(products.reduce((lines, p) => join(lines, lineOf(p, 1, [])), cart)),
    setQty: (key, qty) => changeCart(cart.map((l) => (l.key === key ? { ...l, qty: limit(qty) } : l))),
    remove: (key) => changeCart(cart.filter((l) => l.key !== key)),
    clear: () => changeCart([]),
    openList: (message = '') => setList({ message }),
    askChat: (question = '') => setChat({ open: true, question }),
  };
  return (
    <Ctx.Provider value={value}>
      {children}
      {list && <QuoteList message={list.message} close={() => setList(null)} />}
      <WhatsApp />
      {chatbot.enabled && <Chat open={chat.open} question={chat.question} setOpen={(open) => setChat({ open, question: '' })} />}
      <Motion />
    </Ctx.Provider>
  );
}

function QuoteList({ message, close }) {
  const { site, cart, agency, setQty, remove, clear } = useShop();
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const box = useRef();
  const path = usePathname();
  const from = useRef(path);
  useEffect(() => { if (!box.current.open) box.current.showModal(); }, []);
  useEffect(() => { if (path !== from.current) close(); }, [path]); // a product of the list was opened
  const total = cart.reduce((n, l) => n + linePrice(l) * l.qty, 0);
  const partial = cart.some((l) => l.price == null || l.starts);
  const send = async (e) => {
    e.preventDefault();
    const form = e.target;
    setBusy(true);
    try {
      await post('/api/quotes', { ...Object.fromEntries(new FormData(form)), agency: agency?.name, items: cart.map(({ id, qty, options }) => ({ id, qty, options })) });
      clear(); form.reset(); setStatus('Demande envoyée. Nous vous répondons avec un devis.');
    } catch (err) { setStatus(err.message); }
    setBusy(false);
  };
  return (
    <dialog id="list" ref={box} aria-labelledby="list-title" onClose={close} onClick={(e) => { if (e.target === box.current) close(); }}><div className="ticket">
      <div className="ticket-head"><h2 id="list-title">Ma liste</h2><button className="icon" onClick={close} aria-label="Fermer">×</button></div>
      <div>{cart.map((l) => <div className="row" key={l.key}><Picture item={l} />
        <span><A href={productUrl(l)}>{l.name}</A>{l.options.map((o) => <small key={`${o.g}.${o.i}`}>+ {o.name}</small>)}{l.price != null && <small><b>{money(linePrice(l) * l.qty, site)} HT</b></small>}</span>
        <input type="number" min="1" max="999" key={l.qty} defaultValue={l.qty} onBlur={(e) => setQty(l.key, e.target.value)} aria-label={`Quantité, ${l.name}`} />
        <button className="icon" onClick={() => remove(l.key)} aria-label={`Retirer ${l.name}`}>×</button></div>)}
        {cart.length > 0 && total > 0 && <p className="total">Total indicatif : <strong key={total}>{money(total, site)} HT</strong>{partial && <small>Certains prix restent à confirmer dans le devis.</small>}</p>}
        {!cart.length && <p>Votre liste est vide. Ajoutez du matériel, ou décrivez simplement votre projet ci-dessous.</p>}</div>
      <form id="quote" onSubmit={send}>
        <label>Nom ou établissement<input name="name" required maxLength="100" autoComplete="name" /></label>
        <label>Téléphone<input name="phone" type="tel" maxLength="40" autoComplete="tel" /></label>
        <label>E-mail<input name="email" type="email" maxLength="120" autoComplete="email" /></label>
        <label>Votre projet<textarea name="message" rows="3" maxLength="2000" defaultValue={message} placeholder="Nombre de couverts, place disponible, gaz ou électrique…" /></label>
        <p className="form-status" role="status"><span key={status}>{status}</span></p>
        <button className="btn" disabled={busy}>Envoyer la demande</button>
      </form>
    </div></dialog>
  );
}

function WhatsApp() {
  const { cart, contact } = useShop();
  const number = contact('whatsapp');
  if (!number) return null;
  const lines = cart.map((l) => `- ${l.qty} x ${l.name}${l.ref ? ` (réf. ${l.ref})` : ''}${l.options.map((o) => `\n  + ${o.name}`).join('')}`);
  const text = lines.length ? `Bonjour, je souhaite un devis pour :\n${lines.join('\n')}` : 'Bonjour, je souhaite un renseignement sur votre matériel.';
  return <a className="whatsapp" href={`https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener"><Icon id="whatsapp" className="ico solid" />WhatsApp</a>;
}

// Opens the quote form with the request already written.
export function Want({ value, children, ...rest }) {
  const { openList } = useShop();
  return <button {...rest} onClick={() => openList(value && `Je recherche : ${value}`)}>{children}</button>;
}

// Sections rise into view once. Anything already on screen stays still.
function Motion() {
  const path = usePathname();
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const seen = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); }
    }, { rootMargin: '0px 0px -8% 0px' });
    for (const el of document.querySelectorAll('main > section:not(.bento), footer .wrap')) {
      if (!el.classList.contains('seen') && (el.classList.contains('reveal') || el.getBoundingClientRect().top > innerHeight)) { el.classList.add('reveal'); seen.observe(el); }
    }
    return () => seen.disconnect();
  }, [path]);
  return null;
}
