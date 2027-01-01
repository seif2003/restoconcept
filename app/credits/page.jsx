import Link from 'next/link';

export const metadata = { title: 'Crédits photo', robots: { index: false } };

export default function Credits() {
  return (
    <main className="credits"><h1>Crédits photo</h1>
      <ul><li><a href="https://stocksnap.io/photo/restaurant-kitchen-0HCMIT272C">Restaurant Kitchen</a>, Michael Browning, <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a></li></ul>
      <p>Les images de produits sur fond gris sont générées par IA et illustrent le type de matériel.</p>
      <p>Carte : <a href="https://www.naturalearthdata.com">Natural Earth</a>, domaine public.</p>
      <p>Polices : Bricolage Grotesque et Figtree, licence SIL OFL.</p>
      <p>Icônes : <a href="https://lucide.dev">Lucide</a>, licence ISC.</p>
      <p><Link href="/">Retour au site</Link></p></main>
  );
}
