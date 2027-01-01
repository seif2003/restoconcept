'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { A, CatLinks, Icon } from './ui';
import { post, useShop } from './Shop';
import { catUrl, subsOf, tel } from '@/lib/shop';

const Phone = () => { const n = useShop().contact('phone'); return n ? <a href={tel(n)}>{n}</a> : null; };
const Mail = (props) => { const m = useShop().contact('email'); return m ? <a {...props} href={`mailto:${m}`}>{m}</a> : null; };

export function Header() {
  const { site, categories, agencies, agencyIndex, chooseAgency, cart, openList, query, setQuery, quick } = useShop();
  const [current, setCurrent] = useState(categories[0]);
  const [away, setAway] = useState(false);
  const menu = useRef();
  const head = useRef();
  const path = usePathname();
  const home = path === '/' || !!quick && !!document.querySelector('.bento');

  // On small screens the header leaves while scrolling down and returns on the way up.
  useEffect(() => {
    let last = scrollY;
    const move = () => { if (Math.abs(scrollY - last) < 8) return; setAway(scrollY > last && scrollY > 240 && !menu.current.matches(':popover-open')); last = scrollY; };
    addEventListener('scroll', move, { passive: true });
    return () => removeEventListener('scroll', move);
  }, []);

  const closeMenu = () => menu.current.hidePopover();
  const { openList: want } = useShop();
  return <>
    <header className={`site-head ${away ? 'away' : ''}`} ref={head}>
      <div className="util"><div className="wrap"><span id="slogan">{site.slogan || 'Matériel de cuisine professionnelle'}</span><div className="util-right"><div className="contact"><Phone /><Mail className="mail" /></div>
        {agencies.length > 1 && <label><span>Agence</span><select value={agencyIndex} onChange={(e) => chooseAgency(Number(e.target.value))}>{agencies.map((a, i) => <option key={a.name} value={i}>{a.name}</option>)}</select></label>}</div></div></div>
      <div className="top">
        <A className="brand" href="/"><img id="logo" src={site.logo || '/img/logo.svg'} alt="" width="136" height="52" /><span className={site.logo ? 'sr' : ''}>{site.brand}</span></A>
        {/* Away from the home page the form simply loads /?q=… */}
        <form id="search" role="search" action="/" onSubmit={(e) => { if (!home) return; e.preventDefault(); document.getElementById('catalogue').scrollIntoView(); document.getElementById('results-title').focus({ preventScroll: true }); }}>
          <label className="sr" htmlFor="q">Chercher un équipement</label><input id="q" name="q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Chercher un four, un pétrin, une armoire froide…" autoComplete="off" /><button aria-label="Chercher"><Icon id="go" /></button></form>
        <button className="btn" onClick={() => openList()}><Icon id="liste" />Ma liste <span id="count">{Object.values(cart).reduce((a, b) => a + b, 0)}</span></button>
      </div>
      <nav className="nav" aria-label="Rayons"><div className="wrap"><button className="all" popoverTarget="menu"><Icon id="menu" />Tous les rayons</button><div id="nav-cats"><CatLinks categories={categories.slice(0, 9)} /></div></div></nav>
    </header>
    <div id="menu" popover="auto" ref={menu} aria-label="Tous les rayons" onBeforeToggle={() => { menu.current.style.top = `${head.current.getBoundingClientRect().bottom}px`; }}>
      <div id="menu-list">{categories.map((c) => <A key={c.id} href={catUrl(c)} data-on={c === current ? '' : undefined} onMouseEnter={() => setCurrent(c)} onFocus={() => setCurrent(c)} onClick={closeMenu}>{c.name}</A>)}</div>
      <div id="menu-panel"><h3>{current.name}</h3><div>{subsOf(current).map((s) => <button key={s} onClick={() => { closeMenu(); want(`Je recherche : ${s}`); }}>{s}</button>)}{!current.subs && <p>{current.items}</p>}</div><A className="link" href={catUrl(current)} onClick={closeMenu}>Voir le rayon</A></div>
    </div>
  </>;
}

export const QuoteButton = ({ children, ...rest }) => { const { openList } = useShop(); return <button {...rest} onClick={() => openList()}>{children}</button>; };

export function FooterContact() {
  const { agency, contact } = useShop();
  return <div id="footer-contact">{agency && <strong>{agency.name}</strong>}<Phone /><Mail />{contact('address') && <span>{contact('address')}</span>}</div>;
}

export function Newsletter() {
  const [status, setStatus] = useState('');
  const send = async (e) => {
    e.preventDefault();
    const form = e.target;
    const email = form.elements.email.value;
    try { await post('/api/quotes', { name: email, email, message: 'Inscription à la newsletter', items: [] }); form.reset(); setStatus('Inscription enregistrée.'); } catch (err) { setStatus(err.message); }
  };
  return <form id="news" onSubmit={send}><label>Newsletter<input name="email" type="email" required maxLength="120" autoComplete="email" placeholder="Votre e-mail" /></label><button className="btn">S’inscrire</button><p className="form-status" role="status">{status}</p></form>;
}
