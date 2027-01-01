// Pieces without state, used by the server pages and by the browser.
import Link from 'next/link';
import { catUrl } from '@/lib/shop';

const DRAWN = new Set('froid preparation cuisson boulangerie pizza snack boucherie bar lavage chocolat asiatique crepes buffet ventilation buanderie caisse medical industriel glace pasta stock maritime location occasion'.split(' '));

export const Icon = ({ id, className = 'ico' }) => <svg className={className} aria-hidden="true"><use href={`/img/icons.svg#i-${id}`} /></svg>;

// Pages are light enough to load on click; preloading every link would fetch dozens of them.
export const A = (props) => <Link prefetch={false} {...props} />;

export function Picture({ item, sizes = '(max-width: 1040px) 50vw, 300px', alt = '', first = false }) {
  if (!item.image) return <Icon className="drawing" id={DRAWN.has(item.category) ? item.category : 'autre'} />;
  const own = /^(\/img\/[\w-]+)\.webp$/.exec(item.image)?.[1];
  return <img src={item.image} srcSet={own && `${own}-s.webp 480w, ${own}.webp 1000w`} sizes={own && sizes} alt={alt} width="1000" height="750" fetchPriority={first ? 'high' : undefined} loading={first ? undefined : 'lazy'} />;
}

export const CatLinks = ({ categories }) => categories.map((c) => <A key={c.id} href={catUrl(c)}>{c.name}</A>);

export const Tile = ({ category: c, products }) => (
  <A href={catUrl(c)}><Picture item={products.find((p) => p.category === c.id && p.image) || { category: c.id }} sizes="170px" /><span><strong>{c.name}</strong></span></A>
);

export const Crumbs = ({ items }) => (
  <nav className="wrap crumbs" aria-label="Fil d’Ariane"><ol>
    {items.map((c, i) => <li key={c.path}>{i === items.length - 1 ? <span aria-current="page">{c.name}</span> : <A href={c.path}>{c.name}</A>}</li>)}
  </ol></nav>
);

// Keeps a French colon or question mark on the line of the word before it.
export const PageHead = ({ title, text }) => <header className="wrap page-head"><h1>{title.replace(/ ([:;?!])/g, '\u00a0$1')}</h1><p>{text}</p></header>;

export const JsonLd = ({ data }) => data.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@graph': data }).replace(/</g, '\\u003c') }} />;
