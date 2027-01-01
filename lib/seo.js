import { BRANDS, CONTACT, catUrl, linesOf, pageUrl, productUrl } from './shop.js';

export const SITE_URL = (process.env.SITE_URL || 'https://www.restoconcept.com').replace(/\/$/, '');
const abs = (p) => new URL(p, SITE_URL).href;
const clip = (s, max = 155) => (s.length <= max ? s : `${s.slice(0, max - 1).replace(/\s+\S*$/, '')}…`);
const HOME = { name: 'Accueil', path: '/' };

// Title, description, address and preview picture of a page.
export function meta(site, { title, description, path, image = '/img/hero.webp' }) {
  const full = title.includes(site.brand) ? title : `${title} | ${site.brand}`;
  // Link previews want a JPG or PNG: each of our own WebP photos has a JPG twin.
  const images = [abs(image.replace(/^(\/img\/.+)\.webp$/, '$1.jpg'))];
  return {
    title: full, description: clip(description), alternates: { canonical: abs(path) },
    robots: { index: true, follow: true, 'max-image-preview': 'large' },
    openGraph: { type: 'website', siteName: site.brand, locale: 'fr_FR', title: full, description: clip(description), url: abs(path), images },
    twitter: { card: 'summary_large_image' },
  };
}

const orgId = `${SITE_URL}/#organization`;
export const organisation = (site) => ({ '@type': 'Organization', '@id': orgId, name: site.brand, url: `${SITE_URL}/`, ...(site.logo && { logo: abs(site.logo) }), ...(site.email && { email: site.email }), ...(site.phone && { telephone: site.phone }), sameAs: [site.facebook, site.youtube].filter(Boolean) });
export const website = (site) => ({ '@type': 'WebSite', name: site.brand, url: `${SITE_URL}/`, inLanguage: 'fr', publisher: { '@id': orgId } });
export const itemList = (name, products) => ({ '@type': 'ItemList', name, itemListElement: products.map((p, n) => ({ '@type': 'ListItem', position: n + 1, name: p.name, url: abs(productUrl(p)) })) });
export const breadcrumb = (crumbs) => ({ '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, n) => ({ '@type': 'ListItem', position: n + 1, name: c.name, item: abs(c.path) })) });
export const offices = (site, agencies) => agencies.filter((a) => a.address).map((a) => ({ '@type': 'LocalBusiness', name: `${site.brand} ${a.name}`, address: a.address, telephone: a.phone || site.phone, email: a.email || site.email, parentOrganization: { '@id': orgId }, ...(site.logo && { image: abs(site.logo) }) }));

const CURRENCIES = { DT: 'TND', '€': 'EUR', $: 'USD' };
// Google rejects a Product without a price, so the markup waits until one is entered in the back office.
export function productData(site, p, category) {
  const currency = CURRENCIES[site.currency] || (/^[A-Z]{3}$/.test(site.currency) && site.currency);
  return p.price == null || !currency ? [] : [{ '@type': 'Product', name: p.name, ...(p.ref && { sku: p.ref }), ...(p.brand && { brand: { '@type': 'Brand', name: p.brand } }), ...(p.description && { description: linesOf(p).join('. ') }), category: category?.name, ...(p.image && { image: [p.image, ...p.images].map(abs) }), offers: { '@type': 'Offer', price: p.price, priceCurrency: currency, url: abs(productUrl(p)), seller: { '@id': orgId } } }];
}

export const homeMeta = (site) => ({ title: site.seoTitle || site.tagline, description: site.seoText || site.intro, path: '/' });
export const categoryMeta = (c, line = [c], page = 1) => ({ title: `${c.title || (line.length > 1 ? `${c.name} : ${line.at(-2).name}` : c.name)}${page > 1 ? `, page ${page}` : ''}`, description: c.text || `${c.name} professionnel${c.items ? ` : ${c.items}` : ''}. Prix, caractéristiques et devis rapide.`, path: pageUrl(catUrl(c), page), image: c.image || undefined });
export const brandMeta = (b, total, page = 1) => ({ title: `${b.name} : matériel de cuisine professionnelle${page > 1 ? `, page ${page}` : ''}`, description: `${total} produits ${b.name} : prix, caractéristiques et devis rapide.`, path: pageUrl(b.path, page) });
export const productMeta = (p) => ({ title: [p.name, [p.brand, p.ref].filter(Boolean).join(' ')].filter(Boolean).join(', '), description: [`${p.name}${p.brand ? ` ${p.brand}` : ''}${p.ref ? `, réf. ${p.ref}` : ''}.`, linesOf(p).slice(0, 4).join(', '), 'Demandez votre devis.'].filter(Boolean).join(' '), path: productUrl(p), image: p.image || undefined });
export const brandsMeta = (brands) => ({ title: 'Marques de matériel de cuisine professionnelle', description: `${brands.length} marques distribuées : ${brands.slice(0, 12).map((b) => b.name).join(', ')} et bien d’autres.`, path: BRANDS });
export const contactMeta = (agencies) => ({ title: 'Contact et agences', description: `Téléphone, e-mail et adresse de nos agences : ${agencies.map((a) => a.name).join(', ')}.`, path: CONTACT });
export const categoryCrumbs = (line) => [HOME, ...line.map((c) => ({ name: c.name, path: catUrl(c) }))];
export const productCrumbs = (p, line) => [...categoryCrumbs(line), { name: p.name, path: productUrl(p) }];
export const pageCrumbs = (name, path) => [HOME, { name, path }];
