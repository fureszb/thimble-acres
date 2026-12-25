// A játék összes hangolható adata egy helyen. A nevek és leírások a js/lang fájlokban vannak.
import { L } from './i18n.js';

export const DAY_SEC = 24;                // egy játéknap másodpercben, 1× sebességnél
export const SEASON_DAYS = 12;

// sow: vethető évszakok, grow: növekedési szorzó évszakonként; fam: vetésváltásnál azonos családnak számít,
// drain: ennyi talajerőt visz el egy aratás, depth: ekkora mennyiségtől feleződik az ára (a piac felvevőképessége)
export const CROPS = {
  buza:       { seed: 350,  days: 12, yield: 4, price: 420,  water: 0.75, sow: [0, 2],    grow: [1, 1, 0.8, 0.2],  hardy: true,  color: '#e0b13c', fam: 'gabona', drain: 9, depth: 480 },
  kukorica:   { seed: 480,  days: 13, yield: 5, price: 430,  water: 1.05, sow: [0, 1],    grow: [1, 1.05, 0.7, 0], color: '#f2c22e', fam: 'gabona', drain: 14, depth: 560 },
  napraforgo: { seed: 420,  days: 12, yield: 3, price: 760,  water: 0.85, sow: [0, 1],    grow: [1, 1.1, 0.6, 0],  bee: true, color: '#f6a81c', fam: 'olaj', drain: 13, depth: 300 },
  krumpli:    { seed: 520,  days: 9,  yield: 6, price: 340,  water: 1.0,  sow: [0, 1, 2], grow: [1, 0.9, 0.95, 0], color: '#b98a55', fam: 'gumo', drain: 10, depth: 560 },
  tok:        { seed: 450,  days: 13, yield: 4, price: 540,  water: 1.0,  sow: [0, 1],    grow: [0.9, 1, 1, 0],    bee: true, color: '#ee7a22', fam: 'kabak', drain: 11, depth: 380 },
  paprika:    { seed: 900,  days: 12, yield: 5, price: 690,  water: 1.5,  sow: [0, 1],    grow: [0.85, 1.15, 0.5, 0], bee: true, color: '#d8281e', fam: 'zoldseg', drain: 14, depth: 260 },
  levendula:  { seed: 1600, days: 13, yield: 2, price: 1080, water: 0.5,  sow: [0, 2],    grow: [1, 1, 0.5, 0],    hardy: true, bee: true, regrow: 0.12, cuts: 5, color: '#8a63c9', fam: 'evelo', drain: 7, depth: 170 },
  lucerna:    { seed: 300,  days: 9,  yield: 3, price: 270,  water: 0.7,  sow: [0, 1, 2], grow: [1, 1, 0.8, 0.1],  hardy: true, bee: true, regrow: 0.2, cuts: 4, color: '#5aa05a', fam: 'here', drain: -16, depth: 420 },
};
export const PRODUCTS = {
  tojas:  { price: 95,   color: '#f3dfc4', depth: 2200 },
  tej:    { price: 200,  color: '#f7f7f2', depth: 1600 },
  gyapju: { price: 780,  color: '#e9e2d2', depth: 200 },
  mez:    { price: 1450, color: '#eaa21a', depth: 90 },
  kecsketej: { price: 280, color: '#faf6ea', depth: 520 },
  gomba:  { price: 5200, color: '#5b4636', depth: 50 },
  barack: { price: 640,  color: '#f2a24a', depth: 260 },
  alma:   { price: 460,  color: '#cf3a2a', depth: 400 },
};
// feldolgozott áruk és a makettdarabok termékei
export const CRAFTS = {
  liszt:  { price: 660,  color: '#f4ecd8', depth: 210 },
  kenyer: { price: 92,   color: '#c98a45', depth: 1700 },
  orolt:  { price: 330,  color: '#c8321c', depth: 460 },
  sajt:   { price: 2700, color: '#f2c84b', depth: 140 },
  szolo:  { price: 900,  color: '#6a3b86', depth: 130 },
  bor:    { price: 800,  color: '#7a1f3d', depth: 160 },
  ronk:   { price: 720,  color: '#a9784a', depth: 70 },
  hal:    { price: 980,  color: '#8a94a0', depth: 90 },
  ko:     { price: 560,  color: '#9d9a93', depth: 80 },
  kecskesajt:  { price: 4500, color: '#f7f0dc', depth: 60 },
  lekvar:      { price: 1250, color: '#a8421f', depth: 220 },
  baracklekvar: { price: 1700, color: '#ee9a35', depth: 170 },
};
export const GOODS = { ...CROPS, ...PRODUCTS, ...CRAFTS };
// mennyi helyet foglal egy egység a raktárban
export const BULK = { tojas: 0.05, tej: 0.1, gyapju: 0.3, mez: 0.3, kenyer: 0.03, orolt: 0.1, sajt: 0.3, bor: 0.05, ronk: 0.25, hal: 0.2, ko: 0.25, kecsketej: 0.1, gomba: 0.2, barack: 0.4, alma: 0.4, kecskesajt: 0.3, lekvar: 0.15, baracklekvar: 0.15 };
export const MATERIAL = ['ronk', 'ko'], BUY = 1.6;       // építőanyag: a piacon is kapható, ennyiszeres áron

// amit a természet ad: n egység anyag, cost: napszámossal ennyibe kerül, hits: kézzel ennyi csapás, days: ennyi idő alatt nő fel az ültetett fa
export const NATURE = { fa: { good: 'ronk', n: 4, cost: 700, hits: 4, act: 'favag' }, szikla: { good: 'ko', n: 6, cost: 900, hits: 6, act: 'kofejt' } };
export const WINTER = { wood: 1.5, parts: 0.75, mood: 7, feed: 1.3 };      // télen könnyebb a favágás, olcsóbb a gépműhely, viszont fáznak és többet esznek az állatok
// days: ennyi napig épül, ronk és ko: ennyi anyag kell hozzá
// proc: naponta miből mit készít (több recept közül lehet választani), ch: ettől a fejezettől építhető
export const MANURE = { tyuk: 0.4, juh: 0.8, tehen: 2, kecske: 0.6, diszno: 1.2, lo: 1.6 };       // napi trágya udvaronként
export const BUILDINGS = {
  tyuk:    { w: 3, d: 3, cost: 38000,  days: 3, ronk: 12, ko: 4,  upkeep: 60,  animal: 'tyuk',  count: 6, out: { tojas: 14 },   feed: 1 },
  juh:     { w: 4, d: 3, cost: 60000,  days: 5, ronk: 20, ko: 8,  upkeep: 90,  animal: 'juh',   count: 5, out: { gyapju: 2.4 }, feed: 1.5 },
  tehen:   { w: 4, d: 4, cost: 130000, days: 8, ronk: 35, ko: 25, upkeep: 160, animal: 'tehen', count: 4, out: { tej: 17 },     feed: 3 },
  kecske:  { w: 3, d: 3, cost: 56000,  days: 4, ronk: 18, ko: 6,  upkeep: 80,  animal: 'kecske', count: 4, out: { kecsketej: 7 }, feed: 1.1 },
  diszno:  { w: 4, d: 3, cost: 90000,  days: 6, ronk: 28, ko: 14, upkeep: 110, animal: 'diszno', count: 4, out: { gomba: 0.6 },   feed: 2.2 },
  lo:      { w: 4, d: 4, cost: 110000, days: 7, ronk: 40, ko: 15, upkeep: 150, animal: 'lo',    count: 3, ride: 1050, feed: 1.8 },
  gyumolcsos: { w: 4, d: 4, cost: 78000, days: 6, ronk: 10, ko: 6, upkeep: 70, out: { barack: 6, alma: 10 }, when: { barack: 1, alma: 2 } },
  mehes:   { w: 2, d: 1, cost: 24000,  days: 2, ronk: 8,  ko: 0,  upkeep: 20,  range: 6, out: { mez: 0.9 }, bee: true },
  silo:    { w: 2, d: 2, cost: 45000,  days: 5, ronk: 15, ko: 25, upkeep: 40,  storage: 250 },
  szelkut: { w: 1, d: 1, cost: 36000,  days: 3, ronk: 10, ko: 8,  upkeep: 20,  pump: true },
  orlo:    { w: 3, d: 2, cost: 52000,  days: 6, ronk: 25, ko: 20, upkeep: 90,  ch: 3, proc: { liszt: { in: { buza: 6 }, out: 5 }, orolt: { in: { paprika: 4 }, out: 14 } } },
  kemence: { w: 3, d: 2, cost: 85000,  days: 7, ronk: 20, ko: 35, upkeep: 150, ch: 3, proc: { kenyer: { in: { liszt: 4 }, out: 42 } } },
  sajt:    { w: 3, d: 2, cost: 95000,  days: 8, ronk: 25, ko: 30, upkeep: 160, ch: 3, proc: { sajt: { in: { tej: 17 }, out: 2 }, kecskesajt: { in: { kecsketej: 7 }, out: 0.8 } } },
  lekvaros: { w: 3, d: 2, cost: 78000, days: 6, ronk: 22, ko: 20, upkeep: 110, ch: 3, proc: { lekvar: { in: { alma: 8 }, out: 5 }, baracklekvar: { in: { barack: 6 }, out: 4 } } },
  banya:   { w: 2, d: 2, cost: 20000,  days: 4, ronk: 40, ko: 0,  upkeep: 120, out: { ko: 3.5 } },
  fa:      { w: 1, d: 1, cost: 1500,   days: 10, upkeep: 0,   deco: true },
  szikla:  { w: 1, d: 1, cost: 0,      upkeep: 0,   wild: true },
  golya:   { w: 1, d: 1, cost: 9000,   days: 1, ronk: 4, ko: 0, upkeep: 0,   deco: true },
  bala:    { w: 1, d: 1, cost: 800,    upkeep: 0,   deco: true },
  viragos: { w: 1, d: 1, cost: 1200,   upkeep: 0,   deco: true },
  // ajándékok: ünnepen vagy a heti rangsorban nyerhetők, pénzért nem kaphatók
  himes:   { w: 1, d: 1, cost: 0, upkeep: 0, deco: true, gift: true },
  koszoru: { w: 1, d: 1, cost: 0, upkeep: 0, deco: true, gift: true },
  fenyo:   { w: 1, d: 1, cost: 0, upkeep: 0, deco: true, gift: true },
  kupa:    { w: 1, d: 1, cost: 0, upkeep: 0, deco: true, gift: true },
};
// épületszintek: cost, mat, days: a következő szint ára, anyaga és ideje az alapárhoz képest; a ház szintje szabja meg a többiét és az építők számát
export const LEVEL = { max: 5, prod: 0.45, cost: [0.6, 1.1, 1.9, 3.2], mat: [1, 1.8, 3, 5], days: [1.2, 1.8, 2.6, 3.6], crew: [2, 3, 3, 4, 5], store: 0.4, proc: 0.35, mine: 0.6, fruit: 0.35, honey: 0.35, yard: 0.08, room: 2, upkeep: 0.2, home: 100, pump: 0.08 };
export const HURRY = 2600;                 // ennyibe kerül egy építkezés minden hátralévő napja, ha siettetik
export const REPAIR_SHED = 0.15;           // a gépszín szintenként ennyivel gyorsabban dolgozik
// előre elhelyezett, nem bontható
export const FIXED = {
  haz:    { w: 3, d: 2, cost: 200000, days: 6, ronk: 40, ko: 35 },
  gepszin:{ w: 5, d: 2, cost: 110000, days: 5, ronk: 30, ko: 20 },
  gemes:  { w: 1, d: 1 },
  malom:  { w: 2, d: 2 },
};

export const MACHINES = {
  traktor: { cost: 110000, max: 3, upkeep: 110, speed: 2.1, does: 'sow',     thirst: 1,   service: 2600 },
  kombajn: { cost: 170000, max: 2, upkeep: 170, speed: 1.9, does: 'harvest', thirst: 1.5, service: 3900 },
};

// állatok: ára, naponta ekkora eséllyel születik kicsi, ha jó a kedvük, és ennyi napig nő
export const HERD = { tyuk: { price: 1800, born: 0.32 }, juh: { price: 9000, born: 0.16 }, tehen: { price: 30000, born: 0.09 }, kecske: { price: 8000, born: 0.2 }, diszno: { price: 13000, born: 0.2 }, lo: { price: 36000, born: 0.07 } }, CUB = 6;
export const ANIMALS = Object.keys(HERD), RAINY = 0.35;      // rossz időben ennyien jönnek lovagolni
// munkások: egyszerre annyi, amennyit a ház szintje enged; hire: felvétel, wage: napibér, n: ennyi udvar, kannányi víz, illetve csempe jut egy napra
export const WORK = { max: [1, 2, 3, 4, 5], hire: 5000, jobs: { etet: { wage: 700, n: 4 }, locsol: { wage: 600, n: 6 }, arat: { wage: 800, n: 16 } } };
// ünnepek: melyik évszak hányadik napján, hány napig; need: ennyi kell az ajándékhoz
export const FEST = {
  husvet:    { season: 0, from: 5, days: 4, eggs: 12, need: 8, gift: 'himes', reward: 6000 },
  aratobal:  { season: 1, from: 8, days: 5, need: 40, gift: 'koszoru', reward: 12000 },
  karacsony: { season: 3, from: 5, days: 5, need: 40000, gift: 'fenyo', reward: 12000, price: 1.25, goods: ['mez', 'kenyer', 'sajt', 'bor', 'hal', 'kecskesajt', 'lekvar', 'baracklekvar'] },
};
export const WEEKLY = [40000, 25000, 15000];      // a heti rangsor első három helyének pénzdíja
export const MOOD = { start: 55, rest: 45, pet: 22, feed: 18, breed: 62, hot: 6 };      // kedv: magától ide tér vissza, simogatás, kézi etetés, ettől szaporodnak
// megvásárolható déli földek: ár aszerint, hányadik; tax: napi adó
export const LANDS = { cost: [60000, 90000, 140000, 200000, 280000, 380000], tax: 90 };
export const COST = { fieldTile: 900, irrigTile: 750, irrigDay: 20, clearTree: 700, feedPrice: 1.25, roadTile: 600, farmDay: 600, landTile: 6, fuel: 24, dung: 130, insure: 6 };
export const SOIL = { start: 78, rest: 0.6, grow: 0.12, dung: 22, dungTile: 0.3, repeat: [0.78, 0.62] };
export const SAT = 0.1;                   // naponta a telítettség ekkora része múlik el
// cost: működési költségek, price: árak, risk: viharkár, brk: lerobbanás
export const DIFF = {
  konnyu:  { money: 170000, cost: 0.7,  price: 1.08, risk: 0.6, brk: 0.5 },
  kozepes: { money: 120000, cost: 1,    price: 1,    risk: 1,   brk: 1 },
  nehez:   { money: 100000, cost: 1.25, price: 0.96, risk: 1.4, brk: 1.4 },
};
// a gépek haladása: az úton teljes tempó, a füvön csak döcögnek, sárban még lassabban
export const GROUND = { off: 0.24, mud: 0.68, work: 0.72 };
// egy csempényi út fogyasztása (liter) és kopása
export const RUN = { road: { fuel: 0.5, wear: 0.15 }, off: { fuel: 1.4, wear: 0.55 }, work: { fuel: 1.6, wear: 0.25 } };
export const BREAK = { base: 0.0009, grace: 9, cost: [0.035, 0.075], days: 2, fast: 1.7 };   // esély csempénként, türelmi napok, a javítás ára a gép árához képest
export const ROAD_PACE = 12;              // ennyi csempe út készül el naponta
export const FIELD_MIN = 2, FIELD_MAX = 9;
export const BASE_STORAGE = 300;
export const LOAN = { step: 50000, max: 400000, daily: 0.0025 };

export const WEATHER = {
  napos:  { evap: 1.15, rain: 0 },
  felhos: { evap: 0.75, rain: 0 },
  eso:    { evap: 0.2,  rain: 30 },
  vihar:  { evap: 0.2,  rain: 42 },
  hoseg:  { evap: 1.9,  rain: 0 },
  ho:     { evap: 0.2,  rain: 5 },
  jeg:    { evap: 0.3,  rain: 24 },
};
export const WEATHER_ODDS = [
  { napos: 40, felhos: 25, eso: 29, vihar: 4, jeg: 2 },
  { napos: 42, hoseg: 20, felhos: 14, eso: 14, vihar: 7, jeg: 3 },
  { napos: 30, felhos: 32, eso: 33, vihar: 5 },
  { napos: 25, felhos: 33, ho: 42 },
];
export const EVAP = [7, 12, 6, 2];

// a tanya mellé vehető makettdarabok
export const PIECES = {
  szolo: { cost: 240000, days: 4, upkeep: 260, ch: 4, care: 9000, yield: 42, from: 3, to: 9, wine: 4 },          // szüret az ősz 4–9. napján, egy q szőlőből 4 palack bor
  erdo:  { cost: 160000, days: 3, upkeep: 120, ch: 4, modes: [{ logs: 0, grow: 1.2 }, { logs: 1.6, grow: 0.15 }, { logs: 4.6, grow: -1.5 }] },
  to:    { cost: 150000, days: 4, upkeep: 110, ch: 4, fry: 12000, feed: 0.8, grow: 2.3, max: 95 },
};
// alkatrészek, mindegyik öt szinten: a számok az 1–5. szint hatásai
export const PARTS = {
  motor:  { speed: [1, 1.22, 1.49, 1.62, 1.75], fuel: [1, 0.85, 0.72, 0.65, 0.58] },      // tempó, fogyasztás
  kerek:  { off: [1, 1.35, 1.82, 2.2, 2.6] },                 // tempó út nélkül
  eszkoz: { work: [1, 1.12, 1.25, 1.4, 1.55], yield: [0, 0.03, 0.06, 0.09, 0.12] },       // eke, illetve vágóasztal: munkatempó, termés
  tank:   { size: [45, 65, 90, 125, 170] },                   // liter; üresen a gép megáll tankolni
  alvaz:  { wear: [1, 0.72, 0.52, 0.42, 0.34] },              // kopás, és vele a lerobbanás
  fulke:  { mud: [0, 0.3, 0.55, 0.8, 1], hand: [0, 0.02, 0.04, 0.06, 0.08] },             // rossz időben is tempós, kézzel vezetve több a termés
};
export const UPGRADE = { cost: [0.07, 0.11, 0.2, 0.32], days: [1, 1.6, 2.6, 4], max: 3, top: 5, refill: 0.4 };      // a gép árához képest; max: ezt a szintet kérik a célok; refill: ennyi nap egy tankolás

// szomszédok: egymás után öt kérésük van; good: hozz ennyi árut, act: végezd el ennyiszer kézzel
export const FOLK = {
  juli:  { asks: [{ ch: 2, good: 'tojas', n: 30 }, { ch: 2, act: 'tojas', n: 8 }, { ch: 3, good: 'liszt', n: 10 }, { ch: 4, good: 'kenyer', n: 80 }, { ch: 5, good: 'mez', n: 5 }] },
  pista: { asks: [{ ch: 2, act: 'hajt', n: 12 }, { ch: 2, good: 'krumpli', n: 30 }, { ch: 3, act: 'hajt', n: 40 }, { ch: 4, good: 'orolt', n: 14 }, { ch: 5, good: 'ronk', n: 10 }] },
  erzsi: { asks: [{ ch: 2, act: 'simogat', n: 6 }, { ch: 2, good: 'gyapju', n: 6 }, { ch: 3, good: 'tej', n: 40 }, { ch: 4, good: 'sajt', n: 4 }, { ch: 5, act: 'roka', n: 1 }] },
  bence: { asks: [{ ch: 2, act: 'locsol', n: 8 }, { ch: 2, act: 'horgasz', n: 3 }, { ch: 3, good: 'napraforgo', n: 20 }, { ch: 4, good: 'tok', n: 10 }, { ch: 5, act: 'horgasz', n: 8 }] },
};
export const FRIEND = 3;                  // ennyi szívtől segít a szomszéd: Juli néni a kemencénél, Pista bácsi a javításnál, Erzsi az állatoknál, Bence a tojásoknál
export const HAND = { nest: 5, egg: 2, can: 10, water: 72, bites: 3, care: 1.08 };      // fészkenként ennyi tojáskupac, kannányi víz, napi kapás; kézi munkával ennyivel több a termés
export const FAIR = { from: 6, days: 3, price: 1.15, prize: [45000, 22000, 10000], show: { tojas: 20, tej: 10, gyapju: 2, mez: 2, liszt: 4, kenyer: 20, orolt: 6, sajt: 1, szolo: 4, bor: 6, ronk: 2, hal: 3, kecsketej: 8, gomba: 1, kecskesajt: 1, lekvar: 4, baracklekvar: 4 },
  points: { tok: 18, levendula: 17, paprika: 16, tojas: 17, tej: 17, gyapju: 19, mez: 22, liszt: 18, orolt: 22, kenyer: 25, szolo: 20, sajt: 29, bor: 31, ronk: 14, hal: 20, kecsketej: 17, gomba: 27, barack: 16, alma: 15, kecskesajt: 30, lekvar: 25, baracklekvar: 27 } };      // vásár ősszel; a fel nem sorolt termény 5 egység és 14 pont

// egy átlagos megrendelés mennyisége
export const ORDER = { tojas: 60, tej: 80, gyapju: 14, mez: 7, liszt: 22, kenyer: 130, orolt: 40, sajt: 6, bor: 45, ronk: 16, hal: 20, kecsketej: 45, gomba: 5, barack: 28, alma: 40, kecskesajt: 5, lekvar: 22, baracklekvar: 18 };

const stock = (s, k) => s.stats.made?.[k] || 0;      // eddig összesen ennyi készült belőle
// ch: fejezet; egy fejezet céljai tetszőleges sorrendben teljesíthetők
export const GOALS = [
  { id: 'vetes',   ch: 1, reward: 5000,   check: s => s.stats.sown >= 1 },
  { id: 'aratas',  ch: 1, reward: 8000,   check: s => s.stats.harvests >= 1 },
  { id: 'eladas',  ch: 1, reward: 8000,   check: s => s.stats.sales >= 30000 },
  { id: 'ujtabla', ch: 1, reward: 8000,   check: s => s.stats.fieldsMade >= 1 },
  { id: 'rendel',  ch: 2, reward: 12000,  check: s => s.stats.orders >= 1 },
  { id: 'seta',    ch: 2, reward: 6000,   check: s => s.stats.pets >= 1 },
  { id: 'ontozes', ch: 2, reward: 12000,  check: s => s.fields.some(f => f.irrig) },
  { id: 'allat',   ch: 2, reward: 25000,  check: s => s.herds() >= 2 },
  { id: 'segit',   ch: 2, reward: 10000,  uj: 1, check: s => s.helped >= 1 },
  { id: 'favago',  ch: 2, reward: 10000,  uj: 2, check: s => (s.stats.cut || 0) >= 10 },
  { id: 'haz2',    ch: 3, reward: 30000,  uj: 2, check: s => s.level('haz') >= 2 },
  { id: 'fajta',   ch: 3, reward: 30000,  check: s => s.stats.kinds.length >= 5 },
  { id: 'vagyon',  ch: 3, reward: 40000,  check: s => s.money >= 250000 && s.loan === 0 },
  { id: 'ut',      ch: 3, reward: 10000,  check: s => s.roads.size >= 14 },
  { id: 'valtas',  ch: 3, reward: 15000,  check: s => (s.stats.turns || 0) >= 4 },
  { id: 'orlo',    ch: 3, reward: 20000,  check: s => s.has('orlo') },
  { id: 'kezi',    ch: 3, reward: 15000,  uj: 1, check: s => (s.stats.hand.hajt || 0) >= 24 },
  { id: 'munkas',  ch: 3, reward: 15000,  uj: 3, check: s => s.hands.length >= 1 },
  { id: 'kenyer',  ch: 4, reward: 35000,  check: s => stock(s, 'kenyer') >= 600 },
  { id: 'sajt',    ch: 4, reward: 35000,  check: s => stock(s, 'sajt') >= 40 },
  { id: 'gep2',    ch: 4, reward: 25000,  check: s => s.machines.some(m => m.lvl > 1) },
  { id: 'darab',   ch: 4, reward: 40000,  check: s => Object.values(s.pieces).some(p => !p.left) },
  { id: 'fold',    ch: 4, reward: 30000,  uj: 2, check: s => s.lands.length >= 1 },
  { id: 'szuret',  ch: 5, reward: 50000,  check: s => stock(s, 'bor') >= 200 },
  { id: 'ronk',    ch: 5, reward: 40000,  check: s => stock(s, 'ronk') >= 100 },
  { id: 'hal',     ch: 5, reward: 40000,  check: s => stock(s, 'hal') >= 100 },
  { id: 'negyallat', ch: 5, reward: 40000, check: s => s.herds() >= 3 && s.has('mehes') },
  { id: 'kicsi',   ch: 5, reward: 25000,  uj: 2, check: s => (s.stats.born || 0) >= 6 },
  { id: 'lekvar',  ch: 5, reward: 40000,  uj: 3, check: s => stock(s, 'lekvar') + stock(s, 'baracklekvar') >= 50 },
  { id: 'vasar',   ch: 6, reward: 30000,  uj: 1, check: s => s.stats.fairBest > 0 && s.stats.fairBest <= 3 },
  { id: 'baratok', ch: 6, reward: 60000,  uj: 1, check: s => Object.keys(FOLK).every(k => s.friend(k)) },
  { id: 'pecas',   ch: 6, reward: 15000,  uj: 1, check: s => (s.stats.hand.horgasz || 0) >= 25 },
  { id: 'banya',   ch: 6, reward: 30000,  uj: 2, check: s => (s.stats.mined || 0) >= 150 },
  { id: 'unnep',   ch: 6, reward: 40000,  uj: 3, check: s => (s.stats.gifts || 0) >= 1 },
  { id: 'hirnev',  ch: 7, reward: 60000,  check: s => s.reputation >= 5 && s.stats.orders >= 25 },
  { id: 'gyoztes', ch: 7, reward: 60000,  uj: 1, check: s => s.stats.fairWins >= 2 },
  { id: 'flotta',  ch: 7, reward: 60000,  check: s => s.machines.filter(m => m.lvl >= UPGRADE.max).length >= 3 },
  { id: 'tartalek', ch: 7, reward: 100000, check: s => s.money >= 4000000 && s.loan === 0 },
  { id: 'birtok',  ch: 8, reward: 150000, uj: 2, check: s => s.lands.length >= LANDS.cost.length },
  { id: 'kuria',   ch: 8, reward: 200000, uj: 2, check: s => s.level('haz') >= LEVEL.max },
  { id: 'csodagep', ch: 8, reward: 100000, uj: 2, check: s => s.machines.some(m => Object.values(m.parts).every(v => v >= UPGRADE.top)) },
  { id: 'otallat', ch: 8, reward: 100000, uj: 3, check: s => s.herds() >= 5 },
  { id: 'csorda',  ch: 8, reward: 100000, uj: 2, check: s => s.heads() >= 60 },
];
export const PIECE_START = { szolo: { care: false, must: 0, wine: true, health: 100 }, erdo: { mode: 1, health: 100 }, to: { fish: 0 } };      // egy frissen vett darab állapota
export const CHAPTERS = 8;

// a nevek mindig az éppen választott nyelven olvashatók: CROPS.buza.name, BUILDINGS.tyuk.info, GOALS[0].text
const texts = (table, pick, ...keys) => { for (const k in table) for (const key of keys) Object.defineProperty(table[k], key, { get: () => pick()[table[k].id || k][key] }); };
texts(GOODS, () => L.goods, 'name', 'note'); texts(BUILDINGS, () => L.buildings, 'name', 'info'); texts(FIXED, () => L.fixed, 'name', 'info');
texts(PIECES, () => L.pieces, 'name', 'info'); texts(MACHINES, () => L.machines, 'name', 'info'); texts(GOALS, () => L.goals, 'text', 'hint');
