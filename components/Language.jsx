'use client';
// Automatic translation by Google, in the languages of the former site. Nothing is loaded from Google while the visitor reads in French.
import { useEffect, useState } from 'react';
import Pick from './Pick';

const LANGUAGES = [['fr', 'Français', 'fr'], ['en', 'English', 'gb'], ['es', 'Español', 'es'], ['de', 'Deutsch', 'de'], ['it', 'Italiano', 'it'], ['pt', 'Português', 'pt'], ['nl', 'Nederlands', 'nl'], ['ar', 'العربية', 'sa'], ['tr', 'Türkçe', 'tr'], ['ru', 'Русский', 'ru'], ['ro', 'Română', 'ro'], ['sr', 'Српски', 'rs'], ['be', 'Беларуская', 'by'], ['zh-CN', '中文', 'cn'], ['ja', '日本語', 'jp'], ['hi', 'हिन्दी', 'in'], ['id', 'Bahasa Indonesia', 'id'], ['af', 'Afrikaans', 'za']]
  .map(([value, name, flag]) => ({ value, name, flag, lang: value }));
const current = () => { const code = /(?:^|; )googtrans=\/fr\/([\w-]+)/.exec(document.cookie)?.[1]; return LANGUAGES.some((l) => l.value === code) ? code : 'fr'; };

// Google wraps each text in its own tags, so React may look for a text where it no longer is: let it carry on instead of stopping the page.
function tolerate() {
  const { removeChild, insertBefore } = Node.prototype;
  Node.prototype.removeChild = function (child) { return child.parentNode === this ? removeChild.call(this, child) : (child.parentNode?.removeChild(child), child); };
  Node.prototype.insertBefore = function (node, before) { return insertBefore.call(this, node, before?.parentNode === this ? before : null); };
}

export default function Language() {
  const [code, setCode] = useState('fr');
  useEffect(() => {
    const chosen = current();
    setCode(chosen);
    if (chosen === 'fr' || window.translateReady) return;
    tolerate();
    window.translateReady = () => new window.google.translate.TranslateElement({ pageLanguage: 'fr', autoDisplay: false }, 'google-translate');
    document.body.append(Object.assign(document.createElement('script'), { src: 'https://translate.google.com/translate_a/element.js?cb=translateReady' }));
  }, []);
  const choose = (next) => {
    // Google writes this cookie for the whole domain too: both have to go.
    for (const domain of ['', `; domain=${location.hostname}`, `; domain=.${location.hostname.split('.').slice(-2).join('.')}`]) document.cookie = `googtrans=; path=/; max-age=0${domain}`;
    if (next !== 'fr') document.cookie = `googtrans=/fr/${next}; path=/; max-age=31536000; samesite=lax`;
    location.reload();
  };
  return <>
    <span className="notranslate" translate="no"><Pick id="languages" label="Langue" value={code} options={LANGUAGES} onChange={choose} /></span>
    <div id="google-translate" hidden />
  </>;
}
