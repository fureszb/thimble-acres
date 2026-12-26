// Közös feladatok, mesterségek, ruhák, kedvencek, berendezés és versenyek: szabályok, mentés, régi állapotok, azonos lefutás
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Sim } from '../js/sim.js';
import { Fleet } from '../js/fleet.js';
import { run, SERVER } from '../js/commands.js';
import { dump, revive, step, digest } from '../js/sync.js';
import { clean, pack, unpack } from '../js/share.js';
import { DAY, WEEK, FURN, PETS, RACES, RACE, TRADES, PERK, TRADE_AT, roomSize, tradeLevel } from '../js/team.js';
import { PARTS, LOCK, unpack as look, pack as wear, basic, wearable, random, isOpen } from '../js/looks.js';
import { N, tileX } from '../js/map.js';

const fresh = (o = {}) => { const s = new Sim(null, { map: 4711, diff: 'konnyu', ...o }); new Fleet(s); s.money = 5e6; return s; }, cmd = (s, who, name, ...a) => run(s, name, a, true, who);

// feladatok: naponta három, hetente egy; csak a szerver indíthat új napot
{
  const s = fresh(); assert.ok(SERVER.has('ujnap')); assert.equal(cmd(s, 1, 'ujnap', 20000), null, 'játékos nem kérhet új napot'); assert.ok(cmd(s, 0, 'ujnap', 20000)); const T = s.team; assert.equal(T.day.length, DAY); assert.equal(T.weeks.length, WEEK); assert.equal(new Set(T.day.map(t => t.k)).size, DAY); assert.equal(new Set(T.weeks.map(t => t.k)).size, WEEK);
  const first = JSON.stringify(T.day), week = T.weeks; assert.equal(cmd(s, 0, 'ujnap', 20000), null); assert.equal(JSON.stringify(T.day), first); for (const v of [0, -1, 1.5, NaN, '20001', null]) assert.equal(cmd(s, 0, 'ujnap', v), null);
  T.day = [{ k: 'locsol', n: 3, q: 0, by: {}, pay: 4000, done: false }, { k: 'elad', n: 5000, q: 0, by: {}, pay: 1000, done: false }]; const f = s.fields[0], money = s.money;
  cmd(s, 1, 'locsol', f.id); cmd(s, 2, 'locsol', f.id); assert.deepEqual(T.day[0].by, { 1: 1, 2: 1 }); assert.ok(!T.day[0].done); cmd(s, 2, 'locsol', f.id); assert.ok(T.day[0].done); assert.equal(s.money, money + 4000); assert.equal(T.p[1].t, 1); assert.equal(T.p[2].t, 1);
  cmd(s, 2, 'locsol', f.id); assert.equal(s.money, money + 4000, 'kétszer fizetett'); assert.equal(T.day[0].q, 3);
  s.stock.buza = 200; cmd(s, 3, 'elad', 'buza', 200); assert.ok(T.day[1].done); assert.equal(T.day[1].by[3], 5000, 'a túlteljesítés nem számít bele');
  cmd(s, 0, 'ujnap', 20001); assert.ok(T.day.every(t => t.q === 0)); let changed = 0; for (let d = 20002; d < 20009; d++) { cmd(s, 0, 'ujnap', d); if (T.weeks !== week) changed++; } assert.ok(changed > 0 && changed <= 7);
  // aki elküldte a gépet, azé az aratás érdeme, akkor is, ha a gép később ér oda
  const q = fresh(); cmd(q, 0, 'ujnap', 20000); q.team.day = [{ k: 'arat', n: 500, q: 0, by: {}, pay: 1000, done: false }]; const g = q.fields.find(o => o.crop); g.growth = 1; g.stage = 'erett'; assert.ok(cmd(q, 4, 'arat', g.id)); for (let n = 0; n < 6000 && g.job; n++) step(q, q.fleet, 4, n); assert.equal(q.team.day[0].by[4], g.w * g.d); assert.equal(q.who, undefined);
  const daily = fresh({ daily: '2026-01-05' }); assert.equal(cmd(daily, 0, 'ujnap', 20000), null, 'a napi kihívásban nincs feladat');
  for (let i = 1; i < 60; i++) { const r = fresh({ map: i * 77 }); cmd(r, 0, 'ujnap', 20000 + i); for (const t of [...r.team.day, ...r.team.weeks]) assert.ok(t.n > 0 && Number.isInteger(t.n) && t.pay > 0, JSON.stringify(t)); }
}
// mesterségek
{
  const s = fresh(); assert.equal(cmd(s, 1, 'mesterseg', 'keresk'), null, 'nap nélkül nincs választás'); cmd(s, 0, 'ujnap', 20000); assert.equal(cmd(s, 1, 'mesterseg', 'toString'), null); assert.ok(cmd(s, 1, 'mesterseg', 'keresk')); assert.equal(cmd(s, 1, 'mesterseg', 'keresk'), null, 'ugyanaz'); s.person(1).xp.keresk = 40; for (const k in TRADES) if (k !== 'keresk') assert.ok(cmd(s, 1, 'mesterseg', k), 'bármikor váltható'); assert.equal(s.person(1).xp.keresk, 40, 'a korábbi tudás megmarad'); assert.ok(cmd(s, 1, 'mesterseg', 'keresk'));
  s.team.p[1].xp.keresk = TRADE_AT[2]; s.me = 1; const mine = s.quote('buza', 50).total; s.me = 2; const other = s.quote('buza', 50).total; assert.ok(Math.abs(mine / other - (1 + 3 * PERK.sell)) < 0.01); s.stock.buza = 100; s.me = 1; assert.equal(cmd(s, 2, 'elad', 'buza', 50), other, 'a parancs gazdája számít, nem a gépé');
  const xp = s.team.p[1].xp.keresk; cmd(s, 1, 'elad', 'buza', 50); assert.ok(s.team.p[1].xp.keresk > xp); const m = s.machines[0]; m.broken = 10000; s.person(3).tr = 'gepesz'; s.team.p[3].xp.gepesz = 1e4; s.me = 3; assert.equal(tradeLevel(1e4), 5); assert.equal(s.repairCost(m), Math.round(10000 * (1 - 5 * PERK.fix) / 100) * 100); s.me = 9; assert.equal(s.repairCost(m), 10000);
  for (const k in TRADES) assert.ok(Object.values(TRADES[k]).every(v => v > 0));
}
// ruhák: ami le van zárva, azt nem lehet felvenni
{
  const all = { ...look(basic(1)), ruha: PARTS.ruha.indexOf('szerelo'), fej: PARTS.fej.indexOf('korona'), extra: PARTS.extra.indexOf('szarny') }, s = fresh(), p = s.person(1); assert.deepEqual(look(wearable(wear(all), null)), { ...all, ruha: 0, fej: 0, extra: 0 });
  p.xp.gepesz = TRADE_AT[2]; p.kupa = 1; p.t = 19; assert.deepEqual(look(wearable(wear(all), p)), { ...all, extra: 0 }); p.t = 20; assert.deepEqual(wearable(wear(all), p), wear(all)); for (let i = 0; i < 300; i++) { const v = random(); assert.deepEqual(wearable(v, null), v, 'a véletlen figura is csak nyitott darabokból áll'); }
  for (const part in LOCK) for (const k in LOCK[part]) { assert.ok(PARTS[part].includes(k), k); assert.ok(!isOpen(s.person(5), part, k)); }
  // ünnep: aki segített, kap ruhát
  s.fest = { id: 'karacsony', left: 3, n: 0, done: false }; s.stock.mez = 9000; s.stock.kenyer = 9000; for (let i = 0; i < 40 && !s.fest.done; i++) for (const k of ['mez', 'kenyer', 'bor', 'sajt']) { s.stock[k] = 500; cmd(s, 6, 'elad', k, 500); } assert.ok(s.fest.done); assert.ok(s.person(6).fest.karacsony); assert.ok(!s.person(7).fest.karacsony);
}
// kedvencek, berendezés
{
  const s = fresh(); let m = s.money; assert.ok(cmd(s, 2, 'kedvenc', 'macska')); assert.equal(s.money, m - PETS.macska); assert.ok(cmd(s, 2, 'kedvenc', null)); assert.ok(cmd(s, 2, 'kedvenc', 'macska')); assert.equal(s.money, m - PETS.macska, 'másodszorra ingyen'); assert.equal(cmd(s, 2, 'kedvenc', '__proto__'), null);
  const S = roomSize(1); assert.ok(cmd(s, 1, 'butor', 'asztal', 0, 0, 0)); assert.equal(cmd(s, 1, 'butor', 'szek', 1, 0, 0), null, 'foglalt hely'); assert.ok(cmd(s, 1, 'butor', 'szonyeg', 0, 0, 0), 'szőnyeg a bútor alá mehet'); assert.equal(cmd(s, 1, 'butor', 'szek', S.w, 0, 0), null); assert.equal(cmd(s, 1, 'butor', 'szek', Math.floor(S.w / 2), S.d - 1, 0), null, 'az ajtó szabad marad');
  const q = s.team.room[0]; assert.ok(cmd(s, 3, 'butormozgat', q.id, 0, 0, 1)); assert.equal(q.r, 1); assert.equal(cmd(s, 3, 'butormozgat', q.id, 0, S.d - 1, 1), null); m = s.money; assert.ok(cmd(s, 3, 'butorelad', q.id)); assert.equal(s.money, m + FURN.asztal.cost / 2); assert.ok(cmd(s, 1, 'szoba', 2, 3)); for (const v of [[99, 0], [0, -1], ['1', 0]]) assert.equal(cmd(s, 1, 'szoba', ...v), null);
  // mentés és meghívó link: a berendezés megmarad, a játékosok adatai a linkbe nem kerülnek
  s.team.day = [{ k: 'termes', c: 'buza', n: 50, q: 12.5, by: { 1: 12.5 }, pay: 3000, done: false }]; const again = new Sim(clean(JSON.parse(JSON.stringify(s.save())))); assert.deepEqual({ ...again.team, race: null }, { ...s.team, race: null }); const guest = new Sim(await unpack(await pack(s.save()))); assert.equal(guest.team.room.length, 1); assert.deepEqual(guest.team.p, {});
  const evil = s.save(); evil.team = { p: { __proto__: 1, x: 2, 1: { tr: 'constructor', pets: ['x', 'macska'], pet: 'x', xp: { gepesz: 'a' } } }, day: [{ k: '<b>' }, null, 5], room: [{ k: 'toString' }, { k: 'szek', i: 1e9 }], wall: 'x', race: { k: 'keve' } }; const c = clean(evil).team; assert.deepEqual(c.day, []); assert.equal(c.p[1].tr, null); assert.deepEqual(c.p[1].pets, ['macska']); assert.equal(c.race, null); assert.equal(c.room.length, 1); new Sim(clean(evil));
}
// versenyek
{
  const s = fresh(); cmd(s, 0, 'ujnap', 20000); const go = t => { for (let n = 0; n < t * 20; n++) step(s, s.fleet, 1, n + 1); }; assert.ok(cmd(s, 1, 'verseny', 'keve')); assert.equal(cmd(s, 1, 'verseny', 'keve'), null); assert.equal(cmd(s, 2, 'verseny', 'horgasz'), null, 'egyszerre egy verseny'); assert.ok(cmd(s, 2, 'verseny', 'keve')); const R = s.team.race; assert.equal(R.spots.length, RACES.keve.n);
  assert.equal(cmd(s, 1, 'keve', R.spots[0]), null, 'rajt előtt nem lehet'); go(RACE.gather + 0.2); assert.equal(R.st, 'megy'); assert.equal(cmd(s, 3, 'keve', R.spots[0]), null, 'csak nevezett játékos'); const c = R.spots[0]; assert.ok(cmd(s, 1, 'keve', c)); assert.equal(cmd(s, 2, 'keve', c), null, 'egy kéve egyszer'); cmd(s, 1, 'keve', R.spots[0]); cmd(s, 2, 'keve', R.spots[0]); assert.deepEqual(R.l, { 1: 2, 2: 1 });
  const m = s.money; go(RACES.keve.time + 0.5); assert.equal(R.st, 'vege'); assert.equal(s.team.p[1].v, 1); assert.ok(R.pay > 0); assert.deepEqual(s.team.best.keve, { who: 1, v: 2 }); go(RACE.show + 1); assert.equal(s.team.race, null);
  cmd(s, 1, 'verseny', 'keve'); cmd(s, 1, 'rajt'); go(4); cmd(s, 1, 'keve', s.team.race.spots[0]); const v = s.team.p[1].v; go(RACES.keve.time); assert.equal(s.team.p[1].v, v, 'egyedül nincs győzelem'); assert.equal(s.team.race.pay, undefined, 'naponta egyszer fizet'); go(30);
  // traktorverseny: csak a saját gép számít, sorrendben
  cmd(s, 1, 'verseny', 'traktor'); cmd(s, 1, 'rajt'); go(4); const T = s.team.race, car = s.machines[0]; assert.equal(T.spots.length, RACES.traktor.n); assert.ok(cmd(s, 1, 'vezet', car.id)); const put = i => { car.x = tileX(T.spots[i] % N); car.z = tileX(Math.floor(T.spots[i] / N)); s.raceTick(0.05); }; const far = T.spots.findIndex((q, i) => i > 1 && Math.hypot(q % N - T.spots[0] % N, Math.floor(q / N) - Math.floor(T.spots[0] / N)) > 3); put(far); assert.equal(T.l[1], 0, 'nem lehet kihagyni kaput'); for (let i = 0; i < T.spots.length; i++) put(Math.min(i, T.spots.length - 1)); assert.equal(s.team.race.st, 'vege'); assert.ok(s.team.best.traktor.v > 0);
  // horgászverseny: a napi kapás nem fogy, és a hal nem kerül a raktárba
  go(30); cmd(s, 1, 'verseny', 'horgasz'); cmd(s, 1, 'rajt'); go(4); const bites = s.bites, hal = s.stock.hal || 0; assert.ok(cmd(s, 1, 'horgasz') > 0); assert.equal(s.bites, bites); assert.equal(s.stock.hal || 0, hal); assert.ok(cmd(s, 2, 'horgasz') > 0); assert.equal(s.bites, bites - 1, 'aki nem nevezett, annak rendesen fogy');
  assert.ok(cmd(s, 1, 'versenyki')); assert.equal(s.team.race, null);
}
// régi farm és régi mentés: minden megmarad, és ott is működik
for (const f of ['regi-kozos.json', 'regi-mentes.json']) {
  const d = JSON.parse(readFileSync(new URL(f, import.meta.url))), D = d.dump || d, s = D.raw ? revive(D).sim : new Sim(D); if (!D.raw) new Fleet(s); const money = s.money, n = s.fields.length; assert.ok(s.team); assert.equal(s.money, money); assert.equal(s.fields.length, n); assert.ok(cmd(s, 0, 'ujnap', 20000), f); assert.equal(s.team.day.length, DAY);
}
{ const d = dump(fresh()); delete d.raw.team; assert.equal(revive(d).sim.team.day.length, 0); }

// két gép ugyanazokkal a parancsokkal ugyanoda jut, verseny közben felélesztve is
{
  let seed = 7; const rnd = n => (seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9 | 0, (seed >>> 0) % n), pick = l => l[rnd(l.length)]; const s = fresh(); let A = { sim: s, fleet: s.fleet }, B = revive(dump(s)), raced = 0; A.sim.me = 1; B.sim.me = 2;
  for (let n = 1; n <= 16000; n++) {
    if (n % 2000 === 1) for (const q of [A, B]) run(q.sim, 'ujnap', [20000 + n], true, 0);
    if (rnd(12) === 0) { const who = 1 + rnd(3), R = A.sim.team.race; raced += R?.st === 'megy'; const c = pick([['verseny', [pick(Object.keys(RACES))]], ['rajt', []], ['keve', [R?.spots.length ? pick(R.spots) : 5]], ['horgasz', []], ['versenyki', []], ['kedvenc', [pick([null, ...Object.keys(PETS)])]], ['mesterseg', [pick(Object.keys(TRADES))]], ['butor', [pick(Object.keys(FURN)), rnd(8), rnd(7), rnd(4)]], ['butormozgat', [pick(A.sim.team.room)?.id, rnd(8), rnd(7), rnd(4)]], ['butorelad', [pick(A.sim.team.room)?.id]], ['szoba', [rnd(6), rnd(5)]], ['vezet', [pick(A.sim.machines).id]], ['locsol', [pick(A.sim.fields).id]], ['elad', [pick(Object.keys(A.sim.stock)), 3]], ['kedvenc', [[]]], ['butor', ['szek', 1e9, null, 'x']], ['simogat', [null]]]); assert.equal(!!run(A.sim, ...c, true, who), !!run(B.sim, ...c, true, who), c[0]); }
    if (n % 9 === 0) for (const q of [A, B]) run(q.sim, 'kormany', [0.3, 1], false, 1 + n % 3);
    step(A.sim, A.fleet, 2, n); step(B.sim, B.fleet, 2, n); if (n % 200 === 0) assert.equal(digest(A.sim), digest(B.sim), `szétcsúszott a(z) ${n}. képkockánál`); if (n % 1700 === 0) { B = revive(JSON.parse(JSON.stringify(dump(A.sim)))); B.sim.me = 3; }
  }
  assert.deepEqual(dump(A.sim), dump(B.sim)); assert.ok(raced > 50, 'alig volt verseny');
}
console.log('Feladatok, mesterségek, ruhák, kedvencek, berendezés és versenyek rendben.');
