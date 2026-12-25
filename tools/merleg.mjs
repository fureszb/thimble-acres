// Mennyi idő alatt hozza vissza az árát egy épület? node tools/merleg.mjs
// Két évet játszik le az épülettel és nélküle, minden nap elad mindent, és reggelente megeteti az állatokat; a különbség az épület haszna.
// Csak számol: a szántóföldi munkát, a megrendeléseket és a célok jutalmát kihagyja, ezért a sorrendre jó, valódi játékosok adatait nem pótolja.
import { Sim } from '../js/sim.js';
import { BUILDINGS, GOODS, SEASON_DAYS, LEVEL } from '../js/data.js';

const DAYS = SEASON_DAYS * 8, YEAR = SEASON_DAYS * 4, SEEDS = [11, 222, 3333], buildings = Object.keys(BUILDINGS), pay = (s, c, m) => c + Object.entries(m).reduce((n, [k, q]) => n + s.buyPrice(k, q), 0);
// types: [típus, szint, recept]; az üzem alapanyaga nem kerül eladásra
// give: naponta ennyi megtermelt alapanyag érkezik; a takarmány saját termésű lucerna, piaci áron számolva
function play(types, seed, give = {}) {
  const s = new Sim(null, { map: 0 }); s.seed = seed; s.money = 1e7; s.loan = 0; for (const b of [...s.buildings]) if (!b.fixed) s.removeBuilding(b); s.fields.length = 0; for (const k in s.stock) s.stock[k] = 0;
  Object.defineProperty(s, 'capacity', { value: 1e6 });
  for (const [type, lvl, rec] of types) { let b = null; for (let i = 1; i < 27 && !b; i++) for (let j = 1; j < 27 && !b; j++) if (s.checkBuilding(type, i, j)) b = s.putBuilding(type, i, j, true); if (!b) throw new Error('nem fér el: ' + type); if (lvl > 1) { b.lvl = lvl; if (b.n) b.n = s.room(b); } if (rec) b.rec = rec; }
  const keep = new Set(types.flatMap(([t, , r]) => r ? Object.keys(BUILDINGS[t].proc[r].in) : [])), money = s.money;
  for (let d = 0; d < DAYS; d++) { for (const b of s.buildings) if (b.n) s.feedHerd(b, true); for (const k in give) s.stock[k] = (s.stock[k] || 0) + give[k]; s.stock.lucerna = 100; const day = s.day; for (let t = 0; s.day === day && t < 1000; t++) s.tick(0.5); s.money -= (100 - s.stock.lucerna) * GOODS.lucerna.price; s.stock.lucerna = 0; s.visit = null; s.fox = null; for (const k of Object.keys(GOODS)) if (!keep.has(k) && k !== 'ronk' && (s.stock[k] || 0) >= 1) s.sell(k, s.stock[k]); }
  return (s.money - money) / DAYS;
}
const mean = f => SEEDS.reduce((n, q) => n + f(q), 0) / SEEDS.length, base = mean(q => play([], q)), s0 = new Sim(null, { map: 0 }), rows = [], add = (name, cost, gain) => rows.push([name, Math.round(cost), Math.round(gain), gain > 0 ? Math.round(cost / gain) : '-']);
const cost = t => pay(s0, BUILDINGS[t].cost, s0.matOf(BUILDINGS[t]));
const upOf = t => { let up = 0; for (let i = 0; i < 4; i++) up += pay(s0, BUILDINGS[t].cost * LEVEL.cost[i] * (LEVEL.prod || 1), s0.matOf(BUILDINGS[t], LEVEL.mat[i] * (LEVEL.prod || 1))); return up; };
for (const t of buildings) if (BUILDINGS[t].out || BUILDINGS[t].ride) if (!BUILDINGS[t].wild) {
  const one = mean(q => play([[t, 1]], q)) - base; add(t, cost(t), one); if (BUILDINGS[t].animal || BUILDINGS[t].when || t === 'banya') { const five = mean(q => play([[t, 5]], q)) - base; add(`${t} 1→5`, upOf(t), five - one); }
}
// a közös munka hatása: ugyanaz a nyersanyag eladva, illetve feldolgozva
for (const [name, give, l] of [['orlo: liszt', { buza: 6 }, [['orlo', 1, 'liszt']]], ['orlo: orolt', { paprika: 4 }, [['orlo', 1, 'orolt']]], ['kemence: kenyer', { liszt: 4 }, [['kemence', 1, 'kenyer']]]]) add(name, l.reduce((n, [t]) => n + cost(t), 0), mean(q => play(l, q, give)) - mean(q => play([], q, give)));
// üzemek: az alapanyagot adó épület mellett, ahhoz képest, mintha az alapanyagot adná el
for (const [t, r, from] of [['sajt', 'sajt', 'tehen'], ['sajt', 'kecskesajt', 'kecske'], ['lekvaros', 'lekvar', 'gyumolcsos'], ['lekvaros', 'baracklekvar', 'gyumolcsos']]) add(`${t}: ${r}`, cost(t), mean(q => play([[from, 1], [t, 1, r]], q)) - mean(q => play([[from, 1]], q)));
for (const [t, r, from] of [['sajt', 'sajt', 'tehen'], ['lekvaros', 'lekvar', 'gyumolcsos']]) add(`${t} és ${from} 1→5`, upOf(t) + upOf(from), mean(q => play([[from, 5], [t, 5, r]], q)) - mean(q => play([[from, 1], [t, 1, r]], q)));
console.log('épület                 ár anyaggal   napi haszon   megtérülés (nap)   év'); for (const [n, c, g, d] of rows) console.log(n.padEnd(24) + String(c).padStart(9) + String(g).padStart(14) + String(d).padStart(17) + (d === '-' ? '' : (d / YEAR).toFixed(1).padStart(9)));
