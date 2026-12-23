// A gazdaság szabályai egyenként: utak, építkezés, lerobbanás, talaj, piac, biztosítás, nehézség, régi mentések.
import { readFileSync } from 'node:fs';
import { Sim } from '../js/sim.js';
import { Fleet } from '../js/fleet.js';
import { CROPS, BUILDINGS, BREAK, SOIL, DIFF } from '../js/data.js';

let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  HIBA:', m); } };
const run = (s, days, fl = new Fleet(s), each) => { for (let t = 0; t < days * 8 * 20 && !s.over; t++) { s.tick(0.05); fl.update(0.05); each?.(); } return s; };
const rich = opt => { const s = new Sim(null, opt); s.money = 2e6; return s; };
const same = s => ok(JSON.stringify(new Sim(s.save()).save()) === JSON.stringify(s.save()), 'mentés-betöltés eltér');

{ // utak: nyomvonal, ár, építési idő, bontás, és hogy a gép az úton gyorsabb
  const s = rich(), p = s.roadPath([13, 21], [13, 25]), m = s.money;
  ok(s.buildRoad(p), 'út nem épült'); ok(m - s.money >= 5 * 600, 'út ára');
  ok(s.roadJobs.length === 5 && !s.roads.has(25 * 28 + 13), 'az út nem lehet azonnal kész'); same(s);
  run(s, 1); ok(s.roadJobs.length === 0 && s.cell(13, 25) === 'ut', 'út nem készült el'); same(s);
  ok(s.removeRoad(13, 25) && s.cell(13, 25) === null, 'út bontása');
  ok(!s.checkRoad(s.roadPath([11, 11], [12, 11])).ok, 'házon át nem mehet út');
  const g = s.machines[0]; g.state = 'uton'; s.weather = 'napos';
  ok(s.pace(Object.assign(g, { x: 5.5, z: 1.5 })) === 1, 'úton teljes tempó');
  const off = s.pace(Object.assign(g, { x: 5.5, z: -3.5 })); ok(off < 0.3, 'füvön nagyon lassú');
  s.weather = 'eso'; ok(s.pace(g) < off, 'sárban még lassabb');
}
{ // építkezés: addig nem termel, utána igen
  const s = rich(); let at; for (let j = 4; j < 11 && !at; j++) for (let i = 10; i < 22 && !at; i++) if (s.checkBuilding('juh', i, j)) at = [i, j];
  const b = s.build('juh', ...at); ok(b.left === BUILDINGS.juh.days && !s.has('juh'), 'azonnal kész');
  run(s, 1.5); ok(!s.stock.gyapju, 'épülő hodály termel'); same(s);
  run(s, 3); ok(s.has('juh') && s.stock.gyapju > 0, 'kész hodály nem termel');
}
{ // lerobbanás: áll, amíg meg nem javítják; 2 nap vagy sürgősen 1
  for (const fast of [false, true]) {
    const s = rich(), m = s.machines[0], fl = new Fleet(s); s.breakDown(m); s.orderSow(s.fields[1], 'napraforgo');
    run(s, 2, fl); ok(m.state === 'all', 'törött gép elindult'); same(s);
    ok(s.repairCost(m, fast) > 0 && s.repair(m, fast), 'javítás'); run(s, (fast ? 1 : BREAK.days) - 0.2, fl); ok(m.broken, 'túl hamar kész'); run(s, 0.5, fl); ok(!m.broken && !m.fix, 'nem javult meg');
  }
  const s = rich(), m = s.machines[0]; let n = 0; s.day = 40; s.on('broken', q => { n++; q.broken = null; }); m.state = 'munka';
  const count = wear => { n = 0; for (let i = 0; i < 20000; i++) { m.wear = wear; s.drove(m, 1); } return n; }, good = count(0), worn = count(80);
  ok(good > 0 && worn > good * 2.5, `kopottan többször romlik el (${good} → ${worn})`); m.state = 'all'; ok(s.service(m), 'szerviz');
}
{ // talaj és vetésváltás
  const s = rich(), f = s.fields[1], fl = new Fleet(s); f.moist = 60; ok(s.orderSow(f, 'krumpli'), 'vetés');
  run(s, 22, fl, () => { f.moist = 60; f.health = 100; if (f.stage === 'erett') s.orderHarvest(f); });
  ok(f.last === 'gumo' && f.stage === 'tarlo', `aratás után: ${f.stage}`); ok(f.soil < SOIL.start, 'a talaj nem fogyott');
  ok(s.rotation(f, 'krumpli') === SOIL.repeat[0] && s.rotation(f, 'buza') === 1, 'vetésváltás');
  const a = f.soil; ok(s.spreadDung(f) && f.soil > a + 15, 'trágyázás'); same(s); ok(CROPS.lucerna.drain < 0, 'a lucerna javít');
}
{ // félérett aratás
  const s = rich(), f = s.fields[0]; f.growth = 0.8; ok(s.canEarly(f) && s.orderHarvest(f, true), 'félérett aratás'); ok(f.early > 0.6 && f.early < 0.7, 'félérve kevesebb');
  const s2 = rich(); ok(!s2.orderHarvest(s2.fields[0]), 'engedély nélkül ne arasson zöldet');
}
{ // piac: telítődik, majd magához tér; a darabolva eladás nem ér többet
  const s = rich(); s.prices.buza = { f: 1, s: 0, hist: [420] }; const p = s.price('buza'), all = s.quote('buza', 200).total; s.stock.buza = 200;
  let sum = 0; for (let i = 0; i < 20; i++) sum += s.sell('buza', 10); ok(Math.abs(sum - all) < 40, `darabolva ${sum}, egyben ${all}`);
  ok(s.price('buza') < p * 0.8, 'nem telítődött'); run(s, 25); ok(s.glut('buza') > 0.95, 'nem tért magához'); same(s);
}
{ // biztosítás: kár esetén fizet
  const s = rich(), f = s.fields[0]; s.insured = true; f.stage = 'erett'; f.growth = 1; s.forecast[0] = 'vihar'; run(s, 1.05);
  ok(s.ledger['Biztosítás'] > 0, `biztosítás egyenlege ${s.ledger['Biztosítás']}`); same(s);
}
{ // nehézségi szintek
  for (const d in DIFF) { const s = new Sim(null, { diff: d }); ok(s.money === DIFF[d].money && s.diff === d, `nehézség ${d}`); same(s); }
  ok(new Sim(null, { diff: 'nehez' }).dailyCost() > new Sim(null, { diff: 'konnyu' }).dailyCost(), 'nehezebb nem drágább'); ok(new Sim(null, { diff: 'x' }).diff === 'kozepes', 'ismeretlen nehézség');
}
{ // az első változattal készült mentés betöltődik és tovább játszható
  const o = JSON.parse(readFileSync(new URL('./regi-mentes.json', import.meta.url))), s = new Sim(o);
  ok(s.fields.length === o.fields.length && s.machines.length === o.machines.length && s.money === o.money, 'régi mentés tartalma');
  ok(s.roads.size > 0 && s.fields.every(f => f.soil === SOIL.start), 'régi mentés kiegészítése'); same(s);
  run(s, 30, undefined, () => ok(Number.isFinite(s.money), 'régi mentés pénze')); same(s);
}
console.log(bad ? `${bad} hiba` : 'A gazdaság szabályai rendben.'); process.exit(bad ? 1 : 0);
