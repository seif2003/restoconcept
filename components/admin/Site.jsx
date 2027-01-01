'use client';
import { Area, Card, Field, GooglePreview, ImageField, ProductField, Text, useAdmin } from './ui';
import { homeMeta } from '@/lib/seo';
import { colours } from '@/lib/shop';

const Colour = ({ label, value, onChange }) => <Field label={label}><span className="colour"><input type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'} onChange={(e) => onChange(e.target.value)} /><input value={value} maxLength="7" aria-label={`${label}, code`} onChange={(e) => onChange(e.target.value)} /></span></Field>;

export default function Site() {
  const { store, update } = useAdmin();
  const { site } = store;
  const on = (key) => ({ value: site[key], onChange: (v) => update('site', (s) => ({ ...s, [key]: v })) });
  const valid = [site.mainColor, site.accentColor].every((c) => /^#[0-9a-f]{6}$/i.test(c));
  return <>
    <header className="head"><div><h1>Site</h1><p className="soft">Identité, page d’accueil et coordonnées générales.</p></div></header>
    <div className="cards">
      <Card title="Identité">
        <Text label="Nom du site" maxLength="60" {...on('brand')} />
        <ImageField label="Logo" {...on('logo')} />
        <div className="two"><Colour label="Couleur principale" {...on('mainColor')} /><Colour label="Couleur des boutons" {...on('accentColor')} /></div>
        {valid && <div className="f"><span>Aperçu</span><div className="brand-view" style={colours(site)}>{site.logo && <img src={site.logo} alt="" />}<b>Rayons</b><i>Demander un devis</i></div><small>La couleur du texte s’adapte pour rester lisible.</small></div>}
      </Card>
      <Card title="Page d’accueil">
        <Text label="Phrase tout en haut" {...on('slogan')} />
        <Text label="Titre principal" {...on('tagline')} />
        <Area label="Texte sous le titre" maxLength="400" {...on('intro')} />
        {[['featured', 'Grand produit'], ['spotlight', 'Petit produit']].map(([key, label]) => <ProductField key={key} label={label} hint="Vide : une bonne affaire du moment." value={site[key] ? [site[key]] : []} onChange={([id = '']) => on(key).onChange(id)} />)}
      </Card>
      <Card title="Coordonnées" text="Utilisées quand une agence n’a pas les siennes. Un champ vide n’apparaît pas.">
        <div className="two"><Text label="Téléphone" type="tel" {...on('phone')} /><Text label="WhatsApp" type="tel" hint="Avec l’indicatif, par exemple +33" {...on('whatsapp')} /></div>
        <Text label="E-mail" type="email" {...on('email')} />
        <Area label="Adresse" rows={2} maxLength="400" {...on('address')} />
        <div className="two"><Text label="Devise des prix" hint="Par exemple € ou DT" {...on('currency')} /></div>
        <Text label="Page Facebook" type="url" placeholder="https://" {...on('facebook')} />
        <Text label="Chaîne YouTube" type="url" placeholder="https://" {...on('youtube')} />
      </Card>
      <Card title="Accueil dans Google">
        <Text label="Titre" {...on('seoTitle')} /><Area label="Description" maxLength="400" {...on('seoText')} />
        <GooglePreview site={site} page={homeMeta(site)} />
      </Card>
    </div>
  </>;
}
