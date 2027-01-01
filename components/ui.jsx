// Pieces without state, used by the server pages and by the browser.
import Link from 'next/link';
import { catUrl, small } from '@/lib/shop';

export const Icon = ({ id, className = 'ico' }) => <svg className={className} aria-hidden="true"><use href={`/img/icons.svg#i-${id}`} /></svg>;

// Pages are light enough to load on click; preloading every link would fetch dozens of them.
export const A = (props) => <Link prefetch={false} {...props} />;

export function Picture({ item, alt = '', first = false, big = false, ...rest }) {
  if (!item.image) return <Icon className="drawing" id="autre" />;
  return <img src={big ? item.image : small(item.image)} alt={alt} width="800" height="600" fetchPriority={first ? 'high' : undefined} loading={first ? undefined : 'lazy'} {...rest} />;
}

export const CatLinks = ({ categories }) => categories.map((c) => <A key={c.id} href={catUrl(c)}>{c.name}</A>);

// The name follows the picture, so a screen reader skips the description meant for image search.
export const Tile = ({ category: c }) => <A href={catUrl(c)}><span className="photo"><Picture item={c} alt={c.name} aria-hidden /></span><span><strong>{c.name}</strong></span></A>;

export const Crumbs = ({ items }) => (
  <nav className="wrap crumbs" aria-label="Fil d’Ariane"><ol>
    {items.map((c, i) => <li key={c.path}>{i === items.length - 1 ? <span aria-current="page">{c.name}</span> : <A href={c.path}>{c.name}</A>}</li>)}
  </ol></nav>
);

// Keeps a French colon or question mark on the line of the word before it.
export const glue = (s) => s.replace(/ ([:;?!])/g, '\u00a0$1');
export const PageHead = ({ title, text }) => <header className="wrap page-head"><h1>{glue(title)}</h1>{text && <p>{text}</p>}</header>;

export const JsonLd = ({ data }) => data.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@graph': data }).replace(/</g, '\\u003c') }} />;
