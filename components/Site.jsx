import { FooterContact, Header, Newsletter, QuoteButton } from './Frame';
import Shop from './Shop';
import { A, CatLinks } from './ui';
import { BRANDS, CONTACT } from '@/lib/shop';
import { getStore, publicStore } from '@/lib/store';

// Header, footer and everything that follows the visitor from page to page.
export default async function Site({ children }) {
  const store = await getStore();
  const { site, categories, pages } = store;
  const social = [['Facebook', site.facebook], ['YouTube', site.youtube]].filter(([, url]) => url);
  return (
    <Shop shop={publicStore(store)}>
      <a className="skip" href="#main">Aller au contenu</a>
      <Header />
      <main id="main" tabIndex="-1">{children}</main>
      <footer><div className="wrap">
        <div><strong>{site.brand}</strong><p>{site.tagline}</p><QuoteButton className="btn">Demander un devis</QuoteButton></div>
        <div><h3>Rayons</h3><div id="footer-cats"><CatLinks categories={categories} /></div></div>
        <div><h3>Informations</h3><div id="footer-pages"><A href={BRANDS}>Nos marques</A><A href={CONTACT}>Contact et agences</A>{pages.map((p) => <a key={p.url} href={p.url} target="_blank" rel="noopener">{p.title}</a>)}</div></div>
        <div><h3>Contact</h3><FooterContact /><div id="social">{social.map(([name, url]) => <a key={name} href={url} target="_blank" rel="noopener">{name}</a>)}</div><Newsletter /><A href="/credits">Crédits photo</A></div>
      </div></footer>
    </Shop>
  );
}
