'use client';
import { useState } from 'react';
import { useShop } from './Shop';
import { money, price, discount, small } from '@/lib/shop';

// Price, options, quantity. The total follows what is ticked.
export default function Buy({ product: p }) {
  const { site, chatbot, add, askChat, openList } = useShop();
  const [picked, setPicked] = useState(() => new Set(p.options.flatMap((g, a) => g.items.flatMap((o, b) => (o.fixed ? [`${a}.${b}`] : [])))));
  const [note, setNote] = useState('');
  const [missing, setMissing] = useState(-1);
  const off = discount(p);
  const toggle = (a, b, many) => {
    const key = `${a}.${b}`;
    const next = new Set([...picked].filter((k) => many || !k.startsWith(`${a}.`)));
    if (many && picked.has(key)) next.delete(key); else next.add(key);
    setPicked(next); setMissing(-1);
  };
  const options = p.options.flatMap((g, a) => g.items.flatMap((o, b) => (picked.has(`${a}.${b}`) ? [{ g: a, i: b, name: o.ref ? `${o.name} (${o.ref})` : o.name, price: o.price }] : [])));
  const total = (p.price ?? 0) + options.reduce((n, o) => n + (o.price ?? 0), 0);
  const submit = (e) => {
    e.preventDefault();
    const empty = p.options.findIndex((g, a) => g.required && !options.some((o) => o.g === a));
    if (empty >= 0) { setMissing(empty); setNote(`Choisissez une option : ${p.options[empty].name}.`); document.getElementById(`group-${empty}`).scrollIntoView({ block: 'center' }); return; }
    setNote(`Ajouté. Votre liste en contient ${add(p, Math.trunc(e.target.elements.qty.value), options)}.`);
  };
  return (
    <form className="buy-form" onSubmit={submit}>
      <div className="product-price"><strong>{price(p, site)}</strong>{off > 0 && <><b className="off">−{off} %</b><small>Prix public : <s>{money(p.public_price, site)} HT</s></small></>}</div>
      {p.options.map((g, a) => (
        <fieldset key={g.name + a} id={`group-${a}`} className={missing === a ? 'missing' : ''}><legend>{g.name}{g.required && <span> · obligatoire</span>}</legend>
          {g.items.map((o, b) => (
            <label className="option" key={b}>
              <input type={g.many ? 'checkbox' : 'radio'} name={`g${a}`} checked={picked.has(`${a}.${b}`)} disabled={o.fixed} onChange={() => toggle(a, b, g.many)} />
              {o.image && <img src={small(o.image)} alt="" width="64" height="64" loading="lazy" />}
              <span><strong>{o.name}</strong>{o.ref && <small>Réf. {o.ref}</small>}{o.text && <small>{o.text}</small>}</span>
              <b>{o.fixed && <small>Inclus d’office</small>}{o.price != null && `+ ${money(o.price, site)}`}</b>
            </label>))}
        </fieldset>))}
      {p.options.length > 0 && p.price != null && <p className="total" aria-live="polite">Total estimé : <strong key={total}>{money(total, site)} HT</strong></p>}
      <div className="product-add"><label>Quantité<input name="qty" type="number" min="1" max="999" defaultValue="1" required /></label><button className="btn">Ajouter à ma liste</button></div>
      <p className="form-status" role="status"><span key={note}>{note}</span>{note.startsWith('Ajouté') && <button type="button" className="link" onClick={() => openList()}>Voir ma liste</button>}</p>
      {chatbot.enabled && <button type="button" className="link" onClick={() => askChat(`Le produit « ${p.name} »${p.ref ? ` (réf. ${p.ref})` : ''} convient-il à mon établissement ?`)}>Ce modèle me convient-il ? Demander conseil</button>}
    </form>
  );
}
