// Ami az embereké, nem a tanyáé: közös feladatok, mesterségek, kiérdemelt ruhák, kedvencek, a ház berendezése és a versenyek.
// Ez is a szimuláció része: a közös farmon mindenkinél ugyanúgy fut, ezért csak az állapottól és a paramétereitől függhet.
import { N, ROWS, idx, mix, tileX, clamp } from './map.js';
import { L } from './i18n.js';
import { CROPS, BUILDINGS } from './data.js';
import { ZSEB, regiDiszek } from './utca.js';

export const TRADES = {                    // mi után jár tapasztalat, és mennyi
  gepesz: { hajt: 0.5, javit: 5, szerviz: 4, fejleszt: 8 },
  allat: { etet: 3, simogat: 1, tojas: 2, allat: 3 },
  keresk: { elad: 1 / 2500, rendel: 6 },
  noveny: { vet: 0.06, arat: 0.06, locsol: 0.5 },
  erdesz: { favag: 3, ultet: 2, metsz: 12, kofejt: 2 },
  halasz: { horgasz: 3, halaszat: 10 },
  mester: { epit: 5, szint: 8 },
};
export const TRADE_AT = [0, 25, 80, 180, 350];      // ennyi tapasztalattól jár az 1., 2., … szint
// szintenként ennyi: olcsóbb gépek, több termés kézzel vezetve; nagyobb kedv, olcsóbb állat; jobb eladási és rendelési ár
// növénytermesztő: több termés, olcsóbb vetőmag; erdész-kertész: olcsóbb metszés, több rönk kézzel; halász: nagyobb fogás; mesterember: olcsóbb építkezés, és az egész tanyán termelékenyebb üzemek
export const PERK = { fix: 0.04, hand: 0.015, mood: 0.1, herd: 0.03, sell: 0.01, order: 0.02, crop: 0.015, seed: 0.03, care: 0.1, fish: 0.15, build: 0.02, make: 0.02 };
export const PETS = { macska: 6000, nyuszi: 4000, kacsa: 5000, malac: 9000, kiskutya: 12000 };
// bútorok: szélesség, mélység, ár; a szőnyegre lehet állítani
export const FURN = {
  szek: { w: 1, d: 1, cost: 900 }, asztal: { w: 2, d: 1, cost: 2400 }, fotel: { w: 1, d: 1, cost: 3800 }, kanape: { w: 2, d: 1, cost: 6500 }, agy: { w: 1, d: 2, cost: 5200 },
  szekreny: { w: 2, d: 1, cost: 4800 }, polc: { w: 2, d: 1, cost: 4200 }, kandallo: { w: 2, d: 1, cost: 16000 }, tuzhely: { w: 1, d: 1, cost: 7500 }, zongora: { w: 2, d: 1, cost: 38000 },
  noveny: { w: 1, d: 1, cost: 1100 }, lampa: { w: 1, d: 1, cost: 1900 }, ora: { w: 1, d: 1, cost: 9000 }, radio: { w: 1, d: 1, cost: 3300 }, akvarium: { w: 1, d: 1, cost: 12000 }, szonyeg: { w: 3, d: 2, cost: 2600, flat: true },
};
export const FURN_MAX = 60, WALLS = 6, FLOORS = 5, PAINT = 1500;
export const RACES = { keve: { time: 60, n: 36 }, traktor: { time: 150, n: 8 }, horgasz: { time: 90, n: 0 } }, RACE = { gather: 20, show: 25, prize: 3000, near: 1.15 };
export const DAY = 4, WEEK = 3;            // ennyi napi és heti feladat fut egyszerre
const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), r1 = v => Math.round(v * 10) / 10;

export const newTeam = () => ({ p: {}, nap: 0, het: 0, day: [], weeks: [], room: [], wall: 0, floor: 0, race: null, races: 0, best: {}, prize: {}, utca: {} });
// korábbi állapotban még csak egy heti feladat volt, nem volt falusi utca, és a díszeknek négy rögzített helye volt
export function freshTasks(T) { if (!T.weeks) T.weeks = T.week ? [T.week] : []; delete T.week; T.utca ||= {}; regiDiszek(T.utca); }
export const tradeLevel = xp => TRADE_AT.filter(v => (xp || 0) >= v).length;
export const roomSize = lvl => ({ w: 6 + lvl, d: 5 + Math.ceil(lvl / 2) });
export const furnSize = (k, r) => r % 2 ? [FURN[k].d, FURN[k].w] : [FURN[k].w, FURN[k].d];

const BIG = new Set(['arat', 'elad', 'hajt', 'termes', 'rendel', 'vet', 'keszit', 'gyujt', 'segit', 'simogat', 'horgasz', 'ultet', 'epit']);
export const TASKS = ['arat', 'vet', 'termes', 'elad', 'locsol', 'horgasz', 'hajt', 'rendel', 'simogat', 'etet', 'tojas', 'favag', 'kofejt', 'segit', 'ultet', 'keszit', 'gyujt', 'epit', 'szint', 'szerviz', 'halaszat'], OF_GOOD = ['termes', 'keszit', 'gyujt'];      // az utóbbiak egy bizonyos áruról szólnak
export const teamwork = {
  // egy játékos lapja; az egyjátékos gazda az 1-es
  person(who) { return this.team.p[who] ||= { tr: null, trd: 0, xp: {}, t: 0, w: 0, v: 0, kupa: 0, fest: {}, pets: [], pet: null, at: this.team.nap }; },
  // aki épp parancsot ad; a kezelőfelületen (parancson kívül) a saját gépünk játékosa
  perk(trade) { const p = this.team.p[this.who ?? this.me ?? 0]; return p?.tr === trade ? tradeLevel(p.xp[trade]) : 0; },
  // a legjobb ilyen mester szintje, aki az elmúlt héten itt járt: ez az egész tanyának jár
  best(trade) { let n = 0; for (const id in this.team.p) { const p = this.team.p[id]; if (p.tr === trade && this.team.nap - p.at < 8) n = Math.max(n, tradeLevel(p.xp[trade])); } return n; },
  // minden közösbe tett munka itt fut át: feladatok és tapasztalat
  credit(kind, n = 1, who = this.who, what) {
    if (!(n > 0) || !this.team.nap) return; const T = this.team, p = who ? this.person(who) : null;
    if (p) { p.at = T.nap; const x = p.tr && TRADES[p.tr][kind]; if (x) { const was = tradeLevel(p.xp[p.tr]); p.xp[p.tr] = Math.round(((p.xp[p.tr] || 0) + n * x) * 1000) / 1000; const now = tradeLevel(p.xp[p.tr]); if (now > was) this.emit('trade', { who, k: p.tr, n: now }); } if (ZSEB[kind]) this.portapenz(who, n * ZSEB[kind]); }
    for (const t of [...T.day, ...T.weeks]) if (!t.done && t.k === kind && (!t.c || t.c === what)) {
      const add = Math.min(n, t.n - t.q); t.q = r1(t.q + add); if (who) t.by[who] = r1((t.by[who] || 0) + add); if (t.q < t.n) continue;
      t.done = true; this.earn(t.pay, 'Jutalom'); for (const id in t.by) this.person(id)[T.weeks.includes(t) ? 'w' : 't']++; this.toast(L.msg.taskDone(L.task[t.k](t.n, t.c), L.ft(t.pay)), 'jo'); this.emit('task', t);
    }
  },
  // új nap a naptár szerint: napi feladatok, hétfőnként hetiek
  newTasks(day) {
    const T = this.team; if (day === T.nap || this.daily) return false; T.nap = day; const roll = n => mix(this.base, day * 16 + n) >>> 0, pool = this.taskPool(), pick = (l, n) => l.splice(roll(n) % l.length, 1)[0];
    const crew = clamp(Object.values(T.p).filter(p => day - p.at < 7).length, 1, 5), k = 0.6 + 0.4 * crew, pay = 2500 + 1500 * Math.min(8, this.chapter);
    const make = ([kind, n, c], mul, sum) => { const step = n >= 1000 ? 5000 : n >= 30 ? 10 : 1; return { k: kind, ...(c ? { c } : {}), n: Math.max(step, Math.round(n * k * mul / step) * step), q: 0, by: {}, pay: Math.round(sum / 500) * 500, done: false }; };
    T.day = []; for (let i = 0; i < DAY && pool.length; i++) T.day.push(make(pick(pool, i), 1, pay));
    const week = Math.floor((day + 3) / 7); if (week !== T.het) { T.het = week; T.weeks = []; }
    if (T.weeks.length < WEEK) { const big = this.taskPool().filter(q => BIG.has(q[0]) && !T.weeks.some(w => w.k === q[0])); for (let i = T.weeks.length; i < WEEK && big.length; i++) { const q = pick(big, 9 + i); for (let n = big.length; n--;) if (big[n][0] === q[0]) big.splice(n, 1); T.weeks.push(make(q, 5, pay * 5)); } }
    this.emit('tasks'); return true;
  },
  taskPool() {                             // csak olyan, ami ezen a tanyán most meg is csinálható
    const land = this.land || 16, count = t => this.buildings.filter(b => b.type === t && !b.left).length, crops = [...new Set([...this.fields.map(f => f.crop).filter(Boolean), ...this.stats.kinds, 'buza'])].filter(k => CROPS[k]), c = crops[(mix(this.base, this.team.nap) >>> 0) % crops.length];
    const l = [['arat', clamp(land * 0.8, 20, 160)], ['vet', clamp(land * 0.7, 20, 140)], ['termes', clamp(CROPS[c].yield * land * 0.5, 40, 400), c], ['elad', 15000 + 10000 * Math.min(8, this.chapter)], ['locsol', 8], ['horgasz', 4], ['hajt', 30], ['rendel', 2], ['segit', 1], ['ultet', 4]];
    const has = fn => this.buildings.some(b => !b.left && BUILDINGS[b.type] && fn(BUILDINGS[b.type], b)), one = (l, n) => l[(mix(this.base, this.team.nap * 3 + n) >>> 0) % l.length], s = this.season;      // amit a tanya épületei adnak
    const made = [...new Set(this.buildings.flatMap(b => !b.left && !b.off && BUILDINGS[b.type]?.proc ? [this.recipe(b).good] : []))], got = [...new Set(this.buildings.flatMap(b => { const B = BUILDINGS[b.type]; return !b.left && B?.out ? Object.keys(B.out).filter(k => k !== 'ko' && (!B.when || B.when[k] === s) && (!B.bee || s < 2)) : []; }))];
    const daily = k => this.buildings.reduce((n, b) => { const B = BUILDINGS[b.type]; return n + (b.left || !B ? 0 : B.out?.[k] || (B.proc && !b.off && this.recipe(b).good === k ? this.recipe(b).out : 0)); }, 0);
    if (made.length) { const k = one(made, 1); l.push(['keszit', Math.max(2, daily(k) * 2.5), k]); } if (got.length) { const k = one(got, 2); l.push(['gyujt', Math.max(2, daily(k) * 2.5), k]); }
    l.push(['epit', 1]); if (this.sites.length < 9) l.push(['szint', 1]); if (this.machines.some(m => m.wear > 25 || m.broken)) l.push(['szerviz', 1]); if (has((B, b) => b.type === 'to')) l.push(['halaszat', 1]);
    if (this.buildings.some(b => 'mood' in b && !b.left)) l.push(['simogat', 8], ['etet', 3]); if (count('tyuk')) l.push(['tojas', 6]); if (count('fa') > 25) l.push(['favag', 5]); if (count('szikla') > 12) l.push(['kofejt', 3]); return l;
  },
  chooseTrade(who, k) { if (!own(TRADES, k) || !this.team.nap) return false; const p = this.person(who); if (p.tr === k) return false; p.tr = k; this.emit('team'); return true; },      // bármikor váltható, a korábbi tudás megmarad

  // --- kedvencek ------------------------------------------------------------
  choosePet(who, k) {
    if (k !== null && !own(PETS, k)) return false; const p = this.person(who); if (k && !p.pets.includes(k)) { if (!this.afford(PETS[k])) return false; this.spend(PETS[k], 'Kedvencek'); p.pets.push(k); }
    p.pet = k; this.emit('petNew', who); return true;
  },

  // --- a tanyaház berendezése --------------------------------------------------
  fits(k, i, j, r, but) {
    const [w, d] = furnSize(k, r), S = roomSize(this.level('haz')), F = !!FURN[k].flat; if (i < 0 || j < 0 || i + w > S.w || j + d > S.d) return false; const door = Math.floor(S.w / 2); if (!F && j + d > S.d - 1 && i <= door && i + w > door) return false;      // az ajtó előtt szabad az út
    return !this.team.room.some(q => { if (q.id === but || !!FURN[q.k].flat !== F) return false; const [a, b] = furnSize(q.k, q.r); return i < q.i + a && i + w > q.i && j < q.j + b && j + d > q.j; });
  },
  furnish(k, i, j, r) { if (this.team.room.length >= FURN_MAX || !this.fits(k, i, j, r) || !this.afford(FURN[k].cost)) return null; this.spend(FURN[k].cost, 'Berendezés'); const q = { id: this.nextId++, k, i, j, r }; this.team.room.push(q); this.emit('room'); return q; },
  shift(id, i, j, r) { const q = this.team.room.find(o => o.id === id); if (!q || !this.fits(q.k, i, j, r, id)) return false; Object.assign(q, { i, j, r }); this.emit('room'); return true; },
  unfurnish(id) { const l = this.team.room, n = l.findIndex(o => o.id === id); if (n < 0) return false; this.earn(FURN[l[n].k].cost / 2, 'Berendezés'); l.splice(n, 1); this.emit('room'); return true; },
  paint(wall, floor) { const T = this.team; if ((wall === T.wall && floor === T.floor) || !this.afford(PAINT)) return false; this.spend(PAINT, 'Berendezés'); T.wall = wall; T.floor = floor; this.emit('room'); return true; },

  // --- versenyek ----------------------------------------------------------------

  joinRace(who, k) {
    const T = this.team, R = T.race; if (R && R.st !== 'vege') { if (R.st !== 'gyul' || R.k !== k || who in R.l) return false; R.l[who] = 0; this.emit('race'); return true; }
    T.races++; T.race = { k, st: 'gyul', t: RACE.gather, l: { [who]: 0 }, end: {}, spots: this.raceSpots(k, mix(this.base, T.races * 97)) }; this.emit('race'); return true;
  },
  leaveRace(who) { const R = this.team.race; if (!R || R.st === 'vege' || !(who in R.l)) return false; delete R.l[who]; delete R.end[who]; if (!Object.keys(R.l).length) this.team.race = null; this.emit('race'); return true; },
  startRace(who) { const R = this.team.race; if (!R || R.st !== 'gyul' || !(who in R.l)) return false; R.t = Math.min(R.t, 3); return true; },
  // kévék és kapuk helye: szabad csempék a ház körül, a kapuk egymástól távol
  raceSpots(k, seed) {
    const out = [], n = RACES[k].n; for (let t = 0; t < 900 && out.length < n; t++) {
      const i = 4 + (mix(seed, t * 2) >>> 0) % (N - 8), j = 9 + (mix(seed, t * 2 + 1) >>> 0) % (N - 12), c = idx(i, j), g = this.cell(i, j); if (out.includes(c) || !(g === null || g === 'ut')) continue;
      if (k === 'traktor') { const p = out.length ? out.at(-1) : idx(17, 15), a = Math.hypot(i - p % N, j - Math.floor(p / N)); if (a < (t < 600 ? 5 : 2) || (t < 600 && a > 13)) continue; } out.push(c);
    } return out;
  },
  pickSheaf(who, c) { const R = this.team.race; if (!R || R.k !== 'keve' || R.st !== 'megy' || !(who in R.l)) return false; const n = R.spots.indexOf(c); if (n < 0) return false; R.spots.splice(n, 1); R.l[who]++; if (!R.spots.length) this.endRace(); this.emit('sheaf', { who, c }); return true; },
  raceFish(who) { const R = this.team.race; return !!R && R.k === 'horgasz' && R.st === 'megy' && who in R.l; },
  raceTick(dt) {
    const T = this.team, R = T.race; if (!R) return; R.t -= dt;
    if (R.st === 'megy' && R.k === 'traktor') {
      for (const m of this.machines) if (m.by && m.by in R.l && R.l[m.by] < R.spots.length) {
        const c = R.spots[R.l[m.by]]; if (Math.hypot(m.x - tileX(c % N), m.z - tileX(Math.floor(c / N))) > RACE.near) continue;
        R.l[m.by]++; if (R.l[m.by] === R.spots.length) R.end[m.by] = r1(RACES.traktor.time - R.t); this.emit('gate', { who: m.by });
      }
      if (Object.keys(R.l).every(id => R.end[id])) return this.endRace();
    }
    if (R.t > 0) return; if (R.st === 'gyul') { R.st = 'megy'; R.t = RACES[R.k].time; this.emit('race'); } else if (R.st === 'megy') this.endRace(); else { T.race = null; this.emit('race'); }
  },
  raceOrder() { const R = this.team.race; return Object.keys(R.l).map(Number).sort((a, b) => R.l[b] - R.l[a] || (R.end[a] || 1e9) - (R.end[b] || 1e9) || a - b); },
  endRace() {
    const T = this.team, R = T.race, o = this.raceOrder(), first = o[0], val = R.k === 'traktor' ? R.end[first] || 0 : r1(R.l[first]); R.st = 'vege'; R.t = RACE.show; R.spots = [];
    if (val > 0) {
      const B = T.best[R.k]; if (!B || (R.k === 'traktor' ? val < B.v : val > B.v)) { T.best[R.k] = { who: first, v: val }; R.rec = true; }
      if (o.length > 1) this.person(first).v++; if (T.nap && T.prize[R.k] !== T.nap) { T.prize[R.k] = T.nap; R.pay = RACE.prize * o.length; this.earn(R.pay, 'Jutalom'); }
    }
    this.emit('race');
  },
};
