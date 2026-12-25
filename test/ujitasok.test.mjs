// Munkások, ünnepek, új állatok, gyümölcsös, mindent arat, ajándékok, farmok közti csere és a régi mentések.
import { Sim } from '../js/sim.js';
import { Fleet } from '../js/fleet.js';
import { run as cmd } from '../js/commands.js';
import { dump, revive, digest, step } from '../js/sync.js';
import { BUILDINGS, FEST, WORK, WEEKLY, GOODS, DAY_SEC, SEASON_DAYS, RAINY } from '../js/data.js';

let bad = 0, nth = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  HIBA:', m); } };
const make = () => { const s = new Sim(null, { map: 0 }); s.seed = 4242 + ++nth; s.money = 2e6; Object.assign(s.stock, { ronk: 100, ko: 100 }); return s; }, house = (s, l) => { s.buildings.find(b => b.type === 'haz').lvl = l; };
const run = (s, days, fl = new Fleet(s)) => { for (let t = 0; t < days * DAY_SEC * 20; t++) { s.tick(0.05); fl.update(0.05); } }, put = (s, type) => { for (let i = 1; i < 27; i++) for (let j = 1; j < 27; j++) if (s.checkBuilding(type, i, j)) return s.putBuilding(type, i, j, true); throw new Error('nincs hely: ' + type); };
const ripen = s => { for (const f of s.fields) Object.assign(f, { crop: 'buza', stage: 'erett', growth: 1, job: null }), f.tiles.fill(1); }, at = (s, id) => { s.day = FEST[id].season * SEASON_DAYS + FEST[id].from - 2; s.fest = null; s.newDay(); };
const same = (s, m) => { ok(JSON.stringify(new Sim(s.save()).save()) === JSON.stringify(s.save()), 'mentés-betöltés eltér: ' + m); ok(digest(revive(dump(s)).sim) === digest(s), 'pillanatkép eltér: ' + m); };

{ // munkások: a ház szabja meg a számukat, bért kapnak, üres kasszára nem dolgoznak
  const s = make(); ok(cmd(s, 'felfogad', ['etet']), 'nem vehető fel'); ok(!cmd(s, 'felfogad', ['arat']), 'első szintű házba csak egy fér'); ok(!cmd(s, 'felfogad', ['toString']) && !cmd(s, 'munka', [s.hands[0].id, '__proto__']), 'ismeretlen munka'); house(s, 5); for (const j of ['locsol', 'arat']) ok(cmd(s, 'felfogad', [j]), j);
  const y = put(s, 'kecske'), m = s.money; y.mood = 40; s.payHands(); ok(y.fed && y.mood > 40, 'az etető nem etetett'); ok(m - s.money >= Object.values(WORK.jobs).reduce((n, j) => n + j.wage, 0), 'bér'); same(s, 'munkások');
  y.fed = false; s.money = -5; const debt = s.money; s.payHands(); ok(!y.fed && s.money === debt, 'üres kasszára dolgoztak'); s.money = 1e6;
  const f = s.fields[0]; Object.assign(f, { crop: 'buza', stage: 'no', growth: 0.2, moist: 20, irrig: false }); s.weather = 'napos'; s.labor(0.5); ok(f.moist > 20, 'a locsoló nem locsolt');
  ok(cmd(s, 'kirug', [s.hands[0].id]) && s.hands.length === 2 && !cmd(s, 'kirug', [99999]), 'elküldés');
}
{ // arató: ha nincs kombájn, kaszával végez, és ugyanannyi kerül a magtárba, mint géppel
  const s = make(); for (const m of s.machines) if (m.type === 'kombajn') s.breakDown(m); s.hire('arat'); for (const f of s.fields.slice(1)) s.fields.pop(); ripen(s); const f = s.fields[0], want = s.expected(f), before = s.stock.buza || 0; run(s, f.w * f.d / WORK.jobs.arat.n + 1);
  ok(f.stage === 'tarlo' && !f.man && !s.hands[0].f, 'nem aratta le: ' + f.stage); ok(Math.abs((s.stock.buza || 0) - before - want) < want * 0.25, `termés: ${(s.stock.buza || 0) - before} / ${want}`); same(s, 'aratás');
}
{ const s = make(); ripen(s); const n = s.fields.length; ok(cmd(s, 'aratmind', []) === n && s.fields.every(f => f.job === 'harvest'), 'mindent arat'); ok(!cmd(s, 'aratmind', []), 'másodszor nincs mit'); }
{ // új állatok, gyümölcsös
  const s = make(); for (const k of ['kecske', 'diszno', 'lo', 'gyumolcsos']) put(s, k); s.day = 3; const fl = new Fleet(s); run(s, 3, fl); ok(s.stock.kecsketej > 0 && s.stock.gomba > 0, 'kecsketej, szarvasgomba'); ok(!s.stock.barack && !s.stock.alma, 'tavasszal nem terem gyümölcs'); s.day = SEASON_DAYS + 2; run(s, 2, fl); ok(s.stock.barack > 0 && !s.stock.alma, 'nyáron barack'); s.day = SEASON_DAYS * 2 + 2; run(s, 2, fl); ok(s.stock.alma > 0, 'ősszel alma');
  const h = s.buildings.find(b => b.type === 'lo'); s.weather = 'napos'; const sun = s.rideOf(h); s.weather = 'eso'; ok(Math.abs(s.rideOf(h) - sun * RAINY) <= 1, 'esőben kevesebb lovas'); same(s, 'állatok');
  const j = put(s, 'lekvaros'); s.stock.alma = 50; j.rec = 'lekvar'; run(s, 2, fl); ok(s.stock.lekvar > 0, 'lekvár');
}
{ // ünnepek: egyszer ad ajándékot; az ajándék lerakható, és bontáskor visszakerül
  const s = make(); at(s, 'husvet'); ok(s.fest?.id === 'husvet' && s.fest.eggs.length === FEST.husvet.eggs, 'húsvét'); same(s, 'húsvét'); const m = s.money; ok(!cmd(s, 'himestojas', [-1]) && !cmd(s, 'himestojas', ['x']), 'rossz tojás'); while (s.fest.eggs.length) ok(cmd(s, 'himestojas', [s.fest.eggs[0]]), 'tojás');
  ok(s.gifts.himes === 1 && s.stats.gifts === 1 && s.money === m + FEST.husvet.reward, 'egyszeri jutalom'); let b; for (let i = 1; i < 27 && !b; i++) for (let k = 1; k < 27 && !b; k++) if (s.checkBuilding('himes', i, k)) b = s.build('himes', i, k); ok(b && s.gifts.himes === 0 && !s.build('himes', 1, 1), 'lerakás'); const cash = s.money; s.removeBuilding(b); ok(s.gifts.himes === 1 && s.money === cash, 'bontás'); ok(!s.build('kupa', 2, 2), 'nem nyert ajándék');
  at(s, 'karacsony'); ok(s.festive('sajt') === FEST.karacsony.price && s.festive('buza') === 1, 'vásári ár'); s.stock.sajt = 60; s.sell('sajt', 60); ok(s.fest.n > 0, 'vásári eladás számít'); for (let i = 0; i < FEST.karacsony.days; i++) s.newDay(); ok(!s.fest && s.festive('sajt') === 1, 'véget ér');
}
{ // farmok közti csere: a többi játékos nem hívhatja, az áru nem vész el és nem lesz több
  const s = make(); s.stock.buza = 30; ok(s.toMarket('buza', 20) && s.stock.buza === 10 && !s.toMarket('buza', 20), 'felajánlás'); const m = s.money; ok(s.fromMarket('sajt', 5, 9000) && s.stock.sajt === 5 && s.money === m - 9000, 'vétel'); s.money = 100; ok(!s.fromMarket('sajt', 5, 9000), 'pénz nélkül'); ok(!s.fromMarket('gyapju', 1e5, 0), 'hely nélkül'); ok(s.prize(1) && s.gifts.kupa === 1 && !s.prize(9) && WEEKLY.length === 3, 'díj');
}
{ // a hiányzó mezőkkel mentett régi farm is betölthető
  const s = make(), o = s.save(); o.v = 3; for (const k of ['hands', 'fest', 'gifts']) delete o[k]; delete o.stats.gifts; const q = new Sim(o); ok(q.hands.length === 0 && q.fest === null && q.stats.gifts === 0 && Object.keys(GOODS).every(k => q.prices[k]), 'régi mentés'); run(q, 2); ok(Number.isFinite(q.money), 'pénz'); same(q, 'régi');
}
{ // két gép ugyanazt látja, munkásokkal és ünneppel is
  const s = make(); house(s, 4); for (const j of ['etet', 'locsol', 'arat']) s.hire(j); for (const k of ['kecske', 'lo', 'gyumolcsos']) put(s, k); s.day = 2; ripen(s); const a = revive(dump(s)), b = revive(dump(s)); for (let n = 1; n < DAY_SEC * 20 * 6 / 4; n++) { step(a.sim, a.fleet, 4, n); step(b.sim, b.fleet, 4, n); } ok(digest(a.sim) === digest(b.sim), 'eltér'); const c = revive(dump(a.sim)); for (let n = 1; n < 800; n++) { step(a.sim, a.fleet, 4, n); step(c.sim, c.fleet, 4, n); } ok(digest(a.sim) === digest(c.sim), 'pillanatkép után eltér');
}
console.log(bad ? `${bad} hiba` : 'Munkások, ünnepek, új állatok rendben.'); process.exit(bad ? 1 : 0);
