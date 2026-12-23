// A gazdaság szimulációja. Nem ismeri a megjelenítést: eseményeket küld, amelyekre a nézet feliratkozik.
import { N, idx, inMap, baseGrid, clamp, hash, tileX, PARK_I, PARK_J } from './map.js';
import { L, LANGS } from './i18n.js';
import {
  DAY_SEC, SEASON_DAYS, CROPS, GOODS, BULK, BUILDINGS, MACHINES, COST, FIELD_MIN, FIELD_MAX,
  BASE_STORAGE, LOAN, START_MONEY, WEATHER, WEATHER_ODDS, EVAP, GOALS, FIXED,
} from './data.js';

export const T_RAW = 0, T_SOWN = 1, T_CUT = 2;   // csempeállapotok egy táblán belül

export class Sim {
  constructor(save) {
    this.handlers = {};
    this.grid = baseGrid();
    if (save) this.load(save); else this.fresh();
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
  fresh() {
    this.seed = (Math.random() * 2 ** 31) | 0;
    Object.assign(this, {
      time: 0, day: 0, money: START_MONEY, loan: 50000, negDays: 0, rescued: false, over: false,
      stock: { kukorica: 30 }, fields: [], buildings: [], machines: [], orders: [], nextId: 1, reputation: 3,
      goal: 0, ledger: {}, lastLedger: null, nextOrder: 2,
      stats: { sown: 0, harvests: 0, sales: 0, fieldsMade: 0, orders: 0, pets: 0, kinds: [] },
    });
    this.prices = {};
    for (const k in GOODS) this.prices[k] = { f: 0.92 + this.rnd() * 0.2, hist: [] };
    for (let d = 0; d < 20; d++) this.movePrices();
    this.weather = 'napos';
    this.forecast = ['felhos', 'eso', 'napos', 'napos'];
    this.putFixed('haz', 11, 11); this.putFixed('gepszin', 16, 12); this.putFixed('gemes', 11, 14); this.putFixed('malom', 3, 2);
    this.putBuilding('silo', 22, 12, true);
    this.putBuilding('tyuk', 7, 12, true);
    this.putBuilding('viragos', 14, 11, true);
    this.putBuilding('bala', 21, 13, true);
    const a = this.putField(14, 18, 6, 4, true), b = this.putField(7, 18, 5, 5, true);
    this.scatterTrees();
    Object.assign(a, { crop: 'buza', stage: 'no', growth: 0.8, moist: 62 }); a.tiles.fill(T_SOWN);
    b.moist = 55;
    this.addMachine('traktor'); this.addMachine('kombajn');
  }
  scatterTrees() {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const kind = this.grid[idx(i, j)], r = hash(i * 3.1 + 1, j * 2.7 + 5);
      const edge = Math.min(i, j, N - 1 - i, N - 1 - j);
      let p = 0;
      if (kind === 'domb') p = 0.34;
      else if (kind === null) p = edge < 1 ? 0.24 : edge < 2 ? 0.1 : (i < 13 && j < 10) || (i > 21 && j < 10) ? 0.09 : (j < 10 ? 0.03 : 0.012);
      if (r < p) this.putBuilding('fa', i, j, true);
    }
  }
  save() {
    const keep = ['seed', 'time', 'day', 'money', 'loan', 'negDays', 'rescued', 'over', 'stock', 'orders', 'nextId', 'reputation', 'goal', 'ledger', 'lastLedger', 'nextOrder', 'stats', 'weather', 'forecast', 'prices'];
    const o = { v: 1 };
    for (const k of keep) o[k] = this[k];
    o.fields = this.fields.map(({ busy, full, ...f }) => ({ ...f, tiles: Array.from(f.tiles).join('') }));
    o.buildings = this.buildings.map(b => [b.id, b.type, b.i, b.j, b.fixed ? 1 : 0, b.happy | 0]);
    o.machines = this.machines.map(m => m.type);
    return JSON.parse(JSON.stringify(o));
  }
  load(o) {
    const { fields, buildings, machines, ...rest } = o;
    Object.assign(this, rest);
    this.fields = []; this.buildings = []; this.machines = [];
    for (const [id, type, i, j, fixed, happy] of buildings) {
      const b = fixed ? this.putFixed(type, i, j) : this.putBuilding(type, i, j, true);
      b.id = id; b.happy = happy;
    }
    for (const f of fields) {
      const g = { ...f, tiles: Uint8Array.from(f.tiles, Number) };
      this.fields.push(g); this.markField(g);
    }
    for (const t of machines) this.addMachine(t);
    for (const q of this.orders) if (typeof q.who === 'string') q.who = Math.max(0, LANGS.hu.customers.indexOf(q.who));   // régi mentés: még névvel
    this.nextId = o.nextId;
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
    this.time += d;
    while (this.time >= 1) { this.time -= 1; this.newDay(); }
  }

  growField(f, d) {
    const w = WEATHER[this.weather], c = CROPS[f.crop];
    const need = c && f.stage !== 'ures' ? c.water : 0.6;
    f.moist = clamp(f.moist + (w.rain - EVAP[this.season] * w.evap * need) * d, 0, 100);
    if (f.irrig && f.pumpOn && f.moist < 72) f.moist = Math.min(74, f.moist + 24 * d);
    if (f.stage !== 'no') return;
    f.growth = Math.min(1, f.growth + d / c.days * c.grow[this.season] * this.moistFactor(f));
    if (f.growth >= 1) {
      f.stage = 'erett'; f.ripeDays = 0;
      this.emit('ripe', f); this.emit('field', f);
      this.toast(L.msg.ripe(c.name, f.w, f.d), 'jo', f);
      if (f.auto) this.queue(f, 'harvest');
    }
  }
  moistFactor(f) { return f.moist < 12 ? 0.2 : f.moist < 32 ? 0.65 : f.moist > 94 ? 0.85 : 1; }

  rollWeather(dayIndex) {
    const odds = WEATHER_ODDS[Math.floor(dayIndex / SEASON_DAYS) % 4];
    let r = this.rnd() * Object.values(odds).reduce((a, b) => a + b);
    for (const k in odds) if ((r -= odds[k]) <= 0) return k;
    return 'napos';
  }

  newDay() {
    const oldSeason = this.season;
    this.day++;
    this.weather = this.forecast.shift();
    this.forecast.push(this.rollWeather(this.day + 4));
    if (this.season !== oldSeason) {
      this.lastLedger = this.ledger; this.ledger = {};
      this.emit('season', this.season);
      this.toast(L.msg.season[this.season], 'hir');
    }
    this.emit('weather', this.weather);

    // növények egészsége
    for (const f of this.fields) {
      const c = CROPS[f.crop];
      if (f.stage === 'no' || f.stage === 'erett') {
        let dh = 1;
        if (f.moist < 12) dh -= 6;
        if (this.weather === 'vihar' && f.growth > 0.35) dh -= 8 + this.rnd() * 6;
        if (this.season === 3 && !c.hardy) dh -= 24;
        if (f.stage === 'erett' && ++f.ripeDays > 8) dh -= 6;
        f.health = clamp(f.health + dh, 0, 100);
        if (f.health <= 0) {
          this.toast(L.msg.died(c.name), 'baj', f);
          this.clearCrop(f);
        }
      }
      if (f.irrig && f.pumpOn && this.season !== 3) this.spend(f.w * f.d * COST.irrigDay * (this.has('szelkut') ? 0.5 : 1), 'Öntözés');
      this.emit('field', f);
    }

    // állatok, méhek
    for (const b of this.buildings) {
      const B = BUILDINGS[b.type];
      if (!B || b.fixed) continue;
      if (B.upkeep) this.spend(B.upkeep, 'Fenntartás');
      if (!B.out) continue;
      let k = 1 + 0.15 * (b.happy > 0 ? 1 : 0);
      if (b.happy > 0) b.happy--;
      if (B.feed) this.feed(B.feed);
      if (B.bee) { if (this.season > 1) continue; }
      else if (this.weather === 'hoseg') k *= 0.85;
      for (const g in B.out) {
        const got = this.addStock(g, g === 'tojas' ? Math.round(B.out[g] * k) : Math.round(B.out[g] * k * 10) / 10);
        if (got > 0) this.emit('product', { b, good: g, qty: got });
      }
    }
    for (const m of this.machines) this.spend(MACHINES[m.type].upkeep, 'Gépek');
    if (this.loan) this.spend(this.loan * LOAN.daily, 'Kamat');

    this.movePrices();
    this.moveOrders();

    // fizetésképtelenség
    if (this.money < 0) {
      this.negDays++;
      if (this.negDays === 1) this.toast(L.msg.red, 'baj');
      if (this.negDays >= 10) { this.over = true; this.emit('broke'); }
    } else this.negDays = 0;

    this.emit('day', this.day);
  }

  // --- pénz és raktár -----------------------------------------------------
  toast(text, kind = 'hir', at) { this.emit('toast', { text, kind, at }); }
  spend(n, cat) { n = Math.round(n); this.money -= n; this.ledger[cat] = (this.ledger[cat] || 0) - n; this.emit('money'); }
  earn(n, cat) { n = Math.round(n); this.money += n; this.ledger[cat] = (this.ledger[cat] || 0) + n; this.emit('money'); }
  afford(n) {
    if (this.money >= n) return true;
    this.toast(L.msg.noMoney, 'baj'); return false;
  }
  get capacity() { return BASE_STORAGE + this.buildings.reduce((s, b) => s + (BUILDINGS[b.type]?.storage || 0), 0); }
  get used() { let s = 0; for (const k in this.stock) s += this.stock[k] * (BULK[k] || 1); return s; }
  addStock(k, q) {
    const room = Math.max(0, this.capacity - this.used) / (BULK[k] || 1);
    const got = Math.min(q, Math.floor(room * 10) / 10);
    if (got > 0) this.stock[k] = Math.round(((this.stock[k] || 0) + got) * 10) / 10;
    return got;
  }
  feed(q) {
    for (const k of ['kukorica', 'buza', 'krumpli']) {
      const take = Math.min(q, this.stock[k] || 0);
      if (take > 0) { this.stock[k] = Math.round((this.stock[k] - take) * 10) / 10; q -= take; }
      if (q <= 0) return;
    }
    this.spend(q * GOODS.kukorica.price * COST.feedPrice, 'Takarmány');
  }
  has(type) { return this.buildings.some(b => b.type === type); }

  // --- piac ---------------------------------------------------------------
  movePrices() {
    for (const k in GOODS) {
      const p = this.prices[k], c = CROPS[k];
      const goal = c ? [1.08, 0.95, 0.94, 1.14][this.season ?? 0] + (k === 'tok' && this.season === 2 ? 0.3 : 0) : 1;
      p.f = clamp(p.f + (goal - p.f) * 0.09 + this.gauss() * 0.075, 0.5, 1.75);
      p.hist.push(Math.round(GOODS[k].price * p.f));
      if (p.hist.length > 24) p.hist.shift();
    }
  }
  price(k) { return Math.round(GOODS[k].price * this.prices[k].f); }
  // nagy tételnél az ár eladás közben is csúszik lefelé
  quote(k, q) {
    const depth = 320 / (BULK[k] || 1) * 0.75, drop = Math.min(0.45, q / depth * 0.5);
    return { total: Math.round(this.price(k) * q * (1 - drop / 2)), drop };
  }
  sell(k, q) {
    q = Math.min(q, this.stock[k] || 0);
    if (q <= 0) return 0;
    const { total, drop } = this.quote(k, q);
    this.stock[k] = Math.round((this.stock[k] - q) * 10) / 10;
    this.prices[k].f = Math.max(0.5, this.prices[k].f * (1 - drop));
    this.prices[k].hist[this.prices[k].hist.length - 1] = this.price(k);
    this.stats.sales += total;
    this.earn(total, 'Eladás');
    this.emit('sale', { good: k, qty: q, total });
    return total;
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
      for (const b of this.buildings) for (const g in BUILDINGS[b.type]?.out || {}) pool.push(g, g);
      const good = pool[Math.floor(this.rnd() * pool.length)];
      const base = CROPS[good] ? 25 + this.rnd() * 65 : { tojas: 60, tej: 80, gyapju: 14, mez: 7 }[good] * (0.7 + this.rnd());
      const qty = Math.max(5, Math.round(base / 5) * 5);
      const pay = Math.round(GOODS[good].price * qty * (1.22 + this.rnd() * 0.25 + this.reputation * 0.03) / 100) * 100;
      const o = { id: this.nextId++, who: Math.floor(this.rnd() * L.customers.length), good, qty, pay, left: CROPS[good] ? 14 + Math.floor(this.rnd() * 10) : 9 + Math.floor(this.rnd() * 6) };
      this.orders.push(o);
      this.toast(L.msg.orderNew(L.customers[o.who], qty, good), 'hir');
      this.emit('orders');
    }
  }
  fulfil(id) {
    const o = this.orders.find(x => x.id === id);
    if (!o || (this.stock[o.good] || 0) < o.qty) return false;
    this.stock[o.good] = Math.round((this.stock[o.good] - o.qty) * 10) / 10;
    this.orders.splice(this.orders.indexOf(o), 1);
    this.stats.orders++; this.stats.sales += o.pay;
    this.reputation = Math.min(5, this.reputation + 0.25);
    this.earn(o.pay, 'Megrendelés');
    this.emit('sale', { good: o.good, qty: o.qty, total: o.pay, order: true });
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
  cell(i, j) { return inMap(i, j) ? this.grid[idx(i, j)] : 'szel'; }
  isFree(i, j) { return this.cell(i, j) === null; }
  checkField(i, j, w, d) {
    if (w < FIELD_MIN || d < FIELD_MIN) return { ok: false, why: L.msg.fieldMin(FIELD_MIN) };
    for (let b = 0; b < d; b++) for (let a = 0; a < w; a++) if (!this.isFree(i + a, j + b)) return { ok: false, why: L.msg.blocked };
    const cost = w * d * COST.fieldTile;
    return { ok: true, cost };
  }
  buildField(i, j, w, d) {
    const c = this.checkField(i, j, w, d);
    if (!c.ok) { this.toast(c.why, 'baj'); return null; }
    if (!this.afford(c.cost)) return null;
    this.spend(c.cost, 'Beruházás'); this.stats.fieldsMade++;
    return this.putField(i, j, w, d);
  }
  putField(i, j, w, d) {
    const f = { id: this.nextId++, i, j, w, d, crop: null, stage: 'ures', growth: 0, moist: 50, health: 100, irrig: false, pumpOn: true, auto: false, job: null, ripeDays: 0, tiles: new Uint8Array(w * d) };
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

  canSow(f, k) { return CROPS[k].sow.includes(this.season); }
  sowCost(f, k) { return f.w * f.d * (CROPS[k].seed + COST.fuelTile); }
  orderSow(f, k) {
    if (f.job || !['ures', 'tarlo'].includes(f.stage)) return false;
    if (!this.canSow(f, k)) { this.toast(L.msg.cantSow(CROPS[k].name), 'baj'); return false; }
    if (!this.afford(this.sowCost(f, k))) return false;
    this.spend(this.sowCost(f, k), 'Vetés');
    Object.assign(f, { crop: k, growth: 0, health: 100, stage: 'vetes' });
    f.tiles.fill(T_RAW);
    this.queue(f, 'sow');
    this.emit('field', f);
    return true;
  }
  orderHarvest(f) { if (f.stage === 'erett' && !f.job) { this.queue(f, 'harvest'); return true; } return false; }
  queue(f, kind) {
    if (f.job) return;
    f.job = kind;
    if (kind === 'harvest') { f.stage = 'aratas'; f.reaped = 0; }
    this.emit('field', f);
  }
  jobTiles(f) { return f.job === 'sow' ? T_RAW : T_SOWN; }      // amit a gépnek még el kell végeznie

  // a gép átment egy csempén; false = várnia kell (tele a magtár)
  workTile(f, t) {
    if (f.job === 'sow') {
      f.tiles[t] = T_SOWN;
    } else {
      if (f.tiles[t] !== T_SOWN) return true;
      const c = CROPS[f.crop], q = Math.round(c.yield * (0.35 + 0.65 * f.health / 100) * this.beeBonus(f) * 10) / 10;
      if (this.capacity - this.used < q) {
        if (!f.full) { f.full = true; this.toast(L.msg.full, 'baj', f); }
        return false;
      }
      f.full = false;
      this.addStock(f.crop, q); f.reaped += q;
      f.tiles[t] = T_CUT;
    }
    this.emit('tile', { f, t });
    return true;
  }
  jobDone(f) {
    const c = CROPS[f.crop];
    if (f.job === 'sow') {
      f.stage = 'no'; f.growth = 0; this.stats.sown++;
    } else {
      this.stats.harvests++;
      if (!this.stats.kinds.includes(f.crop)) this.stats.kinds.push(f.crop);
      this.emit('reaped', { f, crop: f.crop, qty: Math.round(f.reaped) });
      this.toast(L.msg.harvested(Math.round(f.reaped), f.crop), 'jo', f);
      if (c.regrow) { f.stage = 'no'; f.growth = c.regrow; f.health = Math.max(70, f.health); f.tiles.fill(T_SOWN); }
      else { f.stage = 'tarlo'; f.lastCrop = f.crop; }
    }
    f.job = null; f.busy = false;
    this.emit('field', f);
  }
  beeBonus(f) {
    if (!CROPS[f.crop].bee) return 1;
    const cx = f.i + f.w / 2, cz = f.j + f.d / 2;
    return this.buildings.some(b => b.type === 'mehes' && Math.hypot(b.i + 1 - cx, b.j + 0.5 - cz) <= BUILDINGS.mehes.range + Math.max(f.w, f.d) / 2) ? 1.2 : 1;
  }
  expected(f) { const c = CROPS[f.crop]; return Math.round(f.w * f.d * c.yield * (0.35 + 0.65 * f.health / 100) * this.beeBonus(f)); }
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
    if (!this.checkBuilding(type, i, j)) { this.toast(L.msg.noFit, 'baj'); return null; }
    if (!this.afford(BUILDINGS[type].cost)) return null;
    this.spend(BUILDINGS[type].cost, 'Beruházás');
    return this.putBuilding(type, i, j);
  }
  putBuilding(type, i, j, quiet) {
    const B = BUILDINGS[type], b = { id: this.nextId++, type, i, j, w: B.w, d: B.d, happy: 0 };
    return this.place(b, quiet);
  }
  putFixed(type, i, j) { const B = FIXED[type]; return this.place({ id: this.nextId++, type, i, j, w: B.w, d: B.d, fixed: true, happy: 0 }, true); }
  place(b, quiet) {
    for (let y = 0; y < b.d; y++) for (let x = 0; x < b.w; x++) this.grid[idx(b.i + x, b.j + y)] = b;
    this.buildings.push(b); this.emit('buildingNew', { b, quiet });
    return b;
  }
  removeBuilding(b) {
    if (b.fixed) return false;
    const B = BUILDINGS[b.type];
    if (b.type === 'fa') { if (!this.afford(COST.clearTree)) return false; this.spend(COST.clearTree, 'Beruházás'); }
    else this.earn(B.cost * 0.5, 'Visszabontás');
    const base = baseGrid();
    for (let y = 0; y < b.d; y++) for (let x = 0; x < b.w; x++) { const k = idx(b.i + x, b.j + y); this.grid[k] = base[k]; }
    this.buildings.splice(this.buildings.indexOf(b), 1);
    this.emit('buildingGone', b);
    return true;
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
    const m = { id: this.nextId++, type, slot, home: [x, z], x, z, h: Math.PI / 2, state: 'all', v: 0, work: false };
    this.machines.push(m); this.emit('machineNew', m);
    return m;
  }
  pet(b) { if (b) b.happy = 2; this.stats.pets++; }

  // --- célok --------------------------------------------------------------
  checkGoal() {
    const g = GOALS[this.goal];
    if (!g || !g.check(this)) return null;
    this.goal++; this.earn(g.reward, 'Jutalom'); this.emit('goal', g);
    return g;
  }
}
