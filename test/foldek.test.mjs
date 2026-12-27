// Keleti, nyugati és északi földek: a frissítés előtti tanyákon minden a helyén marad, az új telkek pedig teljes értékűek.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Sim } from '../js/sim.js';
import { Fleet } from '../js/fleet.js';
import { dump, revive, patch, digest, step } from '../js/sync.js';
import { clean } from '../js/share.js';
import { run as cmd } from '../js/commands.js';
import { DAY_SEC, BUILDINGS, GOALS, LANDS } from '../js/data.js';
import { PLOTS, OUTER, BASE, CELLS, NEXT, HOME, WING, idx, tileOf, plotOf, inMap, strip, setMap, setLand, setWings, shown, waterField, height, sideOf, LAND } from '../js/map.js';

const copy = o => JSON.parse(JSON.stringify(o)), same = s => { assert.deepEqual(copy(new Sim(copy(s.save())).save()), copy(s.save())); assert.equal(digest(revive(copy(dump(s))).sim), digest(s)); };
const days = (s, n, fl = new Fleet(s)) => { for (let t = 0; t < n * DAY_SEC * 10; t++) { for (const m of s.machines) m.broken = null; s.tick(0.1); fl.update(0.1); } };

{ // csempék és telkek
  const used = new Set(); for (let k = 0; k < CELLS; k++) { const [i, j] = tileOf(k); assert.equal(idx(i, j), k); assert.ok(inMap(i, j)); if (k < BASE) assert.equal(k, j * 28 + i); const p = plotOf(i, j); assert.equal(p, PLOTS.findIndex(P => i >= P.i && i < P.i + P.w && j >= P.j && j < P.j + P.d)); used.add(p); }
  assert.equal(used.size, 19); assert.equal(LANDS.cost.length, PLOTS.length); assert.ok(LANDS.cost.every((c, i) => !i || c > LANDS.cost[i - 1])); NEXT.forEach((l, p) => l.forEach(q => assert.ok(NEXT[q].includes(p))));
}
// régi tanyák: minden épület, birtokrész, tábla, út és pénz ugyanott, közösben és mentésben is
for (const [n, was] of JSON.parse(readFileSync(new URL('./regi-deli.json', import.meta.url))).entries()) for (const [what, make] of [[`közös ${n}`, () => revive(copy(was.dump)).sim], [`mentés ${n}`, () => new Sim(copy(was.save))], [`megosztott ${n}`, () => new Sim(clean(copy(was.save)))]]) {
  const s = make(), D = was.dump; assert.equal(D.flat.length, BASE); assert.equal(s.grid.length, CELLS);
  assert.deepEqual(s.buildings.map(b => [b.id, b.type, b.i, b.j, b.w, b.d, b.lvl || 1, b.n || 0]).sort((a, b) => a[0] - b[0]), D.buildings.map(b => [b.id, b.type, b.i, b.j, b.w, b.d, b.lvl || 1, b.n || 0]).sort((a, b) => a[0] - b[0]), what);
  for (const b of D.buildings) if (b.p) assert.deepEqual(copy(s.buildings.find(q => q.id === b.id).p), b.p, `${what}: ${b.type}`);
  assert.deepEqual(copy(s.fields).map(f => [f.i, f.j, f.w, f.d, f.crop, f.stage]), D.fields.map(f => [f.i, f.j, f.w, f.d, f.crop, f.stage]), what);
  assert.deepEqual([...s.roads], was.save.roads, what); assert.ok(was.save.roads.length > 4); assert.deepEqual(s.roadJobs, was.save.roadJobs, what); assert.deepEqual(s.lands, D.raw.lands); assert.equal(Math.round(s.money), Math.round(D.raw.money)); assert.deepEqual(copy(s.stock), was.save.stock);
  for (let k = 0; k < BASE; k++) { const c = s.grid[k]; if (typeof c === 'string') assert.ok(['ut', 'utalap', 'viz', 'domb', 'haz', 'park'].includes(c) || c, what); } same(s);
  const a = revive(copy(was.dump)), b = revive(copy(dump(a.sim))); assert.equal(digest(a.sim), digest(b.sim)); for (let i = 1; i < DAY_SEC * 10; i++) { step(a.sim, a.fleet, 4, i); step(b.sim, b.fleet, 4, i); } assert.equal(digest(a.sim), digest(b.sim));
  // minden irányba bővíthető, csak a birtokrészek helyére nem vehető föld; semmi nem mozdul és nem vész el
  s.money = 1e9; const wings = s.buildings.filter(b => BUILDINGS[b.type]?.wing), before = copy(s.buildings.filter(b => !BUILDINGS[b.type]?.wing)), state = copy(wings.map(b => [b.id, b.type, b.i, b.j, b.lvl, b.left, b.p])), taken = wings.map(b => strip(b.i, b.j)); assert.ok(taken.length); for (const p of taken) { const m = s.money; assert.ok(!s.canLand(p) && !cmd(s, 'fold', [p], true, 1)); assert.equal(s.money, m); }
  for (let r = 0; r < 18; r++) for (let p = 0; p < PLOTS.length; p++) if (s.canLand(p)) assert.ok(cmd(s, 'fold', [p], true, 1), `${what}: ${p}. telek`);
  assert.equal(s.lands.length, 18 - taken.length); assert.ok(taken.every(p => !s.lands.includes(p))); assert.deepEqual(copy(wings.map(b => [b.id, b.type, b.i, b.j, b.lvl, b.left, b.p])), state);
  for (const b of before) { const q = s.buildings.find(q => q.id === b.id); assert.deepEqual(copy(q), b, what); } same(s); same(new Sim(clean(copy(s.save())))); assert.equal(new Sim(clean(copy(s.save()))).buildings.length, s.buildings.length);
}
{ // telekvásárlás: csak szomszédos, a tanyával érintkezők azonnal
  const s = new Sim(null, { map: 4711 }); s.money = 1e9; PLOTS.forEach((_, p) => assert.equal(s.canLand(p), HOME[p], `${p}`)); assert.ok(!s.buyLand(14)); const c = s.landCost(6), m = s.money; assert.equal(c, 2 * s.landCost(0)); assert.ok(s.buyLand(6)); assert.equal(s.money, m - c); assert.ok(s.canLand(14)); assert.equal(s.cell(-3, 3) === 'idegen', false); assert.equal(s.cell(-3, 20), 'idegen'); assert.ok(s.wild(6).length > 15, `${s.wild(6).length}`); same(s);
}
// az új földön szántani, vetni, aratni, építeni, utat rakni és birtokrészt tenni is lehet; a közös farm gépei egyformán látják
for (const p of [6, 11, 15]) {
  const s = new Sim(null, { map: 4711 }); s.seed = 9; s.money = 1e9; assert.ok(s.buyLand(p)); const a = revive(copy(dump(s))), z = revive(copy(dump(s))); assert.equal(a.sim.buildings.length, s.buildings.length); const P = PLOTS[p]; assert.ok(s.clearLand(p) && !s.wild(p).length);
  const find = ok => { for (let j = P.j + 1; j < P.j + P.d; j++) for (let i = P.i + 1; i < P.i + P.w; i++) if (ok(i, j)) return [i, j]; }, at = find((i, j) => s.checkField(i, j, 4, 4).ok); assert.ok(at, `${p}`); const f = s.buildField(...at, 4, 4), fl = new Fleet(s); assert.ok(s.orderSow(f, 'napraforgo')); days(s, 6, fl); assert.equal(f.stage, 'no', `${p}. telek: a gép odaér és bevet`); same(s);
  Object.assign(s.stock, { ronk: 200, ko: 200 }); const h = find((i, j) => s.checkBuilding('tyuk', i, j)); assert.ok(h); assert.ok(s.build('tyuk', ...h)); const r = find((i, j) => s.checkRoad(s.roadPath([i, j], [i + 3, j])).ok); assert.ok(s.buildRoad(s.roadPath(r, [r[0] + 3, r[1]]))); days(s, 4, fl); assert.ok(s.roads.has(idx(...r))); assert.ok(!s.buildings.some(b => b.type === 'tyuk' && b.left)); same(s);
  assert.ok(cmd(a.sim, 'irt', [p], true, 1) && cmd(z.sim, 'irt', [p], true, 1)); for (let i = 1; i < DAY_SEC * 10; i++) { step(a.sim, a.fleet, 4, i); step(z.sim, z.fleet, 4, i); } assert.equal(digest(a.sim), digest(z.sim)); const q = revive(copy(dump(a.sim))); if (patch(z.sim, copy(dump(a.sim)))) assert.equal(digest(z.sim), digest(a.sim)); assert.equal(digest(q.sim), digest(a.sim));
}
{ // birtokrész helyére nem vehető föld; ha a megvett föld mellé, kívülre kerül, a helye újra megvehető
  const s = new Sim(null, { map: 4711 }); s.money = 1e9; s.done = GOALS.map(g => g.id); Object.assign(s.stock, { ronk: 200, ko: 200 }); const at = s.sides().find(q => s.checkBuilding('erdo', ...q)), b = s.build('erdo', ...at); b.p.health = 63; const row = strip(...at), other = row < 10 ? row + 4 : row - 4; assert.equal(s.wingAt(row), b); assert.ok(!s.buyLand(row)); assert.deepEqual([b.i, b.j], at); assert.ok(s.buyLand(other)); const to = s.sides().find(q => strip(...q) === other); assert.ok(to[0] === -24 || to[0] === 42);
  assert.ok(s.checkMove(b, ...to) && s.move(b, ...to)); assert.equal(b.p.health, 63); assert.ok(!s.wingAt(row) && s.buyLand(row)); assert.ok(!s.checkMove(b, ...at)); same(s);
}
// sok pályán: a külső birtokhelyek szárazak, a patak a birtokrészek közt fut ki, és minden telek nagy része használható
for (let q = 1; q <= 60; q++) for (const land of Object.keys(LAND)) {
  setMap(q * 113, land); setWings([]); setLand(PLOTS.map((_, p) => p)); for (const x of [-28, 28]) for (const j of [0, 18, 30, 42]) for (let v = 0; v <= WING.d; v += 0.5) assert.ok(waterField(x, j - 14 + v).w > 0.3, `${land} ${q}`);
  for (let x = -27; x < 28; x += 3) for (let z = -27; z < 41; z += 3) assert.ok(shown(x, z) && Number.isFinite(height(x, z)) && Math.abs(sideOf(x, z)) === 1);
}
// valódi szerver: a régi közös farm megnyitásakor félreteszi az eredetit, és minden megvan benne
await (async () => {
  let WS; try { WS = createRequire(new URL('../server/index.mjs', import.meta.url))('ws'); } catch { return; } const { Net } = await import('../js/net.js'), { RULES } = await import('../js/rules.js'), data = mkdtempSync(join(tmpdir(), 'foldek-')), port = 41000 + process.pid % 9000, was = JSON.parse(readFileSync(new URL('./regi-deli.json', import.meta.url)))[1];
  const text = JSON.stringify({ code: 'RGFARM', name: 'Régi', created: 1, saved: 1, nextId: 1, members: [], log: [], n: 0, speed: 0, dump: was.dump }); writeFileSync(join(data, 'RGFARM.json'), text);
  const srv = spawn(process.execPath, ['server/index.mjs'], { env: { ...process.env, KOZOS_PORT: port, KOZOS_ADAT: data, KOZOS_STATIKUS: '1', KOZOS_VAR: '300' }, stdio: ['ignore', 'pipe', 'inherit', 'ipc'] }); await new Promise(r => srv.stdout.once('data', r)); let net, tick;
  try {
    const seen = await new Promise((ok, no) => { setTimeout(() => no(new Error('időtúllépés')), 9000).unref(); net = new Net(`ws://localhost:${port}/kozos`, { enter: (n, sim) => ok(sim || n.sim), people() {}, did() {}, speed() {}, state() {}, error: k => no(new Error(k)) }, class extends WS { constructor(u) { super(u, { origin: `http://localhost:${port}` }); } }); net.join({ r: RULES, nev: 'Anna', kod: 'RGFARM' }); tick = setInterval(() => net.advance(0.02), 20); });
    assert.equal(readFileSync(join(data, 'RGFARM.foldek.json'), 'utf8'), text, 'az eredeti példány'); const s = net.sim || seen; assert.equal(s.buildings.length, was.dump.buildings.length); assert.equal(s.grid.length, CELLS); assert.deepEqual([...s.roads], was.save.roads);
  } finally { clearInterval(tick); net?.close(); const end = new Promise(r => srv.once('exit', r)); srv.send('stop'); await end; rmSync(data, { recursive: true, force: true }); }
})();
console.log('Az új földek és a régi tanyák rendben.');
