// Kapcsolat egy közös farmmal. A szerver csak a parancsok sorrendjét és a képkockák számát küldi, a tanya itt is ugyanúgy végigszámolódik.
// DOM és Three.js nélkül, így Node alatt is tesztelhető.
import { run, note } from './commands.js';
import { revive, patch, step, digest, RATE } from './sync.js';

const FIRST = 4, WAIT = 12000;      // ennyiszer próbálja újra a belépést, és ennyi ideig vár egy válaszra
const FATAL = new Set(['regi', 'nincs', 'tele', 'masik', 'nev', 'jelszo', 'rossz', 'rovid', 'eszkoz']), turn = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;

export class Net {
  // on: enter(sim, fleet, első-e), people(), did(ki, parancs, paraméterek, napló, eredmény), speed(v, ki), state(él-e), error(kód)
  constructor(url, on, WS = globalThis.WebSocket) { Object.assign(this, { url, on, WS, queue: [], pending: new Map(), people: [], spots: new Map(), log: [], seq: 0, n: 0, acc: 0, tries: 0, speed: 1, live: false, over: false, mute: false }); }
  join(hello) { this.hello = hello; this.connect(); }
  connect() {
    clearTimeout(this.timer); clearTimeout(this.guard); const ws = this.ws = new this.WS(this.url), mine = fn => e => { if (this.ws === ws) fn(e); };
    this.sentHello = false; this.guard = setTimeout(() => { if (this.ws !== ws || this.over) return; this.ws = null; ws.close(); this.why = `ido-${this.sentHello ? 1 : 0}`; this.lost(); }, WAIT); this.guard?.unref?.();      // ha a hálózat elnyeli a kérést, ne várjon örökké
    ws.onopen = mine(() => { this.sentHello = true; ws.send(JSON.stringify({ t: 'be', ...this.hello })); }); ws.onmessage = mine(e => this.take(JSON.parse(e.data))); ws.onclose = mine(e => { this.why = `${e?.code || 0}-${this.sentHello ? 1 : 0}`; this.lost(); });
  }
  lost() {
    clearTimeout(this.guard); if (this.over) return; const was = this.live; this.live = false; this.pending.clear(); this.queue = []; this.asked = 0;
    // belépéskor is újrapróbálja; de ha a kérés már kiment, csak a régi játékossal, nehogy két farm vagy két új játékos legyen belőle
    if (!this.sim && (this.tries >= FIRST || (this.sentHello && !this.hello.jegy))) { this.over = true; return this.on.error('szerver'); } if (was) this.on.state(false);
    this.timer = setTimeout(() => this.connect(), Math.min(15000, 1000 * 2 ** this.tries++) * (0.7 + Math.random() * 0.6)); this.timer?.unref?.();
  }
  close() { this.over = true; this.live = false; clearTimeout(this.timer); clearTimeout(this.guard); this.ws?.close(); }
  send(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }

  take(m) {
    if (Array.isArray(m)) { this.queue.push(m); if (this.queue.length > 1200) { this.queue = []; this.stale = true; } }
    else if (m.t === 'snap') this.snap(m);
    else if (m.t === 'hol') this.spots = new Map(m.l.map(([id, ...p]) => [id, p]));
    else if (m.t === 'jelszo') { if (m.ok) this.safe = true; this.on.secret?.(m.ok); }
    else if (m.t === 'vissza') { this.force = true; this.log.push([m.ki, m.nap, 'vissza']); this.on.other?.(m); }      // a rákövetkező pillanatkép egy korábbi állapot: az egész jelenet újraépül
    else if (m.t === 'mentesek' || m.t === 'ert' || m.t === 'falu' || m.t === 'jel' || m.t === 'hiv' || m.t === 'posta' || m.t === 'eszkoz') this.on.other?.(m);
    else if (m.t === 'tagok') { this.people = m.l; this.on.people(); }
    else if (m.t === 'hiba') { if (FATAL.has(m.m) || !this.sim) { clearTimeout(this.guard); this.over = true; this.live = false; this.on.error(m.m); } }
  }
  snap(m) {
    clearTimeout(this.guard); this.real(); const first = !this.sim, back = !!m.kod; this.asked = 0; this.stale = false; this.n = m.n; this.speed = m.v; this.queue = this.queue.filter(f => f[0] > m.n); this.acc = 0;
    if (back) { Object.assign(this, { code: m.kod, ticket: m.jegy, me: m.te, host: m.gazda, safe: m.vedett, ert: m.ert, nev: m.nev, posta: m.posta || 0, sent: null, log: m.naplo, live: true, tries: 0 }); this.hello = { r: this.hello.r, nev: m.nev || this.hello.nev, kod: m.kod, jegy: m.jegy }; }
    if (first || this.force || !patch(this.sim, m.d)) { const q = revive(m.d); q.sim.shared = true; Object.assign(this, q); this.force = false; this.on.enter(q.sim, q.fleet, first); }
    this.on.speed(m.v); if (back) this.on.state(true);
  }
  resync() { const t = Date.now(); if (this.asked && t - this.asked < 3000) return; this.asked = t; this.send({ t: 'snap' }); }
  // nem parancs jellegű kérések; a szerver negyed másodpercenként egyet fogad, ezért ennél ritkábban mennek ki
  extra(m) { const t = Date.now(), at = Math.max(t, (this.extraAt || 0) + 300); this.extraAt = at; setTimeout(() => this.send(m), at - t); }
  away(v) { this.send({ t: 'el', v }); if (!v && this.queue.length > 100) this.stale = true; }

  cmd(name, args, fn) { const id = ++this.seq; if (fn) this.pending.set(id, fn); this.send({ t: 'p', id, p: name, a: args }); }

  // merre jár a saját figura; csak elmozduláskor, másodpercenként legfeljebb hatszor; how: 0 gyalog, 1 lóháton, 2 a házban
  here(x, z, h, how = 0) { const t = Date.now(), p = [x, z, Math.atan2(Math.sin(h), Math.cos(h)), how].map(v => Math.round(v * 100) / 100); if (!this.live || t - (this.sentAt || 0) < 160 || (this.sent && p.every((v, i) => v === this.sent[i]))) return; this.sent = p; this.sentAt = t; this.send({ t: 'hol', p }); }
  // kormány és gáz: változáskor, ritkítva; az elengedés sosem veszhet el, mert a különbség megmarad
  steer(turn, gas) { const t = Date.now(), v = [turn, gas].map(q => Math.round(Math.max(-1, Math.min(1, q)) * 10) / 10); if (t - (this.steerAt || 0) < 70 || (this.wheel && v[0] === this.wheel[0] && v[1] === this.wheel[1])) return; this.wheel = v; this.steerAt = t; this.cmd('kormany', v); }

  // a beérkezett képkockák lejátszása egyenletes ütemben, kis tartalékkal; a gépek helye két képkocka között átmenet
  advance(dt) {
    if (!this.sim) return; this.real(); if (this.stale) { this.queue = []; this.resync(); return; }
    const spare = this.queue.length; this.acc += dt * RATE * (1 + Math.max(-0.15, Math.min(0.5, (spare - 3) * 0.05))); if (spare > 30) this.acc = Math.max(this.acc, spare - 3);
    while (this.acc >= 1 && this.queue.length) { this.acc--; if (!this.play(this.queue.shift())) return; } this.acc = Math.min(this.acc, 1); this.blend(this.acc);
  }
  play([n, cmds, sum]) {
    if (n !== this.n + 1) { if (n > this.n) this.stale = true; return false; } this.n = n; const s = this.sim;
    for (const [who, id, name, a, host] of cmds || []) {
      const mine = who === this.me;
      if (name === 'seb') { if ([0, 1, 2, 4].includes(a[0])) { this.speed = a[0]; this.on.speed(a[0], who); } continue; }
      this.mute = !mine; let r = null; try { r = run(s, name, a, !!host, who); } catch (e) { console.error(name, e); } this.mute = false;
      const q = note(s, name, a, r); if (q) { this.log.push([this.nameOf(who), s.day, ...q]); if (this.log.length > 40) this.log.shift(); } if (r) this.on.did(who, name, a, q, r);
      if (mine) { const fn = this.pending.get(id); this.pending.delete(id); fn?.(r); }
    }
    this.was = new Map(s.machines.map(m => [m, [m.x, m.z, m.h]])); step(s, this.fleet, this.speed, n); if (sum !== undefined && digest(s) !== sum) this.resync(); return true;
  }
  get mine() { return this.people.find(p => p.id === this.me); }
  nameOf(id) { return this.people.find(p => p.id === id)?.name || ''; }
  blend(t) { if (!this.was) return; this.now = new Map(); for (const [m, [x, z, h]] of this.was) { this.now.set(m, [m.x, m.z, m.h]); m.x = x + (m.x - x) * t; m.z = z + (m.z - z) * t; m.h = turn(h, m.h, t); } }
  real() { if (!this.now) return; for (const [m, [x, z, h]] of this.now) { m.x = x; m.z = z; m.h = h; } this.now = null; }
}
