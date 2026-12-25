// A közös farm magja: két gép ugyanazokkal a parancsokkal pontosan ugyanoda jut, menet közben felélesztve is
import assert from 'node:assert/strict';
import { Sim } from '../js/sim.js';
import { Fleet } from '../js/fleet.js';
import { run, COMMANDS, HOST } from '../js/commands.js';
import { dump, revive, patch, step, digest } from '../js/sync.js';
import { CROPS, GOODS, BUILDINGS, MACHINES, PIECES, FOLK, PARTS, MATERIAL } from '../js/data.js';

let seed = 12345; const rnd = n => (seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9 | 0, (seed >>> 0) % n), pick = l => l[rnd(l.length)], id = l => l.length ? pick(l).id : 1;
const JUNK = [null, undefined, NaN, -1, 1e99, '__proto__', 'constructor', {}, [], 'x'.repeat(50), 3.5, true];
function command(s) {
  const f = id(s.fields), b = id(s.buildings), m = id(s.machines), i = rnd(28), j = rnd(55);
  const A = { tabla: [i, j, 2 + rnd(6), 2 + rnd(6)], vet: [f, pick(Object.keys(CROPS))], arat: [f, rnd(2)], auto: [f, rnd(2)], pumpa: [f, rnd(2)], ontoz: [f], tragya: [f], locsol: [f], szunt: [f], epit: [pick(Object.keys(BUILDINGS)), i, j], bont: [b], fa: [b], ut: [i, j, rnd(28), rnd(28)], utbont: [i, j], recept: [b, pick(Object.keys(GOODS))], uzem: [b, rnd(2)], gepvesz: [pick(Object.keys(MACHINES))], javit: [m, rnd(2)], szerviz: [m], fejleszt: [m, pick(Object.keys(PARTS))], vag: [b], szint: [b], siet: [b], etet: [b], allatvesz: [b], allatelad: [b], athelyez: [rnd(3) ? b : f, i, j], fold: [rnd(6)], allj: [f, rnd(2)], irt: [rnd(6)], vesz: [pick(MATERIAL), 1 + rnd(40)], elad: [pick(Object.keys(GOODS)), 1 + rnd(40)], teljesit: [id(s.orders)], biztos: [rnd(2)], darabvesz: [pick(Object.keys(PIECES))], borkap: [rnd(2)], erdomod: [rnd(3)], segit: [pick(Object.keys(FOLK))], nevezes: [[pick(Object.keys(GOODS))]], simogat: [null], tojas: [b], vezet: [m], kormany: [rnd(21) / 10 - 1, rnd(21) / 10 - 1], nev: ['Próba'] };
  let name = pick(Object.keys(COMMANDS)); if (['szunt', 'bont', 'utbont', 'uzem'].includes(name) && rnd(60)) name = pick(['vet', 'arat', 'tabla', 'auto', 'javit']); return [name, rnd(12) ? A[name] || [] : [pick(JUNK), pick(JUNK), pick(JUNK), pick(JUNK)]];
}
// egy értelmesen gazdálkodó játékos is van köztük, hogy a gépek végig dolgozzanak
function farmer(s) {
  const out = Object.keys(s.stock).filter(k => s.stock[k] >= 1).map(k => ['elad', [k, s.stock[k]]]);
  for (const f of s.fields) if (f.hold) out.push(['allj', [f.id, false]]); else if (!f.job) { const k = Object.keys(CROPS).filter(k => s.canSow(f, k)); if (f.stage === 'erett') out.push(['arat', [f.id]]); else if (['ures', 'tarlo'].includes(f.stage) && k.length) out.push(['vet', [f.id, pick(k)]]); }
  for (const m of s.machines) if (m.broken && !m.fix) out.push(['javit', [m.id, true]]); return out;
}
for (const map of [4711, 90210, 33]) {
  const s = new Sim(null, { map, diff: 'konnyu' }), A = { sim: s, fleet: new Fleet(s) }; s.money = 3e6; s.day = 0; let B = revive(dump(s)), joins = 0, drove = 0;
  for (let n = 1; n <= 20000; n++) {      // 1000 másodperc játékidő négyszeres tempónál is
    if (n % 7 === 0) { const who = 1 + rnd(3), a = ['kormany', [rnd(21) / 10 - 1, rnd(5) ? 1 : -1], false, who]; run(A.sim, ...a); run(B.sim, ...a); drove += A.sim.machines.some(m => m.by && m.v); }
    if (rnd(25) === 0) { const who = 1 + rnd(3), c = [...command(A.sim), true, who]; const x = run(A.sim, ...c), y = run(B.sim, ...c); assert.equal(!!x, !!y, c[0]); }
    if (n % 80 === 0) for (const c of farmer(A.sim)) assert.equal(!!run(A.sim, ...c), !!run(B.sim, ...c), c[0]);
    step(A.sim, A.fleet, 4, n); step(B.sim, B.fleet, 4, n);
    if (n % 500 === 0) assert.equal(digest(A.sim), digest(B.sim), `szétcsúszott: térkép ${map}, ${n}. képkocka`);
    if (n % 3300 === 0) { B = revive(JSON.parse(JSON.stringify(dump(A.sim)))); joins++; }      // valaki menet közben csatlakozik
    if (n % 2500 === 0 && A.sim.money < 1e5) { A.sim.money += 2e6; B.sim.money += 2e6; }
  }
  assert.deepEqual(dump(A.sim), dump(B.sim)); assert.ok(joins >= 6); assert.ok(drove > 100, 'alig vezettek'); assert.ok(A.sim.stats.harvests > 8, 'alig volt aratás');
  // helyben javítás: az eltérő gép visszatér a közös állapotra
  B.sim.money -= 5; B.sim.fields[0] && (B.sim.fields[0].moist = 1); assert.ok(patch(B.sim, dump(A.sim))); assert.deepEqual(dump(A.sim), dump(B.sim));
  for (let n = 1; n < 2000; n++) { step(A.sim, A.fleet, 1, n); step(B.sim, B.fleet, 1, n); } assert.equal(digest(A.sim), digest(B.sim)); console.log(`térkép ${map}: ${A.sim.day}. nap, ${A.sim.fields.length} tábla, ${A.sim.buildings.length} épület, ${A.sim.stats.harvests} aratás, azonos`);
}
const s = new Sim(null, { map: 7 }); for (const name of HOST) assert.equal(run(s, name, [s.fields[0].id], false), null, name + ' csak a gazdáé'); assert.equal(run(s, 'toString', []), null); assert.equal(run(s, 'vet', 'x'), null);
console.log('A közös farm magja rendben.');
