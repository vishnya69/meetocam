import { api } from 'sdk';

// Ответы бота MeetoCam для Telegram Serverless: @BotFather, бот, Serverless, Handlers, message.js
const SITE = 'https://vishnya69.github.io/meetocam/';
const button = { inline_keyboard: [[{ text: '📼 Открыть MeetoCam', web_app: { url: SITE } }]] };
const clean = s => String(s || '').slice(0, 40).replace(/[&<>]/g, '');

const hello = name => `<b>Привет${name ? ', ' + name : ''}! Я Мито.</b> 📼

Помнишь домашние кассеты? Снимали редко, зато пересматривали годами.

Каждый месяц я дарю кассету и фотоплёнку. В кассету влезает 30 минут видео, на плёнке 36 кадров. Снимай понемногу, в любой день, и только то, к чему захочешь вернуться.

Плёнка уже ждёт тебя.`;

const help = `<b>Как это работает</b>

<b>1. Плёнка.</b> Каждый месяц новая кассета и новая фотоплёнка.
<b>2. Видео.</b> В кассету влезает 30 минут. Снимай кусочками, хоть по минуте в день: сцены ложатся друг за другом. Переснять нельзя.
<b>3. Фото.</b> На плёнке 36 кадров. Что вышло, увидишь после проявки.
<b>4. Полка.</b> Отснятое встаёт на полку. Кассету можно покрутить и посмотреть на старом телевизоре.
<b>5. Сохранить.</b> Кассету можно оцифровать в один ролик, а фото сохранить из альбома.

Всё хранится в твоём телефоне. Сохрани отснятое, чтобы не потерять.`;

export default async function (message) {
  if (message.chat.type !== 'private') return;
  const text = message.text || '';
  const base = { chat_id: message.chat.id, parse_mode: 'HTML', reply_markup: button };
  if (text.startsWith('/start')) {
    const caption = hello(clean(message.from?.first_name));
    try {
      await api.sendPhoto({ ...base, photo: SITE + 'promo/hero.jpg?v=2', caption });
    } catch {
      await api.sendMessage({ ...base, text: caption });
    }
  } else if (text.startsWith('/help')) {
    await api.sendMessage({ ...base, text: help });
  } else {
    await api.sendMessage({ ...base, text: 'Я понимаю только плёнку 📼 Камера вот тут:' });
  }
}
