import 'dotenv/config';
import { Bot, InlineKeyboard, webhookCallback } from 'grammy';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BOT_TOKEN = process.env.BOT_TOKEN;
const APP_URL = process.env.APP_URL || '';
const PORT = parseInt(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

if (!BOT_TOKEN) {
  console.error('BOT_TOKEN not set');
  process.exit(1);
}

const bot = new Bot(BOT_TOKEN);

const mainKeyboard = () => new InlineKeyboard()
  .webApp('Open tracker', APP_URL + '/')
  .row()
  .text('Stats', 'stats')
  .text('About', 'about');

const backKeyboard = () => new InlineKeyboard()
  .webApp('Open tracker', APP_URL + '/')
  .row()
  .text('Back', 'main');

bot.command('start', async ctx => {
  const name = ctx.from?.first_name || 'friend';
  await ctx.reply('Hello, ' + name + '! Reading Tracker 2026.', { reply_markup: mainKeyboard() });
});

bot.command('stats', ctx => showStats(ctx));
bot.callbackQuery('stats', ctx => showStats(ctx));

async function showStats(ctx) {
  await ctx.answerCallbackQuery?.();
  await ctx.reply('Day: ' + dayOfYear() + '/365', { reply_markup: backKeyboard() });
}

bot.command('about', ctx => showAbout(ctx));
bot.callbackQuery('about', ctx => showAbout(ctx));

async function showAbout(ctx) {
  await ctx.answerCallbackQuery?.();
  await ctx.reply('Reading Tracker - 33 books, 365 days', { reply_markup: backKeyboard() });
}

bot.callbackQuery('main', async ctx => {
  await ctx.answerCallbackQuery();
  await ctx.editMessageText('Reading Tracker 2026', { reply_markup: mainKeyboard() });
});

bot.on('message', async ctx => {
  await ctx.reply('Use: /start /stats', { reply_markup: mainKeyboard() });
});

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (_, res) => res.json({ ok: true }));
app.get('*', (_, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

if (IS_PROD) {
  const WEBHOOK_PATH = '/webhook/' + BOT_TOKEN;
  app.use(WEBHOOK_PATH, webhookCallback(bot, 'express'));
  app.listen(PORT, async () => {
    await bot.api.setWebhook(APP_URL + WEBHOOK_PATH);
    console.log('Bot started webhook');
  });
} else {
  app.listen(PORT, () => console.log('Server port:', PORT));
  bot.start();
}

function dayOfYear() {
  const start = new Date('2026-03-13');
  const today = new Date();
  return Math.max(1, Math.min(365, Math.round((today - start) / 86400000) + 1));
}
