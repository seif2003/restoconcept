import { chat, cleanMessages } from '@/lib/chat';
import { cleanBot } from '@/lib/clean';
import { HttpError, json, route } from '@/lib/http';
import { limit } from '@/lib/limit';
import { getStore } from '@/lib/store';

export const maxDuration = 60;

// Tries the settings on screen, saved or not.
export const POST = route(async (req) => {
  if (!process.env.OPENAI_API_KEY) throw new HttpError(503, 'Ajoutez OPENAI_API_KEY dans les variables du serveur pour activer l’assistant.');
  const { messages, chatbot } = await json(req);
  const store = { ...(await getStore()), chatbot: cleanBot(chatbot) };
  await limit('chat-test', 60, 3600, req);
  return chat(store, cleanMessages(messages));
}, { admin: true });
