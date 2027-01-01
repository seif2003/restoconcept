'use client';
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { A, Icon, Picture } from './ui';
import Chat from './Chat';
import { catUrl, price, productUrl, specsOf } from '@/lib/shop';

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

export default function Shop({ shop, children }) {
  const { site, products, agencies, chatbot } = shop;
  const byId = useMemo(() => Object.fromEntries(products.map((p) => [p.id, p])), [products]);
  const [cart, setCart] = useState({});
  const [agencyIndex, setAgencyIndex] = useState(0);
  const [query, setQuery] = useState('');
  const [quick, setQuick] = useState(null); // product shown in the quick view
  const [list, setList] = useState(null); // { message } while the quote form is open
  const [chat, setChat] = useState({ open: false, question: '' });

  // The visitor's list and agency live in their browser, so they are read after the first display.
  useEffect(() => {
    try { setCart(Object.fromEntries(Object.entries(JSON.parse(saved('liste')) || {}).filter(([id]) => byId[id]))); } catch { /* unreadable list: start empty */ }
    setAgencyIndex(Math.max(0, agencies.findIndex((a) => a.name === saved('agence'))));
  }, [byId, agencies]);

  const changeCart = (next) => { setCart(next); keep('liste', JSON.stringify(next)); };
  const value = {
    ...shop, byId, cart, query, setQuery, quick, agencyIndex, agency: agencies[agencyIndex],
    contact: (k) => agencies[agencyIndex]?.[k] || site[k],
    chooseAgency: (i) => { setAgencyIndex(i); keep('agence', agencies[i].name); },
    add: (ids, qty = 1) => { const next = { ...cart }; for (const id of ids) next[id] = Math.min(999, (next[id] || 0) + qty); changeCart(next); return next; },
    setQty: (id, qty) => changeCart({ ...cart, [id]: Math.min(999, Math.max(1, Math.trunc(qty) || 1)) }),
    remove: (id) => { const { [id]: _, ...rest } = cart; changeCart(rest); },
    clear: () => changeCart({}),
    openQuick: setQuick,
    openList: (message = '') => setList({ message }),
    askChat: (question = '') => { setQuick(null); setChat({ open: true, question }); },
  };
  return (
    <Ctx.Provider value={value}>
      {children}
      {quick && <QuickView id={quick} close={() => setQuick(null)} />}
      {list && <QuoteList message={list.message} close={() => setList(null)} />}
      <WhatsApp />
      {chatbot.enabled && <Chat open={chat.open} question={chat.question} setOpen={(open) => setChat({ open, question: '' })} />}
      <Motion />
    </Ctx.Provider>
  );
}

function Dialog({ id, label, close, children }) {
  const box = useRef();
  useEffect(() => { if (!box.current.open) box.current.showModal(); }, []);
  return <dialog id={id} ref={box} aria-labelledby={label} onClose={close} onClick={(e) => { if (e.target === box.current) close(); }}>{children}</dialog>;
}

// A plain click opens the quick view; a new tab, or a crawler, gets the full page.
export function ProductLink({ product, children, ...rest }) {
  const { openQuick } = useShop();
  return <A href={productUrl(product)} {...rest} onClick={(e) => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); openQuick(product.id); }}>{children}</A>;
}

function QuickView({ id, close }) {
  const { byId } = useShop();
  const from = useRef(null);
  useEffect(() => { from.current ??= location.pathname + location.search; history.replaceState(null, '', productUrl(byId[id])); document.getElementById('product').scrollTop = 0; }, [id, byId]);
  // Following a link inside the view changes the page: only put the address back if it is still the product's.
  useEffect(() => () => { if (/^\/produit\//.test(location.pathname) && from.current) history.replaceState(null, '', from.current); }, []);
  return (
    <Dialog id="product" label="product-name" close={close}>
      <button className="icon" onClick={close} aria-label="Fermer">×</button>
      <ProductView key={id} product={byId[id]} leave={close} />
    </Dialog>
  );
}

export function ProductView({ product: p, full = false, leave }) {
  const { site, categories, products, chatbot, add, askChat } = useShop();
  const [note, setNote] = useState('');
  const cat = categories.find((c) => c.id === p.category);
  const related = products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 3);
  const [Title, Sub] = full ? ['h1', 'h2'] : ['h2', 'h3'];
  return <>
    <div className="product-main"><div className="photo"><Picture item={p} sizes="(max-width: 600px) 100vw, 520px" alt={p.name} first={full} /></div><div>
      <A className="link" href={catUrl(cat)} onClick={leave}>{cat.name}</A>
      <Title id="product-name">{p.name}</Title><p className="product-price">{price(p, site)}</p><p>{p.description}</p>
      <ul className="spec-list">{specsOf(p).map((s) => <li key={s}>{s}</li>)}</ul>
      <form className="product-add" onSubmit={(e) => { e.preventDefault(); setNote(`Ajouté. Votre liste en contient ${add([p.id], Math.trunc(e.target.elements.qty.value))[p.id]}.`); }}>
        <label>Quantité<input name="qty" type="number" min="1" max="999" defaultValue="1" required /></label><button className="btn">Ajouter à ma liste</button></form>
      <p className="form-status" role="status">{note}</p>
      {chatbot.enabled && <button className="link" onClick={() => askChat(`Le produit « ${p.name} » convient-il à mon établissement ?`)}>Ce modèle me convient-il ? Demander conseil</button>}
    </div></div>
    {related.length > 0 && <><Sub className="related-title">Du même rayon</Sub><div className="related">{related.map((r) => {
      const inside = <><Picture item={r} sizes="300px" /><span>{r.name}</span></>;
      return full ? <A key={r.id} href={productUrl(r)}>{inside}</A> : <ProductLink key={r.id} product={r}>{inside}</ProductLink>;
    })}</div></>}
  </>;
}

function QuoteList({ message, close }) {
  const { cart, byId, agency, setQty, remove, clear } = useShop();
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const ids = Object.keys(cart);
  const send = async (e) => {
    e.preventDefault();
    const form = e.target;
    setBusy(true);
    try {
      await post('/api/quotes', { ...Object.fromEntries(new FormData(form)), agency: agency?.name, items: ids.map((id) => ({ id, qty: cart[id] })) });
      clear(); form.reset(); setStatus('Demande envoyée. Nous vous répondons avec un devis.');
    } catch (err) { setStatus(err.message); }
    setBusy(false);
  };
  return (
    <Dialog id="list" label="list-title" close={close}><div className="ticket">
      <div className="ticket-head"><h2 id="list-title">Ma liste</h2><button className="icon" onClick={close} aria-label="Fermer">×</button></div>
      <div>{ids.map((id) => <div className="row" key={id}><Picture item={byId[id]} sizes="60px" /><span>{byId[id].name}</span>
        <input type="number" min="1" max="999" key={cart[id]} defaultValue={cart[id]} onBlur={(e) => setQty(id, e.target.value)} aria-label={`Quantité, ${byId[id].name}`} />
        <button className="icon" onClick={() => remove(id)} aria-label={`Retirer ${byId[id].name}`}>×</button></div>)}
        {!ids.length && <p>Votre liste est vide. Ajoutez du matériel, ou décrivez simplement votre projet ci-dessous.</p>}</div>
      <form id="quote" onSubmit={send}>
        <label>Nom ou établissement<input name="name" required maxLength="100" autoComplete="name" /></label>
        <label>Téléphone<input name="phone" type="tel" maxLength="40" autoComplete="tel" /></label>
        <label>E-mail<input name="email" type="email" maxLength="120" autoComplete="email" /></label>
        <label>Votre projet<textarea name="message" rows="3" maxLength="2000" defaultValue={message} placeholder="Nombre de couverts, place disponible, gaz ou électrique…" /></label>
        <p className="form-status" role="status">{status}</p>
        <button className="btn" disabled={busy}>Envoyer la demande</button>
      </form>
    </div></Dialog>
  );
}

function WhatsApp() {
  const { cart, byId, contact } = useShop();
  const number = contact('whatsapp');
  if (!number) return null;
  const lines = Object.keys(cart).map((id) => `- ${cart[id]} x ${byId[id].name}`);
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
