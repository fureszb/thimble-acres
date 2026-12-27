// Eszközváltó kódok: rövid ideig élnek, egyszer használhatók, és csak a lenyomatuk van a memóriában; lemezre és naplóba nem kerülnek.
import { createHmac, randomBytes, randomInt } from 'node:crypto';

export const HOSSZ = 8, ELET = 10 * 60e3;
export class Codes {
  constructor(abc, elet = ELET) { this.abc = abc; this.elet = elet; this.key = randomBytes(32); this.map = new Map(); }
  hash(kod) { return createHmac('sha256', this.key).update(kod).digest('hex'); }      // a kulcs futásonként más
  is(v) { return typeof v === 'string' && v.length === HOSSZ && [...v].every(x => this.abc.includes(x)); }
  sweep(now = Date.now()) { for (const [h, q] of this.map) if (q.till <= now) this.map.delete(h); }
  // egy játékosnak egyszerre egy érvényes kódja lehet
  drop(farm, id) { for (const [h, q] of this.map) if (q.farm === farm && q.id === id) this.map.delete(h); }
  issue(farm, id) { this.sweep(); this.drop(farm, id); const kod = Array.from({ length: HOSSZ }, () => this.abc[randomInt(this.abc.length)]).join(''); this.map.set(this.hash(kod), { farm, id, till: Date.now() + this.elet }); return kod; }
  // kiveszi a kódot, így ketten egyszerre sem használhatják; keep: ha a belépés mégsem sikerült, visszakerül
  take(kod) { this.sweep(); if (!this.is(kod)) return null; const h = this.hash(kod), q = this.map.get(h); if (!q) return null; this.map.delete(h); return { ...q, keep: () => this.map.set(h, q) }; }
}
