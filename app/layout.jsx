import './globals.css';
import { SITE_URL } from '@/lib/seo';
import { colours } from '@/lib/shop';
import { getStore } from '@/lib/store';

export async function generateMetadata() {
  const { site } = await getStore();
  return { metadataBase: new URL(SITE_URL), title: site.brand, icons: { icon: site.logo || '/img/logo.svg' } };
}
export async function generateViewport() { return { themeColor: (await getStore()).site.mainColor }; }

export default async function Root({ children }) {
  const { site } = await getStore();
  return (
    <html lang="fr" style={colours(site)} data-scroll-behavior="smooth">
      <head>{['bricolage', 'figtree'].map((f) => <link key={f} rel="preload" href={`/fonts/${f}.woff2`} as="font" type="font/woff2" crossOrigin="" />)}</head>
      <body>{children}</body>
    </html>
  );
}
