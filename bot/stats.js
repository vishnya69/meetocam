// Сводка для хозяина кассы: команда /stats. Считаем только количество: кто что снял, бот не знает.
// Кто новый и кто заходил, помним одним днём на человека, остальное простыми счётчиками за день.
import { api, kv } from './sdk.js';
import { whoIs } from './send.js';

// День считаем по времени хозяина
export const dayOf = t => new Date(t).toLocaleDateString('sv-SE', { timeZone: 'Europe/Belgrade' });
export const count = (name, n = 1) => kv.incr(`n:${dayOf(Date.now())}:${name}`, n);

// Отметки из приложения: открыл камеру, взял кассету или плёнку, доснял
const MARKS = ['open', 'video', 'photo', 'tape', 'film'];
export const seen = async (req, env) => {
  const done = new Response(null, { status: 204, headers: { 'access-control-allow-origin': '*' } });
  if (req.method !== 'POST' || +req.headers.get('content-length') > 9000) return done;
  let b; try { b = JSON.parse((await req.text()).slice(0, 9000)); } catch { return done; }
  const who = await whoIs(b?.init, env.BOT_TOKEN), list = [...new Set(Array.isArray(b?.ev) ? b.ev : [])].filter(e => MARKS.includes(e));
  if (who.error || !list.length || await kv.incr(`mark:${who.id}:${dayOf(Date.now())}`, 1, { ttl: 90000 }) > 60) return done;
  for (const e of list) { if (e === 'open') await kv.set('s:' + who.id, dayOf(Date.now())); else await count(e); }
  return done;
};

// Все платежи: покупки и возвраты
const stars = async () => {
  const buys = [], back = new Set();
  for (let offset = 0; offset < 20000; offset += 100) {
    const { transactions } = await api.getStarTransactions({ offset, limit: 100 });
    for (const t of transactions) {
      if (t.receiver?.type === 'user') back.add(t.id);
      else if (/^(video|photo)/.test(t.source?.invoice_payload || '')) buys.push(t);
    }
    if (transactions.length < 100) break;
  }
  const paid = buys.filter(t => !back.has(t.id)).map(t => ({ day: dayOf(t.date * 1000), sum: t.amount, kind: t.source.invoice_payload.slice(0, 5), at: t.date }));
  return { paid, back: buys.length - paid.length };
};

export const report = async () => {
  const now = Date.now(), ago = n => dayOf(now - n * 864e5), since = [ago(0), ago(6), ago(29), ''];
  const { paid, back } = await stars(), t = await kv.tally(since.slice(0, 3));
  let balance = null; try { balance = (await api.getMyStarBalance()).amount; } catch {}
  const split = (list, val) => since.map(d => list.filter(x => x.day >= d).reduce((a, x) => a + val(x), 0));
  const days = name => split(t.days.filter(x => x.name === name), x => x.n);
  const row = (name, v) => name.padEnd(12) + v.map((x, i) => String(x).padStart(i < 3 ? 5 : 6)).join('');
  const table = rows => `<pre>${rows.join('\n')}</pre>`, head = row('', ['день', 'нед', 'мес', 'всего']);
  const last = paid.sort((a, b) => b.at - a.at)[0];
  const when = d => new Date(d * 1000).toLocaleString('ru-RU', { timeZone: 'Europe/Belgrade', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  return [
    '⭐ <b>Звёзды</b>' + (balance === null ? '' : `, на балансе ${balance}`),
    table([head, row('Звёзды', split(paid, x => x.sum)), row('Кассеты', split(paid.filter(x => x.kind === 'video'), () => 1)), row('Фотоплёнки', split(paid.filter(x => x.kind === 'photo'), () => 1))]),
    [last ? `Последняя покупка: ${when(last.at)}.` : 'Покупок пока не было.', back ? `Возвратов: ${back}.` : ''].filter(Boolean).join(' '),
    '',
    '👤 <b>Люди</b>',
    table([head, row('Новые', [...t.fresh, t.people]), row('Открывали', [...t.active, t.ever])]),
    `По приглашениям пришло: ${t.friends}.`,
    '',
    '🎞 <b>Плёнки</b>',
    table([head, row('Кассет взято', days('video')), row('Плёнок взято', days('photo')), row('Кассет снято', days('tape')), row('Проявлено', days('film')), row('Ушло в чат', days('sent'))]),
    'О каждой покупке я и так пишу тебе сразу.',
  ].join('\n');
};
