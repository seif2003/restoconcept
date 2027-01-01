import { readBot } from '@/lib/bot';
import { chat, cleanMessages } from '@/lib/chat';
import { HttpError, json, route } from '@/lib/http';
import { limit } from '@/lib/limit';
import { getStore } from '@/lib/store';

export const maxDuration = 60;

export const POST = route(async (req) => {
  const store = await getStore();
  const bot = readBot(store.chatbot);
  if (!bot.enabled || !process.env.OPENAI_API_KEY) throw new HttpError(503, "L'assistant est désactivé.");
  const messages = cleanMessages((await json(req)).messages);
  await limit('chat', 20, 600, req);
  await limit('chat-total', bot.dailyLimit, 86400);
  return chat(store, messages);
});
