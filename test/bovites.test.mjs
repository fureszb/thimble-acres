// Tanyafejlesztés: áthelyezés, déli földek, fa és kő, épületszintek, állatok, és hogy a régi közös farmból semmi ne vesszen el.
import { readFileSync } from 'node:fs';
import { Sim } from '../js/sim.js';
import { Fleet } from '../js/fleet.js';
import { dump, revive, patch, digest } from '../js/sync.js';
import { run as cmd, COMMANDS } from '../js/commands.js';
import { DAY_SEC, BUILDINGS, NATURE, PARTS, LANDS, LEVEL, GOALS } from '../js/data.js';
import { PLOTS } from '../js/map.js';

let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  HIBA:', m); } }, J = JSON.stringify;
const run = (s, days, fl = new Fleet(s)) => { for (let t = 0; t < days * DAY_SEC * 10; t++) { s.tick(0.1); fl.update(0.1); } return s; };
const rich = (map = 0) => { const s = new Sim(null, { map }); s.seed = 4242; s.money = 3e6; Object.assign(s.stock, { ronk: 100, ko: 100, kukorica: 60 }); return s; };
const same = s => ok(J(new Sim(s.save()).save()) === J(s.save()), 'mentés-betöltés eltér'), sync = s => { const r = revive(JSON.parse(J(dump(s)))).sim; ok(digest(r) === digest(s) && J(dump(r)) === J(dump(s)), 'közös farm felélesztése eltér'); };
const spot = (s, o) => { for (let j = 0; j < 28; j++) for (let i = 0; i < 28; i++) if (s.checkMove(o, i, j) && (Math.abs(i - o.i) >= o.w || Math.abs(j - o.j) >= o.d)) return [i, j]; };

{ // áthelyezés
  const s = rich(), b = s.buildings.find(q => q.type === 'tyuk'), n = b.n, at = [b.i, b.j], to = spot(s, b), m = s.money; let seen = 0; s.on('moved', () => seen++); ok(to && cmd(s, 'athelyez', [b.id, ...to], true, 1), 'udvar áthelyezése'); ok(b.i === to[0] && b.j === to[1] && b.n === n && s.money === m && seen === 1, 'az állatok és a pénz megmarad');
  ok(s.cell(...at) !== b && s.cell(...to) === b && s.cell(b.i + 2, b.j + 2) === b, 'rács'); same(s); sync(s); ok(s.move(b, b.i, b.j + 1) || s.move(b, b.i + 1, b.j) || s.move(b, b.i, b.j - 1), 'önmagával átfedve is tolható'); same(s);
  const f = s.fields[0], old = J([f.crop, f.growth, f.tiles, f.soil]), g = spot(s, f); ok(s.move(f, ...g) && s.fieldAt(...g) === f && J([f.crop, f.growth, f.tiles, f.soil]) === old, 'tábla áthelyezése terméssel'); same(s); sync(s);
  const e = s.fields[1]; ok(s.orderSow(e, 'napraforgo') && !s.move(e, ...spot(s, e)), 'munka alatt nem mozdítható');
  const t = s.buildings.find(q => q.type === 'fa'), c = s.money; ok(s.move(t, ...spot(s, t)) && s.money === c - NATURE.fa.cost, 'fa átültetése'); const h = s.buildings.find(q => q.type === 'haz'); ok(!s.move(h, 2, 20), 'a ház marad'); ok(!s.checkMove(b, -1, 3) && !s.checkMove(b, 26, 3) && !s.checkMove(b, 3, 30), 'pályán kívül, idegen földön');
  const r = revive(JSON.parse(J(dump(s)))).sim; s.move(b, ...spot(s, b)); if (!patch(r, dump(s))) sync(s); else ok(digest(r) === digest(s), 'patch áthelyezés után');
  const x = rich(), y = x.build('szelkut', ...(() => { for (let j = 3; j < 12; j++) for (let i = 9; i < 23; i++) if (x.checkBuilding('szelkut', i, j)) return [i, j]; })()); run(x, 1); const l = y.left; ok(x.move(y, ...spot(x, y)) && y.left === l, 'építkezés közben is'); run(x, 3); ok(!y.left, 'elkészül az új helyén'); same(x);
}
for (const map of [0, 4711]) { // földek
  const s = rich(map), P = PLOTS[4]; ok(s.cell(P.i + 3, P.j + 3) === 'idegen' && !s.buyLand(4), 'csak szomszédos telek vehető'); const c = s.landCost(0), m = s.money; ok(c === LANDS.cost[0] && s.buyLand(0) && s.money === m - c && s.landCost(0) === LANDS.cost[1], 'vásárlás'); same(s); sync(s);
  const w = s.wild(0), wood = s.stock.ronk; ok(w.length > 8, `kevés fa: ${w.length}`); s.stock.ronk = s.stock.ko = 0; ok(s.clearLand(0) && !s.wild(0).length && s.stock.ronk > 0 && s.stock.ko > 0, 'irtás'); same(s);
  let at; for (let j = 28; j < 37 && !at; j++) for (let i = 0; i < 14 && !at; i++) if (s.checkField(i, j, 4, 4).ok) at = [i, j]; ok(at && s.buildField(...at, 4, 4), 'tábla az új földön'); const f = s.fieldAt(...at), fl = new Fleet(s); s.season === 0 && ok(s.orderSow(f, 'napraforgo'), 'vetés'); for (let k = 0; k < 12 && f.job; k++) { for (const q of s.machines) { q.broken = null; } run(s, 1, fl); } ok(f.stage === 'no', `a gép odaér és bevet: ${f.stage}`); same(s);
  for (const p of [1, 2, 3, 4, 5]) ok(s.buyLand(p), `${p}. telek`); ok(!s.buyLand(0) && s.lands.length === 6, 'mind megvan');
}
{ // fa, kő, szintek, építők, siettetés
  const s = rich(), t = s.buildings.find(q => q.type === 'fa'), w = s.stock.ronk; for (let i = 0; i < NATURE.fa.hits; i++) s.chop(t); ok(!s.buildings.includes(t) && s.stock.ronk > w && s.stats.hand.favag === 1, 'kézi favágás'); same(s);
  const h = s.buildings.find(q => q.type === 'haz'), y = s.buildings.find(q => q.type === 'tyuk'), room = s.room(y); ok(s.nextLevel(y).house && !s.raise(y), 'előbb a ház'); const m = s.money, q = s.nextLevel(h); ok(s.raise(h) && h.up === q.days && s.money === m - q.cost, 'szintlépés indul'); same(s); sync(s); run(s, q.days + 0.2); ok(h.lvl === 2 && !h.up && s.crew === LEVEL.crew[1], 'elkészült'); same(s);
  ok(s.raise(y), 'udvar szintje'); const c = s.hurryCost(y), n = s.money; ok(c > 0 && s.hurry(y) && s.money === n - c, 'siettetés'); run(s, 0.1); ok(y.lvl === 2 && s.room(y) === room + LEVEL.room, 'több hely'); s.stock.ronk = 0; ok(!s.raise(s.buildings.find(q => q.type === 'gepszin')), 'anyag nélkül nem megy');
}
{ // a munka közben leállítható, és ott folytatódik, ahol abbamaradt
  for (const kind of ['sow', 'harvest']) {
    const s = rich(), fl = new Fleet(s), f = s.fields[kind === 'sow' ? 1 : 0], live = () => { for (const m of s.machines) m.broken = null; f.moist = 60; }, left = () => [...Array(f.w * f.d).keys()].filter(t => s.todo(f, t)).length; if (kind === 'sow') s.orderSow(f, 'napraforgo'); else { f.stage = 'erett'; f.growth = 1; s.orderHarvest(f); }
    const n = f.w * f.d; for (let t = 0; t < 4000 && left() > n - 4; t++) { live(); s.tick(0.05); fl.update(0.05); } const at = left(); ok(at > 0 && at < n && s.hold(f, true) && !f.busy, `${kind}: leállítás`); ok(!s.hold(f, true), 'kétszer nem'); same(s); sync(s);
    for (let t = 0; t < 1200; t++) { live(); s.tick(0.05); fl.update(0.05); } ok(left() === at && f.job === kind && s.machines.every(m => m.state === 'all'), `${kind}: áll, a gép hazament`); ok(s.hold(f, false), 'folytatás'); for (let t = 0; t < 6000 && f.job; t++) { live(); s.tick(0.05); fl.update(0.05); } ok(!f.job && !('hold' in f), `${kind}: befejezte`); same(s);
  }
}
{ // a kőfejtő az első fejezettől, kő nélkül, csak fából felépül, és követ ad
  const s = rich(); s.stock.ko = 0; s.stock.ronk = 100; ok(!BUILDINGS.banya.ch && !s.matOf(BUILDINGS.banya).ko, 'csak fa kell hozzá'); let at = null; for (let j = 0; j < 27 && !at; j++) for (let i = 0; i < 27 && !at; i++) if (s.checkBuilding('banya', i, j)) at = [i, j];
  ok(at && s.build('banya', ...at), 'kőfejtő építése'); run(s, 6); ok(s.stock.ko > 0, 'ad követ');
}
{ // állatok
  const s = rich(), b = s.buildings.find(q => q.type === 'tyuk'); b.mood = 60; const e = b.mood; ok(s.feedHerd(b) && b.mood > e && !s.feedHerd(b), 'naponta egyszer etethető'); same(s); const n = b.n, m = s.money; if (n < s.room(b)) ok(s.buyAnimal(b) && b.n === n + 1 && s.money < m, 'vásárlás'); ok(s.sellAnimal(b), 'eladás'); while (b.n > 2) if (!s.sellAnimal(b)) break; ok(b.n >= 1 && !s.sellAnimal(b), 'pár nélkül nem marad'); const z = b.n; s.lvl = 1; for (let d = 0; d < 20; d++) { b.mood = 100; s.stock.kukorica = 60; run(s, 1); } ok(b.n > z && s.stats.born > 0, `szaporodás: ${z} → ${b.n}`); same(s);
}
{ // régi közös farm és régi egyéni mentés: minden megmarad
  const { dump: D, save } = JSON.parse(readFileSync(new URL('./regi-kozos.json', import.meta.url)));
  for (const [name, s] of [['közös', revive(structuredClone(D)).sim], ['mentés', new Sim(structuredClone(save))]]) {
    const o = { ...save, buildings: D.buildings, fields: D.fields, machines: D.machines }, T = f => J([f.id, f.i, f.j, f.w, f.d, f.crop, f.stage, f.growth, [...Object.values(f.tiles)].map(Number)]), has = (a, b) => b.every(q => a.some(p => p.id === q.id && p.type === q.type && p.i === q.i && p.j === q.j));
    ok(s.money === o.money && s.day === o.day && s.name === o.name && s.loan === o.loan, `${name}: pénz, nap, név`); ok(has(s.buildings, o.buildings.filter(b => !NATURE[b.type])), `${name}: épületek`); ok(s.fields.length === o.fields.length && o.fields.every((f, i) => T(f) === T(s.fields[i])), `${name}: táblák`);
    for (const k in o.stock) ok(s.stock[k] >= o.stock[k], `${name}: készlet ${k}: ${o.stock[k]} → ${s.stock[k]}`); ok(o.machines.every((m, i) => s.machines[i].type === m.type && s.machines[i].lvl === m.lvl && Object.keys(PARTS).every(k => s.machines[i].parts[k] >= m.lvl)), `${name}: gépek szintje`); ok(o.done.every(g => s.done.includes(g)) && Object.keys(o.pieces).every(k => s.pieces(k).length === 1) && s.stats.harvests === o.stats.harvests, `${name}: célok, szigetek, statisztika`);
    const before = new Set(o.done), ch = GOALS.filter(g => !g.uj || g.uj < 2).find(g => !before.has(g.id))?.ch ?? 8; ok(s.chapter >= ch, `${name}: fejezet ${s.chapter}, volt ${ch}`); same(s); sync(s); const d = s.day; run(s, 6); ok(s.day === d + 6 && Number.isFinite(s.money) && s.wild(0).length > 5, `${name}: tovább játszható`); same(s); sync(s);
  }
}
console.log(bad ? `${bad} hiba` : 'Tanyafejlesztés és átmentés rendben.'); process.exit(bad ? 1 : 0);
