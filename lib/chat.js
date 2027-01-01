import { prompt, readBot } from './bot.js';
import { bad, list, str } from './clean.js';
import { HttpError } from './http.js';

export function cleanMessages(messages) {
  const clean = list(messages, 200).slice(-12)
    .map((m) => ({ role: m?.role === 'assistant' ? 'assistant' : 'user', content: str(m?.content, 2000) }))
    .filter((m) => m.content);
  return clean.at(-1)?.role === 'user' ? clean : bad('Message vide.');
}

export async function chat(store, messages) {
  const bot = readBot(store.chatbot);
  try {
    const r = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: JSON.stringify({ model: bot.model, max_completion_tokens: bot.length === 'detaille' ? 1200 : 700, messages: [{ role: 'system', content: prompt(store) }, ...messages] }),
      signal: AbortSignal.timeout(40000),
    });
    const data = await r.json();
    const reply = data.choices?.[0]?.message?.content;
    if (!r.ok || !reply) throw new Error(`OpenAI ${r.status}: ${data.error?.message || 'réponse vide'}`);
    return { reply };
  } catch (e) {
    console.error(e.message);
    throw new HttpError(502, "L'assistant ne répond pas pour le moment. Réessayez ou envoyez une demande de devis.");
  }
}
