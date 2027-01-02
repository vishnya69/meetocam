// Замена телеграмному 'sdk', чтобы те же файлы из serverless работали на Cloudflare Worker.
let token = '', origin = '', owner = null, secret = '';
const asked = new Map();

export const use = (env, from, who) => { token = env.BOT_TOKEN; origin = from; if (who !== undefined) owner = who; };

// По этому секрету узнаём, что стучится именно Телеграм
export const secretOf = async env => {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('meetocam:' + env.BOT_TOKEN));
  return secret = [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
};

const call = async (method, body = {}) => {
  const form = body instanceof FormData;
  const r = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST', body: form ? body : JSON.stringify(body), ...(form ? {} : { headers: { 'content-type': 'application/json' } }),
  });
  const d = await r.json();
  if (!d.ok) throw new Error(d.description || 'Телеграм не ответил');
  return d.result;
};
export const api = new Proxy({}, { get: (_, method) => body => call(method, body) });

// Хозяина кассы негде хранить, кроме самого Телеграма: его номер живёт в адресе, на который приходят сообщения
export const ownerIn = url => { try { return +new URL(url).searchParams.get('o') || null; } catch { return null; } };
export const listen = who => call('setWebhook', {
  url: `${origin}/hook${who ? '?o=' + who : ''}`, secret_token: secret, allowed_updates: ['message', 'pre_checkout_query'],
});

export const kv = {
  get: async key => key === 'owner' ? owner : null,
  add: async (key, value) => {
    const now = ownerIn((await call('getWebhookInfo')).url);
    if (now) { owner = now; return false; }
    await listen(value); owner = value; return true;
  },
  incr: async (key, by, { ttl }) => {
    const t = Date.now(), old = asked.get(key), n = old && old.till > t ? { ...old, n: old.n + by } : { n: by, till: t + ttl * 1000 };
    asked.set(key, n); return n.n;
  },
};
