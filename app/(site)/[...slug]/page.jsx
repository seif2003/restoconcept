import { notFound, permanentRedirect } from 'next/navigation';
import Listing from '@/components/Listing';
import Product from '@/components/Product';
import { Crumbs, JsonLd, PageHead, Tile } from '@/components/ui';
import { brandMeta, breadcrumb, categoryCrumbs, categoryMeta, itemList, meta, pageCrumbs, productMeta } from '@/lib/seo';
import { BRANDS, catUrl, PAGE, pageUrl, productUrl } from '@/lib/shop';
import { findProducts, getProduct, getSection, getStore, getTree, place } from '@/lib/store';

// The departments are built ahead; the 16,000 other pages on their first visit, then kept.
export const generateStaticParams = async () => (await getStore()).categories.map((c) => ({ slug: catUrl(c).slice(1).split('/') }));

// Same addresses as the former site: /…/p123.aspx is a product, /…/c123.aspx a section, /…/m123.aspx a brand, each with -page2, -page3…
async function find({ params }) {
  const asked = `/${(await params).slug.map(decodeURIComponent).join('/')}`;
  const id = /\/(p\d+)\.aspx$/i.exec(asked)?.[1].toLowerCase();
  if (id) {
    const product = (await getProduct(id, 'id')) || notFound();
    if (productUrl(product) !== asked) permanentRedirect(productUrl(product));
    return { product };
  }
  const [, head, n, tail] = /^(.*?)(?:-page(\d+)(\.aspx)|\/page(\d+))$/.exec(asked) ? /^(.*?)(?:-page(\d+)(\.aspx)|\/page\d+)$/.exec(asked) : [null, asked, '', ''];
  const url = head + (tail || '');
  const page = Number(n || /\/page(\d+)$/.exec(asked)?.[1] || 1);
  const [store, tree] = await Promise.all([getStore(), getTree()]);
  const number = /\/[cm]\d+\.aspx$/i.exec(url)?.[0].toLowerCase();
  const list = [...tree.map((section) => ({ section, path: catUrl(section) })), ...store.brands.filter((b) => b.path).map((brand) => ({ brand, path: brand.path }))];
  const found = list.find((x) => x.path === url) || (number && list.find((x) => x.path.endsWith(number))) || notFound();
  if (found.path !== url || asked !== pageUrl(url, page)) permanentRedirect(pageUrl(found.path, page));
  // A section that only groups others shows its best offers; a final one starts with the lowest price.
  const where = found.section ? place(tree, found.section) : null;
  const sort = where && !where.children.length ? 'prix' : 'promo';
  const first = await findProducts({ ...(where ? { cat: found.section.id } : { brand: found.brand.name }), sort, page, size: PAGE, facets: true });
  if (page > 1 && !first.items.length) notFound();
  return { ...found, ...where, ...(where && { section: await getSection(found.section.id) }), sort, first, page };
}

export async function generateMetadata(props) {
  const [{ site }, f] = await Promise.all([getStore(), find(props)]);
  return meta(site, f.product ? productMeta(f.product) : f.brand ? brandMeta(f.brand, f.first.total, f.page) : categoryMeta(f.section, f.line, f.page));
}

export default async function Page(props) {
  const f = await find(props);
  if (f.product) return <Product product={f.product} />;
  const { brand, section, line, children, first, page, path, sort } = f;
  const crumbs = brand ? [...pageCrumbs('Nos marques', BRANDS), { name: brand.name, path }] : categoryCrumbs(line);
  const name = brand?.name || section.name;
  return <>
    <JsonLd data={[...(first.items.length ? [itemList(name, first.items)] : []), breadcrumb(crumbs)]} />
    <Crumbs items={crumbs} />
    {brand ? <PageHead title={`Matériel ${brand.name}`} /> : <PageHead title={(line.length === 1 && section.title) || section.name} text={page === 1 ? section.text || section.items : ''} />}
    {children?.length > 0 && page === 1 && <section className="wrap sub-tiles" aria-label={`Rayons de ${name}`}>{children.map((c) => <Tile key={c.id} category={c} />)}</section>}
    <Listing key={path + page} first={first} base={brand ? { marque: brand.name } : { cat: section.id }} page={page} path={path} sort={sort} title={children?.length ? `Tout le rayon ${name}` : 'Nos modèles'} want={name} />
  </>;
}
