// A gazdaság szabályai egyenként: utak, építkezés, lerobbanás, talaj, piac, biztosítás, nehézség, régi mentések.
import { readFileSync } from 'node:fs';
import { Sim } from '../js/sim.js';
import { Fleet } from '../js/fleet.js';
import { CROPS, BUILDINGS, BREAK, SOIL, DIFF, GOALS, GOODS, UPGRADE, CHAPTERS, FOLK, FRIEND, HAND, FAIR, DAY_SEC, PARTS } from '../js/data.js';
import { SIDES } from '../js/map.js';
import { clean } from '../js/share.js';

let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  HIBA:', m); } };
const run = (s, days, fl = new Fleet(s), each) => { for (let t = 0; t < days * DAY_SEC * 20 && !s.over; t++) { s.tick(0.05); fl.update(0.05); each?.(); } return s; };
const base = +(process.argv[2] || 1); let nth = 0;           // rögzített véletlen, hogy a teszt mindig ugyanazt mérje; más számmal más eset
const rich = opt => { const s = new Sim(null, { map: 0, ...opt }); s.seed = base * 7919 + ++nth; s.money = 2e6; Object.assign(s.stock, { ronk: 150, ko: 150 }); return s; };
const same = s => ok(JSON.stringify(new Sim(s.save()).save()) === JSON.stringify(s.save()), 'mentés-betöltés eltér');

{ // pénztárkönyv: a pénz minden változása benne van, a napi becslés forintra egyezik a levonással, és a régi mentés is megkapja
  const s = rich(), total = k => Object.values(k.be).reduce((a, b) => a + b, 0) - Object.values(k.ki).reduce((a, b) => a + b, 0), put = t => { for (let j = 0; j < 40; j++) for (let i = 0; i < 28; i++) if (s.checkBuilding(t, i, j)) { const b = s.build(t, i, j); delete b.left; return b; } };
  let m = s.money; s.borrow(); s.borrow(); s.repay(); put('tehen'); put('juh'); put('pajta'); s.hire('elado'); ok(s.konyv.ma.be.Hitel === 100000 && s.konyv.ma.ki.Hitel === 50000, 'hitel a könyvben'); ok(s.money - m === total(s.konyv.ma), 'a könyv nem adja ki a pénz változását');
  s.insured = true; s.loan = 200000;
  for (const have of [500, 0]) {
    for (const k of ['lucerna', 'kukorica', 'zab', 'buza', 'krumpli']) s.stock[k] = have; for (const f of s.fields) f.irrig = false; s.fuel = 0; const c = s.costs(), day = s.day, old = s.konyv.ma; m = s.money; ok(!!c.eteto.n === !have, 'vásárolt takarmány'); s.orders = []; s.newDay();
    const { be, ki } = s.konyv.ma, paid = Object.values(ki).reduce((a, b) => a + b, 0); ok(Math.abs(paid - s.dailyCost()) <= 1 && !ki.Vetés, `napi becslés ${s.dailyCost()}, levonva ${paid}`); ok(s.money - m === total(s.konyv.ma), 'napforduló könyvelése'); ok(s.konyv.teg === old && s.konyv.napok.at(-1)[0] === day, 'a tegnapi nap');
  }
  same(s); run(s, 14); ok(s.konyv.napok.length === 12, 'legfeljebb tizenkét nap'); same(s); const v = s.save(); ok(JSON.stringify(clean(v).konyv) === JSON.stringify(v.konyv), 'az átvizsgálás megváltoztatta a könyvet');
  delete v.konyv; const r = new Sim(v); ok(r.money === s.money && JSON.stringify(r.ledger) === JSON.stringify(s.ledger) && r.konyv.teg === null, 'régi mentés'); r.newDay(); ok(Object.keys(r.konyv.ma.ki).length > 2, 'régi mentés könyvelése');
  v.konyv = { ma: { be: { '<b>': 5, Vetés: 'x' } }, teg: 3, napok: ['a', [1, -5, 2]] }; const q = clean(v).konyv; ok(!('<b>' in q.ma.be) && q.napok.every(n => n.every(Number.isFinite)), 'idegen könyv');
}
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
  run(s, 5); ok(s.has('juh') && s.stock.gyapju > 0, 'kész hodály nem termel');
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
  for (let d = 0; d < 40 && f.stage !== 'tarlo'; d++) run(s, 1, fl, () => { f.moist = 60; f.health = 100; for (const m of s.machines) m.broken = null; if (f.stage === 'erett') s.orderHarvest(f); });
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
const upTo = (s, ch) => { s.done = GOALS.filter(g => g.ch < ch).map(g => g.id); return s; };
const place = (s, t) => { if (BUILDINGS[t].wing) { const at = s.sideFor(t); return at && s.build(t, ...at); } for (let j = 3; j < 54; j++) for (let i = 1; i < 27; i++) if (s.checkBuilding(t, i, j)) return s.build(t, i, j); return null; };
{ // feldolgozás: fejezethez kötött, alapanyagot fogyaszt, kikapcsolható
  ok(!place(rich(), 'orlo'), 'az őrlő az első fejezetben még nem építhető');
  const s = upTo(rich(), 3), b = place(s, 'orlo'); ok(b, 'őrlő'); delete b.left; s.stock.buza = 50; s.stock.paprika = 20; s.stock.liszt = 0; s.craft(); ok(s.stock.buza === 44 && s.stock.liszt === 5, `liszt ${s.stock.liszt}, búza ${s.stock.buza}`);
  b.rec = 'orolt'; s.craft(); ok(s.stock.orolt === 14 && s.stock.paprika === 16, 'másik recept'); same(s); b.off = true; s.craft(); ok(s.stock.orolt === 14, 'kikapcsolva is dolgozik'); same(s); b.off = false; s.stock.paprika = 0; s.craft(); ok(b.idle, 'alapanyag nélkül áll');
  for (const t in BUILDINGS) for (const [k, r] of Object.entries(BUILDINGS[t].proc || {})) { const a = Object.entries(r.in).reduce((q, [g, n]) => q + n * GOODS[g].price, 0), z = r.out * GOODS[k].price; ok(z > a * 1.3, `${k}: a feldolgozás alig ér valamit (${a} → ${z})`); }
}
{ // szőlőhegy, erdő, halastó
  const s = upTo(rich(), 4); ok(!place(rich(), 'erdo'), 'erdő túl korán'); for (let i = 0; i < 6; i++) { s.money = 2e6; s.buyLand(i); } s.money = 2e6; const [v, e, t] = ['szolo', 'erdo', 'to'].map(id => { const b = place(s, id); ok(b?.left, `${id} építése`); run(s, 5); s.money = 2e6; Object.assign(s.stock, { ronk: 100, ko: 100 }); return b; }); ok(place(s, 'to'), 'halastóból több is építhető'); ok([v, e, t].every(b => !b.left), 'nem készültek el'); same(s);
  { const free = SIDES.find(q => s.sideFree(...q, v) && s.checkMove(v, ...q)), was = [v.i, v.j]; ok(free && s.move(v, ...free) && v.i === free[0] && v.j === free[1] && s.sideFree(...was), 'a szőlőhegy nem tehető át'); const to = [t.i, t.j], from = [v.i, v.j]; ok(s.move(v, ...to) && v.i === to[0] && v.j === to[1] && t.i === from[0] && t.j === from[1], 'két birtokrész nem cserél helyet'); ok(!s.checkMove(v, 3, 3) && !s.checkMove(v, v.i, v.j) && !s.checkBuilding('to', e.i, e.j) && !s.checkBuilding('to', 3, 3) && s.build('silo', 1, 1) === null, 'rossz helyre is mehet'); same(s); }
  { const p = rich(), m = p.buildings.find(b => b.type === 'silo'), c = p.capacity; ok(p.full('silo'), 'második magtár'); m.lvl = 3; ok(p.capacity === c + 500, 'a magtár szintje nem ad helyet'); p.putBuilding('silo', 1, 1, true); ok(p.capacity === c + 750, 'a régi második magtár helye elveszett'); }
  { const p = rich(); ok(p.sideFor('to') && !p.sideFree(28, 30) && SIDES.filter(q => p.sideFree(...q)).length === 3, 'déli hely föld nélkül'); }
  ok(s.careVines(v) && s.stockPond(t), 'metszés, telepítés'); s.money = 2e6; const fl = new Fleet(s); run(s, 49 - s.day, fl, () => { s.money = 2e6; s.stock.kukorica = 60; s.stock.ko = 0; s.stock.ronk = Math.min(s.stock.ronk || 0, 20); });
  ok(s.stats.made.bor > 20, `bor: ${s.stats.made.bor}`); ok(s.stats.made.ronk > 40, `rönk: ${s.stats.made.ronk}`); ok(t.p.fish > 40, `hal: ${t.p.fish}`); ok(s.fishPond(t) > 40 && t.p.fish === 0, 'halászat'); ok(v.p.care === false, 'tavasszal újra metszeni kell'); same(s);
  e.p.mode = 2; const h = e.p.health; run(s, 10, fl, () => { s.money = 2e6; s.stock.ronk = 0; }); ok(e.p.health < h - 10, 'az erős vágás nem fogyasztja az erdőt'); same(s);
}
{ // gépfejlesztés
  const s = rich(), m = s.machines[0], c = s.upgradeCost(m, 'motor'), v = s.speedOf(m); ok(c > 0 && s.upgrade(m, 'motor') && !s.upgrade(m, 'kerek'), 'egyszerre egy alkatrész'); same(s); run(s, 1.1); ok(m.parts.motor === 2 && !m.up && s.upgradeCost(m, 'motor') > c && s.speedOf(m) > v, 'nagyobb motor, gyorsabb gép'); same(s);
  ok(!s.upgrade(m, 'motor'), 'a gépszín szintje korlátoz'); s.buildings.find(b => b.type === 'gepszin').lvl = 5; const t = s.tankOf(m); for (const k in PARTS) while (s.upgradeCost(m, k)) { ok(s.upgrade(m, k), `${k} fejlesztése`); run(s, 5); s.money = 2e6; } ok(m.lvl === UPGRADE.top && s.tankOf(m) > t * 1.5 && Object.values(m.parts).every(q => q === UPGRADE.top), 'minden alkatrész a legjobb'); same(s);
}
{ // fejezetek: minden cél elérhető, a sorrend egy fejezeten belül szabad, a régi mentések céljai megmaradnak
  const s = rich(); ok(s.chapter === 1, 'első fejezet'); s.stats.sales = 1e6; ok(s.checkGoal()?.id === 'eladas', 'fejezeten belül szabad sorrend'); same(s); let ch = 0; s.on('chapter', c => ch = c); Object.assign(s.stats, { sown: 1, harvests: 1, fieldsMade: 1 }); while (s.checkGoal()); ok(ch === 2 && s.chapter === 2, 'fejezetváltás');
  upTo(s, CHAPTERS + 1); ok(s.chapter === CHAPTERS + 1 && s.goalsNow().length === 0 && s.checkGoal() === null, 'a történet vége');
  const o = JSON.parse(readFileSync(new URL('./regi-mentes.json', import.meta.url))); o.goal = 7; ok(new Sim(o).done.length === 7 && new Sim(o).chapter === 2, 'régi mentés céljai');
}
{ // kézi vezetés: a gazda soronként veti be a táblát, a többi traktor nem veszi el tőle, és jobb lesz a termés
  const s = rich(), fl = new Fleet(s), m = s.machines.find(q => q.type === 'traktor'), f = s.fields[1]; ok(s.orderSow(f, 'napraforgo') && fl.take(m), 'felszállás'); s.weather = 'napos'; let max = 0;
  const cx = f.i - 14, cz = f.j - 14; for (let r = 0; r < f.d && f.job; r += 1) { const right = r % 2 === 0; Object.assign(m, { x: right ? cx + 0.3 : cx + f.w - 0.3, z: cz + r + 0.5, h: right ? Math.PI / 2 : -Math.PI / 2, v: 0 }); fl.input = [0, 1]; for (let t = 0; t < 400 && f.job; t++) { fl.update(0.05); s.fuel = 999; if (right ? m.x > cx + f.w + 0.6 : m.x < cx - 0.6) break; } max = Math.max(max, Math.abs(m.x)); }
  ok(!f.job && f.stage === 'no', `a tábla nincs bevetve (${f.stage}, ${f.job})`); ok(s.stats.hand.hajt >= f.w * f.d && f.hand > 0.9, `kézi csempék ${s.stats.hand.hajt}, arány ${f.hand}`); same(s);
  const y = s.yieldK(f); f.hand = 0; ok(Math.abs(y / s.yieldK(f) - HAND.care) < 0.01, 'a kézi vetés jobban terem');
  fl.input = [1, 1]; const h = m.h; for (let t = 0; t < 60; t++) fl.update(0.05); ok(Math.abs(m.h - h) > 0.5, 'nem kormányozható'); for (let k = 0; k < 40; k++) { fl.input = [k % 3 - 1, k % 7 ? 1 : -1]; for (let t = 0; t < 40; t++) fl.update(0.05); } ok(Math.abs(m.x) < 14 && Math.abs(m.z) < 14 && fl.open(m.x, m.z), 'kiment a pályáról vagy épületbe hajtott');
  s.breakDown(m); fl.update(0.05); ok(m.v === 0, 'törött gép megy'); m.broken = null; fl.leave(); run(s, 9, fl, () => { m.broken = null; s.fuel = 99; }); ok(m.state === 'all' && !fl.driver, `nem ment haza: ${m.state}`); same(s);
  const q = new Fleet(s); q.take(m); const o = new Sim(JSON.parse(JSON.stringify(s.save()))); ok(o.machines.every(a => a.state !== 'kezi'), 'vezetés közben mentve beragad'); run(o, 2);
}
const withYard = opt => { const s = rich(opt); return [s, s.buildings.find(b => b.type === 'tyuk')]; };      // a kezdő tanyán már van egy tyúkudvar
{ // tojásszedés, locsolás, horgászat
  const [s, b] = withYard(); s.stock.tojas = 0; s.nests[b.id] = HAND.nest; ok(s.collectEgg(b) > 0 && s.nests[b.id] === HAND.nest - 1 && s.stock.tojas === HAND.egg, 'tojásszedés'); while (s.collectEgg(b)); ok(s.stats.hand.tojas === HAND.nest, 'csak annyi, amennyi a fészekben van'); same(s); run(s, 1.1); ok(s.nests[b.id] === HAND.nest, 'másnapra nincs új tojás');
  const f = s.fields[0]; f.moist = 30; s.water(f); ok(f.moist > 31 && f.moist < 45, `locsolás ${f.moist}`); for (let i = 0; i < 99; i++) s.water(f); ok(f.moist <= 92, 'túllocsolható');
  let kg = 0, n = 0, r; while ((r = s.hook())) { kg += r; n++; } ok(n === HAND.bites && kg > 0.8 && s.stock.hal > 0.8, `horgászat ${n}, ${kg}`); run(s, 1.1); ok(s.bites === HAND.bites, 'másnap nincs új kapás');
}
{ // szomszédok: jönnek, kérnek, fizetnek, és három kérés után segítenek
  ok(rich().ask('juli').ch === 2, 'első kérés'); const early = rich(); run(early, 12); ok(!early.visit, 'az első fejezetben még nem jön senki');
  const s = upTo(rich(), 2); let seen = null; s.on('visit', () => seen ||= s.visit?.who); run(s, 12); ok(seen && s.folk[seen]?.on, 'nem jött vendég'); same(s);
  const t = upTo(rich(), 7); t.come('juli'); t.stock.tojas = 10; ok(t.askDone('juli') === 10 && !t.help('juli'), 'kevés tojással is elfogadta'); t.stock.tojas = 45; const m = t.money; ok(t.help('juli') && t.stock.tojas === 15 && t.money > m && t.helped === 1, 'kérés teljesítése'); ok(!t.help('juli'), 'kétszer nem adható át'); same(t);
  t.stats.hand.tojas = 50; t.come('juli'); ok(t.askDone('juli') === 0, 'a korábbi munka nem számít'); for (let i = 0; i < 8; i++) t.hand('tojas'); ok(t.help('juli'), 'kézi kérés teljesítése');
  for (const id in FOLK) while ((t.folk[id]?.n || 0) < 5) { t.come(id); const a = t.ask(id); if (a.act) for (let i = 0; i < a.n; i++) t.hand(a.act); else t.stock[a.good] = a.n; ok(t.help(id), `${id} ${t.folk[id].n}. kérése`); }
  ok(Object.keys(FOLK).every(k => t.friend(k)) && t.helped === Object.keys(FOLK).length * 5, 'minden kérés'); same(t); for (const id in FOLK) { t.come(id); const a = t.ask(id); ok(a && a.n > 0 && (a.act || GOODS[a.good]), `${id} visszajáró kérése`); } run(t, 20); ok(Object.keys(FOLK).some(k => t.folk[k].on) || t.visit, 'később is visszajárnak');
  const u = upTo(rich(), 4), c = place(u, 'sajt'); delete c.left; u.folk.erzsi = { n: 2, on: true, base: 0 }; u.stock.tej = 41; u.stock.sajt = 0; u.craft(); ok(u.stock.tej >= 40, `a sajtüzem elhasználja a kért tejet: ${u.stock.tej}`); u.folk.erzsi.on = false; u.craft(); ok(u.stock.tej < 40, 'a sajtüzem áll');
  const g = t.machines[0]; g.broken = 10000; ok(t.repairCost(g) < 10000 && FRIEND === 3, 'Pista bácsi kedvezménye');
}
{ // róka: megjön, elkergethető; ha bejut, a tyúkok nem tojnak
  const [s, b] = withYard(); s.day = 20; s.nextFox = 1; run(s, 1.1); ok(s.fox?.b === b.id, 'nem jött a róka'); same(s); s.foxDone(true, true); ok(!s.fox && !s.scare[b.id] && s.stats.hand.roka === 1, 'elkergetés');
  s.fox = { b: b.id, left: 3 }; s.foxDone(false); ok(s.scare[b.id] === 3 && s.nests[b.id] === 0, 'riadt tyúkok'); same(s); const e = s.stock.tojas || 0; run(s, 2); ok((s.stock.tojas || 0) <= e, 'riadtan is tojnak'); run(s, 3); ok(!s.scare[b.id] && s.stock.tojas > e, 'nem nyugodtak meg');
  let hit = 0, all = 0; const q = withYard()[0]; q.dogHappy = 3; for (let i = 0; i < 400; i++) { q.fox = { b: q.buildings.find(x => x.type === 'tyuk').id, left: 1 }; all++; q.foxArrives(); if (!Object.keys(q.scare).length) hit++; q.scare = {}; } ok(hit / all > 0.78 && hit / all < 0.92, `a megsimogatott puli őriz: ${hit / all}`);
}
{ // vásár: ősszel három nap, magasabb árak, helyezés, díj
  const s = upTo(rich(), 6); s.day = 24 + FAIR.from - 2; let open = 0; s.on('fair', () => open++); run(s, 1.1); ok(s.fair && open === 1, `nem nyílt meg (${s.season}. évszak, ${s.dayOfSeason}. nap)`); same(s); const p = s.basePrice('buza'), k = s.fair; s.fair = null; ok(Math.abs(p / s.basePrice('buza') - FAIR.price) < 1e-6, 'vásári ár'); s.fair = k;
  ok(!s.enterFair(['bor']), 'készlet nélkül nevezhető'); Object.assign(s.stock, { bor: 10, sajt: 5, kenyer: 50 }); s.reputation = 5; const m = s.money, r = s.enterFair(['bor', 'sajt', 'kenyer', 'bor']); ok(r >= 1 && r <= 4 && s.fair.table.length === 4 && s.stock.bor === 4, `nevezés: ${r}`); ok((s.money > m) === (r <= 3), 'díj'); ok(!s.enterFair(['bor']), 'kétszer nevezhető'); same(s); run(s, 4); ok(!s.fair, 'nem zárt be');
  const win = (list, rep) => { let n = 0; for (let i = 0; i < 300; i++) { const q = rich(); q.seed = i * 31 + 7; q.reputation = rep; q.fair = { left: 3, rank: null }; for (const g of list) q.stock[g] = 99; if (q.enterFair(list) === 1) n++; } return n / 300; }, best = win(['bor', 'sajt', 'kenyer'], 5), raw = win(['buza', 'krumpli', 'napraforgo'], 3); ok(best > 0.85 && raw < 0.15, `győzelmi esély: feldolgozott ${best}, nyers ${raw}`);
}
{ // jégeső: elveri a termést, a biztosítás fizet
  const s = rich(), f = s.fields[0]; s.insured = true; Object.assign(f, { stage: 'no', growth: 0.6, health: 100 }); s.forecast[0] = 'jeg'; run(s, 1.05); ok(f.health < 95 && s.ledger['Biztosítás'] > 0, `jégkár: ${f.health}`); same(s);
}
{ // régi mentés: az új célok nem visznek vissza korábbi fejezetbe
  const s = upTo(rich(), 5), o = JSON.parse(JSON.stringify(s.save())); o.v = 1; o.done = o.done.filter(id => !GOALS.find(g => g.id === id).uj); o.letter = 5; for (const k of ['nests', 'scare', 'bites', 'folk', 'visit', 'nextVisit', 'fox', 'nextFox', 'fair']) delete o[k]; const q = new Sim(o); ok(q.chapter === 5 && q.letter === 5, `régi mentés fejezete ${q.chapter}, levél ${q.letter}`); same(q); run(q, 15);
  const z = JSON.parse(JSON.stringify(upTo(rich(), 8).save())); z.v = 1; z.done = z.done.filter(id => !GOALS.find(g => g.id === id).uj); z.letter = 7; const w = new Sim(z); ok(w.chapter >= 6 && w.letter <= w.chapter, `befejezett történet: ${w.chapter}, ${w.letter}`); same(w);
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
{ // tele magtár: az üzem csak annyi alapanyagot használ el, amennyinek a terméke elfér, és ha helyet csinál, tele raktárnál is dolgozik
  for (const free of [0, 2, 500]) { const s = rich(), at = (() => { for (let j = 0; j < 28; j++) for (let i = 0; i < 28; i++) if (s.checkBuilding('orlo', i, j)) return [i, j]; })(), b = s.putBuilding('orlo', ...at, true); s.stock = { buza: 60, kukorica: s.capacity - 60 - free }; s.craft(); ok(s.stock.buza === 54 && s.stock.liszt === 5 && !b.idle, `őrlés ${free} szabad hellyel`); ok(s.used <= s.capacity + 0.01, 'túltelt magtár'); }
  let part = 0; for (const [type, B] of Object.entries(BUILDINGS)) for (const [k, r] of Object.entries(B.proc || {})) { const s = rich(), b = { id: 9999, type, i: 0, j: 0, w: B.w, d: B.d, rec: k }; s.buildings.push(b); s.stock = {}; for (const g in r.in) s.stock[g] = 5 * r.in[g]; s.stock.ko = (s.capacity - s.used - 0.3) / 0.25; const had = { ...s.stock }; s.craft(); const q = Math.max(...Object.keys(r.in).map(g => (had[g] - s.stock[g]) / r.in[g])), got = (s.stock[k] || 0) - (had[k] || 0); if (q > 0 && q < 0.95) part++; ok(s.used <= s.capacity + 0.06 && Object.values(s.stock).every(v => v >= 0), `${k}: raktár`); ok(q === 0 ? !got : got >= r.out * q * 0.75 - 1.05, `${k}: elveszett alapanyag, ${q} adagból ${got}`); }
}
{ // lejárt rendelés, zab mint takarmány, birtokrész bontása
  const s = rich(), late = () => { s.orders = [{ id: 1, who: 0, good: 'buza', qty: 5, pay: 100, left: 0 }]; s.nextOrder = 99; s.moveOrders(); }; s.reputation = 5; late(); ok(s.reputation === 4.9 && !s.orders.length, 'lejárt rendelés és hírnév'); s.reputation = 3.05; late(); ok(s.reputation === 3, 'hírnév alsó határa'); late(); ok(s.reputation === 3, 'hírnév a kezdeti alatt'); same(s);
  s.stock = { zab: 60 }; const m = s.money; s.feed(50); ok(s.stock.zab === 10 && s.money === m, 'zab takarmánynak');
  const t = s.sides().find(q => s.checkBuilding('to', ...q)), b = s.putBuilding('to', ...t, true); b.p.fish = 60; s.stock.hal = 0; s.removeBuilding(b); ok(s.stock.hal === 60, 'a tó hala bontáskor'); const w = s.sides().find(q => s.checkBuilding('szolo', ...q)), v = s.putBuilding('szolo', ...w, true); v.p.must = 10; s.stock.bor = 0; s.removeBuilding(v); ok(s.stock.bor === 40, 'az érő bor bontáskor'); same(s);
}
console.log(bad ? `${bad} hiba` : 'A gazdaság szabályai rendben.'); process.exit(bad ? 1 : 0);
