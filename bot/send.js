// Снимки из приложения в чат. Телеграм на Андроиде не даёт мини-приложению сохранить файл, поэтому его присылает бот.
// Файл идёт сразу в Телеграм и только в чат того, кто его отправил: это видно по подписи Телеграма. У нас ничего не остаётся.
import { kv } from './sdk.js';
import { count } from './stats.js';

const HOME = 'https://vishnya69.github.io';
const MB = 1048576, ALBUM = 10, LIMIT = 49 * MB, PER_DAY = 400;
const enc = new TextEncoder();
const key = (raw, use) => crypto.subtle.importKey('raw', raw, { name: 'HMAC', hash: 'SHA-256' }, false, [use]);

// Кто отправляет. Подпись Телеграм делает токеном бота, подделать её нельзя
export const whoIs = async (init, token) => {
  const p = new URLSearchParams(init || ''), hash = p.get('hash') || '';
  if (!/^[0-9a-f]{64}$/.test(hash)) return { error: 'who' };
  p.delete('hash');
  const text = [...p].map(([k, v]) => `${k}=${v}`).sort().join('\n');
  const secret = await crypto.subtle.sign('HMAC', await key(enc.encode('WebAppData'), 'sign'), enc.encode(token));
  const sum = Uint8Array.from(hash.match(/../g), x => parseInt(x, 16));
  if (!await crypto.subtle.verify('HMAC', await key(secret, 'verify'), sum, enc.encode(text))) return { error: 'who' };
  if (Date.now() / 1000 - p.get('auth_date') > 2 * 86400) return { error: 'old' };
  try { const id = JSON.parse(p.get('user')).id; return Number.isSafeInteger(id) ? { id } : { error: 'who' }; } catch { return { error: 'who' }; }
};

const plain = (s, n) => String(s || '').replace(/[\u0000-\u001f"\\]/g, ' ').trim().slice(0, n);
const words = s => String(s || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 300);

// Фото: до десяти штук одним альбомом
const photos = async (id, m, body, base) => {
  const all = await body.arrayBuffer(), f = new FormData(); let at = 0;
  if (all.byteLength !== m.sizes.reduce((a, b) => a + b, 0)) throw new Error('размер');
  f.append('chat_id', String(id));
  const files = m.sizes.map(n => new Blob([all.slice(at, at += n)], { type: 'image/jpeg' }));
  if (files.length === 1) { f.append('caption', words(m.caption)); f.append('photo', files[0], 'photo.jpg'); return fetch(base + 'sendPhoto', { method: 'POST', body: f }); }
  f.append('media', JSON.stringify(files.map((_, i) => ({ type: 'photo', media: 'attach://p' + i, ...(i ? {} : { caption: words(m.caption) }) }))));
  files.forEach((b, i) => f.append('p' + i, b, `p${i}.jpg`));
  return fetch(base + 'sendMediaGroup', { method: 'POST', body: f });
};

// Видео большое, поэтому не собираем его в памяти, а переливаем. Первым куском идёт обложка
const video = async (id, m, body, base) => {
  const edge = 'meeto' + crypto.randomUUID().replaceAll('-', ''), [pic, size] = m.sizes.length > 1 ? m.sizes : [0, m.sizes[0]];
  const num = (v, max) => Math.max(0, Math.min(max, Math.round(+v || 0)));
  const field = (n, v) => `--${edge}\r\ncontent-disposition: form-data; name="${n}"\r\n\r\n${v}\r\n`;
  const file = (n, name, type) => `--${edge}\r\ncontent-disposition: form-data; name="${n}"; filename="${name}"\r\ncontent-type: ${type}\r\n\r\n`;
  const webm = m.type === 'video/webm';
  const head = enc.encode([['chat_id', id], ['caption', words(m.caption)], ['supports_streaming', 'true'], ['width', num(m.w, 4000)], ['height', num(m.h, 4000)], ['duration', num(m.sec, 9999)]]
    .filter(q => q[1]).map(q => field(...q)).join('') + (pic ? file('thumbnail', 'cover.jpg', 'image/jpeg') : ''));
  const mid = enc.encode((pic ? '\r\n' : '') + file('video', plain(m.name, 80) || 'video.mp4', webm ? 'video/webm' : 'video/mp4')), tail = enc.encode(`\r\n--${edge}--\r\n`);
  const { readable, writable } = new FixedLengthStream(head.length + pic + mid.length + size + tail.length);
  const pour = (async () => {
    const w = writable.getWriter(); await w.write(head);
    const r = body.getReader(); let left = pic, rest = null;
    while (left > 0) {
      const { value, done } = await r.read(); if (done) throw new Error('оборвалось');
      if (value.length > left) { rest = value.subarray(left); await w.write(value.subarray(0, left)); left = 0; } else { await w.write(value); left -= value.length; }
    }
    await w.write(mid); if (rest) await w.write(rest);
    r.releaseLock(); w.releaseLock();
    await body.pipeTo(writable, { preventClose: true });
    const z = writable.getWriter(); await z.write(tail); await z.close();
  })();
  const sent = fetch(base + 'sendVideo', { method: 'POST', headers: { 'content-type': 'multipart/form-data; boundary=' + edge }, body: readable });
  pour.catch(e => writable.abort(e).catch(() => {}));
  const [a] = await Promise.allSettled([sent, pour]);
  if (a.status === 'rejected') throw a.reason;
  return a.value;
};

export const send = async (req, env) => {
  const head = { 'access-control-allow-origin': HOME, 'access-control-allow-methods': 'POST', 'access-control-allow-headers': 'content-type, x-init, x-meta', 'access-control-max-age': '86400', 'cache-control': 'no-store' };
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: head });
  const say = (o, status = 200) => Response.json(o, { status, headers: head });
  if (req.method !== 'POST') return say({ error: 'post' }, 405);
  const who = await whoIs(req.headers.get('x-init'), env.BOT_TOKEN);
  if (who.error) return say(who, 401);
  let m; try { m = JSON.parse(decodeURIComponent(req.headers.get('x-meta'))); } catch { return say({ error: 'meta' }, 400); }
  const s = m?.sizes, clip = m?.kind === 'video';
  if (!Array.isArray(s) || !s.length || s.length > (clip ? 2 : ALBUM) || s.some(n => !Number.isSafeInteger(n) || n < 1 || (!clip && n > 10 * MB)) || (clip && s.length > 1 && s[0] > 200 * 1024)) return say({ error: 'meta' }, 400);
  const sum = s.reduce((a, b) => a + b, 0);
  if (sum > LIMIT) return say({ error: 'big' }, 413);
  const len = req.headers.get('content-length');
  if (len && +len !== sum || !req.body) return say({ error: 'meta' }, 400);
  if (await kv.incr(`send:${who.id}:${new Date().toISOString().slice(0, 10)}`, 1, { ttl: 90000 }) > PER_DAY) return say({ error: 'many' }, 429);
  let d;
  try { d = await (await (clip ? video : photos)(who.id, m, clip ? req.body : req, `https://api.telegram.org/bot${env.BOT_TOKEN}/`)).json(); }
  catch (e) { console.error('send', e?.message); return say({ error: 'net' }, 502); }
  if (d.ok) { await count('sent', clip ? 1 : s.length).catch(() => {}); return say({ ok: true }); }
  // 403: человек остановил бота или ещё ни разу ему не писал
  if (d.error_code === 403 || /chat not found/i.test(d.description || '')) return say({ error: 'write' }, 403);
  if (d.parameters?.retry_after) return say({ error: 'wait', sec: d.parameters.retry_after }, 429);
  console.error('send', d.description);
  return say({ error: 'tg', text: plain(d.description, 200) }, 502);
};
