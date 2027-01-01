'use client';
// A short menu with a flag on each line, which a native list cannot show.
import { useRef } from 'react';
import { Icon } from './ui';

const Flag = ({ code }) => (code ? <i className="flag" style={{ backgroundImage: `url(/img/flags/${code}.webp)` }} /> : <Icon id="globe" />);

export default function Pick({ id, label, value, options, onChange }) {
  const button = useRef();
  const menu = useRef();
  const now = options.find((o) => o.value === value) ?? options[0];
  const place = (e) => {
    if (e.newState !== 'open') return;
    const box = button.current.getBoundingClientRect();
    Object.assign(menu.current.style, { top: `${box.bottom + 6}px`, right: `${Math.max(8, document.documentElement.clientWidth - box.right)}px` });
  };
  return <>
    <button type="button" className="pick" ref={button} popoverTarget={id} aria-label={`${label} : ${now.name}`}><Flag code={now.flag} /><span>{now.name}</span></button>
    <div id={id} className="pick-menu" popover="auto" ref={menu} role="group" aria-label={label} onBeforeToggle={place}>
      {options.map((o) => <button type="button" key={o.value} lang={o.lang} aria-pressed={o.value === value} onClick={() => { menu.current.hidePopover(); if (o.value !== value) onChange(o.value); }}><Flag code={o.flag} />{o.name}</button>)}
    </div>
  </>;
}
