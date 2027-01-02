// Бот MeetoCam: встречает, показывает картинку и кнопку в камеру. Бесплатный Cloudflare Worker.
// Токен бота лежит только в секрете BOT_TOKEN. Ничего о людях бот не хранит.
// Продавать плёнки за звёзды этот вариант не умеет, для этого нужен bot/serverless.
// После установки один раз открой адрес Worker и допиши /setup: бот сам оформит свой профиль.

const SITE = 'https://vishnya69.github.io/meetocam/';

const ABOUT = 'Камера на VHS-кассету и фотоплёнку 📼 Новая плёнка каждый месяц в подарок. Снимай то, к чему захочешь вернуться.';

const DESCRIPTION = `Привет, я Мито! 📼

Мы снимаем тысячи видео и фото и почти никогда их не пересматриваем. MeetoCam устроен иначе: тут всё как на плёнке, и она не бесконечная.

Каждый месяц дарю:
📼 кассету, в неё влезает 30 минут видео
🎞 фотоплёнку на 36 кадров, снимки видно только после проявки

Снимай понемногу, в любой день. Готовое встанет на полку, и его захочется пересматривать.

Ещё одна плёнка в том же месяце стоит 250 ⭐. Дорого нарочно: вдруг лучше подождать?

Жми кнопку внизу 👇`;

const HELLO = name => `<b>Привет${name ? ', ' + name : ''}! Я Мито.</b> 📼

Помнишь домашние кассеты? Снимали редко, зато пересматривали годами.

Каждый месяц я дарю кассету и фотоплёнку. В кассету влезает 30 минут видео, на плёнке 36 кадров. Снимай понемногу, в любой день, и только то, к чему захочешь вернуться.

Плёнка уже ждёт тебя.`;

const HELP = `<b>Как это работает</b>

<b>1. Плёнка.</b> Каждый месяц новая кассета и новая фотоплёнка.
<b>2. Видео.</b> В кассету влезает 30 минут. Снимай кусочками, хоть по минуте в день: сцены ложатся друг за другом. Переснять нельзя.
<b>3. Фото.</b> На плёнке 36 кадров. Что вышло, увидишь после проявки.
<b>4. Полка.</b> Отснятое встаёт на полку. Кассету можно покрутить и посмотреть на старом телевизоре.
<b>5. Сохранить.</b> Кассету можно оцифровать в один ролик, а фото сохранить из альбома.

Всё хранится в твоём телефоне. Сохрани отснятое, чтобы не потерять.`;

const OPEN = { inline_keyboard: [[{ text: '📼 Открыть MeetoCam', web_app: { url: SITE } }]] };
const esc = s => String(s || '').slice(0, 40).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

const tg = async (env, method, body) => {
  const form = body instanceof FormData;
  const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
    method: 'POST', body: form ? body : JSON.stringify(body), ...(form ? {} : { headers: { 'content-type': 'application/json' } }),
  });
  return r.json();
};

// по этому секрету узнаём, что стучится именно Телеграм
const secret = async env => {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('meetocam:' + env.BOT_TOKEN));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
};

const onMessage = async (env, m) => {
  if (m?.chat?.type !== 'private') return;
  const chat_id = m.chat.id, text = m.text || '';
  if (text.startsWith('/start')) {
    const caption = HELLO(esc(m.from?.first_name));
    const r = await tg(env, 'sendPhoto', { chat_id, photo: SITE + 'promo/hero.jpg?v=2', caption, parse_mode: 'HTML', reply_markup: OPEN });
    if (!r.ok) await tg(env, 'sendMessage', { chat_id, text: caption, parse_mode: 'HTML', reply_markup: OPEN });
    return;
  }
  if (text.startsWith('/help')) return tg(env, 'sendMessage', { chat_id, text: HELP, parse_mode: 'HTML', reply_markup: OPEN });
  return tg(env, 'sendMessage', { chat_id, text: 'Я понимаю только плёнку 📼 Камера вот тут:', reply_markup: OPEN });
};

const setup = async (env, origin) => {
  const photo = async () => {
    const f = new FormData();
    f.append('photo', JSON.stringify({ type: 'static', photo: 'attach://ava' }));
    f.append('ava', await (await fetch(SITE + 'promo/ava.jpg')).blob(), 'ava.jpg');
    return tg(env, 'setMyProfilePhoto', f);
  };
  const steps = [
    ['Приветствие и ответы', async () => tg(env, 'setWebhook', { url: origin + '/hook', secret_token: await secret(env), allowed_updates: ['message'] })],
    ['Описание до нажатия «Старт»', () => tg(env, 'setMyDescription', { description: DESCRIPTION })],
    ['Коротко о боте', () => tg(env, 'setMyShortDescription', { short_description: ABOUT })],
    ['Команды', () => tg(env, 'setMyCommands', { commands: [{ command: 'start', description: 'Открыть камеру' }, { command: 'help', description: 'Как это работает' }] })],
    ['Кнопка камеры у поля ввода', () => tg(env, 'setChatMenuButton', { menu_button: { type: 'web_app', text: 'Камера', web_app: { url: SITE } } })],
    ['Аватар', photo],
  ];
  const me = await tg(env, 'getMe', {});
  if (!me.ok) return { me: null, rows: [['Токен бота', 'Телеграм его не принял. Проверь секрет BOT_TOKEN.']] };
  const rows = [];
  for (const [name, run] of steps) {
    try { const r = await run(); rows.push([name, r.ok ? '' : r.description || 'не получилось']); }
    catch (e) { rows.push([name, 'не получилось: ' + e.message]); }
  }
  return { me: me.result.username, rows };
};

const page = ({ me, rows }) => new Response(`<!DOCTYPE html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>MeetoCam</title>
<body style="margin:0;background:#ffc632;color:#17171c;font:18px/1.5 system-ui"><main style="max-width:520px;margin:0 auto;padding:28px 20px">
<h1 style="font-size:30px;margin:0 0 16px">${rows.some(r => r[1]) ? 'Почти готово' : 'Бот настроен 📼'}</h1>
${rows.map(([n, e]) => `<p style="background:#fff;border-radius:10px;padding:10px 14px;margin:0 0 8px">${e ? '⚠️' : '✅'} ${n}${e ? `<br><small>${esc(e).slice(0, 200)}</small>` : ''}</p>`).join('')}
${me ? `<p><a style="display:block;text-align:center;background:#0d55e0;color:#fff;border-radius:10px;padding:14px;font-weight:700;text-decoration:none" href="https://t.me/${me}">Открыть @${me}</a></p>` : ''}</main>`,
  { headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store' } });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!env.BOT_TOKEN) return page({ me: null, rows: [['Токен бота', 'Секрет BOT_TOKEN ещё не добавлен.']] });
    if (url.pathname === '/hook' && req.method === 'POST') {
      if (req.headers.get('x-telegram-bot-api-secret-token') !== await secret(env)) return new Response('no', { status: 403 });
      try { await onMessage(env, (await req.json()).message); } catch (e) { console.error(e); }
      return new Response('ok');
    }
    if (url.pathname === '/setup') return page(await setup(env, url.origin));
    return Response.redirect(SITE, 302);
  },
};
