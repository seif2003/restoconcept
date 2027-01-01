'use client';
import { useState } from 'react';
import { TalkForm, TalkLog, useTalk } from '../Chat';
import { Area, Card, Choice, Confirm, Field, I, Num, Rows, Select, Switch, Text, useAdmin } from './ui';
import { HANDOFFS, LANGUAGES, LENGTHS, MODELS, TONES } from '@/lib/bot';
import { productUrl } from '@/lib/shop';

const names = (choices) => Object.entries(choices).map(([k, [name]]) => [k, name]);

export default function Assistant() {
  const { store, update, api, hasKey } = useAdmin();
  const bot = store.chatbot;
  const set = (patch) => update('chatbot', (b) => ({ ...b, ...patch }));
  const on = (key) => ({ value: bot[key], onChange: (v) => set({ [key]: v }) });
  const state = useTalk((messages) => api('POST', '/api/admin/chat', { messages, chatbot: bot }));
  const [own, setOwn] = useState(!Object.hasOwn(MODELS, bot.model));
  const faq = (i, patch) => set({ faq: bot.faq.map((f, n) => (n === i ? { ...f, ...patch } : f)) });

  return <>
    <header className="head"><div><h1>Assistant IA</h1><p className="soft">Réglez ses réponses, puis essayez-les avant d’enregistrer.</p></div><button className="b only-small" onClick={() => document.getElementById('try').scrollIntoView()}>Essayer</button></header>
    {!hasKey && <p className="warn"><I id="triangle-alert" />L’assistant n’a pas de clé OpenAI : il ne s’affiche pas sur le site. Ajoutez OPENAI_API_KEY dans les variables du serveur.</p>}
    <div className="assistant">
      <div className="stack">
        <Card title="Présentation">
          <Switch label="Afficher l’assistant sur le site" {...on('enabled')} />
          <Text label="Nom" maxLength="60" {...on('name')} />
          <Area label="Message d’accueil" maxLength="600" {...on('welcome')} />
          <Rows label="Questions proposées" hint="Le visiteur clique dessus pour commencer la conversation." add="Ajouter une question" placeholder="Par exemple : Quel four pour 40 couverts ?" max={8} maxLength={120} {...on('suggestions')} />
        </Card>
        <Card title="Façon de répondre">
          <Choice label="Ton" options={names(TONES)} {...on('tone')} />
          <Choice label="Longueur des réponses" options={names(LENGTHS)} {...on('length')} />
          <Choice label="Langue" options={names(LANGUAGES)} {...on('language')} />
        </Card>
        <Card title="Conseil et vente">
          <Choice label="Produits montrés par réponse, au maximum" options={[1, 2, 3, 4, 5].map((n) => [n, n])} {...on('maxProducts')} />
          <Switch label="Donner les prix" hint="Désactivé, il propose toujours un devis." {...on('showPrices')} />
          <Choice label="Pour conclure, il propose" options={names(HANDOFFS)} {...on('handoff')} />
          <Rows label="Ce qu’il doit chercher à savoir" hint="Il pose une seule question à la fois." add="Ajouter un point" placeholder="Par exemple : Budget" max={12} maxLength={120} {...on('questions')} />
        </Card>
        <Card title="Réponses validées" text="Pour les questions fréquentes : l’assistant suit votre réponse au lieu d’improviser.">
          {bot.faq.map((f, i) => <div className="faq" key={i}>
            <Text label="Question" maxLength="300" placeholder="Livrez-vous en Corse ?" value={f.q} onChange={(q) => faq(i, { q })} />
            <Area label="Réponse" maxLength="1500" value={f.a} onChange={(a) => faq(i, { a })} />
            <Confirm className="b ghost" sure="Confirmer la suppression" onConfirm={() => set({ faq: bot.faq.filter((_, n) => n !== i) })}><I id="trash-2" />Supprimer</Confirm>
          </div>)}
          <button className="b ghost" disabled={bot.faq.length >= 60} onClick={() => set({ faq: [...bot.faq, { q: '', a: '' }] })}><I id="plus" />Ajouter une réponse</button>
        </Card>
        <Card title="Limites">
          <Rows label="Sujets à refuser" add="Ajouter un sujet" placeholder="Par exemple : les marques concurrentes" max={30} maxLength={120} {...on('avoid')} />
          <Num label="Messages par jour, tous visiteurs confondus" hint="Protège votre budget OpenAI. Au-delà, l’assistant s’arrête jusqu’au lendemain." min="1" max="100000" {...on('dailyLimit')} />
        </Card>
        <Card title="Réglages avancés">
          <Select label="Modèle OpenAI" value={own ? 'autre' : bot.model} options={[...Object.entries(MODELS).map(([id, name]) => [id, `${name} : ${id}`]), ['autre', 'Autre modèle…']]} onChange={(v) => { setOwn(v === 'autre'); if (v !== 'autre') set({ model: v }); }} />
          {own && <Text label="Identifiant du modèle" maxLength="80" {...on('model')} />}
          <Area label="Consignes libres" hint="Seulement ce que les réglages ci-dessus ne couvrent pas." rows={5} maxLength="8000" {...on('instructions')} />
        </Card>
      </div>
      <aside className="try" id="try" aria-label="Essai de l’assistant">
        <div className="try-head"><div><strong>{bot.name || 'Assistant'}</strong><small>Essai avec les réglages à l’écran</small></div><button className="b ghost" disabled={!state.talk.length || state.busy} onClick={state.reset}>Recommencer</button></div>
        <TalkLog bot={bot} state={state} products={Object.fromEntries(store.products.map((p) => [p.id, p]))} render={(p) => <a href={productUrl(p)} target="_blank" rel="noopener">Voir</a>} />
        <TalkForm state={state} />
        <p className="soft">Il connaît déjà {store.products.length} produits, {store.categories.length} catégories, {store.brands.length} marques, vos services et {store.agencies.length} agences, tels qu’enregistrés.</p>
      </aside>
    </div>
  </>;
}
