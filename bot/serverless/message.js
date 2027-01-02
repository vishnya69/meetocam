import { api, kv } from 'sdk';

// Ответы и касса бота MeetoCam для Telegram Serverless: @BotFather, бот, Serverless, Handlers, message.js
// Рядом нужен второй файл, pre_checkout_query.js: без него оплата не пройдёт.
// Бот помнит в kv номера знакомых аккаунтов, чтобы подарок за друга был только за новых и раз в месяц.
// Касса закрыта, пока хозяин не напишет боту /kassa. Хозяином становится первый, кто это сделает.
const SITE = 'https://vishnya69.github.io/meetocam/';
const PRICE = 250;
const ITEMS = {
  video: { title: 'Ещё одна кассета', one: 'кассета', take: 'Забрать кассету', about: 'В неё влезет 30 минут видео.' },
  photo: { title: 'Ещё одна фотоплёнка', one: 'фотоплёнка', take: 'Забрать фотоплёнку', about: 'На ней 36 кадров.' },
};

const BOT = 'https://t.me/MeetoCam_bot';
const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
// Месяц меняется в полночь по Москве
const today = () => new Date(Date.now() + 3 * 36e5);
const month = () => today().toISOString().slice(0, 7).replace('-', '');
const nextMonth = () => MONTHS[(today().getUTCMonth() + 1) % 12];

const clean = s => String(s || '').replace(/[&<>]/g, '');
// Кнопка камеры несёт с собой адрес бота: по нему приложение присылает снимки в чат. В Serverless такого адреса нет
let api0 = null;
const site = q => SITE + [q, api0 && 'api=' + api0].filter(Boolean).map((x, i) => (i ? '&' : '?') + x).join('');
const open = text => ({ inline_keyboard: [[{ text, web_app: { url: site() } }]] });

const hello = name => `<b>Привет${name ? ', ' + name : ''}! Я Мито.</b> 📼

Помнишь домашние кассеты? Снимали редко, зато пересматривали годами.

Каждый месяц я дарю кассету и фотоплёнку. В кассету влезает 30 минут видео, на плёнке 36 кадров. Снимай понемногу, в любой день, и только то, к чему захочешь вернуться.

Плёнка уже ждёт тебя. А если мало, позови друга: /invite`;

const help = `<b>Как это работает</b>

<b>1. Плёнка.</b> Каждый месяц дарю новую кассету и новую фотоплёнку.
<b>2. Видео.</b> В кассету влезает 30 минут. Снимай кусочками, хоть по минуте в день: сцены ложатся друг за другом. Переснять нельзя.
<b>3. Фото.</b> На плёнке 36 кадров. Что вышло, увидишь после проявки.
<b>4. Полка.</b> Отснятое встаёт на полку. Кассету можно покрутить и посмотреть на старом телевизоре.
<b>5. Сохранить.</b> Кассету можно оцифровать, а фото сохранить из альбома. На Андроиде я пришлю их прямо сюда, в чат.
<b>6. Позвать друга.</b> Раз в месяц за нового друга дарю по плёнке вам обоим: /invite
<b>7. Купить.</b> Ещё одна плёнка в том же месяце стоит ${PRICE} ⭐. Дорого нарочно: вдруг лучше подождать?

Всё снятое хранится в твоём телефоне. Ко мне попадает только то, что ты сам отправишь в этот чат, и себе я это не оставляю. Сохрани снимки, чтобы не потерять. Я помню только номер твоего аккаунта в Телеграме, чтобы не дарить один подарок дважды, и считаю, сколько человек заходят в камеру и сколько плёнок берут.

Вопросы по оплате: /paysupport`;

const terms = `<b>Условия покупки</b>

Ещё одна кассета или фотоплёнка стоит ${PRICE} ⭐. Это разовая покупка, не подписка. Покупать не обязательно: каждый месяц я дарю новые.

Плёнка и всё снятое живут в твоём телефоне. Если очистить данные Телеграма или браузера, они пропадут.

Если плёнка не пришла или не работает, вернём звёзды. Напиши /paysupport.

Поддержка Телеграма с этими покупками не поможет, пиши сюда.`;

const invoice = (kind, web) => ({
  title: ITEMS[kind].title,
  description: `${ITEMS[kind].about} Цена высокая нарочно: вдруг лучше подождать? 1 числа подарю новую. Условия: /terms`,
  payload: kind + (web ? '.web' : ''),
  provider_token: '',
  currency: 'XTR',
  prices: [{ label: ITEMS[kind].title, amount: PRICE }],
});

// Кнопка, по которой приложение выдаёт оплаченную плёнку. Один код срабатывает один раз.
const claim = (payload, date, charge) => {
  const [kind, web] = payload.split('.');
  const q = `paid=${kind}.${date}.${charge.replace(/\W/g, '').slice(-24)}`;
  const text = ITEMS[kind].take;
  return [web ? { text, url: SITE + '?' + q } : { text, web_app: { url: site(q) } }];
};

// Подарок за друга: на выбор кассета или фотоплёнка. Код один на обе кнопки, поэтому взять можно что-то одно.
const gift = (code, web) => ({ inline_keyboard: [['video', '📼 Кассету'], ['photo', '🎞 Фотоплёнку']].map(([kind, text]) => {
  const q = `gift=${kind}.${code}`;
  return web ? { text, url: SITE + '?' + q } : { text, web_app: { url: site(q) } };
}).map(b => [b]) });
const share = (me, web) => `https://t.me/share/url?url=${encodeURIComponent(`${BOT}?start=i_${me.toString(36)}${web ? '_web' : ''}`)}&text=${encodeURIComponent('Это MeetoCam, камера, которая снимает как на VHS и на фотоплёнку. Приходи по ссылке, и нам обоим подарят ещё по плёнке.')}`;

// Покупки человека Телеграм помнит сам, возвращённые не считаем
const purchases = async user => {
  const mine = [], back = new Set();
  for (let offset = 0; offset < 5000; offset += 100) {
    const { transactions } = await api.getStarTransactions({ offset, limit: 100 });
    for (const t of transactions) {
      if (t.receiver) back.add(t.id);
      else if (t.source?.user?.id === user && /^(video|photo)/.test(t.source.invoice_payload || '')) mine.push(t);
    }
    if (transactions.length < 100) break;
  }
  return mine.filter(t => !back.has(t.id)).slice(-3);
};

export default async function (message) {
  if (message.chat.type !== 'private') return;
  const text = message.text || '', me = message.from.id;
  const say = (body, reply_markup, chat_id = message.chat.id) =>
    api.sendMessage({ chat_id, text: body, parse_mode: 'HTML', ...(reply_markup ? { reply_markup } : {}) });
  const owner = await kv.get('owner');
  api0 = await kv.get('api');
  const openApp = open('📼 Открыть MeetoCam');

  // Оплата прошла
  const paid = message.successful_payment;
  if (paid) {
    const id = paid.telegram_payment_charge_id, web = paid.invoice_payload.endsWith('.web');
    await say(web
      ? 'Спасибо! Забери плёнку по кнопке. Открой её в том же браузере, где стоит твоя полка.'
      : 'Спасибо! Плёнка уже в MeetoCam. Если её там нет, нажми на кнопку.',
    { inline_keyboard: [claim(paid.invoice_payload, message.date, id)] });
    if (owner) await say(`⭐ Куплена ${ITEMS[paid.invoice_payload.split('.')[0]].one}, ${paid.total_amount} ⭐\n\nВернуть звёзды:\n<code>/refund ${me} ${id}</code>`, null, owner);
    return;
  }

  // Покупка в чате: сюда ведёт кнопка из приложения
  const buy = text.match(/^\/start buy_(video|photo)(_web)?$/);
  if (buy) {
    if (!owner) return say('Касса пока закрыта. Загляни чуть позже 📼', openApp);
    return api.sendInvoice({ chat_id: message.chat.id, ...invoice(buy[1], buy[2]) });
  }

  // Знакомимся. Новый тот, кто раньше ничего не писал боту
  const fresh = await kv.add('u:' + me, new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Belgrade' })).catch(() => false);

  // Позвать друга
  const call = text.match(/^\/(?:start )?invite(_web)?(?:@\w+)?$/);
  if (call) {
    const used = await kv.get(`inv:${me}:${month()}`);
    if (used) return say(`В этом месяце друг по твоей ссылке уже пришёл. Если подарок ещё не у тебя, выбери его тут.\n\nСледующего друга зови 1 ${nextMonth()}.`, gift(`inv_${me.toString(36)}_${month()}`, used === 'web'));
    return say('<b>Позови друга, и я подарю по плёнке вам обоим</b> 🎁\n\nОтправь ему ссылку. Когда он нажмёт «Старт», я напишу тебе, и ты выберешь кассету или фотоплёнку.\n\nРаз в месяц и только за того, кто ещё не знаком со мной.',
      { inline_keyboard: [[{ text: 'Отправить ссылку', url: share(me, call[1]) }]] });
  }

  // Пришёл друг по ссылке
  const came = text.match(/^\/start i_([0-9a-z]{1,13})(_web)?$/);
  let after = null;
  if (came) {
    const host = parseInt(came[1], 36);
    if (host === me) return say('Это твоя ссылка. Отправь её другу, и подарок придёт вам обоим.', { inline_keyboard: [[{ text: 'Отправить ссылку', url: share(me, came[2]) }]] });
    if (!fresh) after = ['Подарок по ссылке только для новых друзей, а мы с тобой уже знакомы. Зато ты можешь позвать своего: /invite'];
    else if (await kv.add(`inv:${host}:${month()}`, came[2] ? 'web' : 'app')) {
      after = ['🎁 <b>И подарок от друга:</b> ещё одна плёнка сверх тех, что я дарю каждый месяц. Какую возьмёшь?', gift('new_' + me.toString(36))];
      // Хозяин ссылки мог остановить бота: тогда он заберёт подарок командой /invite
      await say(`🎁 <b>Твой друг пришёл по ссылке!</b> Вам обоим по плёнке. Какую возьмёшь?${came[2] ? '\n\nОткрой в том же браузере, где стоит твоя полка.' : ''}`, gift(`inv_${came[1]}_${month()}`, came[2]), host).catch(() => {});
    } else after = ['Подарок по этой ссылке в этом месяце уже забрали. Но твои первые кассета и фотоплёнка ждут в камере.'];
  }

  // Сюда ведёт кнопка из приложения, если его открыли не из чата и оно не знает, куда слать снимки
  if (text === '/start send') return say('Открой камеру этой кнопкой, и снимки с полки можно будет прислать сюда. Всё снятое на месте.', open('🎞 Открыть полку'));

  if (text.startsWith('/start') && text !== '/start kassa') {
    const caption = hello(clean(message.from.first_name).slice(0, 40));
    try {
      await api.sendPhoto({ chat_id: message.chat.id, photo: SITE + 'promo/hero.jpg?v=2', caption, parse_mode: 'HTML', reply_markup: openApp });
    } catch {
      await say(caption, openApp);
    }
    return after && say(...after);
  }
  if (text.startsWith('/help')) return say(help, openApp);
  if (text.startsWith('/terms')) return say(terms);

  // Вопросы по оплате: снова даём кнопку для купленного и передаём слова хозяину
  const ask = text.match(/^\/(?:pay)?support(?:@\w+)?\s*([\s\S]*)$/);
  if (ask) {
    const list = await purchases(me);
    const keys = list.length ? { inline_keyboard: list.map(t => claim(t.source.invoice_payload, t.date, t.id)) } : null;
    if (!ask[1]) return say(`${list.length ? 'Если плёнка не пришла, забери её по кнопке.' : 'Покупок у тебя пока нет.'}\n\nЕсли что-то не так, напиши одним сообщением: /paysupport и дальше, что случилось.`, keys);
    if (!owner || await kv.incr(`ask:${me}`, 1, { ttl: 3600 }) > 5) return say('Сейчас передать не получится. Попробуй через час.', keys);
    await say(`💬 ${clean(message.from.first_name).slice(0, 40)}: ${clean(ask[1]).slice(0, 1500)}\n\nОтветить:\n<code>/say ${me} </code>${list.map(t => `\n\nВернуть ${t.amount} ⭐ (${ITEMS[t.source.invoice_payload.split('.')[0]].one}):\n<code>/refund ${me} ${t.id}</code>`).join('')}`, null, owner);
    return say('Передал. Ответ придёт сюда.', keys);
  }

  // Команды хозяина
  if (/^\/(start )?kassa$/.test(text)) {
    if (!owner) await kv.add('owner', me);
    if (await kv.get('owner', { consistent: true }) === me) {
      const [video, photo] = await Promise.all(['video', 'photo'].map(k => api.createInvoiceLink(invoice(k))));
      return say(`Касса открыта, ты хозяин. О покупках и вопросах буду писать сюда.\n\nСсылки на оплату для приложения:\n\nvideo ${video}\n\nphoto ${photo}`);
    }
  }
  if (owner === me) {
    const refund = text.match(/^\/refund (\d+) (\S+)$/), answer = text.match(/^\/say (\d+) ([\s\S]+)$/);
    try {
      if (refund) {
        await api.refundStarPayment({ user_id: +refund[1], telegram_payment_charge_id: refund[2] });
        await say('Звёзды вернулись к тебе. Извини, что так вышло.', null, +refund[1]);
        return say('Звёзды вернул.');
      }
      if (answer) {
        await say('Ответ на твой вопрос:\n\n' + clean(answer[2]), null, +answer[1]);
        return say('Отправил.');
      }
    } catch (e) {
      return say('Не вышло: ' + clean(e.message));
    }
  }

  return say('Я понимаю только плёнку 📼 Камера вот тут:', openApp);
}
