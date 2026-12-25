// A gazdaság szimulációja. Nem ismeri a megjelenítést: eseményeket küld, amelyekre a nézet feliratkozik.
import { N, ROWS, HALF, PLOTS, plotOf, idx, inMap, baseGrid, setMap, mix, map, LAND, lands, clamp, hash, tileX, PARK_I, PARK_J } from './map.js';
import { L, LANGS } from './i18n.js';
import {
  DAY_SEC, SEASON_DAYS, CROPS, GOODS, BULK, BUILDINGS, MACHINES, COST, GROUND, RUN, BREAK, ROAD_PACE, FIELD_MIN, FIELD_MAX,
  BASE_STORAGE, LOAN, CRAFTS, PIECES, PIECE_START, UPGRADE, CHAPTERS, MANURE, SOIL, SAT, DIFF, WEATHER, WEATHER_ODDS, EVAP, GOALS, FIXED, LEVEL, HURRY, REPAIR_SHED, NATURE, WINTER, MATERIAL, BUY, HERD, CUB, MOOD, LANDS, PARTS, FOLK, FRIEND, HAND, FAIR, RAINY, WORK, FEST, WEEKLY, ORDER,
} from './data.js';
import { teamwork, newTeam, tradeLevel, PERK } from './team.js';

// a szomszédok, a vadak és a vásár állapota
const VILLAGE = () => ({ nests: {}, scare: {}, bites: HAND.bites, folk: {}, visit: null, nextVisit: 4, fox: null, nextFox: 14, fair: null, hands: [], fest: null, gifts: {}, team: newTeam() });
export const T_RAW = 0, T_SOWN = 1, T_CUT = 2;   // csempeállapotok egy táblán belül

const KEYS = Object.keys(PARTS), parts = n => Object.fromEntries(KEYS.map(k => [k, n]));

export class Sim {
  constructor(save, opt = {}) {
    this.handlers = {};
    const m = save ? save.map : [opt?.map ?? 1 + Math.floor(Math.random() * 99999), opt?.land], at = setMap(...(Array.isArray(m) ? m : [0])); this.map = [at.seed, at.land]; this.off = at.off;      // a térkép kódja és a táj
    this.flat = baseGrid(); this.grid = [...this.flat];
    if (save) this.load(save); else this.fresh(opt);
  }
  on(type, fn) { (this.handlers[type] ||= []).push(fn); return this; }
  emit(type, data) { for (const fn of this.handlers[type] || []) fn(data); }

  rnd() {                                  // mulberry32: a mentés után is ugyanúgy folytatódik
    this.seed = (this.seed + 0x6d2b79f5) | 0;
    let t = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  gauss() { return (this.rnd() + this.rnd() + this.rnd() - 1.5) / 1.5; }

  // --- kezdés, mentés -----------------------------------------------------
  get k() { return DIFF[this.diff]; }
  get risk() { return this.k.risk * this.taj.risk; }
  get fieldTile() { return Math.round(COST.fieldTile * this.taj.field / 10) * 10; }
  get taj() { return LAND[this.map[1]]; }
  dice(n) { this.seed = mix(this.base, this.day * 8 + n) | 0; }      // naponta újrakevert véletlen: azonos térképen mindenkinél ugyanaz az idő, az ár és a rendelés
  fresh(opt) {
    this.base = this.map[0] ? mix(this.map[0], 77) | 0 : (Math.random() * 2 ** 31) | 0; this.seed = this.base; this.diff = DIFF[opt.diff] ? opt.diff : 'kozepes';
    Object.assign(this, {
      time: 0, day: 0, money: this.k.money, loan: 50000, dung: 0, insured: false, negDays: 0, rescued: false, over: false,
      stock: { kukorica: 30, ronk: 40, ko: 30 }, fields: [], buildings: [], machines: [], orders: [], nextId: 1, reputation: 3,
      done: [], letter: 1, pieces: {}, lands: [], ledger: {}, lastLedger: null, nextOrder: 2, roads: new Set(), roadJobs: [], roadWork: 0, fuel: 0, dogHappy: 0, ...VILLAGE(),
      stats: { sown: 0, harvests: 0, sales: 0, fieldsMade: 0, orders: 0, pets: 0, kinds: [], made: {}, turns: 0, hand: {}, fairBest: 0, fairWins: 0, cut: 0, mined: 0, born: 0, gifts: 0 },
    });
    this.name = opt.name || ''; this.daily = opt.daily || null; this.result = null; this.seasons = []; if (this.daily) this.letter = 99;
    this.prices = {};
    for (const k in GOODS) this.prices[k] = { f: 0.92 + this.rnd() * 0.2, hist: [], s: 0 };
    for (let d = 0; d < 20; d++) this.movePrices();
    this.weather = 'napos';
    this.forecast = ['felhos', 'eso', 'napos', 'napos'];
    this.putFixed('haz', 11, 11); this.putFixed('gepszin', 16, 12); this.putFixed('gemes', 11, 14); this.putFixed('malom', 3, 2);
    const S = map.start; for (const k of ['silo', 'tyuk', 'viragos', 'bala']) this.putBuilding(k, ...S[k], true);
    const a = this.putField(...S.ripe, true), b = this.putField(...S.bare, true);
    this.firstRoad(); this.scatterTrees(); this.scatterWild(0); this.scatterWild(1);
    Object.assign(a, { crop: 'buza', stage: 'no', growth: 0.8, moist: 62 }); a.tiles.fill(T_SOWN);
    b.moist = 55;
    this.addMachine('traktor'); this.addMachine('kombajn');
  }
  firstRoad() { for (let j = 17; j < 21; j++) if (this.isFree(13, j)) { this.grid[idx(13, j)] = 'ut'; this.roads.add(idx(13, j)); } }      // néhány csempe út jár a tanyával
  scatterTrees() {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const kind = this.grid[idx(i, j)], r = hash(i * 3.1 + 1 + this.off, j * 2.7 + 5);
      const edge = Math.min(i, j, N - 1 - i, N - 1 - j);
      let p = 0;
      if (kind === 'domb') p = 0.34;
      else if (kind === null) p = edge < 1 ? 0.24 : edge < 2 ? 0.1 : (i < 13 && j < 10) || (i > 21 && j < 10) ? 0.09 : (j < 10 ? 0.03 : 0.012); if (j < 11 || edge < 2 || kind === 'domb') p *= this.taj.trees;
      if (r < p) this.putBuilding('fa', i, j, true);
    }
  }
  // sziklák a tanya körül, illetve a déli vadon
  scatterWild(south) {
    for (let j = south ? N : 0; j < (south ? ROWS : N); j++) for (let i = 0; i < N; i++) {
      const k = this.grid[idx(i, j)]; if (k !== null && k !== 'domb') continue; const r = hash(i * 2.3 + 11 + this.off, j * 3.9 + 2), thick = hash((i >> 2) + this.off, (j >> 2) + 9) > 0.45;
      if (!south) { if (r < (j < 10 ? 0.035 : 0.008)) this.putBuilding('szikla', i, j, true); continue; }
      if (r < 0.05) this.putBuilding('szikla', i, j, true); else if (r < 0.05 + (thick ? 0.36 : 0.1) * Math.min(1.5, this.taj.trees)) this.putBuilding('fa', i, j, true);
    }
  }
  // korábbi változattal készült tanya: megkapja a déli földeket, az új mezőket és egy kis építőanyagot, a meglévő eredmények maradnak
  modernize() {
    this.lands = []; this.stats.cut ||= 0; this.stats.mined ||= 0; this.stats.born ||= 0; this.prices.ko ||= { f: 1, hist: [GOODS.ko.price], s: 0 };
    for (const b of this.buildings) { const h = b.happy; delete b.happy; if (BUILDINGS[b.type]?.animal) { b.mood = MOOD.start + (h > 0 ? 20 : 0); b.n = BUILDINGS[b.type].count; } }
    for (const m of this.machines) { m.parts = parts(m.lvl || 1); m.tank = this.tankOf(m); }
    for (const k of MATERIAL) this.stock[k] = (this.stock[k] || 0) + 60;
    this.scatterWild(1); this.newGoals(2);
  }
  newGoals(n) {                            // az n. bővítéssel jött célok nem visznek vissza korábbi fejezetbe
    const c = GOALS.find(g => !(g.uj >= n) && !this.done.includes(g.id))?.ch ?? (n === 2 ? CHAPTERS : CHAPTERS + 1); for (const g of GOALS) if (g.uj >= n && g.ch < c && !this.done.includes(g.id)) this.done.push(g.id); if (n === 2 && c === CHAPTERS && this.letter < 99) this.letter = Math.min(this.letter, CHAPTERS - 1);
  }
  // a legutóbbi bővítés előtti közös farm állapota: ami hiányzik belőle, alapértéket kap
  extend() { for (const [k, v] of Object.entries(VILLAGE())) if (this[k] === undefined) this[k] = v; for (const k in GOODS) this.prices[k] ||= { f: 1, hist: [GOODS[k].price], s: 0 }; this.stats.gifts ||= 0; this.newGoals(3); }
  save() {
    const keep = ['map', 'base', ...['daily', 'result', 'seasons', 'name'].filter(k => this[k]?.length || (this[k] !== null && this[k] !== undefined && typeof this[k] === 'number')), 'seed', 'time', 'day', 'money', 'loan', 'negDays', 'rescued', 'over', 'stock', 'orders', 'nextId', 'reputation', 'done', 'letter', 'pieces', 'lands', 'ledger', 'lastLedger', 'nextOrder', 'stats', 'weather', 'forecast', 'prices', 'roadJobs', 'fuel', 'dogHappy', 'diff', 'dung', 'insured', ...Object.keys(VILLAGE())];
    const o = { v: 4 };
    for (const k of keep) o[k] = this[k];
    o.fields = this.fields.map(({ busy, full, man, ...f }) => ({ ...f, tiles: Array.from(f.tiles).join('') }));
    o.buildings = this.buildings.map(b => [b.id, b.type, b.i, b.j, b.fixed ? 1 : 0, b.mood | 0, b.left ? Math.round(b.left * 100) / 100 : 0, ...(b.rec || b.off || b.lvl || b.n ? [b.rec || null, b.off ? 1 : 0] : []), ...(b.lvl || b.n ? [b.lvl || 1, b.up ? Math.round(b.up * 100) / 100 : 0, b.n || 0, b.cub || 0] : [])]);
    o.machines = this.machines.map(m => [m.type, Math.round(m.wear * 10) / 10, m.broken || 0, m.fix || 0, +KEYS.map(k => m.parts[k]).join(''), m.up ? KEYS.indexOf(m.up) + 1 : 0, Math.round(m.tank)]);
    o.roads = [...this.roads];
    return JSON.parse(JSON.stringify(o));
  }
  load(o) {
    const { fields, buildings, machines, roads, goal, ...rest } = o;
    Object.assign(this, { name: '', daily: null, result: null, seasons: [], roadJobs: [], fuel: 0, dogHappy: 0, diff: 'kozepes', dung: 0, insured: false, pieces: {}, done: GOALS.filter(g => !g.uj).slice(0, goal || 0).map(g => g.id), letter: 99, ...VILLAGE() }, structuredClone(rest)); this.stats.made ||= {}; this.stats.turns ||= 0; this.stats.hand ||= {}; this.stats.fairBest ||= 0; this.stats.fairWins ||= 0;
    if ((o.v || 1) < 2) { const c = GOALS.find(g => !g.uj && !this.done.includes(g.id))?.ch ?? 99; for (const g of GOALS) if (g.uj === 1 && g.ch < c && g.ch < 6) this.done.push(g.id); }      // régi mentés: az utólag betett célok nem visznek vissza korábbi fejezetbe
    this.stats.gifts ||= 0; if ((o.v || 1) < 3) this.newGoals(2); else if (o.v < 4) this.extend();
    this.base ??= this.seed; this.map = Array.isArray(o.map) ? this.map : [0, 'patak']; this.letter = this.daily ? 99 : this.letter === 99 ? Math.min(this.chapter, 2) : Math.min(this.letter, this.chapter); if (!DIFF[this.diff]) this.diff = 'kozepes';
    for (const k in GOODS) this.prices[k] ||= { f: 1, hist: [GOODS[k].price], s: 0 };
    this.roads = new Set(roads || []); this.roadWork = 0;
    for (const k of this.roads) this.grid[k] = 'ut'; for (const k of this.roadJobs) this.grid[k] = 'utalap';
    this.fields = []; this.buildings = []; this.machines = [];
    const old = (o.v || 1) < 3; this.lands ||= [];
    for (const [id, type, i, j, fixed, mood, left, rec, off, lvl, up, n, cub] of buildings) {
      const b = fixed ? this.putFixed(type, i, j) : this.putBuilding(type, i, j, true);
      b.id = id; if (old) b.happy = mood; else if ('mood' in b) { b.mood = mood; b.n = n || b.n; if (cub) b.cub = cub; } if (lvl > 1) b.lvl = lvl; if (up) b.up = up; if (left) b.left = left; if (rec) b.rec = rec; if (off) b.off = true;
    }
    for (const f of fields) {
      const g = { ...f, tiles: Uint8Array.from(f.tiles, Number) }; g.soil ??= SOIL.start; g.last ??= f.lastCrop ? CROPS[f.lastCrop].fam : null; g.run ??= f.lastCrop ? 1 : 0; g.rot ??= 1;
      this.fields.push(g); this.markField(g);
    }
    for (const t of machines) { const [type, wear, broken, fix, lvl, up, tank] = Array.isArray(t) ? t : [t], m = this.addMachine(type), P = String(lvl || 1); Object.assign(m, { wear: wear || 0, broken: broken || null, fix: fix || 0 }); KEYS.forEach((k, i) => m.parts[k] = clamp(+P[P.length > 1 ? i : 0] || 1, 1, UPGRADE.top)); this.rate(m); m.tank = tank ?? this.tankOf(m); if (up && KEYS[up - 1]) m.up = KEYS[up - 1]; }   // régi mentés: csak a gép neve
    for (const q of this.orders) if (typeof q.who === 'string') q.who = Math.max(0, LANGS.hu.customers.indexOf(q.who));   // régi mentés: még névvel
    this.nextId = o.nextId; if (!roads) this.firstRoad(); if (old) this.modernize();
  }

  // --- idő ----------------------------------------------------------------
  get season() { return Math.floor(this.day / SEASON_DAYS) % 4; }
  get year() { return Math.floor(this.day / (SEASON_DAYS * 4)) + 1; }
  get dayOfSeason() { return this.day % SEASON_DAYS + 1; }
  get seasonName() { return L.seasons[this.season]; }

  tick(dt) {
    if (this.over) return;
    const d = dt / DAY_SEC;
    for (const f of this.fields) this.growField(f, d);
    this.progress(d); if (this.hands.length) this.labor(d);
    this.time += d;
    while (this.time >= 1) { this.time -= 1; this.newDay(); }
  }

  // ami menet közben készül: épületek, utak, javítások
  progress(d) {
    for (const b of this.buildings) {
      if (b.left && (b.left -= d) <= 0) { delete b.left; this.emit('buildingDone', b); if (b.type !== 'fa') this.toast(L.msg.built(BUILDINGS[b.type].name), 'jo', b); }
      if (b.up && (b.up -= d) <= 0) { delete b.up; b.lvl = (b.lvl || 1) + 1; this.emit('buildingUp', b); this.toast(L.msg.levelUp((BUILDINGS[b.type] || FIXED[b.type]).name, b.lvl), 'jo', b); }
    }
    for (const id in this.pieces) { const p = this.pieces[id]; if (p.left && (p.left -= d) <= 0) { delete p.left; this.emit('pieceDone', id); this.toast(L.msg.built(PIECES[id].name), 'jo'); } }
    if (this.roadJobs.length) for (this.roadWork += d * ROAD_PACE; this.roadWork >= 1 && this.roadJobs.length; this.roadWork--) { const k = this.roadJobs.shift(); this.grid[k] = 'ut'; this.roads.add(k); this.emit('road', k); }
    for (const m of this.machines) if (m.fix && (m.fix -= d) <= 0) {
      m.fix = 0; if (m.up) { const k = m.up; m.up = null; m.parts[k]++; this.rate(m); if (k === 'tank') m.tank = this.tankOf(m); this.toast(L.msg.partDone(MACHINES[m.type].name, L.partName(k, m.type), m.parts[k]), 'jo', m); this.emit('machineUp', m); continue; }
      m.wear = m.broken ? Math.max(0, m.wear - 40) : 0; const was = m.broken; m.broken = null; this.toast(was ? L.msg.repaired(MACHINES[m.type].name) : L.msg.serviced(MACHINES[m.type].name), 'jo', m); this.emit('machine', m); }
  }

  growField(f, d) {
    const w = WEATHER[this.weather], c = CROPS[f.crop];
    const need = c && f.stage !== 'ures' ? c.water : 0.6;
    f.moist = clamp(f.moist + (w.rain - EVAP[this.season] * w.evap * this.taj.evap * need) * d, 0, 100);
    if (f.irrig && f.pumpOn && f.moist < 72 && this.season !== 3) { f.moist = Math.min(74, f.moist + 30 * d); f.pumped = (f.pumped || 0) + d; }      // csak a kiszivattyúzott vízért kell fizetni
    f.soil = Math.min(100, f.soil + d * (['ures', 'tarlo'].includes(f.stage) ? SOIL.rest : SOIL.grow));
    if (f.stage !== 'no') return;
    f.growth = Math.min(1, f.growth + d / c.days * c.grow[this.season] * this.moistFactor(f));
    if (f.growth >= 1) {
      f.stage = 'erett'; f.ripeDays = 0;
      this.emit('ripe', f); this.emit('field', f);
      this.toast(L.msg.ripe(c.name, f.w, f.d), 'jo', f);
      if (f.auto) this.queue(f, 'harvest');
    }
  }
  moistFactor(f) { return f.moist < 12 ? 0.1 : f.moist < 26 ? 0.5 : f.moist < 40 ? 0.8 : f.moist > 94 ? 0.85 : 1; }

  // --- talajerő, vetésváltás -----------------------------------------------
  rotation(f, k) { return f.last !== CROPS[k].fam ? 1 : SOIL.repeat[Math.min(f.run, SOIL.repeat.length) - 1]; }
  soilK(f) { return 0.45 + 0.65 * f.soil / 100; }
  yieldK(f) { return (0.35 + 0.65 * f.health / 100) * this.beeBonus(f) * this.soilK(f) * (f.rot || 1) * (f.early || 1) * (1 + (HAND.care - 1) * (f.hand || 0)) * (1 + (f.plow || 0)); }
  dungPlan(f) { const need = Math.round(f.w * f.d * SOIL.dungTile * 10) / 10, own = Math.min(need, this.dung); return { need, own, cost: Math.round(f.w * f.d * COST.dung * (1 - own / need)) }; }
  spreadDung(f) {
    const p = this.dungPlan(f); if (f.soil >= 97 || !this.afford(p.cost)) return false;
    if (p.cost) this.spend(p.cost, 'Trágyázás'); this.dung = Math.round((this.dung - p.own) * 10) / 10; f.soil = Math.min(100, f.soil + SOIL.dung); this.emit('field', f); this.emit('dung', f); return true;
  }

  rollWeather(dayIndex) {
    const odds = WEATHER_ODDS[Math.floor(dayIndex / SEASON_DAYS) % 4];
    if (this.forecast?.at(-1) === 'hoseg' && dayIndex % SEASON_DAYS && this.rnd() < 0.5) return 'hoseg';      // a hőség sokszor napokig kitart: aszály
    let r = this.rnd() * Object.values(odds).reduce((a, b) => a + b);
    for (const k in odds) if ((r -= odds[k]) <= 0) return k;
    return 'napos';
  }

  newDay() {
    const oldSeason = this.season;
    this.day++;
    this.weather = this.forecast.shift(); this.dice(1);
    this.forecast.push(this.rollWeather(this.day + 4));
    if (this.season !== oldSeason) {
      if (this.daily) this.seasons.push(Math.round(this.money - this.loan) - this.seasons.reduce((a, b) => a + b, Math.round(this.k.money) - 50000));
      this.lastLedger = this.ledger; this.ledger = {};
      this.emit('season', this.season);
      this.toast(L.msg.season[this.season], 'hir');
    } else if (this.season === 2 && this.dayOfSeason === SEASON_DAYS - 2) { this.toast(L.msg.winterSoon, 'hir'); this.emit('winterSoon'); }
    this.emit('weather', this.weather);

    // növények egészsége
    for (const f of this.fields) {
      const c = CROPS[f.crop];
      if (f.stage === 'no' || f.stage === 'erett') {
        let dh = 1;
        if (f.moist < 12) dh -= this.weather === 'hoseg' ? 11 : 7;
        if (this.weather === 'vihar' && f.growth > 0.35) { const hit = Math.min(f.health, (f.stage === 'erett' ? 17 : 9) * (0.7 + this.rnd() * 0.7) * this.risk); dh -= hit; this.claim(f, hit / 100 * 0.65); }
        if (this.weather === 'jeg' && f.growth > 0.12) { const hit = Math.min(f.health, (16 + this.rnd() * 16) * this.risk); dh -= hit; this.claim(f, hit / 100 * 0.65); }      // a jég a fiatal növényt is elveri
        if (this.season === 3 && !c.hardy) dh -= 24;
        if (f.stage === 'erett' && ++f.ripeDays > 8) dh -= 6;
        f.health = clamp(f.health + dh, 0, 100);
        if (f.health <= 0) {
          this.toast(L.msg.died(c.name), 'baj', f); this.claim(f, 0.4);
          this.clearCrop(f);
        }
      }
      if (f.pumped > 0.01) this.spend(this.pumpCost(f) * Math.min(1, f.pumped), 'Öntözés'); f.pumped = 0;
      this.emit('field', f);
    }

    if (this.payout > 0) { this.earn(this.payout, 'Biztosítás'); this.toast(L.msg.payout(L.ft(this.payout)), 'jo'); this.payout = 0; }
    if (this.insured) this.spend(this.premium(), 'Biztosítás');

    // állatok, méhek
    for (const b of this.buildings) {
      const B = BUILDINGS[b.type];
      if (!B || b.fixed || b.left) continue;
      if (B.upkeep) this.spend(this.upkeepOf(b) * this.k.cost, 'Fenntartás'); if (B.animal) this.dung = Math.min(120, Math.round((this.dung + MANURE[B.animal] * b.n / B.count) * 10) / 10);
      if (!B.out && !B.ride) continue; const lvl = (b.lvl || 1) - 1, feed = this.feedOf(b); if (B.animal) this.tendHerd(b);
      if (this.scare[b.id]) { if (--this.scare[b.id] <= 0) delete this.scare[b.id]; this.feed(feed); continue; }      // a rókától megijedt tyúkok nem tojnak
      let k = B.animal ? this.herdK(b) : 1 + lvl * (B.bee ? LEVEL.honey : B.when ? LEVEL.fruit : LEVEL.mine);
      if (feed) this.feed(feed); if (B.ride) { this.earn(this.rideOf(b), 'Lovagoltatás'); continue; }
      if (B.bee) { if (this.season > 1) continue; k *= this.taj.honey; }
      else if (this.weather === 'hoseg') k *= 0.85;
      if (B.when && this.bees(b.i + b.w / 2, b.j + b.d / 2, b.w / 2)) k *= 1.2;
      for (const g in B.out) {
        if (B.when && B.when[g] !== this.season) continue; const got = this.addStock(g, g === 'tojas' ? Math.round(B.out[g] * k) : Math.round(B.out[g] * k * 10) / 10);
        if (got > 0) this.emit('product', { b, good: g, qty: got }); if (g === 'ko') this.stats.mined = Math.round((this.stats.mined + got) * 10) / 10;
      }
    }
    this.payHands(); this.craft(); this.tendPieces(oldSeason); this.dice(2); this.village();
    this.spend(this.farmCost(), 'Fenntartás');
    for (const m of this.machines) this.spend(MACHINES[m.type].upkeep * this.k.cost, 'Gépek');
    if (this.fuel > 0) { this.spend(this.fuel * COST.fuel * this.k.cost, 'Üzemanyag'); this.fuel = 0; }
    if (this.dogHappy > 0) this.dogHappy--;
    if (this.loan) this.spend(this.loan * LOAN.daily, 'Kamat');

    this.dice(3); this.movePrices();
    this.dice(4); this.moveOrders(); this.dice(5);

    // fizetésképtelenség
    if (this.money < 0) {
      this.negDays++;
      if (this.negDays === 1) this.toast(L.msg.red, 'baj');
      if (this.negDays >= 10) { this.over = true; if (!this.daily) this.emit('broke'); }
    } else this.negDays = 0;

    if (this.daily && this.result === null && (this.day >= 48 || this.over)) { this.result = Math.round(this.money - this.loan); this.over = true; this.emit('finish', this.result); }      // a napi kihívás egy évig tart
    this.emit('day', this.day);
  }

  // --- feldolgozás --------------------------------------------------------
  recipe(b) { const P = BUILDINGS[b.type].proc, k = P[b.rec] ? b.rec : Object.keys(P)[0]; return { good: k, ...P[k] }; }
  craft() {
    for (const b of this.buildings) {
      if (!BUILDINGS[b.type]?.proc || b.left) continue; b.idle = false; if (b.off) continue;
      const r = this.recipe(b); let q = 1 + ((b.lvl || 1) - 1) * LEVEL.proc; for (const k in r.in) q = Math.min(q, ((this.stock[k] || 0) - this.promised(k)) / r.in[k]);
      if (q < 0.1) { b.idle = true; continue; }
      const got = this.make(r.good, Math.round(r.out * q * (r.good === 'kenyer' && this.friend('juli') ? 1.2 : 1) * 10) / 10); if (!got) { b.idle = true; continue; }
      for (const k in r.in) this.stock[k] = Math.max(0, Math.round((this.stock[k] - r.in[k] * q) * 10) / 10);
      this.emit('product', { b, good: r.good, qty: got });
    }
  }
  make(k, q) { const got = this.addStock(k, k === 'kenyer' || k === 'bor' ? Math.round(q) : q); this.stats.made[k] = Math.round(((this.stats.made[k] || 0) + got) * 10) / 10; return got; }

  // --- makettdarabok ------------------------------------------------------
  hasPiece(id) { return !!this.pieces[id] && !this.pieces[id].left; }
  buyPiece(id) {
    const P = PIECES[id]; if (this.pieces[id] || this.chapter < P.ch || !this.afford(P.cost)) return false;
    this.spend(P.cost, 'Beruházás'); this.pieces[id] = { left: P.days, ...PIECE_START[id] }; this.emit('pieceNew', id); return true;
  }
  tendPieces(oldSeason) {
    const { szolo, erdo, to } = this.pieces, turned = this.season !== oldSeason, give = (id, k, q) => { const got = this.make(k, Math.round(q * 10) / 10); if (got) this.emit('pieceGoods', { id, good: k, qty: got }); };
    for (const id in this.pieces) if (!this.pieces[id].left) this.spend(PIECES[id].upkeep * this.k.cost, 'Fenntartás');
    if (szolo && !szolo.left) {
      const P = PIECES.szolo, d = this.dayOfSeason; if (turned && this.season === 0) { szolo.health = 100; szolo.care = false; if (szolo.must > 0) { const n = Math.round(szolo.must * P.wine); szolo.must = 0; give('szolo', 'bor', n); this.toast(L.msg.wine(n), 'jo'); } }
      if (['vihar', 'jeg'].includes(this.weather) && this.season > 0 && this.season < 3) szolo.health = Math.max(20, szolo.health - (12 + this.rnd() * 10) * this.risk);
      if (this.season === 2 && d > P.from && d <= P.to) { const q = P.yield / (P.to - P.from) * (szolo.care ? 1 : 0.5) * szolo.health / 100; if (szolo.wine) szolo.must = Math.round((szolo.must + q) * 10) / 10; else give('szolo', 'szolo', q); }
    }
    if (erdo && !erdo.left) { const M = PIECES.erdo.modes[erdo.mode]; erdo.health = clamp(erdo.health + M.grow, 0, 100); if (M.logs && erdo.health > 25) give('erdo', 'ronk', M.logs); else if (M.logs && erdo.mode === 2) { erdo.mode = 0; this.toast(L.msg.forestTired, 'baj'); } }
    if (to && !to.left && to.fish > 0) { this.feed(PIECES.to.feed); to.fish = Math.min(PIECES.to.max, Math.round((to.fish + PIECES.to.grow * (this.season === 3 ? 0.3 : this.season === 1 ? 1.3 : 1)) * 10) / 10); }
  }
  careVines() { const p = this.pieces.szolo; if (p.care || this.season > 1 || !this.afford(PIECES.szolo.care)) return false; this.spend(PIECES.szolo.care, 'Fenntartás'); p.care = true; return true; }
  stockPond() { const p = this.pieces.to; if (p.fish > 0 || this.season === 3 || !this.afford(PIECES.to.fry)) return false; this.spend(PIECES.to.fry, 'Beruházás'); p.fish = 5; return true; }
  fishPond() { const p = this.pieces.to; if (p.fish < 20) return 0; const got = this.make('hal', p.fish); if (!got) { this.toast(L.msg.fullStore, 'baj'); return 0; } p.fish = Math.round((p.fish - got) * 10) / 10; if (p.fish < 5) p.fish = 0; this.emit('pieceGoods', { id: 'to', good: 'hal', qty: got }); return got; }

  // --- pénz és raktár -----------------------------------------------------
  toast(text, kind = 'hir', at) { this.emit('toast', { text, kind, at }); }
  spend(n, cat) { n = Math.round(n); this.money -= n; this.ledger[cat] = (this.ledger[cat] || 0) - n; this.emit('money'); }
  earn(n, cat) { n = Math.round(n); this.money += n; this.ledger[cat] = (this.ledger[cat] || 0) + n; this.emit('money'); }
  afford(n) {
    if (this.money >= n) return true;
    this.toast(L.msg.noMoney, 'baj'); return false;
  }
  get land() { return this.fields.reduce((s, f) => s + f.w * f.d, 0); }
  pumpCost(f) { return f.w * f.d * COST.irrigDay * (this.has('szelkut') ? 0.5 - LEVEL.pump * (this.level('szelkut') - 1) : 1); }
  premium() { return this.land * COST.insure; }
  claim(f, part) { if (this.insured) this.payout = (this.payout || 0) + Math.round(f.w * f.d * CROPS[f.crop].yield * GOODS[f.crop].price * part * 0.8); }      // a kár négyötöde jár vissza
  farmCost() { return (COST.farmDay + this.land * COST.landTile + this.lands.length * LANDS.tax) * this.k.cost; }      // ház, adó, földbér
  dailyCost() { return this.farmCost() + this.loan * LOAN.daily + (this.insured ? this.premium() : 0) + this.k.cost * (this.machines.reduce((s, m) => s + MACHINES[m.type].upkeep, 0) + this.buildings.reduce((s, b) => s + (b.left ? 0 : this.upkeepOf(b)), 0)) + this.hands.reduce((s, h) => s + this.wage(h.job), 0); }
  get capacity() { return BASE_STORAGE + (this.level('haz') - 1) * LEVEL.home + this.buildings.reduce((s, b) => s + (b.left ? 0 : (BUILDINGS[b.type]?.storage || 0) * (1 + ((b.lvl || 1) - 1) * LEVEL.store)), 0); }
  get used() { let s = 0; for (const k in this.stock) s += this.stock[k] * (BULK[k] || 1); return s; }
  addStock(k, q) {
    const room = Math.max(0, this.capacity - this.used) / (BULK[k] || 1);
    const got = Math.min(q, Math.floor(room * 10) / 10);
    if (got > 0) this.stock[k] = Math.round(((this.stock[k] || 0) + got) * 10) / 10;
    return got;
  }
  feed(q) {
    for (const k of ['lucerna', 'kukorica', 'buza', 'krumpli']) {
      const take = Math.min(q, this.stock[k] || 0);
      if (take > 0) { this.stock[k] = Math.round((this.stock[k] - take) * 10) / 10; q -= take; }
      if (q <= 0) return;
    }
    this.spend(q * GOODS.kukorica.price * COST.feedPrice, 'Takarmány');
  }
  has(type) { return this.buildings.some(b => b.type === type && !b.left); }

  // --- piac ---------------------------------------------------------------
  movePrices() {
    for (const k in GOODS) {
      const p = this.prices[k], c = CROPS[k];
      const goal = k === 'hal' ? [1, 0.9, 1, 1.5][this.season ?? 0] : c ? [1.08, 0.95, 0.94, 1.14][this.season ?? 0] + (k === 'tok' && this.season === 2 ? 0.3 : 0) : 1;
      p.f = clamp(p.f + (goal - p.f) * 0.09 + this.gauss() * 0.075, 0.5, 1.75); p.s = (p.s || 0) * (1 - SAT);
      p.hist.push(this.price(k));
      if (p.hist.length > 24) p.hist.shift();
    }
  }
  // minden eladott tétel telíti a piacot, és ez lassan múlik el: a sokféle termény többet ér, mint a sok egyféle
  glut(k, extra = 0) { return 1 / (1 + ((this.prices[k].s || 0) + extra) / GOODS[k].depth); }
  basePrice(k) { return GOODS[k].price * this.prices[k].f * this.k.price * (this.fair ? FAIR.price : 1) * this.festive(k); }
  festive(k) { const F = this.fest && FEST[this.fest.id]; return F?.goods?.includes(k) ? F.price : 1; }
  price(k) { return Math.round(this.basePrice(k) * this.glut(k)); }
  quote(k, q) { const D = GOODS[k].depth, s = D + (this.prices[k].s || 0); return { total: Math.round(this.basePrice(k) * D * Math.log((s + q) / s) * (1 + PERK.sell * this.perk('keresk'))), drop: 1 - s / (s + q) }; }
  sell(k, q) {
    q = Math.min(q, this.stock[k] || 0);
    if (q <= 0) return 0;
    const { total } = this.quote(k, q);
    this.stock[k] = Math.round((this.stock[k] - q) * 10) / 10;
    this.prices[k].s = (this.prices[k].s || 0) + q;
    this.prices[k].hist[this.prices[k].hist.length - 1] = this.price(k);
    this.stats.sales += total; if (this.festive(k) > 1) this.festDo(total);
    this.earn(total, 'Eladás'); this.credit('elad', total);
    this.emit('sale', { good: k, qty: q, total });
    return total;
  }

  // építőanyagot venni is lehet, drágábban
  buyPrice(k, q) { return Math.ceil(this.basePrice(k) * BUY * q); }
  buy(k, q) { q = Math.min(q, Math.floor((this.capacity - this.used) / BULK[k])); if (q <= 0) { this.toast(L.msg.fullStore, 'baj'); return 0; } const c = this.buyPrice(k, q); if (!this.afford(c)) return 0; this.spend(c, 'Építőanyag'); this.addStock(k, q); return q; }
  matOf(B, f = 1) { return Object.fromEntries(MATERIAL.map(k => [k, Math.round((B[k] || 0) * f)]).filter(q => q[1])); }
  lacks(mat) { return MATERIAL.filter(k => (this.stock[k] || 0) < (mat[k] || 0)).map(k => [k, Math.ceil(mat[k] - (this.stock[k] || 0))]); }
  // pénz és anyag egyszerre: vagy mindkettő megvan, vagy semmi sem fogy
  pay(cost, mat, cat = 'Beruházás') {
    const l = this.lacks(mat); if (l.length) { this.toast(L.msg.noMat(l), 'baj'); return false; } if (!this.afford(cost)) return false;
    this.spend(cost, cat); for (const k in mat) this.stock[k] = Math.round((this.stock[k] - mat[k]) * 10) / 10; return true;
  }

  // --- megrendelések ------------------------------------------------------
  moveOrders() {
    for (const o of [...this.orders]) if (--o.left < 0) {
      this.orders.splice(this.orders.indexOf(o), 1);
      if (o.pinned) this.reputation = Math.max(1, this.reputation - 0.5);
      this.toast(L.msg.orderGone(L.customers[o.who]), 'hir');
    }
    if (--this.nextOrder <= 0 && this.orders.length < 3) {
      this.nextOrder = 3 + Math.floor(this.rnd() * 5);
      const pool = [];
      for (const k in CROPS) pool.push(k, ...(this.stats.kinds.includes(k) || this.fields.some(f => f.crop === k) ? [k, k, k] : []));
      for (const b of this.buildings) if (!b.left) for (const g in { ...BUILDINGS[b.type]?.out, ...BUILDINGS[b.type]?.proc }) if (g !== 'ko' && !(BUILDINGS[b.type].when && BUILDINGS[b.type].when[g] !== this.season)) pool.push(g, g);
      for (const [id, g] of [['szolo', 'bor'], ['erdo', 'ronk'], ['to', 'hal']]) if (this.hasPiece(id)) pool.push(g, g);
      const good = pool[Math.floor(this.rnd() * pool.length)];
      const base = CROPS[good] ? 25 + this.rnd() * 65 : ORDER[good] * (0.7 + this.rnd());
      const qty = Math.max(5, Math.round(base / 5) * 5);
      const pay = Math.round(GOODS[good].price * this.k.price * qty * (1.22 + this.rnd() * 0.25 + this.reputation * 0.03) / 100) * 100;
      const o = { id: this.nextId++, who: Math.floor(this.rnd() * L.customers.length), good, qty, pay, left: CROPS[good] ? 14 + Math.floor(this.rnd() * 10) : 9 + Math.floor(this.rnd() * 6) };
      this.orders.push(o);
      this.toast(L.msg.orderNew(L.customers[o.who], qty, good), 'hir');
      this.emit('orders');
    }
  }
  orderPay(o) { return Math.round(o.pay * (1 + PERK.order * this.perk('keresk')) / 10) * 10; }
  fulfil(id) {
    const o = this.orders.find(x => x.id === id);
    if (!o || (this.stock[o.good] || 0) < o.qty) return false;
    this.stock[o.good] = Math.round((this.stock[o.good] - o.qty) * 10) / 10;
    this.orders.splice(this.orders.indexOf(o), 1); const pay = this.orderPay(o);
    this.stats.orders++; this.stats.sales += pay;
    this.reputation = Math.min(5, this.reputation + 0.25);
    this.earn(pay, 'Megrendelés'); this.credit('rendel'); this.credit('elad', pay);
    this.emit('sale', { good: o.good, qty: o.qty, total: pay, order: true });
    this.emit('orders');
    return true;
  }

  // --- bank ---------------------------------------------------------------
  borrow() {
    if (this.loan >= LOAN.max) return;
    this.loan += LOAN.step; this.money += LOAN.step; this.emit('money');
  }
  repay() {
    const n = Math.min(LOAN.step, this.loan, Math.max(0, this.money));
    if (n > 0) { this.loan -= n; this.money -= n; this.emit('money'); }
  }
  rescue() {                               // egyszeri átütemezés csőd helyett
    this.rescued = true; this.over = false; this.negDays = 0;
    this.loan += Math.abs(this.money) + 60000; this.money = 60000; this.emit('money');
  }

  // --- táblák -------------------------------------------------------------
  cell(i, j) { return !inMap(i, j) ? 'szel' : j >= N && !this.lands.includes(plotOf(i, j)) ? 'idegen' : this.grid[idx(i, j)]; }
  // déli földek: csak a meglévőkkel szomszédos telek vehető meg
  landCost() { return Math.round(LANDS.cost[Math.min(this.lands.length, LANDS.cost.length - 1)] * this.taj.field / 1000) * 1000; }
  canLand(p) { return !!PLOTS[p] && !this.lands.includes(p) && (p < 2 || [p - 2, p + 2, p ^ 1].some(q => this.lands.includes(q))); }
  buyLand(p) { if (!this.canLand(p)) return false; const c = this.landCost(); if (!this.afford(c)) return false; this.spend(c, 'Beruházás'); this.lands.push(p); this.emit('land', p); this.toast(L.msg.landBought, 'jo'); return true; }
  wild(p) { const P = PLOTS[p]; return this.buildings.filter(b => NATURE[b.type] && !b.left && b.i >= P.i && b.i < P.i + P.w && b.j >= P.j && b.j < P.j + P.d); }
  clearLand(p) {                           // a napszámosok addig irtanak, amíg van pénz és hely az anyagnak
    if (!this.lands.includes(p)) return 0; let n = 0;
    for (const b of this.wild(p)) { if (this.money < NATURE[b.type].cost) { this.afford(NATURE[b.type].cost); break; } if (this.capacity - this.used < 2.5) { this.toast(L.msg.fullStore, 'baj'); break; } if (this.removeBuilding(b)) n++; } return n;
  }
  isFree(i, j) { return this.cell(i, j) === null; }
  // fát útban lévőnek nem veszünk, de a kivágása pénzbe kerül
  open(i, j) { return this.isFree(i, j) || (NATURE[this.cell(i, j)?.type] && this.flat[idx(i, j)] === null); }
  fell(list) { let n = 0; for (const [i, j] of list) { const b = this.cell(i, j); if (NATURE[b?.type]) { this.take(b); this.drop(b); n++; } } return n; }
  clearing(list) { return list.reduce((s, [i, j]) => s + (NATURE[this.cell(i, j)?.type]?.cost || 0), 0); }
  // a kivágott fa és a szétvert szikla anyaga a raktárba kerül
  take(b, hand) { if (b.left) return 0; const Q = NATURE[b.type], q = Math.round(Q.n * (b.type === 'fa' && this.season === 3 ? WINTER.wood : 1)) + (hand ? 1 : 0), got = this.make(Q.good, q), k = b.type === 'fa' ? 'cut' : 'mined'; this.stats[k] = Math.round((this.stats[k] + (k === 'cut' ? 1 : got)) * 10) / 10; this.emit('product', { b, good: Q.good, qty: got }); return got; }
  chop(b) {                                // egy csapás kézzel
    const Q = NATURE[b.type]; if (!Q || b.left || this.cell(b.i, b.j) !== b) return false; b.hit = (b.hit || 0) + 1; this.emit('chop', b);
    if (b.hit >= Q.hits) { this.take(b, true); this.hand(Q.act); this.drop(b); } return true;
  }
  checkField(i, j, w, d) {
    if (w < FIELD_MIN || d < FIELD_MIN) return { ok: false, why: L.msg.fieldMin(FIELD_MIN) };
    const area = []; for (let b = 0; b < d; b++) for (let a = 0; a < w; a++) area.push([i + a, j + b]);
    if (area.some(([a, b]) => !this.open(a, b))) return { ok: false, why: L.msg.blocked };
    return { ok: true, cost: w * d * this.fieldTile + this.clearing(area), area };
  }
  buildField(i, j, w, d) {
    const c = this.checkField(i, j, w, d);
    if (!c.ok) { this.toast(c.why, 'baj'); return null; }
    if (!this.afford(c.cost)) return null;
    this.spend(c.cost, 'Beruházás'); this.stats.fieldsMade++; this.fell(c.area);
    return this.putField(i, j, w, d);
  }
  putField(i, j, w, d) {
    const f = { id: this.nextId++, i, j, w, d, crop: null, stage: 'ures', growth: 0, moist: 50, health: 100, irrig: false, pumpOn: true, auto: false, job: null, ripeDays: 0, soil: SOIL.start + this.taj.soil, last: null, run: 0, rot: 1, tiles: new Uint8Array(w * d) };
    this.fields.push(f); this.markField(f); this.emit('fieldNew', f);
    return f;
  }
  markField(f) { for (let b = 0; b < f.d; b++) for (let a = 0; a < f.w; a++) this.grid[idx(f.i + a, f.j + b)] = f; }
  removeField(f) {
    if (f.busy) return this.toast(L.msg.busy, 'baj');
    for (let b = 0; b < f.d; b++) for (let a = 0; a < f.w; a++) this.grid[idx(f.i + a, f.j + b)] = null;
    this.fields.splice(this.fields.indexOf(f), 1);
    this.emit('fieldGone', f);
  }
  fieldAt(i, j) { const c = this.cell(i, j); return c && c.tiles ? c : null; }
  clearCrop(f) { Object.assign(f, { crop: null, stage: 'ures', growth: 0, health: 100, job: f.busy ? f.job : null }); f.tiles.fill(T_RAW); this.emit('field', f); }

  // beérik-e a fagyok előtt, ha most vetjük el (3 nap jut a traktorra, átlagos nedvességgel)
  makesIt(k) {
    const c = CROPS[k]; if (c.hardy) return true; let g = 0;
    for (let d = this.day + 3; Math.floor(d / SEASON_DAYS) % 4 !== 3; d++) if ((g += c.grow[Math.floor(d / SEASON_DAYS) % 4] / c.days * 0.93) >= 1) return true;
    return false;
  }
  canSow(f, k) { return CROPS[k].sow.includes(this.season); }
  sowCost(f, k) { return f.w * f.d * CROPS[k].seed; }
  orderSow(f, k) {
    if (f.job || !['ures', 'tarlo'].includes(f.stage)) return false;
    if (!this.canSow(f, k)) { this.toast(L.msg.cantSow(CROPS[k].name), 'baj'); return false; }
    if (!this.afford(this.sowCost(f, k))) return false;
    this.spend(this.sowCost(f, k), 'Vetés');
    Object.assign(f, { rot: this.rotation(f, k), crop: k, growth: 0, health: 100, stage: 'vetes', early: 1, cuts: 0, hand: 0, byHand: 0 });
    f.tiles.fill(T_RAW);
    this.queue(f, 'sow');
    this.emit('field', f);
    return true;
  }
  canEarly(f) { return f.stage === 'no' && f.growth >= 0.7 && !f.job; }      // vihar előtt a félérett termést is be lehet hozni
  orderHarvest(f, early) { if (f.job || !(f.stage === 'erett' || (early && this.canEarly(f)))) return false; f.early = f.stage === 'erett' ? 1 : Math.round(f.growth ** 2 * 100) / 100; this.queue(f, 'harvest'); return true; }
  harvestAll() { let n = 0; for (const f of this.fields) if (f.stage === 'erett' && this.orderHarvest(f)) n++; return n; }
  queue(f, kind) {
    if (f.job) return;
    f.job = kind; if (this.who) f.who = this.who; else delete f.who;
    if (kind === 'harvest') { f.stage = 'aratas'; f.reaped = 0; }
    this.emit('field', f);
  }
  hold(f, v) {
    if (!f.job || !!f.hold === !!v) return false; if (v) { f.hold = true; f.busy = f.full = false; for (const m of this.machines) if (m.field === f) { m.field = m.next = null; this.fleet?.home(m); } } else delete f.hold;
    this.emit('field', f); return true;
  }
  jobTiles(f) { return f.job === 'sow' ? T_RAW : T_SOWN; }      // amit a gépnek még el kell végeznie

  // a gép átment egy csempén; false = várnia kell (tele a magtár)
  workTile(f, t, hand, m) {                // hand: a gazda maga vezeti a gépet
    const by = hand ? m?.by : f.who, crew = this.team.p[by]; const tool = m ? PARTS.eszkoz.yield[m.parts.eszkoz - 1] : 0, cab = hand && m ? PARTS.fulke.hand[m.parts.fulke - 1] + (crew?.tr === 'gepesz' ? PERK.hand * tradeLevel(crew.xp.gepesz) : 0) : 0;
    if (f.job === 'sow') {
      if (f.tiles[t] === T_RAW) this.credit('vet', 1, by); if (hand && f.tiles[t] === T_RAW) { f.byHand = (f.byHand || 0) + 1; this.hand('hajt', by); }
      f.tiles[t] = T_SOWN; f.plow = Math.round((tool + cab) * 100) / 100;
    } else {
      if (f.tiles[t] !== T_SOWN) return true;
      const c = CROPS[f.crop], q = Math.round(c.yield * this.yieldK(f) * (hand ? HAND.care + cab : 1) * (1 + tool) * 10) / 10;
      if (this.capacity - this.used < q) {
        if (!f.full) { f.full = true; this.toast(L.msg.full, 'baj', f); }
        return false;
      }
      f.full = false;
      if (hand) this.hand('hajt', by); this.addStock(f.crop, q); f.reaped += q; this.credit('arat', 1, by); this.credit('termes', q, by, f.crop); if (this.fest?.id === 'aratobal') this.festDo(1, by);
      f.tiles[t] = T_CUT;
    }
    this.emit('tile', { f, t });
    return true;
  }
  jobDone(f) {
    const c = CROPS[f.crop];
    if (f.job === 'sow') {
      f.stage = 'no'; f.growth = 0; this.stats.sown++; f.hand = Math.round((f.byHand || 0) / (f.w * f.d) * 100) / 100; f.byHand = 0;
    } else {
      this.stats.harvests++;
      if (!this.stats.kinds.includes(f.crop)) this.stats.kinds.push(f.crop);
      this.emit('reaped', { f, crop: f.crop, qty: Math.round(f.reaped) });
      this.toast(L.msg.harvested(Math.round(f.reaped), f.crop), 'jo', f);
      const same = f.last === c.fam; if (f.last && !same) this.stats.turns++; f.run = same && !c.regrow ? f.run + 1 : 1; f.last = c.fam; f.soil = clamp(f.soil - c.drain, 5, 100); f.early = 1; f.rot = 1;
      f.cuts = (f.cuts || 0) + 1;
      if (c.regrow && f.cuts < c.cuts) { f.stage = 'no'; f.growth = c.regrow; f.health = Math.max(70, f.health); f.tiles.fill(T_SOWN); }
      else { f.stage = 'tarlo'; f.lastCrop = f.crop; }
    }
    f.job = null; f.busy = false; delete f.hold; delete f.man; delete f.who;
    this.emit('field', f);
  }
  bees(cx, cz, r) { return this.buildings.some(b => b.type === 'mehes' && !b.left && Math.hypot(b.i + 1 - cx, b.j + 0.5 - cz) <= BUILDINGS.mehes.range + (b.lvl || 1) - 1 + r); }
  beeBonus(f) { return CROPS[f.crop].bee && this.bees(f.i + f.w / 2, f.j + f.d / 2, Math.max(f.w, f.d) / 2) ? 1.2 : 1; }
  expected(f, early) { return Math.round(f.w * f.d * CROPS[f.crop].yield * this.yieldK(f) * (early ? f.growth ** 2 : 1)); }
  installIrrig(f) {
    const cost = f.w * f.d * COST.irrigTile;
    if (f.irrig || !this.afford(cost)) return;
    this.spend(cost, 'Beruházás'); f.irrig = true; f.pumpOn = true; this.emit('field', f); this.emit('irrig', f);
  }

  // --- épületek, gépek ----------------------------------------------------
  checkBuilding(type, i, j) {
    const B = BUILDINGS[type];
    for (let b = 0; b < B.d; b++) for (let a = 0; a < B.w; a++) if (!this.isFree(i + a, j + b)) return false;
    return true;
  }
  build(type, i, j) {
    const B = BUILDINGS[type]; if (B.wild || (B.ch || 0) > this.chapter || (B.gift && !(this.gifts[type] > 0))) return null;
    if (!this.checkBuilding(type, i, j)) { this.toast(L.msg.noFit, 'baj'); return null; }
    if (B.days && type !== 'fa' && !this.crewFree()) return null; if (!this.pay(B.cost, this.matOf(B))) return null; if (B.gift) this.gifts[type]--;
    return this.putBuilding(type, i, j, false, BUILDINGS[type].days);
  }
  putBuilding(type, i, j, quiet, days) {
    const B = BUILDINGS[type], b = { id: this.nextId++, type, i, j, w: B.w, d: B.d }; if (B.animal) { b.mood = MOOD.start; b.n = B.count; } if (days) b.left = days;
    return this.place(b, quiet);
  }
  putFixed(type, i, j) { const B = FIXED[type]; return this.place({ id: this.nextId++, type, i, j, w: B.w, d: B.d, fixed: true }, true); }
  place(b, quiet) {
    for (let y = 0; y < b.d; y++) for (let x = 0; x < b.w; x++) this.grid[idx(b.i + x, b.j + y)] = b;
    this.buildings.push(b); this.emit('buildingNew', { b, quiet });
    return b;
  }
  removeBuilding(b) {
    if (b.fixed) return false;
    if (this.cell(b.i, b.j) !== b) return false; const Q = NATURE[b.type];
    if (Q) { if (!this.afford(Q.cost)) return false; this.spend(Q.cost, 'Beruházás'); this.take(b); }
    else if (BUILDINGS[b.type].gift) this.gifts[b.type] = (this.gifts[b.type] || 0) + 1;      // az ajándék nem vész el, újra kitehető
    else { this.earn(this.salvage(b), 'Visszabontás'); const m = this.matOf(BUILDINGS[b.type], b.left ? 0.8 : 0.5); for (const k in m) this.addStock(k, m[k]); }
    this.drop(b); return true;
  }
  // ami a játékosé, az áttehető máshová; a fa átültetése és a szikla elgörgetése munkadíjba kerül
  moveCost(o) { return NATURE[o.type]?.cost || 0; }
  checkMove(o, i, j) {
    if (o.fixed || (i === o.i && j === o.j)) return false;
    for (let b = 0; b < o.d; b++) for (let a = 0; a < o.w; a++) { const c = this.cell(i + a, j + b); if (c !== null && c !== o) return false; }
    return true;
  }
  move(o, i, j) {
    if (o.job || o.busy) { this.toast(L.msg.busy, 'baj'); return false; }
    if (!this.checkMove(o, i, j)) { this.toast(L.msg.noFit, 'baj'); return false; } const c = this.moveCost(o); if (!this.afford(c)) return false; if (c) this.spend(c, 'Beruházás');
    for (let y = 0; y < o.d; y++) for (let x = 0; x < o.w; x++) { const k = idx(o.i + x, o.j + y); this.grid[k] = this.flat[k]; }
    o.i = i; o.j = j; if (o.tiles) this.markField(o); else for (let y = 0; y < o.d; y++) for (let x = 0; x < o.w; x++) this.grid[idx(i + x, j + y)] = o;
    this.emit('moved', o); return true;
  }
  drop(b) {
    for (let y = 0; y < b.d; y++) for (let x = 0; x < b.w; x++) { const k = idx(b.i + x, b.j + y); this.grid[k] = this.flat[k]; }
    this.buildings.splice(this.buildings.indexOf(b), 1); this.emit('buildingGone', b);
  }
  salvage(b) { const c = BUILDINGS[b.type].cost; if (b.left) return c * 0.8; let n = 1; for (let i = 1; i < (b.lvl || 1); i++) n += LEVEL.cost[i - 1] * LEVEL.prod; return Math.round(c * n * 0.5); }

  // --- szintek, építők ------------------------------------------------------
  level(type) { let n = 0; for (const b of this.buildings) if (b.type === type && !b.left) n = Math.max(n, b.lvl || 1); return n; }
  upkeepOf(b) { return (BUILDINGS[b.type]?.upkeep || 0) * (1 + ((b.lvl || 1) - 1) * LEVEL.upkeep); }
  get crew() { return LEVEL.crew[this.level('haz') - 1]; }
  get sites() { return this.buildings.filter(b => b.up || (b.left && b.type !== 'fa')); }
  crewFree() { if (this.sites.length < this.crew) return true; this.toast(L.msg.noCrew(this.crew), 'baj'); return false; }
  canLevel(b) { const B = FIXED[b.type] || BUILDINGS[b.type]; return !!B.days && !B.deco; }
  // a következő szint feltételei; why: miért nem lehet még
  nextLevel(b) {
    const l = b.lvl || 1, B = FIXED[b.type] || BUILDINGS[b.type], K = b.type === 'haz' ? 1 : LEVEL.prod; if (!this.canLevel(b) || b.left || b.up || l >= LEVEL.max) return null;
    return { lvl: l + 1, cost: Math.round(B.cost * LEVEL.cost[l - 1] * K / 1000) * 1000, mat: this.matOf({ ronk: Math.max(5, B.ronk || 0), ko: Math.max(5, B.ko || 0) }, LEVEL.mat[l - 1] * K), days: Math.round(B.days * LEVEL.days[l - 1] * 2) / 2, house: b.type !== 'haz' && l >= this.level('haz') };
  }
  raise(b) { const q = this.nextLevel(b); if (!q) return false; if (q.house) { this.toast(L.msg.houseFirst(q.lvl), 'baj'); return false; } if (!this.crewFree() || !this.pay(q.cost, q.mat)) return false; b.up = q.days; this.emit('site', b); return true; }
  siteDays(b) { const B = FIXED[b.type] || BUILDINGS[b.type]; return b.up ? Math.round(B.days * LEVEL.days[(b.lvl || 1) - 1] * 2) / 2 : B.days || 1; }
  hurryCost(b) { return Math.ceil((b.left || b.up || 0) * HURRY / 100) * 100; }
  hurry(b) { if (b.type === 'fa' || !(b.left || b.up) || !this.afford(this.hurryCost(b))) return false; this.spend(this.hurryCost(b), 'Beruházás'); if (b.left) b.left = 1e-6; else b.up = 1e-6; return true; }

  // --- állatok ----------------------------------------------------------------
  room(b) { return BUILDINGS[b.type].count + ((b.lvl || 1) - 1) * LEVEL.room; }
  heads() { return this.buildings.reduce((s, b) => s + (b.left ? 0 : b.n || 0), 0); }
  feedOf(b) { const B = BUILDINGS[b.type]; return B.feed ? Math.round(B.feed * b.n / B.count * (this.season === 3 ? WINTER.feed : 1) * 100) / 100 : 0; }
  herdK(b) { return b.n / BUILDINGS[b.type].count * (0.6 + b.mood * 0.008) * (1 + ((b.lvl || 1) - 1) * LEVEL.yard) * (this.friend('erzsi') ? 1.1 : 1); }
  tendHerd(b) {                            // naponta: a kedv visszaáll, télen és hőségben romlik; a jókedvű állatok szaporodnak
    const H = HERD[b.type], cold = this.season === 3 ? WINTER.mood / (b.lvl || 1) : this.weather === 'hoseg' ? MOOD.hot : 0; b.fed = false;
    b.mood = Math.round(clamp(b.mood + (MOOD.rest - b.mood) * 0.12 - cold, 5, 100)); if (b.cub) b.cub--;
    if (this.rnd() < H.born && b.mood >= MOOD.breed && b.n < this.room(b) && this.season !== 3 && !this.scare[b.id]) { b.n++; b.cub = CUB; this.stats.born++; this.emit('herd', b); this.toast(L.msg.born[b.type], 'jo', b); }
  }
  feedHerd(b, worker) { if (!b.n || b.left || b.fed) return false; b.fed = true; this.feed(this.feedOf(b) / 2); b.mood = Math.min(100, b.mood + Math.round(MOOD.feed * (worker ? 1 : 1 + PERK.mood * this.perk('allat')))); if (!worker) { this.hand('etet'); this.emit('fed', b); } return true; }
  // lovagoltatás: a jókedvű lovakra többen ülnek fel, rossz időben alig jön valaki; több lóra nem jut ugyanannyival több vendég
  rideOf(b) { const n = this.herdK(b); return Math.round(BUILDINGS[b.type].ride * BUILDINGS[b.type].count * (n + Math.sqrt(n)) / 2 * this.k.price * (['eso', 'vihar', 'ho', 'jeg'].includes(this.weather) ? RAINY : 1)); }

  // --- munkások ---------------------------------------------------------------
  get maxHands() { return WORK.max[this.level('haz') - 1]; }
  wage(job) { return Math.round(WORK.jobs[job].wage * this.k.cost / 10) * 10; }
  onDuty(job) { return this.money < 0 ? 0 : this.hands.reduce((n, h) => n + (h.job === job), 0); }      // üres kasszára senki sem dolgozik
  hire(job) {
    if (this.hands.length >= this.maxHands || !this.afford(WORK.hire)) return false; let who = 0; while (this.hands.some(h => h.who === who)) who++;
    this.spend(WORK.hire, 'Munkabér'); this.hands.push({ id: this.nextId++, who, job, f: 0, t: 0, at: 0 }); return true;
  }
  letGo(h) { const f = this.fields.find(q => q.id === h.f); if (f?.man === h.id) delete f.man; h.f = h.t = h.at = 0; }
  fire(h) { this.letGo(h); this.hands.splice(this.hands.indexOf(h), 1); return true; }
  giveJob(h, job) { if (h.job === job) return false; this.letGo(h); h.job = job; return true; }
  payHands() {                             // reggel: bér, etetés
    let n = this.onDuty('etet') * WORK.jobs.etet.n; for (const b of this.buildings) if (n > 0 && 'mood' in b && this.feedHerd(b, true)) n--;
    if (this.money >= 0) for (const h of this.hands) this.spend(this.wage(h.job), 'Munkabér');
  }
  labor(d) {
    if (this.money < 0) { for (const h of this.hands) if (h.f) this.letGo(h); return; }
    for (const h of this.hands) if (h.job === 'arat') this.reap(h, d); else if (h.job === 'locsol') this.sprinkle(h, d);
  }
  sprinkle(h, d) {                         // a legszárazabb öntözetlen táblánál kezdi, és ott marad, amíg át nem ázik
    const dry = (f, max) => f && f.stage === 'no' && !(f.irrig && f.pumpOn) && f.moist < max; let f = this.season === 3 ? null : this.fields.find(q => q.id === h.f); if (!dry(f, 72)) f = null;
    if (!f && this.season !== 3) for (const q of this.fields) if (dry(q, 52) && (!f || q.moist < f.moist)) f = q;
    h.f = f ? f.id : 0; if (f) f.moist = Math.min(80, f.moist + d * WORK.jobs.locsol.n * HAND.water / (f.w * f.d));
  }
  reap(h, d) {                             // megrendeli az érett táblák aratását; ha nincs szabad kombájn, maga áll neki kaszával
    let f = this.fields.find(q => q.id === h.f); if (f && (f.job !== 'harvest' || f.hold || f.busy || f.man !== h.id)) f = null;
    if (!f) {
      this.letGo(h); const ripe = this.fields.find(q => q.stage === 'erett' && !q.job); if (ripe) this.orderHarvest(ripe);
      if (this.machines.some(m => m.type === 'kombajn' && m.state === 'all' && !m.broken && !m.fix)) return;
      f = this.fields.find(q => q.job === 'harvest' && !q.busy && !q.hold && !q.man && !this.machines.some(m => m.by && m.on === q)); if (!f) return; f.man = h.id; h.f = f.id;
    }
    for (h.t += d * WORK.jobs.arat.n; h.t >= 1; h.t--) {
      let t = -1; for (let n = 0; n < f.w * f.d && t < 0; n++) { const r = Math.floor(n / f.w), q = r % 2 ? r * f.w + f.w - 1 - n % f.w : n; if (f.tiles[q] === T_SOWN) t = q; }
      if (t >= 0) { h.at = t; if (!this.workTile(f, t)) { h.t = 1; return; } } if (!f.tiles.includes(T_SOWN)) { this.jobDone(f); this.letGo(h); return; }
    }
  }
  herdPrice(b, buy) { return Math.round(HERD[b.type].price * this.k.price * (buy ? 1.5 * (1 - PERK.herd * this.perk('allat')) : 1) / 100) * 100; }
  buyAnimal(b) { if (b.left || !b.n || b.n >= this.room(b) || !this.afford(this.herdPrice(b, true))) return false; this.spend(this.herdPrice(b, true), 'Állatok'); b.n++; this.credit('allat'); this.emit('herd', b); return true; }
  sellAnimal(b) { if (b.left || !(b.n > 2)) return 0; const p = this.herdPrice(b); this.earn(p, 'Állatok'); b.n--; b.cub = 0; this.emit('herd', b); return p; }

  // --- utak ---------------------------------------------------------------
  // egyenes vagy L alakú nyomvonal; ami már út, az nem kerül pénzbe
  roadPath([ai, aj], [bi, bj]) {
    const out = [], flat = Math.abs(bi - ai) >= Math.abs(bj - aj), si = Math.sign(bi - ai), sj = Math.sign(bj - aj);
    const row = j => { for (let i = ai; ; i += si) { out.push([i, j]); if (i === bi) break; } }, col = i => { for (let j = aj; ; j += sj) { out.push([i, j]); if (j === bj) break; } };
    if (flat) { row(aj); if (sj) { out.pop(); col(bi); } } else { col(ai); if (si) { out.pop(); row(bj); } }
    return out;
  }
  checkRoad(path) {
    const fresh = path.filter(([i, j]) => !['ut', 'utalap'].includes(this.cell(i, j)));
    if (fresh.some(([i, j]) => !this.open(i, j))) return { ok: false, why: L.msg.blocked };
    return { ok: fresh.length > 0, why: L.msg.roadThere, cost: fresh.length * COST.roadTile + this.clearing(fresh), fresh };
  }
  buildRoad(path) {
    const c = this.checkRoad(path); if (!c.ok) { this.toast(c.why, 'baj'); return false; }
    if (!this.afford(c.cost)) return false;
    this.spend(c.cost, 'Beruházás'); this.fell(c.fresh); for (const [i, j] of c.fresh) { this.grid[idx(i, j)] = 'utalap'; this.roadJobs.push(idx(i, j)); }
    this.emit('roadNew'); return true;
  }
  removeRoad(i, j) {
    const k = idx(i, j); if (!this.roads.has(k) && !this.roadJobs.includes(k)) return false;
    this.roads.delete(k); this.roadJobs = this.roadJobs.filter(q => q !== k); this.grid[k] = null; this.earn(COST.roadTile * 0.4, 'Visszabontás'); this.emit('road', k); return true;
  }

  // --- gépek állapota -------------------------------------------------------
  // hol jár a gép: ettől függ a tempó, a fogyasztás és a kopás
  ground(m) { return m.state === 'munka' || (m.state === 'kezi' && m.work) ? 'work' : this.cell(Math.floor(m.x + N / 2), Math.floor(m.z + N / 2)) === 'ut' ? 'road' : 'off'; }
  pace(m) { const g = this.ground(m); return g === 'work' ? GROUND.work * this.part(m, 'eszkoz', 'work') : g === 'road' ? 1 : Math.min(0.95, GROUND.off * this.part(m, 'kerek', 'off')) * (['eso', 'vihar', 'ho', 'jeg'].includes(this.weather) ? GROUND.mud + (1 - GROUND.mud) * this.part(m, 'fulke', 'mud') : 1); }
  part(m, k, what) { return PARTS[k][what][m.parts[k] - 1]; }
  tankOf(m) { return Math.round(this.part(m, 'tank', 'size') * MACHINES[m.type].thirst); }
  speedOf(m) { return MACHINES[m.type].speed * this.part(m, 'motor', 'speed'); }
  rate(m) { m.lvl = Math.round(KEYS.reduce((s, k) => s + m.parts[k], 0) / KEYS.length); }      // a gép szintje az alkatrészek átlaga
  drove(m, tiles) {
    const M = MACHINES[m.type], r = RUN[this.ground(m)], l = tiles * r.fuel * M.thirst * this.part(m, 'motor', 'fuel'), w = this.part(m, 'alvaz', 'wear'); this.fuel += l; m.tank -= l; m.wear = Math.min(100, m.wear + tiles * r.wear * w);
    if (m.tank <= 0) { m.tank = 0; m.refill = UPGRADE.refill; this.emit('refill', m); }
    if (this.day >= BREAK.grace && this.rnd() < tiles * BREAK.base * this.k.brk * (0.5 + w / 2) * (1 + (m.wear / 38) ** 2)) this.breakDown(m);
  }
  breakDown(m) {
    const [a, b] = BREAK.cost; m.broken = Math.round(MACHINES[m.type].cost * (a + this.rnd() * (b - a)) * this.k.cost / 100) * 100; m.fix = 0; m.wear = Math.max(m.wear, 45);
    this.toast(L.msg.broke(MACHINES[m.type].name), 'baj', m); this.emit('broken', m);
  }
  repairCost(m, fast) { return Math.round(m.broken * (fast ? BREAK.fast : 1) * (this.friend('pista') ? 0.6 : 1) * (1 - PERK.fix * this.perk('gepesz')) / 100) * 100; }
  repair(m, fast) {                        // hitelre is megcsinálják, különben a gép örökre ott maradna
    if (!m.broken || m.fix) return false;
    this.spend(this.repairCost(m, fast), 'Javítás'); this.credit('javit'); m.fix = fast ? 1 : BREAK.days; this.emit('machine', m); return true;
  }
  serviceCost(m) { return Math.round(MACHINES[m.type].service * this.k.cost * (1 - PERK.fix * this.perk('gepesz')) / 100) * 100; }
  service(m) {
    const c = this.serviceCost(m); if (m.broken || m.fix || m.state !== 'all' || !this.afford(c)) return false;
    this.spend(c, 'Javítás'); this.credit('szerviz'); m.fix = 0.5; this.emit('machine', m); return true;
  }

  get partCap() { return Math.min(UPGRADE.top, this.level('gepszin') + 1); }      // a gépszín szintje szabja meg, meddig fejleszthetők az alkatrészek
  upgradeCost(m, k) { return m.parts[k] >= UPGRADE.top ? 0 : Math.round(MACHINES[m.type].cost * UPGRADE.cost[m.parts[k] - 1] * (this.season === 3 ? WINTER.parts : 1) * (1 - PERK.fix * this.perk('gepesz')) / 500) * 500; }
  upgradeDays(m, k) { return Math.round(UPGRADE.days[m.parts[k] - 1] / (1 + (this.level('gepszin') - 1) * REPAIR_SHED) * 10) / 10; }
  upgrade(m, k) {
    const c = this.upgradeCost(m, k); if (!c || m.broken || m.fix || m.state !== 'all') return false; if (m.parts[k] >= this.partCap) { this.toast(L.msg.shedFirst(m.parts[k]), 'baj'); return false; }
    if (!this.afford(c)) return false; m.fix = this.upgradeDays(m, k); m.up = k; this.spend(c, 'Beruházás'); this.credit('fejleszt'); this.emit('machine', m); return true;
  }

  buildingAt(i, j) { const c = this.cell(i, j); return c && c.type ? c : null; }
  buyMachine(type) {
    const M = MACHINES[type];
    if (this.machines.filter(m => m.type === type).length >= M.max || !this.afford(M.cost)) return false;
    this.spend(M.cost, 'Beruházás'); this.addMachine(type); return true;
  }
  addMachine(type) {
    const taken = new Set(this.machines.map(m => m.slot));
    let slot = type === 'traktor' ? 0 : 4;
    while (taken.has(slot)) slot += type === 'traktor' ? 1 : -1;
    const x = tileX(PARK_I + slot), z = tileX(PARK_J);
    const m = { id: this.nextId++, type, slot, home: [x, z], x, z, h: Math.PI / 2, state: 'all', v: 0, work: false, lvl: 1, parts: parts(1), up: null, wear: 0, broken: null, fix: 0 }; m.tank = this.tankOf(m);
    this.machines.push(m); this.emit('machineNew', m);
    return m;
  }
  pet(b) { if (b) { if ('mood' in b) b.mood = Math.min(100, b.mood + Math.round(MOOD.pet * (1 + PERK.mood * this.perk('allat')))); } else this.dogHappy = 3; this.stats.pets++; this.hand('simogat'); }

  // --- kézi munka séta közben -------------------------------------------------
  hand(k, who = this.who) { this.credit(k, 1, who); this.stats.hand[k] = (this.stats.hand[k] || 0) + 1; for (const id in this.folk) { const q = this.folk[id], a = this.ask(id); if (q.on && a?.act === k && this.stats.hand[k] - q.base === a.n) this.toast(L.msg.askReady(L.folk[id].name), 'jo'); } }
  collectEgg(b) { if (!(this.nests[b.id] > 0)) return 0; this.nests[b.id]--; const got = this.addStock('tojas', HAND.egg + (this.perk('allat') >= 3 ? 1 : 0)); this.hand('tojas'); return got; }
  water(f) { f.moist = Math.min(92, f.moist + HAND.water / (f.w * f.d)); this.hand('locsol'); this.emit('field', f); }
  hook() { if (this.raceFish(this.who)) { const q = Math.round((0.3 + this.rnd() * 1.4) * 10) / 10; this.team.race.l[this.who] = Math.round((this.team.race.l[this.who] + q) * 10) / 10; return q; } if (this.bites <= 0) return 0; this.bites--; this.hand('horgasz'); return this.make('hal', Math.round((0.3 + this.rnd() * 0.5) * 10) / 10); }

  // --- falu: tojás a fészekben, róka, szomszédok, vásár -----------------------
  village() {
    this.bites = HAND.bites + this.taj.bites;
    const yards = this.buildings.filter(b => b.type === 'tyuk' && !b.left);
    for (const b of yards) { if (this.scare[b.id]) { this.nests[b.id] = 0; continue; } if ((this.friend('bence') || this.onDuty('etet')) && this.nests[b.id] > 0) this.addStock('tojas', this.nests[b.id] * HAND.egg); this.nests[b.id] = HAND.nest; }      // Bence vagy az etető összeszedi, ami ott maradt
    if (this.fox) { if (--this.fox.left <= 0) this.foxArrives(); }
    else if (yards.length && this.day > 16 && --this.nextFox <= 0) { this.nextFox = Math.round(((this.season === 3 ? 9 : 14) + this.rnd() * 9) / this.taj.fox); this.fox = { b: yards[Math.floor(this.rnd() * yards.length)].id, left: 3 }; this.emit('fox'); this.toast(L.msg.fox, 'baj'); }
    if (this.visit && --this.visit.left <= 0) { this.visit = null; this.emit('visit'); }
    if (!this.visit && --this.nextVisit <= 0) {
      const who = Object.keys(FOLK).filter(k => { const a = this.ask(k); return a && !this.folk[k]?.on && a.ch <= this.chapter; });
      if (!who.length) this.nextVisit = 3; else this.come(who[Math.floor(this.rnd() * who.length)]);
    }
    const d = this.dayOfSeason; if (this.season === 2 && d === FAIR.from) { this.fair = { left: FAIR.days, rank: null }; this.emit('fair'); this.toast(L.msg.fair, 'jo'); } else if (this.fair && --this.fair.left <= 0) { this.fair = null; this.emit('fair'); }
    this.feast();
  }
  // --- ünnepek --------------------------------------------------------------
  feast() {
    if (this.fest && --this.fest.left <= 0) { this.fest = null; this.emit('fest'); }
    const id = Object.keys(FEST).find(k => FEST[k].season === this.season && FEST[k].from === this.dayOfSeason); if (!id) return; const F = FEST[id]; this.fest = { id, left: F.days, n: 0, done: false };
    if (F.eggs) { const l = this.fest.eggs = []; for (let t = 0; t < 600 && l.length < F.eggs; t++) { const i = 2 + Math.floor(this.rnd() * (N - 4)), j = 7 + Math.floor(this.rnd() * (N - 9)), c = idx(i, j); if (this.isFree(i, j) && !l.includes(c)) l.push(c); } }
    this.emit('fest'); this.toast(L.msg.fest[id], 'jo');
  }
  festDo(n, who = this.who) {              // haladás az ajándékért; aki segített, annak ünnepi ruha is jár
    const q = this.fest, F = FEST[q.id]; q.n = Math.round(q.n + n); if (who) (q.by ||= {})[who] = 1; if (q.done && who) this.person(who).fest[q.id] = 1; if (q.done || q.n < F.need) return; q.done = true; for (const id in q.by) this.person(id).fest[q.id] = 1;
    this.gifts[F.gift] = (this.gifts[F.gift] || 0) + 1; this.stats.gifts++; this.earn(F.reward, 'Jutalom'); this.toast(L.msg.gift(BUILDINGS[F.gift].name), 'jo'); this.emit('gift', F.gift);
  }
  findEgg(c) { const l = this.fest?.eggs, i = l ? l.indexOf(c) : -1; if (i < 0) return false; l.splice(i, 1); this.emit('egg', c); this.festDo(1); return true; }

  // --- más farmok: ezeket csak a közös farmok szervere futtatja ----------------
  toMarket(k, q) { if ((this.stock[k] || 0) < q) return false; this.stock[k] = Math.round((this.stock[k] - q) * 10) / 10; return true; }
  fromMarket(k, q, cost) { if (this.money < cost || Math.floor((this.capacity - this.used) / (BULK[k] || 1) * 10) / 10 < q) return false; if (cost) this.spend(cost, 'Farmok között'); this.addStock(k, q); return true; }
  prize(rank) { const n = WEEKLY[rank - 1]; if (!n) return false; this.earn(n, 'Jutalom'); this.gifts.kupa = (this.gifts.kupa || 0) + 1; for (const p of Object.values(this.team.p)) if (this.team.nap - p.at < 8) p.kupa++; this.stats.gifts++; this.toast(L.msg.weekly(rank, L.ft(n)), 'jo'); this.emit('gift', 'kupa'); return true; }

  foxArrives() { this.foxDone(this.rnd() < (this.dogHappy > 0 ? 0.85 : 0.5)); }      // ha senki sem kergeti el, a puli megpróbálja
  foxDone(saved, mine) {                   // mine: a gazda maga kergette el
    const f = this.fox; if (!f) return; this.fox = null; const b = this.buildings.find(q => q.id === f.b); if (mine) this.hand('roka');
    if (saved) this.toast(mine ? L.msg.foxChased : L.msg.foxDog, 'jo'); else if (b) { this.scare[b.id] = 3; this.nests[b.id] = 0; this.toast(L.msg.foxWon, 'baj'); }
    this.emit('foxGone', { saved, mine });
  }

  // --- szomszédok ---------------------------------------------------------
  friend(id) { return (this.folk[id]?.n || 0) >= FRIEND; }
  get helped() { let n = 0; for (const k in this.folk) n += this.folk[k].n; return n; }
  ask(id) { return FOLK[id].asks[this.folk[id]?.n || 0] || null; }
  come(id) { const a = this.ask(id), q = this.folk[id] ||= { n: 0, on: false, base: 0 }; q.on = true; q.base = a.act ? this.stats.hand[a.act] || 0 : 0; this.visit = { who: id, left: 4 }; this.nextVisit = 4 + Math.floor(this.rnd() * 3); this.toast(L.msg.visit(L.folk[id].name), 'hir'); this.emit('visit'); }
  promised(k) { let n = 0; for (const id in this.folk) { const a = this.folk[id].on && this.ask(id); if (a?.good === k) n += a.n; } return n; }      // az üzemek félreteszik, amit egy szomszéd kért
  askDone(id) { const a = this.ask(id), q = this.folk[id]; return !a || !q?.on ? 0 : Math.min(a.n, a.act ? (this.stats.hand[a.act] || 0) - q.base : this.stock[a.good] || 0); }
  askPay(id) { const a = this.ask(id); return a.good ? Math.round(GOODS[a.good].price * a.n * 1.5 / 500) * 500 + 1500 : 3000 + 2500 * (this.folk[id]?.n || 0); }
  help(id) {
    const a = this.ask(id), q = this.folk[id]; if (!a || !q?.on || this.askDone(id) < a.n) return false;
    const pay = this.askPay(id); if (a.good) this.stock[a.good] = Math.round((this.stock[a.good] - a.n) * 10) / 10;
    q.on = false; q.n++; this.earn(pay, 'Szomszédok'); if (q.n === FOLK[id].asks.length) this.earn(30000, 'Szomszédok');
    this.emit('helped', { id, n: q.n }); return true;
  }

  // --- vásár --------------------------------------------------------------
  showNeeds(k) { return FAIR.show[k] || 5; }
  enterFair(list) {                        // legfeljebb három áruval lehet nevezni; a feldolgozott áru és a jó hírnév számít a legtöbbet
    list = [...new Set(list)].slice(0, 3); if (!this.fair || this.fair.rank || !list.length || list.some(k => (this.stock[k] || 0) < this.showNeeds(k))) return null;
    for (const k of list) this.stock[k] = Math.round((this.stock[k] - this.showNeeds(k)) * 10) / 10;
    const mine = Math.round(list.reduce((s, k) => s + (FAIR.points[k] || 14), 0) + this.reputation * 2 + this.rnd() * 12), table = [{ who: -1, p: mine }, ...[0, 1, 2].map(i => ({ who: i, p: Math.round(44 + Math.min(this.year, 9) * 5 + this.rnd() * 26) }))].sort((a, b) => b.p - a.p || a.who - b.who);
    const rank = table.findIndex(q => q.who < 0) + 1; this.fair.rank = rank; this.fair.table = table; this.stats.fairBest = this.stats.fairBest ? Math.min(this.stats.fairBest, rank) : rank;
    if (rank === 1) this.stats.fairWins++; if (FAIR.prize[rank - 1]) this.earn(FAIR.prize[rank - 1], 'Jutalom'); this.reputation = Math.min(5, this.reputation + [0.5, 0.25, 0.25, 0][rank - 1]); this.emit('fairDone', rank); return rank;
  }

  // --- fejezetek és célok ---------------------------------------------------
  herds() { return new Set(this.buildings.filter(b => !b.left && BUILDINGS[b.type]?.animal).map(b => b.type)).size; }
  get goal() { return this.done.length; }
  get chapter() { for (const g of GOALS) if (!this.done.includes(g.id)) return g.ch; return CHAPTERS + 1; }      // az utolsó után szabad játék
  goalsNow() { const c = this.chapter; return GOALS.filter(g => g.ch === c); }
  checkGoal() {
    const ch = this.chapter, g = this.goalsNow().find(g => !this.done.includes(g.id) && g.check(this)); if (!g) return null;
    this.done.push(g.id); this.earn(g.reward, 'Jutalom'); this.emit('goal', g);
    if (this.chapter !== ch) this.emit('chapter', this.chapter);
    return g;
  }
}

Object.assign(Sim.prototype, teamwork);
