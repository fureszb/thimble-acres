// A közös farm állapota: pontos pillanatkép, az abból való felélesztés, és a mindenhol azonos időlépés.
import { Sim, splitOrchard } from './sim.js';
import { Fleet, Track } from './fleet.js';
import { setMap, baseGrid, idx } from './map.js';
import { newTeam, freshTasks } from './team.js';
import { BUILDINGS } from './data.js';

export const RATE = 20, STEP = 1 / RATE;     // képkocka másodpercenként; a sebesség a képkockánkénti lépések száma
const SKIP = new Set(['handlers', 'flat', 'grid', 'fields', 'buildings', 'machines', 'roads', 'mine', 'shared', 'who', 'me']);

// a játékmentéssel ellentétben a félbehagyott munka és a mozgó gépek helye is benne van, kerekítés nélkül
export function dump(s) {
  const raw = {}; for (const k of Object.keys(s)) if (!SKIP.has(k)) raw[k] = s[k];
  return JSON.parse(JSON.stringify({
    raw, flat: s.flat, roads: [...s.roads], fields: s.fields.map(f => ({ ...f, tiles: Array.from(f.tiles).join('') })), buildings: s.buildings,
    machines: s.machines.map(m => ({ ...m, field: m.field?.id ?? null, on: m.on?.id ?? null })),
  }));
}
const field = f => ({ ...f, tiles: Uint8Array.from(f.tiles, Number) });
const machine = (m, fields) => { const q = { ...m, field: fields.find(f => f.id === m.field) || null, on: fields.find(f => f.id === m.on) || null }; for (const k of ['track', 'next']) if (q[k]) q[k] = Object.assign(Object.create(Track.prototype), q[k]); return q; };

// a szigetek beköltöztetése előtti farm: a két gyümölcsöt adó kert kettéválik, a darabok a birtokra kerülnek
const islands = d => { const id = () => d.raw.nextId++; d.buildings = d.buildings.flatMap(b => b.type === 'gyumolcsos' ? splitOrchard(b).map(({ n, ...q }) => ({ ...q, id: n ? id() : b.id })) : [b]); const p = d.raw.pieces; delete d.raw.pieces; return p; };
export const isOld = d => !d.raw.lands;      // a déli földek előtti változattal mentett farm
export function revive(d) {
  d = structuredClone(d); const s = Object.create(Sim.prototype), full = (setMap(...d.raw.map), baseGrid()), old = isOld(d); if (d.flat.length < full.length) d.flat.push(...full.slice(d.flat.length)); const far = 'pieces' in d.raw, pieces = far ? islands(d) : null;
  Object.assign(s, { handlers: {}, flat: d.flat, grid: [...d.flat] }, d.raw, { roads: new Set(d.roads), fields: d.fields.map(field), buildings: d.buildings });
  for (const k of d.roads) s.grid[k] = 'ut'; for (const k of s.roadJobs) s.grid[k] = 'utalap';
  for (const b of s.buildings) if (!BUILDINGS[b.type]?.wing) for (let y = 0; y < b.d; y++) for (let x = 0; x < b.w; x++) s.grid[idx(b.i + x, b.j + y)] = b;
  for (const f of s.fields) s.markField(f);
  s.machines = d.machines.map(m => machine(m, s.fields)); const late = !d.raw.hands; if (late) s.extend(); s.team ||= newTeam(); if (old) s.modernize(); if (far) s.settle(pieces); s.attach(); freshTasks(s.team); return { sim: s, fleet: new Fleet(s) };
}

// ha a táblák, épületek, utak és gépek ugyanazok, elég a számokat helyben átírni; különben hamis, és újra kell építeni a jelenetet
const same = (a, b) => a.length === b.length && a.every((q, i) => q.id === b[i].id && q.type === b[i].type), into = (to, from) => { for (const k of Object.keys(to)) if (!(k in from)) delete to[k]; Object.assign(to, from); };
export function patch(s, d) {
  d = structuredClone(d); const list = l => [...l].sort((a, b) => a - b).join();
  if (!same(s.fields, d.fields) || !same(s.buildings, d.buildings) || !same(s.machines, d.machines) || list(s.roads) !== list(d.roads) || list(s.roadJobs) !== list(d.raw.roadJobs)) return false;
  if ([...s.fields, ...s.buildings].some((o, i) => { const q = d.fields[i] || d.buildings[i - d.fields.length]; return o.i !== q.i || o.j !== q.j; })) return false;
  if (s.buildings.some((b, i) => ['lvl', 'n'].some(k => b[k] !== d.buildings[i][k]) || ['left', 'up'].some(k => !b[k] !== !d.buildings[i][k])) || s.machines.some((m, i) => Object.keys(m.parts).some(k => m.parts[k] !== d.machines[i].parts[k])) || s.lands.join() !== d.raw.lands.join() || (s.visit?.who !== d.raw.visit?.who) || (!s.fox !== !d.raw.fox)) return false;
  Object.assign(s, d.raw);
  s.fields.forEach((f, i) => into(f, field(d.fields[i]))); s.buildings.forEach((b, i) => into(b, d.buildings[i])); s.machines.forEach((m, i) => into(m, machine(d.machines[i], s.fields)));
  for (const f of s.fields) s.emit('field', f); s.emit('money'); s.emit('orders'); return true;
}

// egy képkocka: a szerver és minden játékos ugyanezt futtatja
export function step(s, fleet, speed, n) { for (let i = 0; i < speed; i++) { s.tick(STEP); fleet.update(STEP); } if (speed) s.raceTick(STEP); if (speed && n % 10 === 0) s.checkGoal(); }

// ellenőrző szám: ha két gépen eltér, a játékos friss pillanatképet kér
export function digest(s) {
  const r = v => Math.round((v || 0) * 1e3), t = [s.seed, s.day, r(s.time), Math.round(s.money), s.loan, s.nextId, s.done.length, s.roads.size, s.roadJobs.length, Object.entries(s.stock).map(([k, v]) => k + r(v)), s.orders.map(o => o.id), s.machines.map(m => [m.id, m.state, m.by || 0, r(m.x), r(m.z), Math.round(m.wear || 0), !!m.broken, Object.values(m.parts).join(''), m.up || '', r(m.tank)]), s.hands.map(h => [h.id, h.job, h.f, r(h.t)]), s.fest ? [s.fest.id, s.fest.n, s.fest.left] : '', s.fields.map(f => [f.id, f.stage, f.job, !!f.hold, r(f.growth), Math.round(f.moist), f.tiles.join(''), f.pass ? f.pass.join('') : '']), s.lands, s.buildings.length, s.buildings.map(b => b.lvl || b.n || b.up || b.left || b.p ? [b.id, b.lvl || 1, b.mood || 0, b.n || 0, r(b.up), r(b.left), b.p ? JSON.stringify(b.p) : ''] : ''), JSON.stringify(s.team)].join('|');
  let h = 2166136261; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return h >>> 0;
}
