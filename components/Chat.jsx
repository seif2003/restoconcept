'use client';
import { Fragment, useEffect, useRef, useState } from 'react';
import { Icon } from './ui';
import { post, ProductLink, useShop } from './Shop';

// « [[id]] » in a reply becomes a link to that product.
export function Reply({ text, products, render }) {
  return text.split(/\s*\[\[([\w-]+)\]\]/).map((part, i) => {
    if (i % 2 === 0) return <Fragment key={i}>{part}</Fragment>;
    const p = products[part];
    return p ? <Fragment key={i}> {render(p)}</Fragment> : null;
  });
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
    try { const { reply } = await send(next.slice(-12)); setTalk([...next, { role: 'assistant', content: reply }]); return true; } catch (e) { setTalk(talk); setFailed(e.message); return false; } finally { setBusy(false); }
  };
  return { talk, busy, failed, ask, reset: () => { setTalk([]); setFailed(''); } };
}

export function TalkLog({ bot, state, products, render }) {
  const log = useRef();
  const { talk, busy, failed, ask } = state;
  useEffect(() => { log.current.scrollTop = log.current.scrollHeight; }, [talk, busy, failed]);
  return (
    <div id="chat-log" role="log" ref={log}>
      {bot.welcome && <div className="msg bot">{bot.welcome}</div>}
      {!talk.length && !busy && <div className="asks">{bot.suggestions.filter(Boolean).map((s) => <button key={s} onClick={() => ask(s)}>{s}</button>)}</div>}
      {talk.map((m, i) => <div key={i} className={`msg ${m.role === 'user' ? 'user' : 'bot'}`}>{m.role === 'user' ? m.content : <Reply text={m.content} products={products} render={render} />}</div>)}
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
  const { chatbot, byId } = useShop();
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
      <TalkLog bot={chatbot} state={state} products={byId} render={(p) => <ProductLink product={p}>Voir</ProductLink>} />
      <TalkForm state={state} />
    </section>
  );
}
