// Бот MeetoCam на Cloudflare Worker: встречает, показывает камеру и продаёт плёнки за звёзды.
// Токен бота лежит только в секрете BOT_TOKEN. После установки один раз открой адрес Worker: бот сам себя настроит.
// Ответы, касса и подарки за друзей общие с Telegram Serverless и лежат в папке serverless.
import { api, kv, listen, ownerIn, secretOf, use } from './sdk.js';
import onMessage from './serverless/message.js';
import onCheckout from './serverless/pre_checkout_query.js';
import { send } from './send.js';
import { report, seen } from './stats.js';
export { Store } from './store.js';

const SITE = 'https://vishnya69.github.io/meetocam/';

const ABOUT = 'Камера на VHS-кассету и фотоплёнку 📼 Новая плёнка каждый месяц в подарок. Снимай то, к чему захочешь вернуться.';

const DESCRIPTION = `Привет, я Мито! 📼

Мы снимаем тысячи видео и фото и почти никогда их не пересматриваем. MeetoCam устроен иначе: тут всё как на плёнке, и она не бесконечная.

Каждый месяц дарю:
📼 кассету, в неё влезает 30 минут видео
🎞 фотоплёнку на 36 кадров, снимки видно только после проявки

Снимай понемногу, в любой день. Готовое встанет на полку, и его захочется пересматривать.

Мало? Позови друга, подарю по плёнке вам обоим. Или купи за 250 ⭐, дорого нарочно.

Жми кнопку внизу 👇`;

const esc = s => String(s || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

// Тексты в профиле бота. Когда меняешь их, увеличь TEXTS: бот обновит профиль сам при первом сообщении.
const TEXTS = 4;
const COMMANDS = [
  { command: 'start', description: 'Открыть камеру' },
  { command: 'invite', description: 'Позвать друга и получить плёнку' },
  { command: 'help', description: 'Как это работает' },
  { command: 'paysupport', description: 'Вопрос по оплате' },
  { command: 'terms', description: 'Условия покупки' },
];
const texts = [
  ['Описание до нажатия «Старт»', () => api.setMyDescription({ description: DESCRIPTION })],
  ['Коротко о боте', () => api.setMyShortDescription({ short_description: ABOUT })],
  ['Команды', () => api.setMyCommands({ commands: COMMANDS })],
  // Хозяину кассы в списке видна ещё и сводка
  ['Команда /stats для хозяина', async () => { const id = await kv.get('owner'); if (id) await api.setMyCommands({ commands: [{ command: 'stats', description: 'Звёзды, люди и плёнки' }, ...COMMANDS], scope: { type: 'chat', chat_id: id } }); }],
  // В адресе камеры лежит адрес бота: по нему приложение отправляет снимки в чат
  ['Кнопка камеры у поля ввода', async () => api.setChatMenuButton({ menu_button: { type: 'web_app', text: 'Камера', web_app: { url: SITE + '?api=' + await kv.get('api') } } })],
];
let checked = false;
const refresh = async () => {
  if (checked) return;
  if (!await kv.get('texts:' + TEXTS)) { for (const [, run] of texts) await run(); await kv.add('texts:' + TEXTS, 1); }
  checked = true;
};

const setup = async () => {
  let me, owner;
  try { me = (await api.getMe()).username; owner = ownerIn((await api.getWebhookInfo()).url); }
  catch { return { me: null, rows: [['Токен бота', 'Телеграм его не принял. Проверь секрет BOT_TOKEN.']] }; }
  const photo = async () => {
    const f = new FormData();
    f.append('photo', JSON.stringify({ type: 'static', photo: 'attach://ava' }));
    f.append('ava', await (await fetch(SITE + 'promo/ava.jpg')).blob(), 'ava.jpg');
    return api.setMyProfilePhoto(f);
  };
  const steps = [
    ['Ответы и оплата', () => listen(owner)],
    ...texts,
    ['Аватар', photo],
  ];
  const rows = [];
  for (const [name, run] of steps) {
    try { await run(); rows.push([name, '']); } catch (e) { rows.push([name, 'не получилось: ' + e.message]); }
  }
  return { me, rows, owner };
};

const page = ({ me, rows, owner }) => new Response(`<!DOCTYPE html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>MeetoCam</title>
<body style="margin:0;background:#ffc632;color:#17171c;font:18px/1.5 system-ui"><main style="max-width:520px;margin:0 auto;padding:28px 20px">
<h1 style="font-size:30px;margin:0 0 16px">${rows.some(r => r[1]) ? 'Почти готово' : 'Бот настроен 📼'}</h1>
${rows.map(([n, e]) => `<p style="background:#fff;border-radius:10px;padding:10px 14px;margin:0 0 8px">${e ? '⚠️' : '✅'} ${n}${e ? `<br><small>${esc(e).slice(0, 200)}</small>` : ''}</p>`).join('')}
${me ? `<p>${owner ? 'Касса открыта.' : 'Остался один шаг: открой кассу. Хозяином станет тот, кто нажмёт первым.'}</p><p><a style="display:block;text-align:center;background:#0d55e0;color:#fff;border-radius:10px;padding:14px;font-weight:700;text-decoration:none" href="https://t.me/${me}${owner ? '' : '?start=kassa'}">${owner ? 'Открыть @' + me : 'Открыть кассу'}</a></p>` : ''}</main>`,
  { headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store' } });

// Сводка только хозяину, остальным бот ответит как обычно
const forOwner = async m => {
  if (!/^\/stats(@\w+)?$/.test(m.text || '') || m.chat.type !== 'private' || m.from.id !== await kv.get('owner')) return false;
  let text; try { text = await report(); } catch (e) { console.error(e); text = 'Не получилось посчитать, попробуй ещё раз через минуту.'; }
  await api.sendMessage({ chat_id: m.chat.id, text, parse_mode: 'HTML' }); return true;
};

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (!env.BOT_TOKEN) return page({ me: null, rows: [['Токен бота', 'Секрет BOT_TOKEN ещё не добавлен.']] });
    const secret = await secretOf(env);
    if (url.pathname === '/hook' && req.method === 'POST') {
      if (req.headers.get('x-telegram-bot-api-secret-token') !== secret) return new Response('no', { status: 403 });
      use(env, url.origin, ownerIn(req.url));
      try {
        const update = await req.json();
        if (update.pre_checkout_query) await onCheckout(update.pre_checkout_query);
        else if (update.message) await (await forOwner(update.message) || onMessage(update.message));
      } catch (e) { console.error(e); }
      ctx.waitUntil(refresh().catch(e => console.error(e)));
      return new Response('ok');
    }
    use(env, url.origin);
    if (url.pathname === '/send') return send(req, env);
    if (url.pathname === '/seen') return seen(req, env);
    if (url.pathname === '/' || url.pathname === '/setup') return page(await setup());
    return new Response('Тут ничего нет', { status: 404 });
  },
  // По часам: после обновления бот сам меняет тексты и кнопку, никому не надо ему писать
  async scheduled(event, env) {
    if (checked || !env.BOT_TOKEN) return;
    await secretOf(env); use(env, '');
    const { url } = await api.getWebhookInfo(); if (!url) return;
    use(env, new URL(url).origin, ownerIn(url)); await refresh();
  },
};
