// Замена телеграмному 'sdk', чтобы те же файлы из serverless работали на Cloudflare Worker.
let token = '', origin = '', owner = null, secret = '', places = null;

export const use = (env, from, who) => { token = env.BOT_TOKEN; places = env.STORE; origin = from; if (who !== undefined) owner = who; };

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

// Номер хозяина кассы живёт в адресе, на который Телеграм присылает сообщения
export const ownerIn = url => { try { return +new URL(url).searchParams.get('o') || null; } catch { return null; } };
export const listen = who => call('setWebhook', {
  url: `${origin}/hook${who ? '?o=' + who : ''}`, secret_token: secret, allowed_updates: ['message', 'pre_checkout_query'],
});

const remember = (method, ...a) => places.get(places.idFromName('all'))[method](...a);
export const kv = {
  get: async key => key === 'owner' ? owner : key === 'api' ? new URL(origin).host : remember('get', key),
  add: async (key, value, { ttl } = {}) => {
    if (key !== 'owner') return remember('add', key, value, ttl);
    const now = ownerIn((await call('getWebhookInfo')).url);
    if (now) { owner = now; return false; }
    await listen(value); owner = value; return true;
  },
  set: async (key, value, { ttl } = {}) => remember('set', key, value, ttl),
  tally: async days => remember('tally', days),
  incr: async (key, by, { ttl } = {}) => remember('incr', key, by, ttl),
};
