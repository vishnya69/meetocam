import { api, kv } from 'sdk';

// Ответы и касса бота MeetoCam для Telegram Serverless: @BotFather, бот, Serverless, Handlers, message.js
// Рядом нужен второй файл, pre_checkout_query.js: без него оплата не пройдёт.
// Касса закрыта, пока хозяин не напишет боту /kassa. Хозяином становится первый, кто это сделает.
const SITE = 'https://vishnya69.github.io/meetocam/';
const PRICE = 250;
const ITEMS = {
  video: { title: 'Ещё одна кассета', one: 'кассета', take: 'Забрать кассету', about: 'В неё влезет 30 минут видео.' },
  photo: { title: 'Ещё одна фотоплёнка', one: 'фотоплёнка', take: 'Забрать фотоплёнку', about: 'На ней 36 кадров.' },
};

const clean = s => String(s || '').replace(/[&<>]/g, '');
const openApp = { inline_keyboard: [[{ text: '📼 Открыть MeetoCam', web_app: { url: SITE } }]] };

const hello = name => `<b>Привет${name ? ', ' + name : ''}! Я Мито.</b> 📼

Помнишь домашние кассеты? Снимали редко, зато пересматривали годами.

Каждый месяц я дарю кассету и фотоплёнку. В кассету влезает 30 минут видео, на плёнке 36 кадров. Снимай понемногу, в любой день, и только то, к чему захочешь вернуться.

Плёнка уже ждёт тебя.`;

const help = `<b>Как это работает</b>

<b>1. Плёнка.</b> Каждый месяц дарю новую кассету и новую фотоплёнку.
<b>2. Видео.</b> В кассету влезает 30 минут. Снимай кусочками, хоть по минуте в день: сцены ложатся друг за другом. Переснять нельзя.
<b>3. Фото.</b> На плёнке 36 кадров. Что вышло, увидишь после проявки.
<b>4. Полка.</b> Отснятое встаёт на полку. Кассету можно покрутить и посмотреть на старом телевизоре.
<b>5. Сохранить.</b> Кассету можно оцифровать в один ролик, а фото сохранить из альбома.
<b>6. Ещё одна.</b> Вторая плёнка в том же месяце стоит ${PRICE} ⭐. Дорого нарочно: вдруг лучше подождать?

Всё хранится в твоём телефоне. Сохрани отснятое, чтобы не потерять.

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
  const url = `${SITE}?paid=${kind}.${date}.${charge.replace(/\W/g, '').slice(-24)}`;
  const text = ITEMS[kind].take;
  return [web ? { text, url } : { text, web_app: { url } }];
};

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

  if (text.startsWith('/start') && text !== '/start kassa') {
    const caption = hello(clean(message.from.first_name).slice(0, 40));
    try {
      return await api.sendPhoto({ chat_id: message.chat.id, photo: SITE + 'promo/hero.jpg?v=2', caption, parse_mode: 'HTML', reply_markup: openApp });
    } catch {
      return say(caption, openApp);
    }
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
