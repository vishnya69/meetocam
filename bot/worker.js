// Бот MeetoCam: встречает, показывает картинку и кнопку в камеру. Бесплатный Cloudflare Worker.
// Токен бота лежит только в секрете BOT_TOKEN. Ничего о людях бот не хранит.
// После установки один раз открой адрес Worker и допиши /setup: бот сам оформит свой профиль.

const SITE = 'https://vishnya69.github.io/meetocam/';

const ABOUT = 'Камера на VHS-плёнку 📼 Бесплатная кассета каждый месяц, 30 минут. Снимай то, к чему захочешь вернуться.';

const DESCRIPTION = `Привет, я Мито! 📼

Мы снимаем тысячи видео и почти никогда их не пересматриваем. MeetoCam устроен иначе: это камера на VHS-плёнку, и плёнка в ней не бесконечная.

🎁 Каждый месяц дарю кассету на 30 минут
🎥 Снимай то, к чему захочешь вернуться
📺 Готовая кассета встанет на полку: её можно покрутить в руках, пересмотреть на старом телевизоре и оцифровать

Всё бесплатно, а видео остаются в твоём телефоне.

Жми кнопку внизу 👇`;

const HELLO = name => `<b>Привет${name ? ', ' + name : ''}! Я Мито.</b> 📼

Помнишь домашние кассеты? Снимали редко, зато пересматривали годами.

Раз в месяц я дарю одну плёнку на 30 минут. Выбери обложку, подпиши кассету и снимай только то, к чему захочешь вернуться.

Плёнка уже ждёт тебя.`;

const HELP = `<b>Как это работает</b>

<b>1. Плёнка.</b> Одна в месяц, 30 минут. В режиме LP влезет час, в EP полтора, но картинка хуже.
<b>2. Съёмка.</b> Сцены пишутся подряд. Переснять нельзя.
<b>3. Полка.</b> Отснятая кассета встаёт на полку. Её можно крутить, смотреть и наклеить свою обложку.
<b>4. Оцифровка.</b> Все сцены склеятся в один ролик, который можно сохранить.

Кассеты хранятся в твоём телефоне. Оцифруй отснятое, чтобы не потерять.`;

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
