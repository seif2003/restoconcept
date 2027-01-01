import { A, PageHead } from '@/components/ui';

export const metadata = { title: 'Page introuvable' };

export default function NotFound() {
  return <><PageHead title="Page introuvable" text="Cette page n’existe pas ou a changé d’adresse. Cherchez un équipement ci-dessus ou parcourez les rayons." /><div className="wrap back"><A className="btn" href="/">Retour à l’accueil</A></div></>;
}
