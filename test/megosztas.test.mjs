// Térképek, napi kihívás, megosztás: ugyanaz a kód ugyanazt a tanyát adja, a linkben érkező adat pedig nem tehet kárt.
import { readFileSync } from 'node:fs';
import { Sim } from '../js/sim.js';
import { Fleet } from '../js/fleet.js';
import { GOALS, BUILDINGS, DAY_SEC, LANDS, NATURE } from '../js/data.js';
import { setMap, map, lands, height, waterField, bridgeEnds, BRIDGE, POND, HALF } from '../js/map.js';
import { clean, cleanName, pack, unpack, dailyOpt, isDay, today, blocks } from '../js/share.js';

let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  HIBA:', m); } };
const run = (s, days, each) => { const fl = new Fleet(s); for (let t = 0; t < days * DAY_SEC * 10 && !s.over; t++) { s.tick(0.1); fl.update(0.1); each?.(t); } return s; }, J = JSON.stringify;

{ // térképek: a 0 az eredeti makett, minden szám érvényes, kétszer ugyanaz
  setMap(0); const a = [height(-9, -9), waterField(-9.6, -1.5).w, BRIDGE.x, POND.r]; ok(map.land === 'patak' && a[3] === 2.15, 'eredeti térkép'); const seen = new Set(), beds = new Set();
  for (let n = 1; n <= 160; n++) { const land = n % 2 ? lands[n % lands.length] : undefined, seed = n * 613; setMap(seed, land); ok(map.seed === seed && (!land || map.land === land), `${seed}: nem sikerült a térkép`); const k = J([height(3.3, -9), height(-11, -10), BRIDGE, POND, map.start.ripe]); seen.add(k); beds.add(map.bed); setMap(5); setMap(seed, land); ok(k === J([height(3.3, -9), height(-11, -10), BRIDGE, POND, map.start.ripe]), `${seed}: másodszorra más`); ok(bridgeEnds().every(e => e.w > 0.2 && Math.abs(e.x) < HALF && Math.abs(e.z) < HALF && e.h < 0.8), `${seed}: vízben a hídfő`); }
  ok(seen.size === 160 && beds.size === 4, `különböző térképek: ${seen.size}, medrek: ${beds.size}`); setMap(0); ok(J(a) === J([height(-9, -9), waterField(-9.6, -1.5).w, BRIDGE.x, POND.r]), 'visszaváltás az eredetire');
}
{ // minden tájon épen indul a tanya, és a mentés a térképpel együtt töltődik vissza
  for (const land of lands) for (const seed of [11, 222, 3333]) { const s = new Sim(null, { map: seed, land }); ok(s.fields.length === 2 && s.machines.length === 2 && s.buildings.filter(b => !NATURE[b.type]).length === 8, `${land} ${seed}: hiányos kezdés`); run(s, 6); const o = new Sim(s.save()); ok(J(o.save()) === J(s.save()) && J(o.flat) === J(s.flat), `${land} ${seed}: mentés`); ok(o.map[1] === land, 'táj'); }
  const a = new Sim(null, { map: 7, land: 'homok' }), b = new Sim(null, { map: 7, land: 'arter' }); ok(a.fieldTile < b.fieldTile && a.taj.evap > b.taj.evap, 'a tájak nem hatnak a gazdaságra');
}
{ // napi kihívás: mindenkinek ugyanaz az idő, az ár és a megrendelés, akárhogy játszik; egy év után vége
  const opt = dailyOpt('2026-12-24'), log = act => { const s = new Sim(null, opt), l = []; s.on('day', () => l.push([s.weather, s.forecast.join(), s.prices.buza.f.toFixed(6), s.orders.map(o => o.good + o.qty).join()])); run(s, 60, t => act(s, t)); return [s, l]; };
  const [a, x] = log(() => {}), [b, y] = log((s, t) => { if (t % 7 === 0) { s.rnd(); s.hook(); s.pet(null); } }); ok(x.length > 20 && y.length > 20, 'túl rövid'); const n = Math.min(x.length, y.length); ok(J(x.slice(0, n)) === J(y.slice(0, n)), 'eltérő feltételek');
  const c = new Sim(null, opt); let end = null; c.on('finish', v => end = v); run(c, 60, () => { c.money = Math.max(c.money, 20000); }); ok(c.day === 48 && c.over && end === c.result && c.seasons.length === 4, `kihívás vége: ${c.day}. nap, ${end}, ${c.seasons}`); const start = c.k.money - 50000, sum = c.seasons.reduce((p, q) => p + q, start); ok(Math.abs(sum - end) < 5000, `évszakok összege ${sum}, eredmény ${end}`);
  ok(J(dailyOpt('2026-12-24')) === J(opt) && dailyOpt('2026-12-25').map !== opt.map, 'napi térkép'); ok(isDay('2026-02-28') && !isDay('2026-02-30') && !isDay('x') && !isDay('2026-1-1') && isDay(today()), 'dátum'); ok(blocks([50000, 10, -5, 10000]) === '🟩🟨🟥🟩', 'kockák');
}
const busy = seed => { // sokféle állapotú tanya
  const s = new Sim(null, { map: seed, name: 'Fűzfás Tanya' }); s.money = 4e6; Object.assign(s.stock, { ronk: 150, ko: 150 }); s.buildings.find(b => b.type === 'haz').lvl = 4; for (let p = 0; p < 6; p++) s.buyLand(p); s.upgrade(s.machines[0], 'tank'); s.done = GOALS.filter(g => g.ch < 6).map(g => g.id); for (const id of ['szolo', 'erdo', 'to']) { const at = s.roomFor(id), B = BUILDINGS[id]; for (let y = 0; y < B.d; y++) for (let x = 0; x < B.w; x++) { const c = s.cell(at[0] + x, at[1] + y); if (c) s.drop(c); } const b = s.build(id, ...at); ok(b, id); if (b) delete b.left; } for (const t of ['juh', 'orlo', 'kemence', 'mehes']) { o: for (let j = 3; j < 13; j++) for (let i = 9; i < 23; i++) if (s.checkBuilding(t, i, j)) { s.build(t, i, j); break o; } } s.buildings.find(b => b.type === 'orlo').rec = 'orolt'; s.come('juli'); s.insured = true;
  run(s, 40, t => { if (t % 80 === 0) for (const f of s.fields) { if (f.stage === 'erett') s.orderHarvest(f); if (['ures', 'tarlo'].includes(f.stage) && !f.job) { const k = ['krumpli', 'buza', 'napraforgo', 'kukorica'].find(q => s.canSow(f, q)); if (k) s.orderSow(f, k); } } }); return s;
};
{ // a valódi mentést az átvizsgálás nem változtatja meg
  for (const seed of [3, 40, 500]) { const s = busy(seed), o = s.save(); ok(J(clean(o)) === J(JSON.parse(J(clean(clean(o))))), 'nem állandó'); const a = clean(o); for (const k in o) ok(J(a[k]) === J(o[k]), `${seed}: a tisztítás megváltoztatta: ${k}\n    ${J(o[k])?.slice(0, 160)}\n    ${J(a[k])?.slice(0, 160)}`); ok(J(new Sim(a).save()) === J(s.save()), 'tisztítás után más tanya'); }
  const old = JSON.parse(readFileSync(new URL('./regi-mentes.json', import.meta.url))), q = new Sim(clean(old)); ok(q.fields.length === old.fields.length && q.money === old.money && q.map[0] === 0, 'régi mentés'); ok(J(q.save()) === J(new Sim(old).save()), 'régi mentés tisztítva más');
}
{ // link: oda-vissza ugyanaz, és elfér egy üzenetben
  const s = busy(77), c = await pack(s.save()), o = await unpack(c), v = new Sim(o); ok(c.length < 12000, `a link ${c.length} betű`); ok(v.name === 'Fűzfás Tanya' && v.day === s.day && v.fields.length === s.fields.length && J(v.buildings.map(b => [b.type, b.i, b.j])) === J(s.buildings.map(b => [b.type, b.i, b.j])) && J(v.map) === J(s.map) && ['szolo', 'erdo', 'to'].every(id => v.pieces(id).length === 1), 'a látogató mást lát');
  for (const c2 of ['', 'abc', 'x'.repeat(50), c.slice(0, -30), c + '<script>', '../../etc']) { let threw = false; try { await unpack(c2); } catch { threw = true; } ok(threw, `hibás kód átment: ${c2.slice(0, 20)}`); }
}
{ // rosszindulatú vagy sérült adat: nem dob futás közben, és semmilyen szöveg nem marad benne
  const evil = '<img src=x onerror=alert(1)>', base = busy(9).save(); let n = 0; const rnd = (() => { let q = 7; return () => (q = q * 16807 % 2147483647) / 2147483647; })(), junk = [evil, null, -1, 1e99, NaN, {}, [], [evil], { [evil]: evil }, '__proto__', true, 'constructor'];
  const walk = (o, p) => { if (o && typeof o === 'object') for (const k of Object.keys(o)) { if (rnd() < p) { o[k] = junk[Math.floor(rnd() * junk.length)]; n++; } else walk(o[k], p); } return o; };
  for (let i = 0; i < 150; i++) { const o = walk(structuredClone(base), 0.004 + rnd() * 0.1); let c; try { c = clean(o); } catch { continue; } const t = J(c); ok(!t.includes('<') && !t.includes('='), `ártalmas szöveg maradt: ${t.slice(Math.max(0, t.indexOf('<') - 60), t.indexOf('<') + 30)}`); try { const s = new Sim(c); s.over = false; run(s, 1.2); s.save(); ok(Number.isFinite(s.money), 'pénz'); } catch (e) { ok(false, `${i}. sérült mentés: ${e.stack.split('\n').slice(0, 3).join(' ')}`); } }
  ok(n > 500, 'kevés rontás'); ok(cleanName(evil + ' "Zöld" Tanya') === 'img srcx onerroralert1 Z', cleanName(evil + ' "Zöld" Tanya')); ok(cleanName('  Fűzfás   Tanya  ') === 'Fűzfás Tanya' && cleanName(5) === '', 'név');
}
console.log(bad ? `${bad} hiba` : 'Térképek, napi kihívás és megosztás rendben.'); process.exit(bad ? 1 : 0);
