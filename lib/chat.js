import { prompt, readBot } from './bot.js';
import { bad, list, str } from './clean.js';
import { find, product } from './db.js';
import { HttpError } from './http.js';
import { plain, words } from './shop.js';

export function cleanMessages(messages) {
  const clean = list(messages, 200).slice(-12)
    .map((m) => ({ role: m?.role === 'assistant' ? 'assistant' : 'user', content: str(m?.content, 2000) }))
    .filter((m) => m.content);
  return clean.at(-1)?.role === 'user' ? clean : bad('Message vide.');
}

const SEARCH_TOOL = (categories) => ({ type: 'function', function: {
  name: 'chercher_produits', description: 'Cherche dans le catalogue. Rend au plus 8 produits avec prix hors taxes, caractéristiques et options.',
  parameters: { type: 'object', additionalProperties: false, properties: {
    mots: { type: 'string', description: 'Toujours en français, même si le client écrit dans une autre langue. Un à trois mots au singulier : type d’appareil, marque ou référence. Pour un conteneur, un transport ou des frais de port vers un lieu : uniquement le nom du lieu, par exemple « Dakar »' },
    rayon: { type: 'string', enum: categories.map((c) => c.id) }, marque: { type: 'string' }, prix_max: { type: 'number' }, tri: { type: 'string', enum: ['pertinence', 'prix', 'cher'] },
  } },
} });

async function search(asked, showPrices) {
  const { mots = '', rayon, marque, prix_max: max, tri } = asked;
  const asks = words(`${str(mots, 80)} ${str(marque, 60)}`);
  const look = (w, cat) => find({ ...(w.length && { words: w }), ...(cat && { cat }), ...(max > 0 && { max }), sort: ['prix', 'cher'].includes(tri) ? tri : w.length ? 'mots' : 'promo', size: 8 });
  // Nothing found: the department may be wrong, then the last word too precise.
  let { total, items } = await look(asks, str(rayon, 40));
  for (let n = asks.length; !total && n > 0; n--) ({ total, items } = await look(asks.slice(0, n)));
  const full = await Promise.all(items.map((p) => product(p.id)));
  return { total, produits: full.filter(Boolean).map((p) => ({
    id: p.id, nom: p.name, ref: p.ref, marque: p.brand, disponibilite: p.availability, caracteristiques: p.attrs, description: p.description.slice(0, 500),
    ...(showPrices && { prix_de_base_sans_option: p.price, ...(p.starts && { attention: 'prix de départ : les options ci-dessous s’ajoutent' }) }), options: p.options.slice(0, 8).map((g) => `${g.name}${g.required ? ' (obligatoire)' : ''} : ${g.items.slice(0, 6).map((o) => `${o.name}${o.ref ? ` [${o.ref}]` : ''}${showPrices && o.price != null ? ` (supplément +${o.price})` : ''}`).join(' ; ')}`),
  })) };
}

// The model may search up to three times, then it has to answer.
export async function chat(store, messages) {
  const bot = readBot(store.chatbot);
  const talk = [{ role: 'system', content: prompt(store) }, ...messages];
  const found = [];
  const signal = AbortSignal.timeout(50000);
  try {
    for (let turn = 0; ; turn++) {
      const r = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST', signal,
        headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
        body: JSON.stringify({ model: bot.model, max_completion_tokens: bot.length === 'detaille' ? 1200 : 700, messages: talk, tools: [SEARCH_TOOL(store.categories)], tool_choice: turn < 3 ? 'auto' : 'none' }),
      });
      const data = await r.json();
      const message = data.choices?.[0]?.message;
      if (!r.ok || !message) throw new Error(`OpenAI ${r.status}: ${data.error?.message || 'réponse vide'}`);
      if (message.tool_calls?.length) {
        talk.push(message, ...await Promise.all(message.tool_calls.map(async (c) => {
          let asked = {};
          try { asked = JSON.parse(c.function.arguments) ?? {}; } catch { /* unreadable call: search without words */ }
          const result = await search(asked, bot.showPrices);
          found.push(...result.produits);
          return { role: 'tool', tool_call_id: c.id, content: JSON.stringify(result) };
        })));
        continue;
      }
      if (!message.content) throw new Error('OpenAI: réponse vide');
      const cited = [...message.content.matchAll(/\[\[([\w-]{1,40})\]\]/g)].map((m) => m[1]);
      // The model sometimes names a product and forgets its mark.
      const said = plain(message.content);
      const named = cited.length ? [] : found.filter((p) => said.includes(plain(p.nom)) || (p.ref.length > 3 && said.includes(plain(p.ref)))).map((p) => p.id).slice(0, bot.maxProducts);
      const ids = [...new Set([...cited, ...named])].slice(0, 20);
      const shown = ids.length ? (await find({ ids, size: 20 })).items : [];
      // In the order of the reply.
      return { reply: message.content, products: ids.map((id) => shown.find((p) => p.id === id)).filter(Boolean) };
    }
  } catch (e) {
    console.error(e.message);
    throw new HttpError(502, "L'assistant ne répond pas pour le moment. Réessayez ou envoyez une demande de devis.");
  }
}
