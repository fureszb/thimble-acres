// A két nyelv szövegtára egyezzen: ugyanazok a kulcsok, minden mondat összeáll, és a kód csak létező szövegre hivatkozik.
import { readFileSync, readdirSync } from 'node:fs';
import { LANGS, L, setLang } from '../js/i18n.js';
import * as D from '../js/data.js';
import { Sim } from '../js/sim.js';

let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  HIBA:', m); } };
const { hu, en } = LANGS, goods = Object.keys(D.GOODS);
const arg = { q: 45, n: 1, k: 'buza', name: 'X', who: 'X', w: 6, d: 4, p: 12, max: 3, used: 10.5, cap: 300, days: 12, year: 2, day: 3, season: 'X', seasons: ['X', 'Y'], up: true, bees: true, text: 'Xy', mode: 'X', perk: 'Xy', list: [['ko', 4]], type: 'traktor', names: ['X', 'Y'], events: [['erett', 'buza'], ['kesz', 'silo'], ['szint', 'haz', 2], ['rossz', 'traktor'], ['elkelt', 'tej', 20]] };
const call = f => f(...(f === hu.partName || f === en.partName ? ['motor', 'traktor'] : 0) || f.toString().match(/^\(?([^)=]*)\)?\s*=>/)[1].split(',').map(a => a.trim()).filter(Boolean).map(a => arg[a] ?? '1'));

(function same(a, b, path) {
  ok(typeof a === typeof b && Array.isArray(a) === Array.isArray(b), `${path}: eltérő típus`);
  if (typeof a === 'function') {
    ok(a.length === b.length, `${path}: eltérő paraméterszám`);
    for (const [c, f] of [['hu', a], ['en', b]]) { const s = call(f); ok(typeof s === 'string' && s && !/undefined|NaN|\[object/.test(s), `${c} ${path}: ${s}`); if (c === 'en') ok(!/[áéíóöőúüűÁÉÍÓÖŐÚÜŰ]/.test(s), `magyar betű az angolban, ${path}: ${s}`); }
  } else if (a && typeof a === 'object') {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (path.startsWith('goods.') && k === 'of') continue; else if (!(k in a) || !(k in b)) ok(false, `${path}.${k}: csak az egyik nyelven van meg`); else same(a[k], b[k], path ? `${path}.${k}` : k);
  } else { ok(a !== '' && b !== '', `${path}: üres`); ok(!/[áéíóöőúüűÁÉÍÓÖŐÚÜŰ]/.test(b), `magyar betű az angolban, ${path}: ${b}`); }
})(hu, en, '');

// minden adatnak van neve mindkét nyelven, és a név követi a nyelvváltást
for (const c of ['hu', 'en']) {
  setLang(c);
  for (const [t, keys] of [['CROPS', ['name', 'note']], ['PRODUCTS', ['name']], ['BUILDINGS', ['name', 'info']], ['FIXED', ['name', 'info']], ['MACHINES', ['name', 'info']], ['CRAFTS', ['name']], ['GOALS', ['text', 'hint']]]) for (const k in D[t]) for (const key of keys) ok(D[t][k][key], `${c} ${t}.${k}.${key} hiányzik`);
  for (const k in D.FOLK) { ok(L.folk[k].asks.length === D.FOLK[k].asks.length, `${c} szomszéd kérései: ${k}`); for (const a of D.FOLK[k].asks) ok(a.act ? L.deeds[a.act] : D.GOODS[a.good], `${c} ${k}: ismeretlen kérés`); }
  for (const k in D.PARTS) for (const t of ['traktor', 'kombajn']) ok(L.partName(k, t) && L.partInfo[k], `${c} alkatrész: ${k}`);
  ok(L.story.length === D.CHAPTERS + 1, `${c} levelek száma`);
  for (const k in D.WEATHER) ok(L.weather[k], `${c} időjárás ${k}`);
  for (const k of goods) for (const q of [1, 2.5, 40]) ok(!/undefined|NaN/.test(L.qty(q, k) + L.amount(q, k) + L.per(q, k)), `${c} mennyiség ${k}`);
}
ok(en.qty(1, 'buza') === '1 sack of wheat' && en.qty(1, 'tojas') === '1 egg' && en.qty(14, 'tojas') === '14 eggs' && hu.qty(45, 'buza') === '45 q búza', 'mennyiségek alakja');

// a kód és a lap hivatkozásai
const read = f => readFileSync('js/' + f, 'utf8'), src = readdirSync('js').filter(f => f.endsWith('.js')).map(read).join('\n'), html = readFileSync('index.html', 'utf8');
for (const [, k] of (read('ui.js') + read('main.js') + read('world.js').replace(/\bu\.\w+/gi, '')).matchAll(/\b(?:U|L\.ui)\.(\w+)/g)) ok(k in hu.ui, `a kód nem létező szövegre hivatkozik: ui.${k}`);
for (const [, k] of src.matchAll(/\bL\.msg\.(\w+)/g)) ok(k in hu.msg, `a kód nem létező szövegre hivatkozik: msg.${k}`);
for (const [, k] of read('pwa.js').matchAll(/\bA\.(\w+)/g)) ok(k in hu.ui.app, `a kód nem létező szövegre hivatkozik: ui.app.${k}`);
for (const f of ['together.js', 'home.js']) { const src = read(f); for (const [, k] of src.matchAll(/\bL\.ui\.(\w+)/g)) ok(k in hu.ui, `${f}: nem létező szöveg: ui.${k}`); for (const [, k] of src.matchAll(f === 'home.js' ? /\b(?:U|L\.ui\.team)\.(\w+)/g : /\b(?:T|T\(\)|L\.ui\.team)\.(\w+)/g)) ok(k in hu.ui.team, `${f}: nem létező szöveg: ui.team.${k}`); }
for (const [, k] of read('lobby.js').matchAll(/\bK\.(\w+)/g)) ok(k in hu.ui.kozos, `a kód nem létező szövegre hivatkozik: ui.kozos.${k}`);
for (const [, k] of read('penz.js').matchAll(/\bU\.(\w+)/g)) ok(k in hu.ui, `penz.js: nem létező szöveg: ui.${k}`); for (const [, k] of read('penz.js').matchAll(/\bP\.(\w+)/g)) ok(k in hu.ui.penz, `penz.js: nem létező szöveg: ui.penz.${k}`); for (const k in hu.ui.penz.mire) ok(k in hu.ledger, `ismeretlen tétel: ${k}`);
for (const [, k] of html.matchAll(/data-ta?="(\w+)"/g)) ok(typeof hu.ui[k] === 'string', `a lap nem létező szövegre hivatkozik: ${k}`);
for (const [, k] of src.matchAll(/(?:spend|earn)\(.*?, '([^']+)'\)/g)) ok(k in hu.ledger, `névtelen könyvelési tétel: ${k}`);

// régi, név szerint mentett megrendelő is megmarad
setLang('en'); const old = new Sim().save(); old.orders = [{ id: 5, who: 'Csicsergő Piac', good: 'mez', qty: 10, pay: 1, left: 5 }];
ok(L.customers[new Sim(old).orders[0].who] === 'Chirpy Market', 'régi mentés megrendelője');

console.log(bad ? `${bad} hiba` : 'A két nyelv rendben.'); process.exit(bad ? 1 : 0);
