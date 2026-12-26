// Ami a frissítés előtt megvolt a tanyán, az utána is megvan: a minták az előző éles változat kódjával végigjátszott, gazdag tanyák.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Sim } from '../js/sim.js';
import { Fleet } from '../js/fleet.js';
import { dump, revive, digest, step } from '../js/sync.js';
import { NATURE, DAY_SEC, PARTS, GOODS, BUILDINGS } from '../js/data.js';
import { N, isSide } from '../js/map.js';

const farms = JSON.parse(readFileSync(new URL('./regi-szigetes.json', import.meta.url))), copy = o => structuredClone(o), ISLES = ['szolo', 'erdo', 'to'];
const kept = (what, was, s) => {
  const D = was.dump, R = D.raw;
  // épületek: ugyanott, ugyanazzal a szinttel, állatokkal és beállításokkal; csak fa és szikla tűnhet el egy-egy sziget helyéről
  let nature = 0; for (const b of D.buildings) {
    const q = s.buildings.find(q => q.id === b.id); if (b.type === 'gyumolcsos') { for (const [t, j] of [['kert_barack', b.j], ['kert_alma', b.j + 2]]) assert.ok(s.buildings.some(k => k.type === t && k.i === b.i && k.j === j && (k.lvl || 1) === (b.lvl || 1) && !k.left === !b.left), `${what}: a gyümölcsösből nem lett ${t}`); continue; }
    if (!q && NATURE[b.type]) { nature++; continue; } assert.ok(q, `${what}: eltűnt: ${b.type}`); for (const k of ['type', 'i', 'j', 'lvl', 'up', 'left', 'n', 'mood', 'rec', 'off', 'cub']) assert.deepEqual(q[k] || 0, b[k] || 0, `${what}: ${b.type}.${k}`);
  }
  assert.ok(nature <= 40, `${what}: ${nature} fa és szikla`); for (const f of D.fields) { const q = s.fields.find(q => q.id === f.id); for (const k of ['i', 'j', 'w', 'd', 'crop', 'stage', 'growth', 'soil', 'moist', 'job']) assert.deepEqual(q?.[k], f[k], `${what}: tábla ${k}`); assert.deepEqual(Object.values(q.tiles).map(Number), Object.values(f.tiles).map(Number), `${what}: csempék`); } assert.equal(s.fields.length, D.fields.length);
  for (const k of ['money', 'day', 'loan', 'name', 'reputation', 'stats', 'lands', 'insured']) if (k in R) assert.deepEqual(JSON.parse(JSON.stringify(s[k])), JSON.parse(JSON.stringify(R[k])), `${what}: ${k}`);
  for (const k in R.stock) assert.ok(s.stock[k] >= R.stock[k], `${what}: készlet ${k}`); for (const k in R.gifts) assert.ok(s.gifts[k] >= R.gifts[k], `${what}: ajándék ${k}`); for (const g of R.done) assert.ok(s.done.includes(g), `${what}: cél ${g}`); assert.ok(s.chapter >= 5, `${what}: fejezet`);
  assert.equal(s.hands.length, R.hands.length, `${what}: munkások`); s.machines.forEach((m, i) => { assert.equal(m.type, D.machines[i].type); for (const k in PARTS) assert.equal(m.parts[k], D.machines[i].parts[k], `${what}: gép ${k}`); }); assert.equal(s.machines.length, D.machines.length); assert.equal(s.roads.size, was.save.roads.length, `${what}: utak`);
  // közös eredmények: tapasztalat, mesterség, kedvencek, berendezés, megkezdett feladatok
  for (const k of ['p', 'room', 'wall', 'floor', 'best', 'prize']) assert.deepEqual(s.team[k], R.team[k], `${what}: csapat ${k}`); assert.deepEqual(s.team.weeks[0], R.team.week, `${what}: heti feladat`); assert.deepEqual(s.team.day, R.team.day);
};
for (const [n, was] of farms.entries()) for (const [what, make] of [[`közös farm ${n}`, () => revive(copy(was.dump)).sim], [`mentés ${n}`, () => new Sim(copy(was.save))]]) {
  const s = make(); kept(what, was, s); for (const id of Object.keys(was.dump.raw.pieces)) { const b = s.pieces(id); assert.equal(b.length, 1, `${what}: ${id}`); const { left, ...state } = was.dump.raw.pieces[id]; for (const k in state) assert.deepEqual(b[0].p[k], state[k], `${what}: ${id}.${k}`); }
  // az átalakítás egyszer fut le, és minden gépen ugyanazt adja
  const t = make(); assert.equal(digest(s), digest(t)); assert.deepEqual(new Sim(JSON.parse(JSON.stringify(s.save()))).save(), s.save()); const a = revive(copy(JSON.parse(JSON.stringify(dump(s))))), b = revive(copy(dump(s))); assert.equal(digest(a.sim), digest(s)); assert.equal(a.sim.buildings.length, s.buildings.length);
  for (let i = 1; i < DAY_SEC * 20; i++) { step(a.sim, a.fleet, 4, i); step(b.sim, b.fleet, 4, i); } assert.equal(digest(a.sim), digest(b.sim)); assert.ok(a.sim.day >= s.day + 3 && Number.isFinite(a.sim.money));
}
{ // teleépített tanya: a szőlőhegy, az erdő és a tó a tanya mellé kerül, a rácson semmit sem ront le
  const was = farms[1], d = copy(was.dump), q = revive(copy(d)).sim, id = () => d.raw.nextId++; const before = new Set(d.buildings.map(b => b.id)); d.buildings = d.buildings.filter(b => !NATURE[b.type]); Object.assign(d.raw.pieces.szolo, { must: 5 }); Object.assign(d.raw.pieces.to, { fish: 30 }); d.raw.stock = {}; const taken = new Set(q.grid.flatMap((c, k) => c && !(typeof c === 'object' && (!before.has(c.id) || NATURE[c.type])) ? [k] : []));
  for (let k = 0; k < q.grid.length; k++) if (!taken.has(k) && k % N % 3 === 0) d.buildings.push({ id: id(), type: 'pad', i: k % N, j: Math.floor(k / N), w: 1, d: 1 }); const count = d.buildings.length + d.buildings.filter(b => b.type === 'gyumolcsos').length, { sim: s } = revive(d);
  assert.equal(s.buildings.length, count + ISLES.length, 'eltűnt vagy lett valami'); for (const k of ISLES) { const [b] = s.pieces(k); assert.ok(isSide(b.i, b.j), k); } assert.equal(s.pieces('szolo')[0].p.must, 5); assert.equal(s.pieces('to')[0].p.fish, 30);
}
// a kis, rácsra épített szőlők, erdők és tavak mind megmaradnak: a tanya oldalához kerülnek, a szintjük, a termésük és minden más változatlan
for (const [n, was] of JSON.parse(readFileSync(new URL('./regi-kicsik.json', import.meta.url))).entries()) for (const [what, make] of [[`kicsi, közös ${n}`, () => revive(copy(was.dump)).sim], [`kicsi, mentés ${n}`, () => new Sim(copy(was.save))]]) {
  const s = make(), D = was.dump, side = b => ISLES.includes(b.type), spots = new Set(); assert.equal(s.buildings.length, D.buildings.length, what); assert.equal(s.money, D.raw.money, what); assert.deepEqual(s.stock, D.raw.stock, what); assert.deepEqual(s.gifts, D.raw.gifts, what); assert.equal(s.fields.length, D.fields.length);
  for (const b of D.buildings) { const q = s.buildings.find(q => q.id === b.id); assert.ok(q, `${what}: ${b.type}`); for (const k of ['type', 'lvl', 'n', 'mood', 'rec', 'cub', ...(side(b) ? [] : ['i', 'j', 'w', 'd'])]) assert.deepEqual(q[k] || 0, b[k] || 0, `${what}: ${b.type}.${k}`); assert.ok(Math.abs((q.left || 0) - (b.left || 0)) < 0.01); if (b.p) assert.deepEqual(q.p, b.p); if (side(b)) { assert.ok(isSide(q.i, q.j) && q.w === 10 && q.d === 12, what); spots.add(q.i + ',' + q.j); for (const [i, j] of [[b.i, b.j], [b.i + 4, b.j + 3]]) assert.equal(s.cell(i, j), null, `${what}: a régi helye szabad`); } }
  assert.equal(spots.size, D.buildings.filter(side).length, what); assert.equal(s.buildings.filter(b => b.type === 'silo').length, D.buildings.filter(b => b.type === 'silo').length); assert.ok(s.capacity >= 300 + 250 * s.buildings.filter(b => b.type === 'silo').length);
  const t = make(); assert.equal(digest(s), digest(t)); assert.deepEqual(new Sim(JSON.parse(JSON.stringify(s.save()))).save(), s.save()); const a = revive(copy(dump(s))), b = revive(copy(dump(s))); assert.equal(digest(a.sim), digest(s)); for (let i = 1; i < DAY_SEC * 10; i++) { step(a.sim, a.fleet, 4, i); step(b.sim, b.fleet, 4, i); } assert.equal(digest(a.sim), digest(b.sim));
}
{ // ha már egyetlen hely sincs, a kimaradó ajándékként újra lerakható, a termése és a szintje ára megvan
  const d = copy(farms[0].dump), s0 = revive(d).sim, e = dump(s0), b = e.buildings.find(b => b.type === 'szolo'); for (let n = 0; n < 9; n++) e.buildings.push({ ...copy(b), id: e.raw.nextId++, i: 3, j: 3, lvl: 2, p: { ...b.p, must: 2 } }); e.raw.stock = {}; const all = e.buildings.filter(b => ISLES.includes(b.type)).length, s = revive(e).sim, put = s.buildings.filter(b => ISLES.includes(b.type)).length; assert.ok(put >= 6 && put <= 8); assert.equal(s.gifts.szolo, all - put); assert.equal(s.money, e.raw.money + (all - put) * 144000); assert.equal(s.stock.bor, (all - put) * 8);
}
for (const k in GOODS) assert.ok(new Sim(copy(farms[0].save)).prices[k], k); for (const k of ISLES) assert.ok(BUILDINGS[k]);
console.log('A régi tanyák minden eredménye megmarad.');
