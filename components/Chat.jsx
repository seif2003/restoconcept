'use client';
import { useEffect, useRef, useState } from 'react';
import { A, Icon, Picture } from './ui';
import { post, useShop } from './Shop';
import { label, price, productUrl } from '@/lib/shop';

// « [[id]] » in a reply names a product: the mark leaves the text and the product shows as a card under it.
const readable = (text) => text.replace(/\s*\[\[[\w-]+\]\]/g, '').trim();

export function ChatProduct({ product: p, site, showPrice, children }) {
  return (
    <div className="chat-product"><Picture item={p} />
      <div><A href={productUrl(p)}>{p.name}</A>{label(p) && <small>{label(p)}</small>}{showPrice && <b>{price(p, site)}</b>}</div>{children}</div>
  );
}

// Adds without leaving the conversation. Options are chosen on the product's page.
function AddFromChat({ product: p, leave }) {
  const { cart, add } = useShop();
  const n = cart.filter((l) => l.id === p.id).reduce((sum, l) => sum + l.qty, 0);
  if (p.opts) return <A className="btn small" href={productUrl(p)} onClick={leave} aria-label={`Choisir les options de ${p.name}`}>Choisir les options</A>;
  return <button className="btn small" onClick={() => add(p)} aria-label={`Ajouter ${p.name} à ma liste`}><span key={n}>{n ? `Ajouté (${n})` : 'Ajouter à ma liste'}</span></button>;
}

// One conversation: messages, sending, errors. The back office uses it to try unsaved settings.
export function useTalk(send) {
  const [talk, setTalk] = useState([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState('');
  const ask = async (content) => {
    if (busy || !content) return true;
    const next = [...talk, { role: 'user', content }];
    setTalk(next); setBusy(true); setFailed('');
    try { const { reply, products } = await send(next.slice(-12).map(({ role, content: c }) => ({ role, content: c }))); setTalk([...next, { role: 'assistant', content: reply, products }]); return true; } catch (e) { setTalk(talk); setFailed(e.message); return false; } finally { setBusy(false); }
  };
  return { talk, busy, failed, ask, reset: () => { setTalk([]); setFailed(''); } };
}

export function TalkLog({ bot, state, render }) {
  const log = useRef();
  const { talk, busy, failed, ask } = state;
  useEffect(() => { log.current.scrollTop = log.current.scrollHeight; }, [talk, busy, failed]);
  return (
    <div id="chat-log" className="notranslate" translate="no" role="log" ref={log}>
      {bot.welcome && <div className="msg bot">{bot.welcome}</div>}
      {!talk.length && !busy && <div className="asks">{bot.suggestions.filter(Boolean).map((s) => <button key={s} onClick={() => ask(s)}>{s}</button>)}</div>}
      {talk.map((m, i) => <div key={i} className={`msg ${m.role === 'user' ? 'user' : 'bot'}`}>{m.role === 'user' ? m.content : readable(m.content)}{m.products?.length > 0 && <div className="chat-products">{m.products.map(render)}</div>}</div>)}
      {busy && <div className="msg bot typing" aria-label="L’assistant écrit"><i /><i /><i /></div>}
      {failed && <div className="msg error">{failed}</div>}
    </div>
  );
}

export function TalkForm({ state }) {
  const [text, setText] = useState('');
  return (
    <form id="chat-form" onSubmit={async (e) => { e.preventDefault(); const q = text.trim(); if (!q || state.busy) return; setText(''); if (!(await state.ask(q))) setText(q); }}>
      <label className="sr" htmlFor="chat-input">Votre question</label>
      <input id="chat-input" value={text} onChange={(e) => setText(e.target.value)} maxLength="2000" placeholder="Votre question…" autoComplete="off" required /><button className="btn">Envoyer</button>
    </form>
  );
}

export default function Chat({ open, question, setOpen }) {
  const { site, chatbot, cart, openList } = useShop();
  // On a phone the conversation covers the page: step aside to show the product.
  const leave = () => { if (matchMedia('(max-width: 600px)').matches) setOpen(false); };
  const state = useTalk((messages) => post('/api/chat', { messages }));
  const toggle = useRef();
  const wasOpen = useRef(false);
  useEffect(() => {
    if (open) document.getElementById('chat-input').focus();
    else if (wasOpen.current) toggle.current.focus();
    wasOpen.current = open;
  }, [open]);
  useEffect(() => { if (question) state.ask(question); }, [question]);
  if (!open) return <button className="chat-toggle" ref={toggle} onClick={() => setOpen(true)}><Icon id="bot" />Demander conseil</button>;
  return (
    <section className="chat" aria-labelledby="chat-name" onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}>
      <div className="chat-head"><div><strong id="chat-name">{chatbot.name}</strong><small>Assistant IA, peut se tromper</small></div><button className="icon" onClick={() => setOpen(false)} aria-label="Fermer l’assistant">×</button></div>
      <TalkLog bot={chatbot} state={state} render={(p) => <ChatProduct key={p.id} product={p} site={site} showPrice={chatbot.showPrices}><AddFromChat product={p} leave={leave} /></ChatProduct>} />
      {cart.length > 0 && <button className="chat-list" onClick={() => openList()}><Icon id="liste" />Voir ma liste ({cart.reduce((n, l) => n + l.qty, 0)})</button>}
      <TalkForm state={state} />
    </section>
  );
}
