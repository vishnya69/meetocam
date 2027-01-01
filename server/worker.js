// Касса MeetoCam: маленький Cloudflare Worker.
// Делает ссылку на оплату звёздами и подтверждает платёж Телеграму.
// Токен бота лежит только в секретах Cloudflare (BOT_TOKEN), в коде его нет.
// ADMIN_ID (необязательно): числовой id, куда бот пересылает сообщения о проблемах с оплатой.

const APP = 'https://vishnya69.github.io';
const PAGE = APP + '/meetocam/';
const PRICE = 1; // звёзд за плёнку
const TAPES = {
  home: 'Семейная', night: 'Ночной эфир', beach: 'Пляж-89',
  guard: 'Охрана', pirate: 'Пиратка', disco: 'Дискотека',
};

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json', 'access-control-allow-origin': APP, 'cache-control': 'no-store' },
});

const tg = async (env, method, body) => {
  const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
  return r.json();
};

// секрет, по которому узнаём, что стучится именно Телеграм
const secret = async env => {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('meetocam:' + env.BOT_TOKEN));
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
};

const onUpdate = async (env, u) => {
  const q = u.pre_checkout_query;
  if (q) {
    const tape = q.invoice_payload.replace(/^tape:/, '');
    const ok = Object.hasOwn(TAPES, tape) && q.currency === 'XTR' && q.total_amount === PRICE;
    return tg(env, 'answerPreCheckoutQuery', ok
      ? { pre_checkout_query_id: q.id, ok: true }
      : { pre_checkout_query_id: q.id, ok: false, error_message: 'Этой плёнки уже нет на полке. Звезда осталась у тебя.' });
  }
  const m = u.message;
  if (!m || m.chat.type !== 'private') return;
  const say = (text, extra) => tg(env, 'sendMessage', { chat_id: m.chat.id, text, ...extra });
  if (m.successful_payment) {
    const tape = TAPES[m.successful_payment.invoice_payload.replace(/^tape:/, '')];
    return say(`Плёнка «${tape}» твоя навсегда! 📼`);
  }
  const t = m.text || '';
  if (t.startsWith('/start')) return say('Привет, я Мито! Заряжай плёнку и снимай как в девяностых.', {
    reply_markup: { inline_keyboard: [[{ text: '📼 Открыть MeetoCam', web_app: { url: PAGE } }]] },
  });
  if (t.startsWith('/paysupport') || t.startsWith('/support')) return say('Не открылась плёнка или хочешь вернуть звезду? Напиши прямо сюда, что случилось, и мы разберёмся.');
  if (t.startsWith('/terms')) return say(`Одна плёнка стоит ${PRICE} звезду Telegram и остаётся у тебя навсегда. Если она не открылась, звезду вернём: напиши /paysupport.`);
  if (t.startsWith('/id')) return say(String(m.chat.id));
  if (env.ADMIN_ID && String(m.chat.id) !== env.ADMIN_ID) {
    await tg(env, 'forwardMessage', { chat_id: env.ADMIN_ID, from_chat_id: m.chat.id, message_id: m.message_id });
    return say('Передал! Ответим здесь.');
  }
};

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!env.BOT_TOKEN) return json({ error: 'Нет секрета BOT_TOKEN' }, 500);

    if (url.pathname === '/invoice') {
      const tape = url.searchParams.get('tape');
      if (!Object.hasOwn(TAPES, tape)) return json({ error: 'Нет такой плёнки' }, 400);
      const r = await tg(env, 'createInvoiceLink', {
        title: `Плёнка «${TAPES[tape]}»`, description: 'Новая плёнка для MeetoCam. Остаётся у тебя навсегда.',
        payload: 'tape:' + tape, provider_token: '', currency: 'XTR', prices: [{ label: TAPES[tape], amount: PRICE }],
      });
      return r.ok ? json({ link: r.result }) : json({ error: r.description }, 502);
    }

    if (url.pathname === '/hook' && req.method === 'POST') {
      if (req.headers.get('x-telegram-bot-api-secret-token') !== await secret(env)) return json({ error: 'Чужой запрос' }, 403);
      await onUpdate(env, await req.json());
      return json({ ok: true });
    }

    // открыть один раз после установки: привязывает бота к этой кассе
    if (url.pathname === '/setup') {
      const r = await tg(env, 'setWebhook', { url: url.origin + '/hook', secret_token: await secret(env), allowed_updates: ['message', 'pre_checkout_query'] });
      const me = await tg(env, 'getMe', {});
      return json({ ok: r.ok, bot: me.result?.username, message: r.description });
    }
    return json({ ok: true, name: 'MeetoCam' });
  },
};
