// Minden, amit egy játékos a tanyával tehet. Egyjátékos módban azonnal lefut, a közös farmon a szerver és minden játékos gépe
// ugyanabban a sorrendben futtatja, ezért csak a paramétereitől és a szimulációtól függhet. A paraméterek idegen gépről is jöhetnek.
import { inMap, isSide, PLOTS } from './map.js';
import { BUILDINGS, CROPS, GOODS, MACHINES, FOLK, FIELD_MAX, NATURE, MATERIAL, PARTS, WORK } from './data.js';
import { cleanName } from './share.js';
import { FURN, FLOORS, WALLS, RACES } from './team.js';

const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, tile = (i, j) => Number.isInteger(i) && Number.isInteger(j) && inMap(i, j), spot = (i, j) => tile(i, j) || isSide(i, j);
const num = v => typeof v === 'number' && Math.abs(v) <= 1, WHO = new Set(['vezet', 'leszall', 'kormany', 'mesterseg', 'kedvenc', 'verseny', 'versenyki', 'rajt', 'keve', 'porta', 'portastilus', 'portadisz', 'portavet', 'portaszed', 'portaontoz']), field = (s, id) => s.fields.find(f => f.id === id), any = (s, id) => s.buildings.find(b => b.id === id), herd = (s, id) => s.buildings.find(b => b.id === id && b.n && !b.left), house = (s, id) => s.buildings.find(b => b.id === id && !b.fixed), machine = (s, id) => s.machines.find(m => m.id === id), hand = (s, id) => s.hands.find(h => h.id === id);
const on = (o, fn) => o ? fn(o) : null, piece = (s, id, type) => s.buildings.find(b => b.id === id && b.type === type && !b.left);

export const COMMANDS = {
  // táblák
  tabla: (s, i, j, w, d) => tile(i, j) && int(w, 1, FIELD_MAX) && int(d, 1, FIELD_MAX) ? s.buildField(i, j, w, d) : null,
  vet: (s, id, k) => on(own(CROPS, k) && field(s, id), f => s.orderSow(f, k)),
  arat: (s, id, early) => on(field(s, id), f => s.orderHarvest(f, !!early)),
  aratmind: s => s.harvestAll(),
  allj: (s, id, v) => on(field(s, id), f => s.hold(f, !!v)),
  auto: (s, id, v) => on(field(s, id), f => { f.auto = !!v; if (v) s.orderHarvest(f); return true; }),
  pumpa: (s, id, v) => on(field(s, id), f => { f.pumpOn = !!v; return true; }),
  ontoz: (s, id) => on(field(s, id), f => { const was = f.irrig; s.installIrrig(f); return !was && f.irrig; }),
  tragya: (s, id) => on(field(s, id), f => s.spreadDung(f)),
  locsol: (s, id) => on(field(s, id), f => { s.water(f); return true; }),
  szunt: (s, id) => on(field(s, id), f => { s.removeField(f); return !s.fields.includes(f); }),
  // épületek, utak
  epit: (s, k, i, j) => own(BUILDINGS, k) && spot(i, j) ? s.build(k, i, j) : null,
  bont: (s, id) => on(house(s, id), b => !NATURE[b.type] && s.removeBuilding(b)),
  fa: (s, id) => on(house(s, id), b => !!NATURE[b.type] && s.removeBuilding(b)),
  vag: (s, id) => on(house(s, id), b => s.chop(b)),
  athelyez: (s, id, i, j) => spot(i, j) && on(field(s, id) || house(s, id), o => s.move(o, i, j)),
  szint: (s, id) => on(any(s, id), b => s.raise(b)),
  siet: (s, id) => on(any(s, id), b => s.hurry(b)),
  // déli földek
  fold: (s, p) => int(p, 0, PLOTS.length - 1) ? s.buyLand(p) : null,
  irt: (s, p) => int(p, 0, PLOTS.length - 1) ? s.clearLand(p) : null,
  // állatok
  etet: (s, id) => on(herd(s, id), b => s.feedHerd(b)),
  allatvesz: (s, id) => on(herd(s, id), b => s.buyAnimal(b)),
  allatelad: (s, id) => on(herd(s, id), b => s.sellAnimal(b)),
  // munkások
  felfogad: (s, job) => own(WORK.jobs, job) ? s.hire(job) : null,
  kirug: (s, id) => on(hand(s, id), h => s.fire(h)),
  munka: (s, id, job) => on(own(WORK.jobs, job) && hand(s, id), h => s.giveJob(h, job)),
  ut: (s, a, b, c, d) => tile(a, b) && tile(c, d) ? s.buildRoad(s.roadPath([a, b], [c, d])) : null,
  utbont: (s, i, j) => tile(i, j) ? s.removeRoad(i, j) : null,
  recept: (s, id, k) => on(house(s, id), b => own(BUILDINGS[b.type].proc || {}, k) && (b.rec = k, b.idle = false, true)),
  uzem: (s, id, v) => on(house(s, id), b => { b.off = !v; return true; }),
  // gépek
  gepvesz: (s, k) => own(MACHINES, k) ? s.buyMachine(k) : null,
  javit: (s, id, fast) => on(machine(s, id), m => s.repair(m, !!fast)),
  szerviz: (s, id) => on(machine(s, id), m => s.service(m)),
  fejleszt: (s, id, k) => on(own(PARTS, k) && machine(s, id), m => s.upgrade(m, k)),
  // piac, bank
  elad: (s, k, q) => own(GOODS, k) && typeof q === 'number' && q > 0 && q < 1e7 ? s.sell(k, q) : null,
  vesz: (s, k, q) => MATERIAL.includes(k) && int(q, 1, 999) ? s.buy(k, q) : null,
  teljesit: (s, id) => s.fulfil(id),
  felvesz: s => { const was = s.loan; s.borrow(); return s.loan > was; },
  torleszt: s => { const was = s.loan; s.repay(); return s.loan < was; },
  biztos: (s, v) => { s.insured = !!v; return true; },
  // szőlőhegy, erdő, halastó
  metsz: (s, id) => on(piece(s, id, 'szolo'), b => s.careVines(b)),
  borkap: (s, id, v) => on(piece(s, id, 'szolo'), b => { b.p.wine = !!v; return true; }),
  erdomod: (s, id, v) => on(int(v, 0, 2) && piece(s, id, 'erdo'), b => { b.p.mode = v; return true; }),
  telepit: (s, id) => on(piece(s, id, 'to'), b => s.stockPond(b)),
  halasz: (s, id) => on(piece(s, id, 'to'), b => s.fishPond(b)),
  // falu, séta
  segit: (s, k) => { if (!own(FOLK, k) || !s.help(k)) return null; if (s.visit?.who === k) s.visit = null; return true; },
  nevezes: (s, list) => Array.isArray(list) && list.length < 9 && list.every(k => own(GOODS, k)) ? s.enterFair(list) : null,
  simogat: (s, id) => { s.pet(id === null ? null : house(s, id)); return true; },
  tojas: (s, id) => on(house(s, id), b => s.collectEgg(b)),
  horgasz: s => s.hook(),
  himestojas: (s, c) => s.findEgg(c),
  roka: s => { const was = s.fox; s.foxDone(true, true); return !!was; },
  // gépvezetés: az első paraméter mindig a parancsot adó játékos
  vezet: (s, who, id) => on(machine(s, id), m => s.fleet.take(m, who)),
  leszall: (s, who) => s.fleet.leave(who),
  kormany: (s, who, turn, gas) => on(num(turn) && num(gas) && s.machines.find(m => m.by === who), m => { m.input = [turn, gas]; return true; }),
  // mesterség, kedvenc, versenyek: ezeknél is a játékos az első paraméter
  mesterseg: (s, who, k) => s.chooseTrade(who, k),
  kedvenc: (s, who, k) => s.choosePet(who, k),
  verseny: (s, who, k) => own(RACES, k) ? s.joinRace(who, k) : null,
  versenyki: (s, who) => s.leaveRace(who),
  rajt: (s, who) => s.startRace(who),
  keve: (s, who, c) => s.pickSheaf(who, c),
  // falusi utca: mindenki csak a saját portáját alakíthatja, a másét megöntözheti
  porta: (s, who, h) => s.foglal(who, h),
  portastilus: (s, who, mi, n) => s.stilus(who, mi, n),
  portadisz: (s, who, k, u, v, r) => s.diszit(who, k, u, v, r),
  portavet: (s, who, n, k) => s.ultetes(who, n, k),
  portaszed: (s, who, n) => s.szedes(who, n),
  portaontoz: (s, who, id) => int(id, 1, 1e9) ? s.kertontoz(who, id) : null,
  portaki: (s, id) => int(id, 1, 1e9) ? s.felszabadit(id) : null,
  portaajandek: (s, who, id, k) => s.ajandek(who, id, k),      // az üzenettel együtt a szerver adja ki
  // a ház berendezése
  butor: (s, k, i, j, r) => own(FURN, k) && int(i, 0, 20) && int(j, 0, 20) && int(r, 0, 3) ? s.furnish(k, i, j, r) : null,
  butormozgat: (s, id, i, j, r) => int(i, 0, 20) && int(j, 0, 20) && int(r, 0, 3) ? s.shift(id, i, j, r) : null,
  butorelad: (s, id) => s.unfurnish(id),
  szoba: (s, wall, floor) => int(wall, 0, WALLS - 1) && int(floor, 0, FLOORS - 1) ? s.paint(wall, floor) : null,
  // új nap a naptár szerint: a szerver, egyjátékos módban maga a játék adja ki
  ujnap: (s, day) => int(day, 1, 1e6) ? s.newTasks(day) : null,
  // más farmokkal: csak a szerver adhatja ki
  piacra: (s, k, q) => s.toMarket(k, q),
  piacvesz: (s, k, q, cost) => s.fromMarket(k, q, cost),
  piacvissza: (s, k, q) => s.fromMarket(k, q, 0),
  piacpenz: (s, k, q, sum) => { s.earn(sum, 'Farmok között'); return sum; },
  dij: (s, rank) => s.prize(rank),
  // tanya
  nev: (s, v) => { s.name = cleanName(v); s.emit('name'); return true; },
  mentoov: s => { if (!s.over || s.rescued) return null; s.rescue(); return true; },
};
// a közös farmon ezeket csak a farm gazdája teheti: egy félrekattintás ne vigye el mások munkáját
export const HOST = new Set(['szunt', 'bont', 'utbont', 'felvesz', 'nev', 'mentoov', 'portaki']);
export const SERVER = new Set(['piacra', 'piacvesz', 'piacvissza', 'piacpenz', 'dij', 'ujnap', 'portaajandek']);

export function run(s, name, a, host = true, who = 1) {
  if (!own(COMMANDS, name) || !Array.isArray(a) || a.length > 5 || (HOST.has(name) && !host) || (SERVER.has(name) && who !== 0) || (s.over && !['mentoov', 'leszall'].includes(name))) return null;
  s.who = who; try { return (WHO.has(name) ? COMMANDS[name](s, who, ...a) : COMMANDS[name](s, ...a)) || null; } finally { delete s.who; }      // amíg a parancs fut, tudni, kié az érdem
}

// mi kerüljön az eseménynaplóba: [mit, kivel vagy mivel, összeg]
const PLAIN = new Set(['ontoz', 'ut', 'bont', 'szunt', 'utbont', 'teljesit', 'felvesz', 'torleszt', 'mentoov', 'roka', 'javit', 'szerviz', 'halasz', 'fold', 'irt', 'athelyez', 'allj', 'kirug', 'dij', 'porta', 'portaki']);
export function note(s, name, a, r) {
  if (!r) return null;
  if (name === 'aratmind') return [name, null, r]; if (name === 'felfogad') return [name, a[0]]; if (name === 'munka') return [name, a[1]]; if (['piacra', 'piacvesz', 'piacvissza', 'piacpenz'].includes(name)) return [name, a[0], a[1]];
  if (name === 'vet') return [name, a[1]]; if (name === 'arat') return [name, field(s, a[0])?.crop]; if (name === 'elad') return [name, a[0], r]; if (name === 'tabla') return [name, null, a[2] * a[3]];
  if (['epit', 'gepvesz', 'segit', 'butor', 'mesterseg', 'verseny'].includes(name) || (name === 'kedvenc' && a[0])) return [name, a[0]]; if (['szint', 'siet', 'allatvesz', 'allatelad'].includes(name)) return [name, any(s, a[0])?.type]; if (name === 'vesz') return [name, a[0], r]; if (name === 'fejleszt' || name === 'vezet') return [name, machine(s, a[0])?.type]; if (name === 'nevezes') return [name, null, r];
  return PLAIN.has(name) ? [name] : null;
}
