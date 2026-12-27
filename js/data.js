// A játék összes hangolható adata egy helyen. A nevek és leírások a js/lang fájlokban vannak.
import { L } from './i18n.js';
import { WING } from './map.js';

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
  zab:        { seed: 300,  days: 10, yield: 4, price: 390,  water: 0.7,  sow: [0],       grow: [1, 1, 0.6, 0.1],  color: '#e3cf8c', fam: 'gabona', drain: 7, depth: 400 },
  repce:      { seed: 380,  days: 13, yield: 3, price: 710,  water: 0.8,  sow: [0, 2],    grow: [1.1, 1, 0.9, 0.2], hardy: true, bee: true, color: '#f2dc2e', fam: 'olaj', drain: 12, depth: 320 },
  cukorrepa:  { seed: 430,  days: 13, yield: 8, price: 280,  water: 1.1,  sow: [0, 1],    grow: [1, 1, 0.9, 0],    color: '#efe3d0', fam: 'gumo', drain: 14, depth: 760 },
  paradicsom: { seed: 850,  days: 11, yield: 6, price: 560,  water: 1.45, sow: [0, 1],    grow: [0.85, 1.15, 0.5, 0], bee: true, color: '#e2341f', fam: 'zoldseg', drain: 13, depth: 310 },
  hagyma:     { seed: 380,  days: 9,  yield: 5, price: 420,  water: 0.75, sow: [0, 1],    grow: [1, 1, 0.8, 0],    color: '#c9803a', fam: 'hagyma', drain: 8, depth: 400 },
  kaposzta:   { seed: 400,  days: 11, yield: 5, price: 430,  water: 1.1,  sow: [0, 1, 2], grow: [0.9, 0.85, 1.15, 0.15], hardy: true, color: '#9ccb6a', fam: 'kaposzta', drain: 12, depth: 420 },
  borso:      { seed: 360,  days: 8,  yield: 3, price: 560,  water: 0.95, sow: [0, 1],    grow: [1.1, 0.8, 0.8, 0], bee: true, color: '#6fbf3f', fam: 'here', drain: -10, depth: 270 },
  dinnye:     { seed: 600,  days: 12, yield: 5, price: 560,  water: 1.25, sow: [0, 1],    grow: [0.8, 1.2, 0.3, 0], bee: true, color: '#2f8f45', fam: 'kabak', drain: 12, depth: 350 },
  eper:       { seed: 1500, days: 11, yield: 2, price: 1250, water: 1.2,  sow: [0, 2],    grow: [1.1, 1, 0.6, 0],  hardy: true, bee: true, regrow: 0.15, cuts: 4, color: '#e0263a', fam: 'evelo', drain: 8, depth: 200 },
};
export const STRAW = ['buza', 'kukorica', 'zab'];      // ezek tarlóján marad bálázható szalma
// gyümölcsök: mindegyiknek saját kertje van; season: ekkor érik, n: naponta ennyi terem, kind: a fa alakja
export const FRUITS = {
  alma:       { price: 460,  color: '#cf3a2a', depth: 400, season: 2, n: 10, cost: 40000 },
  barack:     { price: 640,  color: '#f2a24a', depth: 260, season: 1, n: 6,  cost: 40000 },
  kajszi:     { price: 700,  color: '#f6b33c', depth: 240, season: 1, n: 5.5, cost: 40000 },
  korte:      { price: 520,  color: '#c9cf4a', depth: 340, season: 2, n: 8,  cost: 39000 },
  szilva:     { price: 500,  color: '#54407f', depth: 360, season: 2, n: 8,  cost: 38000 },
  cseresznye: { price: 950,  color: '#b3122e', depth: 180, season: 0, n: 4,  cost: 42000 },
  meggy:      { price: 780,  color: '#d8203a', depth: 220, season: 1, n: 5,  cost: 40000 },
  dio:        { price: 1450, color: '#9a7446', depth: 130, season: 2, n: 3,  cost: 46000 },
  malna:      { price: 1350, color: '#d63a6a', depth: 130, season: 1, n: 3,  cost: 40000, bush: true },
  ribizli:    { price: 980,  color: '#c21f2f', depth: 180, season: 1, n: 4,  cost: 36000, bush: true },
};
export const PRODUCTS = {
  tojas:  { price: 95,   color: '#f3dfc4', depth: 2200 },
  tej:    { price: 200,  color: '#f7f7f2', depth: 1600 },
  gyapju: { price: 780,  color: '#e9e2d2', depth: 200 },
  mez:    { price: 1450, color: '#eaa21a', depth: 90 },
  kecsketej: { price: 280, color: '#faf6ea', depth: 520 },
  gomba:  { price: 5200, color: '#5b4636', depth: 50 },
  kacsatojas: { price: 170, color: '#cfe0d2', depth: 1100 },
  toll:   { price: 1150, color: '#fbfaf4', depth: 120 },
  angora: { price: 1700, color: '#e4dcd6', depth: 90 },
  bivalytej: { price: 330, color: '#fdfaf0', depth: 900 },
  alpaka: { price: 1750, color: '#c99f6d', depth: 130 },
  szalma: { price: 260,  color: '#e2bf62', depth: 300 },
};
for (const k in FRUITS) PRODUCTS[k] = { price: FRUITS[k].price, color: FRUITS[k].color, depth: FRUITS[k].depth };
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
  kajszilekvar: { price: 1600, color: '#f0a92e', depth: 170 },
  szilvalekvar: { price: 1400, color: '#3f2a52', depth: 200 },
  ribizlilekvar: { price: 1650, color: '#a5162a', depth: 160 },
  napraolaj:   { price: 700,  color: '#f3c93a', depth: 300 },
  repceolaj:   { price: 580,  color: '#e6d25a', depth: 330 },
  cukor:       { price: 560,  color: '#ffffff', depth: 360 },
  muzli:       { price: 520,  color: '#c99a5a', depth: 330 },
  teszta:      { price: 480,  color: '#f0cf6a', depth: 330 },
  suti:        { price: 260,  color: '#c77b3e', depth: 900 },
  kifli:       { price: 270,  color: '#a9713a', depth: 850 },
  torta:       { price: 2400, color: '#f3c1cf', depth: 90 },
  bivalysajt:  { price: 4200, color: '#fffdf2', depth: 70 },
  fonal:       { price: 520,  color: '#e4d8bd', depth: 260 },
  angorafonal: { price: 680,  color: '#d9b9c6', depth: 200 },
  parna:       { price: 1050, color: '#e9eef6', depth: 130 },
  alpakasal:   { price: 1250, color: '#b5794a', depth: 130 },
  almale:      { price: 420,  color: '#d9a13c', depth: 420 },
  meggyle:     { price: 520,  color: '#a3142f', depth: 360 },
  szorp:       { price: 700,  color: '#d63a6a', depth: 260 },
  savkaposzta: { price: 270,  color: '#d9dca0', depth: 500 },
  lecso:       { price: 480,  color: '#d9482a', depth: 340 },
  fusthal:     { price: 2100, color: '#8a5a34', depth: 90 },
  deszka:      { price: 760,  color: '#d2a56c', depth: 110 },
};
export const GOODS = { ...CROPS, ...PRODUCTS, ...CRAFTS };
// mennyi helyet foglal egy egység a raktárban
export const BULK = { tojas: 0.05, tej: 0.1, gyapju: 0.3, mez: 0.3, kenyer: 0.03, orolt: 0.1, sajt: 0.3, bor: 0.05, ronk: 0.25, hal: 0.2, ko: 0.25, kecsketej: 0.1, gomba: 0.2, barack: 0.4, alma: 0.4, kecskesajt: 0.3, lekvar: 0.15, baracklekvar: 0.15,
  kacsatojas: 0.06, toll: 0.5, angora: 0.3, bivalytej: 0.1, alpaka: 0.3, szalma: 0.4, kajszilekvar: 0.15, szilvalekvar: 0.15, ribizlilekvar: 0.15, napraolaj: 0.1, repceolaj: 0.1, cukor: 0.12, muzli: 0.1, teszta: 0.1, suti: 0.04, kifli: 0.04, torta: 0.3, bivalysajt: 0.3, fonal: 0.08, angorafonal: 0.08, parna: 0.3, alpakasal: 0.1, almale: 0.1, meggyle: 0.1, szorp: 0.08, savkaposzta: 0.1, lecso: 0.1, fusthal: 0.2, deszka: 0.2 };
for (const k in FRUITS) BULK[k] = 0.4;
export const WHOLE = new Set(['kenyer', 'bor', 'suti', 'kifli', 'torta', 'fonal', 'angorafonal', 'parna', 'alpakasal', 'almale', 'meggyle', 'szorp', 'napraolaj', 'repceolaj', 'savkaposzta', 'lecso']);      // darabra készül, nincs belőle fél
export const MATERIAL = ['ronk', 'ko', 'deszka'], BUY = 1.6;       // építőanyag: a piacon is kapható, ennyiszeres áron

// amit a természet ad: n egység anyag, cost: napszámossal ennyibe kerül, hits: kézzel ennyi csapás, days: ennyi idő alatt nő fel az ültetett fa
export const NATURE = { fa: { good: 'ronk', n: 4, cost: 700, hits: 4, act: 'favag' }, szikla: { good: 'ko', n: 6, cost: 900, hits: 6, act: 'kofejt' } };
export const WINTER = { wood: 1.5, parts: 0.75, mood: 7, feed: 1.3 };      // télen könnyebb a favágás, olcsóbb a gépműhely, viszont fáznak és többet esznek az állatok
// days: ennyi napig épül, ronk és ko: ennyi anyag kell hozzá
// proc: naponta miből mit készít (több recept közül lehet választani), ch: ettől a fejezettől építhető
export const MANURE = { tyuk: 0.4, juh: 0.8, tehen: 2, kecske: 0.6, diszno: 1.2, lo: 1.6, kacsa: 0.4, liba: 0.5, nyul: 0.4, bivaly: 2.2, alpaka: 0.9 };       // napi trágya udvaronként
export const BUILDINGS = {
  tyuk:    { w: 3, d: 3, cost: 38000,  days: 3, ronk: 12, ko: 4,  upkeep: 60,  animal: 'tyuk',  count: 6, out: { tojas: 14 },   feed: 1 },
  juh:     { w: 4, d: 3, cost: 60000,  days: 5, ronk: 20, ko: 8,  upkeep: 90,  animal: 'juh',   count: 5, out: { gyapju: 2.4 }, feed: 1.5 },
  tehen:   { w: 4, d: 4, cost: 130000, days: 8, ronk: 35, ko: 25, upkeep: 160, animal: 'tehen', count: 4, out: { tej: 17 },     feed: 3 },
  kecske:  { w: 3, d: 3, cost: 56000,  days: 4, ronk: 18, ko: 6,  upkeep: 80,  animal: 'kecske', count: 4, out: { kecsketej: 7 }, feed: 1.1 },
  diszno:  { w: 4, d: 3, cost: 90000,  days: 6, ronk: 28, ko: 14, upkeep: 110, animal: 'diszno', count: 4, out: { gomba: 0.6 },   feed: 2.2 },
  lo:      { w: 4, d: 4, cost: 110000, days: 7, ronk: 40, ko: 15, upkeep: 150, animal: 'lo',    count: 3, ride: 1050, feed: 1.8 },
  kacsa:   { w: 3, d: 3, cost: 46000,  days: 3, ronk: 14, ko: 6,  upkeep: 65,  animal: 'kacsa', count: 6, out: { kacsatojas: 8 }, feed: 1.1 },
  liba:    { w: 3, d: 3, cost: 58000,  days: 4, ronk: 16, ko: 6,  upkeep: 75,  animal: 'liba',  count: 5, out: { toll: 1.6 },    feed: 1.3 },
  nyul:    { w: 2, d: 2, cost: 42000,  days: 3, ronk: 16, ko: 3,  upkeep: 55,  animal: 'nyul',  count: 6, out: { angora: 0.9 },  feed: 0.8 },
  alpaka:  { w: 4, d: 3, cost: 120000, days: 7, ronk: 30, ko: 16, upkeep: 130, animal: 'alpaka', count: 4, out: { alpaka: 1.7 }, feed: 1.7 },
  bivaly:  { w: 4, d: 4, cost: 165000, days: 9, ronk: 42, ko: 30, upkeep: 180, animal: 'bivaly', count: 4, out: { bivalytej: 13 }, feed: 3.4 },
  // a tanya nagy darabjai: a művelésük szabályai a PIECES táblában vannak
  szolo:   { ...WING, wing: true, cost: 240000, days: 4, ronk: 20, ko: 20, upkeep: 260, ch: 4 },
  erdo:    { ...WING, wing: true, cost: 160000, days: 3, ronk: 0,  ko: 5,  upkeep: 120, ch: 4 },
  to:      { ...WING, wing: true, cost: 150000, days: 4, ronk: 10, ko: 25, upkeep: 110, ch: 4 },
  mehes:   { w: 2, d: 1, cost: 24000,  days: 2, ronk: 8,  ko: 0,  upkeep: 20,  range: 6, out: { mez: 0.9 }, bee: true },
  silo:    { w: 2, d: 2, cost: 45000,  days: 5, ronk: 15, ko: 25, upkeep: 40,  storage: 250, grow: 1, max: 1 },
  szelkut: { w: 1, d: 1, cost: 36000,  days: 3, ronk: 10, ko: 8,  upkeep: 20,  pump: true },
  orlo:    { w: 3, d: 2, cost: 52000,  days: 6, ronk: 25, ko: 20, upkeep: 90,  ch: 3, proc: { liszt: { in: { buza: 6 }, out: 5 }, orolt: { in: { paprika: 4 }, out: 14 }, muzli: { in: { zab: 4, mez: 0.5, dio: 0.5 }, out: 9 } } },
  kemence: { w: 3, d: 2, cost: 85000,  days: 7, ronk: 20, ko: 35, upkeep: 150, ch: 3, proc: { kenyer: { in: { liszt: 4 }, out: 42 }, teszta: { in: { liszt: 3, kacsatojas: 5 }, out: 9 } } },
  sajt:    { w: 3, d: 2, cost: 95000,  days: 8, ronk: 25, ko: 30, upkeep: 160, ch: 3, proc: { sajt: { in: { tej: 17 }, out: 2 }, kecskesajt: { in: { kecsketej: 7 }, out: 0.8 }, bivalysajt: { in: { bivalytej: 13 }, out: 1.6 } } },
  lekvaros: { w: 3, d: 2, cost: 78000, days: 6, ronk: 22, ko: 20, upkeep: 110, ch: 3, proc: { lekvar: { in: { alma: 8 }, out: 5 }, baracklekvar: { in: { barack: 6 }, out: 4 }, kajszilekvar: { in: { kajszi: 5.5 }, out: 4 }, szilvalekvar: { in: { szilva: 8 }, out: 5 }, ribizlilekvar: { in: { ribizli: 4 }, out: 4 } } },
  olajuto: { w: 3, d: 2, cost: 70000,  days: 6, ronk: 24, ko: 18, upkeep: 110, ch: 3, proc: { napraolaj: { in: { napraforgo: 5 }, out: 8 }, repceolaj: { in: { repce: 5 }, out: 9 } } },
  pres:    { w: 2, d: 2, cost: 60000,  days: 5, ronk: 18, ko: 12, upkeep: 90,  ch: 3, proc: { almale: { in: { alma: 8 }, out: 14 }, meggyle: { in: { meggy: 5 }, out: 12 }, szorp: { in: { malna: 2, cukor: 2 }, out: 9 } } },
  savanyito: { w: 2, d: 2, cost: 56000, days: 5, ronk: 20, ko: 10, upkeep: 80, ch: 3, proc: { savkaposzta: { in: { kaposzta: 6 }, out: 16 }, lecso: { in: { paprika: 2, paradicsom: 3, hagyma: 1 }, out: 12 } } },
  cukorfozo: { w: 3, d: 2, cost: 85000, days: 7, ronk: 20, ko: 30, upkeep: 140, ch: 3, proc: { cukor: { in: { cukorrepa: 12 }, out: 9 } } },
  furesz:  { w: 3, d: 2, cost: 75000,  days: 6, ronk: 20, ko: 20, upkeep: 130, ch: 3, proc: { deszka: { in: { ronk: 5 }, out: 7 } } },
  cukraszda: { w: 3, d: 2, cost: 130000, days: 8, ronk: 20, ko: 30, deszka: 12, upkeep: 190, ch: 4, proc: { suti: { in: { liszt: 2, tojas: 12, cukor: 1 }, out: 24 }, kifli: { in: { liszt: 2, cukor: 1, dio: 2 }, out: 30 }, torta: { in: { liszt: 2, kacsatojas: 5, cukor: 2, eper: 2 }, out: 4 } } },
  szovoda: { w: 3, d: 2, cost: 110000, days: 8, ronk: 20, ko: 24, deszka: 10, upkeep: 160, ch: 4, proc: { fonal: { in: { gyapju: 3 }, out: 8 }, angorafonal: { in: { angora: 1 }, out: 5 }, parna: { in: { toll: 2 }, out: 4 }, alpakasal: { in: { alpaka: 2 }, out: 5 } } },
  fustolo: { w: 2, d: 2, cost: 64000,  days: 5, ronk: 24, ko: 14, upkeep: 90,  ch: 4, proc: { fusthal: { in: { hal: 4 }, out: 3 } } },
  uveghaz: { w: 3, d: 2, cost: 98000,  days: 7, ronk: 15, ko: 20, upkeep: 190, ch: 3, out: { paradicsom: 4, eper: 0.8 } },
  pajta:   { w: 3, d: 2, cost: 80000,  days: 6, ronk: 45, ko: 15, upkeep: 60,  storage: 480 },
  komposzt: { w: 1, d: 1, cost: 14000, days: 2, ronk: 6,  ko: 0,  upkeep: 10,  dung: 1.4 },
  viztorony: { w: 1, d: 1, cost: 62000, days: 5, ronk: 12, ko: 18, upkeep: 30, flat: true },
  napelem: { w: 2, d: 1, cost: 68000,  days: 4, ronk: 0,  ko: 6,  upkeep: 0, flat: true },
  itato:   { w: 1, d: 1, cost: 9000,   days: 1, ronk: 3,  ko: 2,  upkeep: 5,   near: 4, flat: true },
  madarijeszto: { w: 1, d: 1, cost: 3500, days: 1, ronk: 2, ko: 0, upkeep: 0, near: 4, flat: true },
  kutyahaz: { w: 1, d: 1, cost: 12000, days: 1, ronk: 5,  ko: 0,  upkeep: 0, flat: true },
  bolt:    { w: 2, d: 2, cost: 95000,  days: 6, ronk: 20, ko: 15, deszka: 10, upkeep: 120, ch: 3, shop: 3 },
  vendeghaz: { w: 3, d: 2, cost: 160000, days: 9, ronk: 35, ko: 40, deszka: 20, upkeep: 180, ch: 4, guests: 700 },
  banya:   { w: 2, d: 2, cost: 20000,  days: 4, ronk: 40, ko: 0,  upkeep: 120, out: { ko: 3.5 } },
  fa:      { w: 1, d: 1, cost: 1500,   days: 10, upkeep: 0,   deco: true },
  szikla:  { w: 1, d: 1, cost: 0,      upkeep: 0,   wild: true },
  golya:   { w: 1, d: 1, cost: 9000,   days: 1, ronk: 4, ko: 0, upkeep: 0,   deco: true },
  bala:    { w: 1, d: 1, cost: 800,    upkeep: 0,   deco: true },
  viragos: { w: 1, d: 1, cost: 1200,   upkeep: 0,   deco: true },
  pad:     { w: 1, d: 1, cost: 900,    upkeep: 0,   deco: true },
  lampa:   { w: 1, d: 1, cost: 1600,   upkeep: 0,   deco: true },
  hinta:   { w: 1, d: 1, cost: 4500,   upkeep: 0,   deco: true },
  kapu:    { w: 2, d: 1, cost: 6000,   upkeep: 0,   deco: true },
  szokokut: { w: 2, d: 2, cost: 28000, upkeep: 0,   deco: true },
  // ajándékok: ünnepen vagy a heti rangsorban nyerhetők, pénzért nem kaphatók
  himes:   { w: 1, d: 1, cost: 0, upkeep: 0, deco: true, gift: true },
  koszoru: { w: 1, d: 1, cost: 0, upkeep: 0, deco: true, gift: true },
  fenyo:   { w: 1, d: 1, cost: 0, upkeep: 0, deco: true, gift: true },
  kupa:    { w: 1, d: 1, cost: 0, upkeep: 0, deco: true, gift: true },
};
export const kert = k => 'kert_' + k, KERT = Object.fromEntries(Object.keys(FRUITS).map(k => [kert(k), k]));      // gyümölcsöskertek: gyümölcsönként egy épület
for (const k in FRUITS) { const F = FRUITS[k]; BUILDINGS[kert(k)] = { w: 4, d: 2, cost: F.cost, days: 4, ronk: 5, ko: 3, upkeep: 35, out: { [k]: F.n }, when: { [k]: F.season }, fruit: k }; }
export const PLACE = { solar: 0.08, solarMax: 5, trough: 14, scare: 1.05, doghouse: 0.95, water: 2, kinds: 260, deco: 130, shop: 1500, shopPrice: 1.05, dungMax: 120, dungPlus: 60 };      // a kiszolgáló épületek hatása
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
  // ezek maguktól indulnak, ha dolguk akad: szalmát báláznak, trágyáznak, permeteznek
  balazo:      { cost: 85000, max: 1, upkeep: 80, speed: 2,   does: 'bale',  thirst: 0.9, service: 2200 },
  tragyaszoro: { cost: 75000, max: 1, upkeep: 70, speed: 2,   does: 'dung',  thirst: 0.9, service: 2000 },
  permetezo:   { cost: 90000, max: 1, upkeep: 80, speed: 2.3, does: 'spray', thirst: 0.8, service: 2100 },
};
export const SLOTS = { traktor: [0, 1, 2], kombajn: [4, 3], balazo: [5], tragyaszoro: [6], permetezo: [7] };      // ki hol parkol
export const SERVICE = { bale: { q: 0.5 }, dung: { below: 62 }, spray: { below: 88, heal: 20, cost: 45 } };      // csempénként ennyi bála; ez alatt indul; ennyit gyógyít és ennyibe kerül

// állatok: ára, naponta ekkora eséllyel születik kicsi, ha jó a kedvük, és ennyi napig nő
export const HERD = { tyuk: { price: 1800, born: 0.32 }, juh: { price: 9000, born: 0.16 }, tehen: { price: 30000, born: 0.09 }, kecske: { price: 8000, born: 0.2 }, diszno: { price: 13000, born: 0.2 }, lo: { price: 36000, born: 0.07 }, kacsa: { price: 2400, born: 0.3 }, liba: { price: 5000, born: 0.2 }, nyul: { price: 2800, born: 0.38 }, alpaka: { price: 24000, born: 0.12 }, bivaly: { price: 38000, born: 0.08 } }, CUB = 6;
export const ANIMALS = Object.keys(HERD), RAINY = 0.35;      // rossz időben ennyien jönnek lovagolni
// munkások: egyszerre annyi, amennyit a ház szintje enged; hire: felvétel, wage: napibér, n: ennyi udvar, tábla vagy gép jut egy napra
export const WORK = { max: [1, 2, 4, 5, 7], hire: 5000, jobs: {
  etet: { wage: 700, n: 4 }, intezo: { wage: 900, n: 2, keep: 20000 }, szerelo: { wage: 800, n: 1, wear: 45, half: 0.5 }, kertesz: { wage: 650, plus: 0.15 }, erdesz: { wage: 650, plus: 0.2, grow: 0.5 }, halasz: { wage: 650, plus: 0.15 }, elado: { wage: 700, over: 0.85, to: 0.7 }, epito: { wage: 750, plus: 0.15 },
} };
export const OLD_JOBS = { arat: 'epito', locsol: 'kertesz' };      // az aratót kiváltotta a kombájn, a locsolót az öntözőrendszer
// ünnepek: melyik évszak hányadik napján, hány napig; need: ennyi kell az ajándékhoz
export const FEST = {
  husvet:    { season: 0, from: 5, days: 4, eggs: 12, need: 8, gift: 'himes', reward: 6000 },
  aratobal:  { season: 1, from: 8, days: 5, need: 40, gift: 'koszoru', reward: 12000 },
  karacsony: { season: 3, from: 5, days: 5, need: 40000, gift: 'fenyo', reward: 12000, price: 1.25, goods: ['mez', 'kenyer', 'sajt', 'bor', 'hal', 'kecskesajt', 'lekvar', 'baracklekvar', 'suti', 'torta', 'kifli', 'alpakasal'] },
};
export const WEEKLY = [40000, 25000, 15000];      // a heti rangsor első három helyének pénzdíja
export const MOOD = { start: 55, rest: 45, pet: 22, feed: 18, breed: 62, hot: 6 };      // kedv: magától ide tér vissza, simogatás, kézi etetés, ettől szaporodnak
// megvásárolható déli földek: ár aszerint, hányadik; tax: napi adó
export const LANDS = { cost: [60000, 90000, 140000, 200000, 280000, 380000, 420000, 460000, 500000, 540000, 580000, 620000, 660000, 700000, 740000, 780000, 820000, 860000], tax: 90 };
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

// szőlőhegy, erdő, halastó: több is lehet belőlük, mindegyik a maga állapotával
export const PIECES = {
  szolo: { care: 9000, yield: 42, from: 3, to: 9, wine: 4 },          // szüret az ősz 4–9. napján, egy q szőlőből 4 palack bor
  erdo:  { modes: [{ logs: 0, grow: 1.2 }, { logs: 1.6, grow: 0.15 }, { logs: 4.6, grow: -1.5 }] },
  to:    { fry: 12000, feed: 0.8, grow: 2.3, max: 95 },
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
  vali:  { asks: [{ ch: 2, good: 'tojas', n: 24 }, { ch: 2, act: 'favag', n: 4 }, { ch: 3, good: 'tok', n: 12 }, { ch: 4, good: 'alma', n: 25 }, { ch: 5, good: 'suti', n: 24 }] },
  gabor: { asks: [{ ch: 2, good: 'krumpli', n: 25 }, { ch: 3, good: 'hagyma', n: 15 }, { ch: 3, act: 'horgasz', n: 5 }, { ch: 4, good: 'paradicsom', n: 20 }, { ch: 5, good: 'lecso', n: 12 }] },
  luca:  { asks: [{ ch: 2, act: 'simogat', n: 5 }, { ch: 2, good: 'tojas', n: 40 }, { ch: 3, good: 'liszt', n: 12 }, { ch: 4, good: 'eper', n: 10 }, { ch: 5, good: 'cukor', n: 10 }] },
  imre:  { asks: [{ ch: 2, act: 'favag', n: 6 }, { ch: 2, good: 'ronk', n: 8 }, { ch: 3, act: 'kofejt', n: 3 }, { ch: 4, good: 'deszka', n: 10 }, { ch: 5, act: 'favag', n: 12 }] },
};
export const AGAIN = [['simogat', 6], ['horgasz', 3], ['favag', 4], ['etet', 2], ['hajt', 20], ['locsol', 5]];      // az ötödik kérés után is visszajárnak: áruért vagy ezek közül egy kézi munkáért
export const FRIEND = 3;                  // ennyi szívtől segít a szomszéd: Juli néni a kemencénél, Pista bácsi a javításnál, Erzsi az állatoknál, Bence a tojásoknál, Vali a vendégeknél, Gábor a rendeléseknél, Luca a cukrászdánál, Imre bácsi az erdőn
export const HELP = { vali: 1.25, gabor: 1.05, luca: 1.2, imre: 1.25 };
export const HAND = { nest: 5, egg: 2, can: 10, water: 72, bites: 3, care: 1.08 };      // fészkenként ennyi tojáskupac, kannányi víz, napi kapás; kézi munkával ennyivel több a termés
export const FAIR = { from: 6, days: 3, price: 1.15, prize: [45000, 22000, 10000], show: { tojas: 20, tej: 10, gyapju: 2, mez: 2, liszt: 4, kenyer: 20, orolt: 6, sajt: 1, szolo: 4, bor: 6, ronk: 2, hal: 3, kecsketej: 8, gomba: 1, kecskesajt: 1, lekvar: 4, baracklekvar: 4 },
  points: { tok: 18, levendula: 17, paprika: 16, tojas: 17, tej: 17, gyapju: 19, mez: 22, liszt: 18, orolt: 22, kenyer: 25, szolo: 20, sajt: 29, bor: 31, ronk: 14, hal: 20, kecsketej: 17, gomba: 27, barack: 16, alma: 15, kecskesajt: 30, lekvar: 25, baracklekvar: 27 } };      // vásár ősszel; a fel nem sorolt termény 5 egység és 14 pont

// egy átlagos megrendelés mennyisége
export const ORDER = { tojas: 60, tej: 80, gyapju: 14, mez: 7, liszt: 22, kenyer: 130, orolt: 40, sajt: 6, bor: 45, ronk: 16, hal: 20, kecsketej: 45, gomba: 5, barack: 28, alma: 40, kecskesajt: 5, lekvar: 22, baracklekvar: 18 };
for (const k in { ...PRODUCTS, ...CRAFTS }) {        // az újabb áruk rendelési mennyisége, vásári adagja és pontja az árukból adódik
  const v = GOODS[k].price; ORDER[k] ??= Math.max(5, Math.round(14000 / v)); FAIR.show[k] ??= Math.max(1, Math.round(3600 / v)); FAIR.points[k] ??= k === 'szalma' || k === 'deszka' ? 14 : k in PRODUCTS ? 17 : Math.min(30, 20 + Math.round(v / 450));
}
Object.assign(FAIR.points, { eper: 18, dinnye: 17, paradicsom: 16, kaposzta: 15, borso: 15 });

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
  { id: 'darab',   ch: 4, reward: 40000,  check: s => s.buildings.some(b => PIECES[b.type] && !b.left) },
  { id: 'muhely',  ch: 4, reward: 40000,  uj: 4, check: s => s.kinds(b => BUILDINGS[b.type]?.proc) >= 3 },
  { id: 'fold',    ch: 4, reward: 30000,  uj: 2, check: s => s.lands.length >= 1 },
  { id: 'szuret',  ch: 5, reward: 50000,  check: s => stock(s, 'bor') >= 200 },
  { id: 'ronk',    ch: 5, reward: 40000,  check: s => stock(s, 'ronk') >= 100 },
  { id: 'hal',     ch: 5, reward: 40000,  check: s => stock(s, 'hal') >= 100 },
  { id: 'negyallat', ch: 5, reward: 40000, check: s => s.herds() >= 3 && s.has('mehes') },
  { id: 'kicsi',   ch: 5, reward: 25000,  uj: 2, check: s => (s.stats.born || 0) >= 6 },
  { id: 'lekvar',  ch: 5, reward: 40000,  uj: 3, check: s => Object.keys(BUILDINGS.lekvaros.proc).reduce((n, k) => n + stock(s, k), 0) >= 50 },
  { id: 'gyumolcs', ch: 5, reward: 45000, uj: 4, check: s => s.kinds(b => KERT[b.type]) >= 3 },
  { id: 'vasar',   ch: 6, reward: 30000,  uj: 1, check: s => s.stats.fairBest > 0 && s.stats.fairBest <= 3 },
  { id: 'baratok', ch: 6, reward: 60000,  uj: 1, check: s => Object.keys(FOLK).filter(k => s.friend(k)).length >= 4 },
  { id: 'pecas',   ch: 6, reward: 15000,  uj: 1, check: s => (s.stats.hand.horgasz || 0) >= 25 },
  { id: 'banya',   ch: 6, reward: 30000,  uj: 2, check: s => (s.stats.mined || 0) >= 150 },
  { id: 'unnep',   ch: 6, reward: 40000,  uj: 3, check: s => (s.stats.gifts || 0) >= 1 },
  { id: 'vendeg',  ch: 6, reward: 50000,  uj: 4, check: s => s.has('vendeghaz') && s.kinds(b => BUILDINGS[b.type]?.deco) >= 4 },
  { id: 'hirnev',  ch: 7, reward: 60000,  check: s => s.reputation >= 5 && s.stats.orders >= 25 },
  { id: 'gyoztes', ch: 7, reward: 60000,  uj: 1, check: s => s.stats.fairWins >= 2 },
  { id: 'flotta',  ch: 7, reward: 60000,  check: s => s.machines.filter(m => m.lvl >= UPGRADE.max).length >= 3 },
  { id: 'tartalek', ch: 7, reward: 100000, check: s => s.money >= 4000000 && s.loan === 0 },
  { id: 'kamra',   ch: 7, reward: 90000,  uj: 4, check: s => Object.values(s.stats.made).filter(v => v > 0).length >= 18 },
  { id: 'birtok',  ch: 8, reward: 150000, uj: 2, check: s => s.lands.length >= 6 },
  { id: 'kuria',   ch: 8, reward: 200000, uj: 2, check: s => s.level('haz') >= LEVEL.max },
  { id: 'csodagep', ch: 8, reward: 100000, uj: 2, check: s => s.machines.some(m => Object.values(m.parts).every(v => v >= UPGRADE.top)) },
  { id: 'otallat', ch: 8, reward: 100000, uj: 3, check: s => s.herds() >= 5 },
  { id: 'noe',     ch: 8, reward: 150000, uj: 4, check: s => s.herds() >= 9 },
  { id: 'csorda',  ch: 8, reward: 100000, uj: 2, check: s => s.heads() >= 60 },
];
export const PIECE_START = { szolo: { care: false, must: 0, wine: true, health: 100 }, erdo: { mode: 1, health: 100 }, to: { fish: 0 } };      // egy frissen vett darab állapota
export const CHAPTERS = 8;

// a nevek mindig az éppen választott nyelven olvashatók: CROPS.buza.name, BUILDINGS.tyuk.info, GOALS[0].text
const texts = (table, pick, ...keys) => { for (const k in table) for (const key of keys) Object.defineProperty(table[k], key, { get: () => pick()[table[k].id || k][key] }); };
texts(GOODS, () => L.goods, 'name', 'note'); texts(BUILDINGS, () => L.buildings, 'name', 'info'); texts(FIXED, () => L.fixed, 'name', 'info');
texts(MACHINES, () => L.machines, 'name', 'info'); texts(GOALS, () => L.goals, 'text', 'hint');
