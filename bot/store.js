import { DurableObject } from 'cloudflare:workers';

// Память бота: кто уже знаком, кому подарок за друга уже выдан. Только номера аккаунтов и месяцы, без имён и переписки.
// Запросы сюда идут по одному, поэтому один подарок нельзя получить дважды.
export class Store extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL, till INTEGER)');
  }
  get(k) {
    const row = this.sql.exec('SELECT v FROM kv WHERE k = ? AND (till IS NULL OR till > ?)', k, Date.now()).toArray()[0];
    return row ? JSON.parse(row.v) : null;
  }
  set(k, v, ttl) {
    this.sql.exec('INSERT OR REPLACE INTO kv VALUES (?, ?, ?)', k, JSON.stringify(v), ttl ? Date.now() + ttl * 1000 : null);
    return true;
  }
  // Сколько людей и что делали: days — начала дня, недели и месяца
  tally(days) {
    const num = (q, ...a) => this.sql.exec('SELECT COUNT(*) AS n FROM kv WHERE ' + q, ...a).one().n;
    // У тех, кто пришёл до появления сводки, день знакомства неизвестен: там стоит просто 1
    const from = p => days.map(d => num("k LIKE ? AND v LIKE '\"%' AND v >= ?", p + '%', JSON.stringify(d).slice(0, -1)));
    return {
      people: num("k LIKE 'u:%'"), fresh: from('u:'), ever: num("k LIKE 's:%'"), active: from('s:'), friends: num("k LIKE 'inv:%'"),
      days: this.sql.exec("SELECT k, v FROM kv WHERE k LIKE 'n:%'").toArray().map(r => { const [, day, name] = r.k.split(':'); return { day, name, n: +r.v }; }),
    };
  }
  add(k, v, ttl) { return this.get(k) === null ? this.set(k, v, ttl) : false; }
  incr(k, by, ttl) {
    const n = this.get(k);
    if (n === null) { this.set(k, by, ttl); return by; }
    this.sql.exec('UPDATE kv SET v = ? WHERE k = ?', JSON.stringify(n + by), k);
    return n + by;
  }
}
