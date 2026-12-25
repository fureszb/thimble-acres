// A nyilvános farmok közös dolgai: heti rangsor, piac a farmok között, és ami egy épp alvó farmra vár.
// A farmkód (amivel be lehet lépni) innen sosem megy ki, a többiek csak a nyilvános azonosítót látják.
import { readFileSync } from 'node:fs';
import { writeFile, rename } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';

export const TRADE = { max: 4, qty: 500, low: 0.5, high: 2, days: 7, total: 300 };      // farmonként ennyi ajánlat, tételenként ennyi egység, az alapárhoz mért határok, ennyi napig él
const two = n => String(n).padStart(2, '0');
export const weekOf = (t = Date.now()) => { const d = new Date(t); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };      // a hét hétfője

export class Village {
  // onOwe: szól, ha egy farmra új tétel vár
  constructor(file, GOODS, onOwe = () => {}) {
    this.file = file; this.GOODS = GOODS; this.onOwe = onOwe; let d = {}; try { d = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
    Object.assign(this, { farms: d.farms || {}, offers: d.offers || [], jar: d.jar || {}, week: d.week || weekOf(), last: d.last || null });
  }
  save() {
    this.dirty = true; return this.saving ||= (async () => { try { while (this.dirty) { this.dirty = false; await writeFile(this.file + '.uj', JSON.stringify({ farms: this.farms, offers: this.offers, jar: this.jar, week: this.week, last: this.last }), { mode: 0o600 }); await rename(this.file + '.uj', this.file); } } catch (e) { console.error('falu mentése', e); } finally { this.saving = null; } })();
  }
  pubOf(code) { return Object.keys(this.farms).find(p => this.farms[p].code === code) || null; }
  open(code) { const old = this.pubOf(code); if (old) return old; const p = randomBytes(6).toString('hex'); this.farms[p] = { code, name: '', score: 0, week: this.week, day: 0 }; this.save(); return p; }
  shut(code) { const p = this.pubOf(code); if (!p) return; for (const o of this.offers.filter(o => o.pub === p)) this.back(o); delete this.farms[p]; this.save(); }
  owe(code, name, a) { (this.jar[code] ||= []).push([name, a]); this.save(); this.onOwe(code); }      // parancs, amelyet a farm a következő ébredéskor kap meg
  back(o) { this.offers.splice(this.offers.indexOf(o), 1); this.owe(this.farms[o.pub].code, 'piacvissza', [o.k, o.q]); }

  // heti pont: ennyi ezer forintnyi árut adott el a farm hétfő óta
  score(room, m) {
    const w = weekOf(); if (room.week?.id !== w) room.week = { id: w, from: room.week?.now ?? m.sales }; if (m.sales < room.week.from) room.week.from = m.sales; room.week.now = m.sales;      // visszaállítás után kevesebb is lehet
    const f = this.farms[this.pubOf(room.code)]; if (!f) return; const n = { name: m.name, day: m.day, week: w, score: Math.floor((m.sales - room.week.from) / 1000) }; if (Object.keys(n).some(k => f[k] !== n[k])) { this.turn(); Object.assign(f, n); this.save(); }
  }
  table() { return Object.entries(this.farms).filter(([, f]) => f.week === this.week).sort(([p, a], [q, b]) => b.score - a.score || (p < q ? -1 : 1)); }
  // hétváltás: az első három díjat kap, ha legalább ketten versenyeztek
  turn(now = Date.now()) {
    const w = weekOf(now); if (w === this.week) return; const top = this.table().filter(([, f]) => f.score > 0), won = top.length > 1 ? top.slice(0, 3) : [];
    won.forEach(([, f], i) => this.owe(f.code, 'dij', [i + 1])); this.last = { week: this.week, top: won.map(([, f]) => ({ name: f.name, score: f.score })) }; this.week = w; this.save();
  }
  expire(now = Date.now()) { for (const o of [...this.offers]) if (now - o.t > TRADE.days * 864e5 || !this.farms[o.pub]) this.farms[o.pub] ? this.back(o) : this.offers.splice(this.offers.indexOf(o), 1); }

  // jó-e egy ajánlat; a hiba kódját adja vissza
  wrong(code, k, q, ar) {
    const p = this.pubOf(code); if (!p) return 'rejtett'; if (!Object.hasOwn(this.GOODS, k) || !Number.isInteger(q) || q < 1 || q > TRADE.qty || !Number.isInteger(ar)) return 'hibas';
    const base = this.GOODS[k].price * q; if (ar < Math.floor(base * TRADE.low) || ar > Math.ceil(base * TRADE.high)) return 'ar'; if (this.offers.filter(o => o.pub === p).length >= TRADE.max || this.offers.length >= TRADE.total) return 'sokajanlat'; return null;
  }
  add(code, k, q, ar) { const o = { id: randomBytes(5).toString('hex'), pub: this.pubOf(code), k, q, ar, t: Date.now() }; this.offers.push(o); this.save(); return o; }

  // amit egy farm lát
  view(code) {
    const me = this.pubOf(code), t = this.table(), line = ([p, f], i) => ({ pub: p, hely: i + 1, nev: f.name, pont: f.score, nap: f.day, ...(p === me ? { mi: true } : {}) }), l = t.map(line), own = l.find(q => q.mi);
    return { nyilvanos: !!me, rang: [...l.slice(0, 20), ...(own && own.hely > 20 ? [own] : [])], elozo: this.last?.top || [], piac: this.offers.map(o => ({ id: o.id, k: o.k, q: o.q, ar: o.ar, nev: this.farms[o.pub]?.name || '', ...(o.pub === me ? { mi: true } : {}) })).reverse() };
  }
}
