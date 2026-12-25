// Fej nélküli próba: egy egyszerű „robotgazda" több évig játszik, közben ellenőrizzük az állapotot.
import { Sim } from '../js/sim.js';
import { Fleet } from '../js/fleet.js';
import { N, idx, height, BRIDGE, waterField, baseGrid } from '../js/map.js';
import { DAY_SEC, SEASON_DAYS } from '../js/data.js';

let bad = 0;
const ok = (c, m) => { if (!c) { bad++; console.log('  HIBA:', m); } };

const g = baseGrid();
console.log('Térkép (~ víz, ^ domb, = út, . szabad):');
for (let j = 0; j < N; j++) console.log(g.slice(j * N, j * N + N).map(c => ({ viz: '~', domb: '^', ut: '=' })[c] || '.').join(''));
console.log('híd', BRIDGE, 'ÉNy magasság', height(-13, -13).toFixed(2), 'hídfők', [1, -1].map(s => waterField(BRIDGE.x - Math.sin(BRIDGE.a) * 1.25 * s, BRIDGE.z + Math.cos(BRIDGE.a) * 1.25 * s).w.toFixed(2)));

function play(years, strategy) {
  const s = new Sim(null, { map: 0 }), fl = new Fleet(s), log = [];
  let goals = [];
  s.on('goal', x => goals.push(`${x.id}@${s.day}`));
  s.on('day', () => { strategy(s); s.checkGoal(); if (s.day % SEASON_DAYS === 0) log.push(Math.round(s.money / 1000)); });
  const dt = 1 / 20;
  for (let t = 0; t < years * 48 * DAY_SEC / dt && !s.over; t++) {
    s.tick(dt); fl.update(dt);
    if (t % 200 === 0) {
      ok(Number.isFinite(s.money), 'pénz nem szám');
      ok(s.used <= s.capacity + 1, 'túltöltött raktár');
      for (const m of s.machines) ok(Number.isFinite(m.x) && Math.abs(m.x) < 14.5 && m.z > -14.5 && m.z < 41.5, `gép kint ${m.x},${m.z}`);
      for (const f of s.fields) ok(f.moist >= 0 && f.moist <= 100 && f.growth <= 1, 'tábla tartomány');
    }
  }
  const s2 = new Sim(s.save());
  ok(JSON.stringify(s2.save()) === JSON.stringify(s.save()), 'mentés-betöltés eltér');
  return { log, goals, s };
}

const lazy = () => {};
const simple = crop => s => {
  for (const m of s.machines) if (m.broken && !m.fix) s.repair(m);
  for (const f of s.fields) {
    if (f.stage === 'erett') s.orderHarvest(f);
    if (['ures', 'tarlo'].includes(f.stage) && !f.job) {
      const k = s.canSow(f, crop) ? crop : s.season === 2 ? 'buza' : s.season === 3 ? null : 'krumpli';
      if (k && s.money > s.sowCost(f, k)) s.orderSow(f, k);
    }
  }
  for (const o of [...s.orders]) s.fulfil(o.id);
  for (const k in s.stock) if (s.stock[k] > (k === 'kukorica' ? 60 : 10)) s.sell(k, k === 'kukorica' ? s.stock[k] - 40 : s.stock[k]);
};
const grower = s => {
  simple('napraforgo')(s);
  if (s.loan && s.money > 160000) s.repay();
  if (s.money > 90000 && s.fields.length < 6) {
    outer: for (let j = 17; j < 26; j++) for (let i = 1; i < 23; i++) if (s.checkField(i, j, 5, 4).ok) { s.buildField(i, j, 5, 4); break outer; }
  } else if (s.money > 170000 && !s.has('tehen')) {
    outer2: for (let j = 4; j < 11; j++) for (let i = 10; i < 23; i++) if (s.checkBuilding('tehen', i, j)) { s.build('tehen', i, j); break outer2; }
  }
};
for (const [name, st, y] of [['semmittevő', lazy, 3], ['búzás', simple('buza'), 3], ['paprikás öntözés nélkül', simple('paprika'), 3], ['napraforgós', simple('napraforgo'), 3], ['bővítő', grower, 4]]) {
  const r = play(y, st);
  console.log(`${name.padEnd(26)} évszakonként (eFt): ${r.log.join(' ')}  adósság ${r.s.loan}  ${r.s.over ? 'CSŐD' : ''}\n   célok: ${r.goals.join(', ')}`);
}
console.log(bad ? `${bad} hiba` : 'Minden ellenőrzés rendben.');
process.exit(bad ? 1 : 0);
