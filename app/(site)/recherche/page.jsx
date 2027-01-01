import Listing from '@/components/Listing';
import { PageHead } from '@/components/ui';
import { find } from '@/lib/db';
import { readQuery } from '@/lib/query';
import { str } from '@/lib/clean';

export const metadata = { title: 'Recherche', robots: { index: false, follow: true } };

export default async function Search({ searchParams }) {
  const asked = await searchParams;
  const q = str(asked.q, 80);
  const first = await find(readQuery({ q, page: 1 }));
  return <><PageHead title={q ? `« ${q} »` : 'Tout le catalogue'} /><Listing key={q} first={first} base={{ q }} title={q ? 'Résultats' : 'Tous les produits'} /></>;
}
