// Megosztás: mentés linkbe csomagolva, idegen adat szigorú átvizsgálása, napi kihívás.
// Three.js és DOM nélkül, így Node alatt is tesztelhető.
import { N, ROWS, BI, BE, BJ, CELLS, WING, PLOTS, LAND, mix } from './map.js';
import { CROPS, GOODS, BUILDINGS, FIXED, MACHINES, PIECE_START, GOALS, DIFF, WEATHER, FOLK, FIELD_MAX, WORK, FEST, OLD_JOBS, SERVICE, AGAIN } from './data.js';
import { LANGS } from './i18n.js';
import { tisztaUtca } from './utca.js';
import { TRADES, PETS, FURN, FURN_MAX, RACES, WALLS, FLOORS, TASKS, OF_GOOD, DAY, WEEK, newTeam, freshTasks } from './team.js';

const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), num = (v, a, b, d = 0) => typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d, int = (v, a, b, d = 0) => Math.round(num(v, a, b, d));
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, arr = (v, n) => Array.isArray(v) ? v.slice(0, n) : [];
const pick = (o, keys, fn) => { const r = {}; for (const k of Object.keys(obj(o))) if (keys(k)) { const v = fn(o[k], k); if (v !== undefined) r[k] = v; } return r; };
const plain = v => typeof v === 'number' ? num(v, -1e9, 1e9) : typeof v === 'boolean' || v === null ? v : undefined, word = k => /^[a-zA-Z]{1,12}$/.test(k), number = k => /^\d{1,7}$/.test(k);
const STAGES = ['ures', 'vetes', 'no', 'erett', 'aratas', 'tarlo'], JOBS = ['sow', 'harvest', ...Object.keys(SERVICE)], FAMS = [...new Set(Object.values(CROPS).map(c => c.fam))], ACTS = [...new Set(Object.values(FOLK).flatMap(f => f.asks.map(a => a.act)).filter(Boolean)), ...AGAIN.map(a => a[0]), 'favag', 'kofejt', 'etet'];

// a tanya neve: csak ártalmatlan betűk, legfeljebb 24
export const cleanName = v => typeof v === 'string' ? v.replace(/[^\p{L}\p{N} .,'’!?&-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 24) : '';

// üzenet a postaládába: egy sor, látható jelek, legfeljebb ennyi
export const UZENET = 120, cleanText = v => typeof v === 'string' ? [...v.slice(0, 1000).normalize('NFC').replace(/[^\p{L}\p{N}\p{P}\p{S} ]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, UZENET).join('').trim() : '';

// a játékosok lapja, a feladatok és a berendezés
const state = (q, S) => { const p = pick(q, c => Object.hasOwn(S, c), (x, c) => typeof S[c] !== typeof x ? S[c] : c === 'mode' ? int(x, 0, 2, 1) : typeof x === 'number' ? num(x, 0, 1e5) : x === true); return { ...S, ...p }; };      // egy szőlőhegy, erdő vagy tó állapota
function team(v) {
  v = { ...obj(v) }; freshTasks(v); const cnt = q => int(q, 0, 1e7), task = q => { q = obj(q); return TASKS.includes(q.k) && (!OF_GOOD.includes(q.k) || own(GOODS, q.c)) ? { k: q.k, ...(OF_GOOD.includes(q.k) ? { c: q.c } : {}), n: int(q.n, 1, 1e7, 1), q: num(q.q, 0, 1e7), by: pick(q.by, number, n => num(n, 0, 1e7)), pay: int(q.pay, 0, 1e6), done: q.done === true } : null; };
  return { ...newTeam(), nap: cnt(v.nap), het: cnt(v.het), day: arr(v.day, DAY).map(task).filter(Boolean), weeks: arr(v.weeks, WEEK).map(task).filter(Boolean), wall: int(v.wall, 0, WALLS - 1), floor: int(v.floor, 0, FLOORS - 1), races: cnt(v.races), utca: tisztaUtca(v.utca), prize: pick(v.prize, k => own(RACES, k), cnt), best: pick(v.best, k => own(RACES, k), q => ({ who: cnt(obj(q).who), v: num(q?.v, 0, 1e5) })),
    p: pick(v.p, number, q => { q = obj(q); const pets = arr(q.pets, 9).filter(k => own(PETS, k)); return { tr: own(TRADES, q.tr) ? q.tr : null, trd: cnt(q.trd), xp: pick(q.xp, k => own(TRADES, k), n => num(n, 0, 1e7)), t: cnt(q.t), w: cnt(q.w), v: cnt(q.v), kupa: cnt(q.kupa), fest: pick(q.fest, k => own(FEST, k), () => 1), pets, pet: pets.includes(q.pet) ? q.pet : null, at: cnt(q.at) }; }),
    room: arr(v.room, FURN_MAX).filter(q => own(FURN, obj(q).k)).map(q => ({ id: cnt(q.id), k: q.k, i: int(q.i, 0, 20), j: int(q.j, 0, 20), r: int(q.r, 0, 3) })) };
}

// ismeretlen forrásból jövő mentés: csak az ismert mezők, csak ismert értékekkel maradnak meg
export function clean(o) {
  o = obj(o); const r = { v: int(o.v, 1, 9, 1) }, set = (k, v) => { if (o[k] !== undefined) r[k] = v(o[k]); }, i32 = v => int(v, -(2 ** 31), 2 ** 32), cell = v => int(v, 0, CELLS - 1);
  if (!Array.isArray(o.fields) || !Array.isArray(o.buildings) || !Array.isArray(o.machines)) throw new Error('nem mentés');
  set('map', v => [int(arr(v, 2)[0], 0, 2 ** 31), own(LAND, v[1]) ? v[1] : 'patak']); set('base', i32); set('daily', v => isDay(v) ? v : null); set('result', v => v === null ? null : int(v, -1e9, 1e9)); set('seasons', v => arr(v, 4).map(q => int(q, -1e9, 1e9))); set('name', cleanName);
  set('seed', i32); set('time', v => num(v, 0, 1)); set('day', v => int(v, 0, 1e6)); for (const k of ['money', 'loan']) set(k, v => num(v, -1e9, 1e10)); for (const k of ['negDays', 'nextId', 'nextOrder', 'nextVisit', 'nextFox', 'bites', 'letter', 'goal']) set(k, v => int(v, -99, 1e7)); for (const k of ['reputation', 'dung', 'fuel', 'dogHappy']) set(k, v => num(v, 0, 1e6)); for (const k of ['rescued', 'over', 'insured']) set(k, v => v === true);
  set('stock', v => pick(v, k => own(GOODS, k), q => num(q, 0, 1e7))); set('done', v => arr(v, 200).filter(k => GOALS.some(g => g.id === k))); set('diff', v => own(DIFF, v) ? v : 'kozepes'); set('weather', v => own(WEATHER, v) ? v : 'napos'); set('forecast', v => [0, 1, 2, 3].map(i => own(WEATHER, arr(v, 4)[i]) ? v[i] : 'napos'));
  set('orders', v => arr(v, 9).filter(q => own(GOODS, obj(q).good)).map(q => { const p = { id: int(q.id, 0, 1e7), who: typeof q.who === 'string' ? Math.max(0, LANGS.hu.customers.indexOf(q.who)) : int(q.who, 0, LANGS.hu.customers.length - 1), good: q.good, qty: num(q.qty, 1, 1e6, 1), pay: num(q.pay, 0, 1e9), left: int(q.left, -1, 999) }; if (q.pinned !== undefined) p.pinned = !!q.pinned; return p; }));
  set('prices', v => pick(v, k => own(GOODS, k), q => ({ f: num(obj(q).f, 0.05, 20, 1), hist: arr(q?.hist, 200).map(x => num(x, 0, 1e7)), ...(q?.s !== undefined ? { s: num(q.s, -1e7, 1e7) } : {}) })));
  for (const k of ['ledger', 'lastLedger']) set(k, v => v === null && k === 'lastLedger' ? null : pick(v, q => own(LANGS.hu.ledger, q), plain));
  const flow = q => pick(q, k => own(LANGS.hu.ledger, k), n => num(n, 0, 1e9)), page = q => ({ be: flow(obj(q).be), ki: flow(obj(q).ki) });
  set('konyv', v => ({ ma: page(obj(v).ma), teg: obj(v).teg ? page(v.teg) : null, napok: arr(obj(v).napok, 12).map(q => [int(arr(q, 3)[0], 0, 1e6), num(arr(q, 3)[1], 0, 1e10), num(arr(q, 3)[2], 0, 1e10)]) }));
  set('lands', v => [...new Set(arr(v, PLOTS.length).filter(p => Number.isInteger(p) && PLOTS[p]))]);
  if (r.v < 5) set('pieces', v => pick(v, k => own(PIECE_START, k), (q, id) => ({ ...state(q, PIECE_START[id]), ...(obj(q).left ? { left: num(q.left, 0, 99) } : {}) })));      // a korábbi változat szigetei
  set('stats', v => pick(v, word, (x, k) => k === 'kinds' ? arr(x, 99).filter(c => own(CROPS, c)) : k === 'made' ? pick(x, c => own(GOODS, c), n => num(n, 0, 1e9)) : k === 'hand' ? pick(x, c => ACTS.includes(c), n => int(n, 0, 1e9)) : typeof x === 'number' ? num(x, 0, 1e12) : 0)); if (r.stats) r.stats.kinds ||= [];
  for (const k of ['nests', 'scare']) set(k, v => pick(v, number, x => int(x, 0, 99))); set('folk', v => pick(v, k => own(FOLK, k), q => ({ n: int(obj(q).n, 0, 1e6), on: q?.on === true, base: int(q?.base, 0, 1e9), ...(own(GOODS, obj(q?.q).good) ? { q: { good: q.q.good, n: num(q.q.n, 0.1, 1e4, 1) } } : ACTS.includes(obj(q?.q).act) ? { q: { act: q.q.act, n: int(q.q.n, 1, 999, 1) } } : {}) })));
  set('hands', v => arr(v, WORK.max.at(-1)).map(h => own(OLD_JOBS, obj(h).job) ? { ...h, job: OLD_JOBS[h.job] } : h).filter(h => own(WORK.jobs, obj(h).job)).map(h => ({ id: int(h.id, 0, 1e7), who: int(h.who, 0, LANGS.hu.hands.length - 1), job: h.job, f: int(h.f, 0, 1e7), t: num(h.t, 0, 1), at: int(h.at, 0, FIELD_MAX * FIELD_MAX - 1) })));
  set('fest', v => v && own(FEST, v.id) ? { id: v.id, left: int(v.left, 0, 9), n: int(v.n, 0, 1e9), done: v.done === true, ...(FEST[v.id].eggs ? { eggs: [...new Set(arr(v.eggs, FEST[v.id].eggs).map(cell))] } : {}) } : null); set('gifts', v => pick(v, k => own(BUILDINGS, k) && (BUILDINGS[k].gift || own(PIECE_START, k)), n => int(n, 0, 99)));
  set('visit', v => v && own(FOLK, v.who) ? { who: v.who, left: int(v.left, 0, 99) } : null); set('fox', v => v ? { b: int(v.b, 0, 1e7), left: int(v.left, 0, 99) } : null);
  set('fair', v => v ? { left: int(v.left, 0, 9), rank: v.rank ? int(v.rank, 1, 4) : null, ...(v.table ? { table: arr(v.table, 4).map(q => ({ who: int(obj(q).who, -1, 2), p: int(q?.p, 0, 999) })) } : {}) } : null);
  set('team', team);
  set('roads', v => [...new Set(arr(v, CELLS).map(cell))]); set('roadJobs', v => arr(v, CELLS).map(cell));
  r.fields = arr(o.fields, 300).map(f => {
    f = obj(f); const i = int(f.i, BI, BE - 1), j = int(f.j, BJ, ROWS - 1), w = int(f.w, 1, Math.min(FIELD_MAX, BE - i), 1), d = int(f.d, 1, Math.min(FIELD_MAX, ROWS - j), 1), crop = own(CROPS, f.crop) ? f.crop : null, q = {};
    const must = { i, j, w, d, crop, stage: STAGES.includes(f.stage) && (crop || ['ures', 'tarlo'].includes(f.stage)) ? f.stage : 'ures', job: (crop || own(SERVICE, f.job)) && JOBS.includes(f.job) ? f.job : null, growth: num(f.growth, 0, 1), moist: num(f.moist, 0, 100, 50), health: num(f.health, 0, 100, 100), tiles: String(f.tiles ?? '').replace(/[^012]/g, '0').padEnd(w * d, '0').slice(0, w * d) }, may = { man: () => undefined, straw: v => v === true ? true : undefined, pass: v => own(SERVICE, f.job) ? Array.from({ length: w * d }, (_, t) => arr(v, w * d)[t] ? 1 : 0) : undefined, hold: v => f.job && v === true ? true : undefined, last: v => FAMS.includes(v) ? v : null, lastCrop: v => own(CROPS, v) ? v : null };
    for (const k of Object.keys(f)) { const v = Object.hasOwn(must, k) ? must[k] : Object.hasOwn(may, k) ? may[k](f[k]) : word(k) ? plain(f[k]) : undefined; if (v !== undefined) q[k] = v; } if (own(SERVICE, must.job) && !q.pass) q.pass = Array(w * d).fill(0); return { ...q, ...Object.fromEntries(Object.entries(must).filter(([k]) => !Object.hasOwn(q, k))) };
  });
  r.buildings = arr(o.buildings, 4000).filter(b => Array.isArray(b) && (own(BUILDINGS, b[1]) || own(FIXED, b[1]) || (r.v < 5 && b[1] === 'gyumolcsos'))).map(b => { const T = BUILDINGS[b[1]] || FIXED[b[1]] || { w: 4, d: 4 }, q = [int(b[0], 0, 1e7), b[1], T.wing ? int(b[2], BI - WING.w, BE) : int(b[2], BI, BE - T.w), int(b[3], T.wing ? 0 : BJ, ROWS - T.d), own(FIXED, b[1]) ? 1 : 0, int(b[5], 0, 100), num(b[6], 0, 99)]; if (b.length > 7) q.push(own(T.proc || {}, b[7]) ? b[7] : null, b[8] ? 1 : 0); if (b.length > 9) q.push(int(b[9], 1, 5, 1), num(b[10], 0, 99), T.animal ? int(b[11], 1, 40, T.count) : 0, T.animal ? int(b[12], 0, 9) : 0); if (own(PIECE_START, b[1])) { while (q.length < 13) q.push([null, 0, 1, 0, 0, 0][q.length - 7]); q.push(state(b[13], PIECE_START[b[1]])); return q; } return q.slice(0, Math.max(6, b.length)); });
  r.machines = arr(o.machines, 12).map(m => Array.isArray(m) ? m : [m]).filter(m => own(MACHINES, m[0])).map(m => [m[0], ...m.slice(1, 7).map(v => num(v, 0, 1e6))]);
  return r;
}

// --- link: tömörítés és kibontás -------------------------------------------
const pump = async (bytes, T, max = 1e6) => { const s = new Blob([bytes]).stream().pipeThrough(T).getReader(), out = []; let n = 0; for (;;) { const { done, value } = await s.read(); if (done) break; n += value.length; if (n > max) throw new Error('túl nagy'); out.push(value); } const r = new Uint8Array(n); let p = 0; for (const c of out) { r.set(c, p); p += c.length; } return r; };
export async function pack(save) {
  const o = structuredClone(save); for (const k in o.prices) o.prices[k] = { f: Math.round(o.prices[k].f * 100) / 100, hist: [], s: 0 }; for (const k of ['ledger', 'lastLedger']) o[k] = {}; delete o.konyv; o.orders = []; if (o.team) o.team = { room: o.team.room, wall: o.team.wall, floor: o.team.floor };      // a vendég csak a berendezést látja
  for (const f of o.fields) for (const k in f) if (typeof f[k] === 'number') f[k] = Math.round(f[k] * 100) / 100;
  const z = await pump(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream('deflate-raw')); let s = ''; for (const b of z) s += String.fromCharCode(b); return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}
export async function unpack(code) {
  if (!/^[\w-]{20,60000}$/.test(code)) throw new Error('hibás kód'); const s = atob(code.replaceAll('-', '+').replaceAll('_', '/')), z = Uint8Array.from(s, c => c.charCodeAt(0));
  return clean(JSON.parse(new TextDecoder().decode(await pump(z, new DecompressionStream('deflate-raw')))));
}

// --- napi kihívás -----------------------------------------------------------
export const DAILY_DAYS = 48;               // egy teljes év
export function isDay(v) { return typeof v === 'string' && /^20\d\d-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v + 'T00:00:00Z').toISOString().slice(0, 10) === v; }
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dailyOpt = day => ({ daily: day, diff: 'kozepes', map: 1 + mix(+day.replaceAll('-', ''), 5) % 99999 });
// évszakonként egy kocka: nagy nyereség, nyereség, veszteség
export const blocks = seasons => seasons.map(v => v >= 10000 ? '🟩' : v >= 0 ? '🟨' : '🟥').join('');
