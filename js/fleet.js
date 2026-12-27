// Gépek mozgása: útkeresés a csempéken, majd lekerekített pálya, amelyen a gép elakadás nélkül végigmegy.
import { N, CELLS, idx, inMap, tileOf, toTile, tileX, clamp } from './map.js';
import { MACHINES, DAY_SEC } from './data.js';

// a szögfüggvények utolsó számjegye böngészőnként eltérhet; kerekítve a közös farm minden gépen ugyanúgy halad
const q6 = v => Math.round(v * 1e6) / 1e6, far = (x, z) => q6(Math.hypot(x, z));

const outer = (i, j) => i < 0 || j < 0 || i >= N;      // a tanya oldalsó és északi földjei

function findPath(sim, from, to) {
  const s = [toTile(from[0]), toTile(from[1])], e = [toTile(to[0]), toTile(to[1])];
  const start = idx(...s), goal = idx(...e);
  const cost = (i, j) => {
    const c = sim.cell(i, j);
    if (c === 'ut') return 1;
    if (c === null || c === 'utalap') return 4;
    if (c && c.tiles) return 5;
    return idx(i, j) === goal || idx(i, j) === start ? 4 : 1e6;
  };
  const g = new Float64Array(CELLS).fill(Infinity), came = new Int32Array(CELLS).fill(-1), done = new Uint8Array(CELLS);
  g[start] = 0;
  const open = [start];
  while (open.length) {
    let bi = 0, bf = Infinity;
    for (let k = 0; k < open.length; k++) {
      const n = open[k], [i, j] = tileOf(n), f = g[n] + Math.abs(i - e[0]) + Math.abs(j - e[1]);
      if (f < bf) { bf = f; bi = k; }
    }
    const n = open.splice(bi, 1)[0];
    if (n === goal) break;
    if (done[n]) continue;
    done[n] = 1;
    const [i, j] = tileOf(n), p = came[n], [pi, pj] = p >= 0 ? tileOf(p) : [];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = i + dx, b = j + dy;
      if (!inMap(a, b) || (outer(a, b) && sim.cell(a, b) === 'idegen')) continue;
      const m = idx(a, b);
      const turn = p >= 0 && (i - pi !== dx || j - pj !== dy) ? 0.6 : 0;
      const ng = g[n] + cost(a, b) + turn;
      if (ng < g[m]) { g[m] = ng; came[m] = n; open.push(m); }
    }
  }
  const out = [];
  for (let n = goal; n >= 0; n = came[n]) out.push(tileOf(n).map(tileX));
  out.reverse();
  if (out.length) { out[0] = [from[0], from[1]]; out[out.length - 1] = [to[0], to[1]]; }
  return out.length > 1 ? out : [from, to];
}

// sarkok lekerekítése, majd egyenletes mintavétel
function roundPath(pts, r = 0.48) {
  const out = [pts[0]];
  for (let k = 1; k < pts.length - 1; k++) {
    const [ax, az] = pts[k - 1], [bx, bz] = pts[k], [cx, cz] = pts[k + 1];
    const l1 = Math.hypot(bx - ax, bz - az), l2 = Math.hypot(cx - bx, cz - bz);
    if (l1 < 1e-4 || l2 < 1e-4) continue;
    const u = [(bx - ax) / l1, (bz - az) / l1], v = [(cx - bx) / l2, (cz - bz) / l2];
    if (u[0] * v[0] + u[1] * v[1] > 0.995) continue;
    const q = Math.min(r, l1 / 2, l2 / 2);
    for (let s = 0; s <= 6; s++) {
      const t = s / 6, i = 1 - t;
      out.push([
        i * i * (bx - u[0] * q) + 2 * i * t * bx + t * t * (bx + v[0] * q),
        i * i * (bz - u[1] * q) + 2 * i * t * bz + t * t * (bz + v[1] * q),
      ]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

export class Track {
  constructor(pts, marks = []) {
    pts = pts.map(q => [q6(q[0]), q6(q[1])]);
    this.p = [pts[0]]; this.s = [0];
    for (const q of pts.slice(1)) {
      const a = this.p[this.p.length - 1], d = far(q[0] - a[0], q[1] - a[1]);
      if (d < 1e-3) continue;
      this.p.push(q); this.s.push(this.s[this.s.length - 1] + d);
    }
    this.len = this.s[this.s.length - 1]; this.k = 0; this.marks = marks;
  }
  at(s) {
    s = Math.max(0, Math.min(this.len, s));
    let lo = 0, hi = this.s.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (this.s[m] <= s) lo = m; else hi = m; }
    const a = this.p[lo], b = this.p[hi] || a, t = this.s[hi] > this.s[lo] ? (s - this.s[lo]) / (this.s[hi] - this.s[lo]) : 0;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }
}

// kígyózó munkapálya a táblán, félkör fordulókkal
function workTrack(f, from, todo) {
  const along = f.w >= f.d, L = along ? f.w : f.d, R = along ? f.d : f.w;
  const pos = (a, r) => along ? [tileX(f.i + a), tileX(f.j + r)] : [tileX(f.i + r), tileX(f.j + a)];
  const tile = (a, r) => along ? r * f.w + a : a * f.w + r;
  const corners = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([ea, er]) => {
    const p = pos(ea ? L - 1 : 0, er ? R - 1 : 0);
    return { ea, er, d: far(p[0] - from[0], p[1] - from[1]) };
  }).sort((a, b) => a.d - b.d)[0];
  const rows = [...Array(R).keys()]; if (corners.er) rows.reverse();
  let fwd = !corners.ea;
  const pts = [], marks = [];
  let len = 0;
  const push = p => { const a = pts[pts.length - 1]; if (a) len = q6(len + Math.hypot(p[0] - a[0], p[1] - a[1])); pts.push(p); };
  const rowDir = corners.er ? -1 : 1;
  const active = rows.filter(r => { for (let a = 0; a < L; a++) if (todo(tile(a, r))) return true; return false; });
  active.forEach((r, n) => {
    const seq = [...Array(L).keys()]; if (!fwd) seq.reverse();
    const e0 = fwd ? -0.45 : L - 0.55, e1 = fwd ? L - 0.55 : -0.45;
    push(pos(e0, r));
    for (const a of seq) { push(pos(a, r)); marks.push({ s: len, t: tile(a, r) }); }
    push(pos(e1, r));
    if (n < active.length - 1) {
      const gap = Math.abs(active[n + 1] - r) / 2;
      for (let s = 1; s < 8; s++) {
        const q = Math.PI * s / 8;
        push(pos(e1 + (fwd ? 1 : -1) * Math.sin(q) * Math.min(gap, 0.6), r + rowDir * gap * (1 - Math.cos(q))));
      }
    }
    fwd = !fwd;
  });
  return pts.length > 1 ? new Track(pts, marks) : null;
}

export class Fleet {
  constructor(sim) { this.sim = sim; Object.defineProperty(sim, 'fleet', { value: this, configurable: true, writable: true }); }
  update(dt) {
    for (const m of this.sim.machines) this.step(m, dt);
  }
  step(m, dt) {
    const sim = this.sim, M = MACHINES[m.type];
    if (m.broken || m.fix) { if (m.by) this.leave(m.by); m.v = 0; m.work = false; return; }
    if (m.refill) { if ((m.refill -= dt / DAY_SEC) > 0) { m.v = 0; m.work = false; return; } m.refill = 0; m.tank = sim.tankOf(m); }      // kihozzák neki az üzemanyagot
    if (m.state === 'kezi') return this.drive(m, dt);
    if (m.state === 'all' || m.state === 'haza') {
      const f = sim.fields.filter(f => f.job === M.does && !f.busy && !f.hold && !sim.machines.some(q => q.by && q.on === f && q.type === m.type)).sort((a, b) => this.dist(m, a) - this.dist(m, b))[0];
      if (f) {
        const w = workTrack(f, [m.x, m.z], t => sim.todo(f, t));
        if (!w) { sim.jobDone(f); return; }
        f.busy = true; m.field = f; m.next = w;
        this.go(m, 'uton', new Track(roundPath([...findPath(sim, [m.x, m.z], w.p[0]), w.p[1]])));
      }
    }
    if (m.state === 'all') { m.v = 0; m.work = false; m.tank = sim.tankOf(m); return; }
    if (m.field && !sim.fields.includes(m.field)) { m.field = null; this.home(m); return; }

    m.pace = (m.pace ?? 1) + (sim.pace(m) - (m.pace ?? 1)) * Math.min(1, dt * 5);      // az út szélén lelassít
    let step = sim.speedOf(m) * m.pace * dt;
    m.waiting = false;
    if (m.state === 'munka') {
      const mk = m.track.marks;
      while (m.mark < mk.length && mk[m.mark].s <= m.s + step) {
        if (!sim.workTile(m.field, mk[m.mark].t, false, m)) { step = Math.max(0, mk[m.mark].s - m.s - 0.01); m.waiting = true; break; }
        m.mark++;
      }
    }
    m.s += step; m.v = dt > 0 ? step / dt : 0; if (step > 0) sim.drove(m, step);
    const p = m.track.at(m.s), a = m.track.at(m.s - 0.22), b = m.track.at(m.s + 0.22);
    m.x = p[0]; m.z = p[1];
    const want = Math.atan2(b[0] - a[0], b[1] - a[1]);
    let dh = want - m.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    m.h = q6(m.h + dh * Math.min(1, dt * 7));
    m.steer = dh;
    m.work = m.state === 'munka' && !m.waiting;

    if (m.s >= m.track.len - 1e-3) {
      if (m.state === 'uton') this.go(m, 'munka', m.next);
      else if (m.state === 'munka') { const f = m.field; m.field = null; sim.jobDone(f); this.home(m); }
      else { m.state = 'all'; m.work = false; }
    }
  }
  // --- kézi vezetés: a gazda ül a gépen ---------------------------------------
  // by: ki vezeti; a közös farmon többen is ülhetnek gépen, mindenki legfeljebb egyen
  get driver() { return this.sim.machines.find(m => m.by === 1) || null; }
  set input(v) { const m = this.driver; if (m) m.input = v; }
  take(m, by = 1) { if (m.broken || m.fix || m.by || this.sim.machines.some(q => q.by === by)) return false; m.on = m.field || null; if (m.field) { m.field.busy = false; m.field = null; } m.state = 'kezi'; m.track = null; m.v = 0; m.work = m.waiting = false; m.by = by; m.input = [0, 0]; return true; }
  leave(by = 1) { const m = this.sim.machines.find(q => q.by === by); if (!m) return false; m.by = null; m.on = null; m.input = null; m.work = m.waiting = false; if (m.state === 'kezi') this.home(m); return true; }
  firm(x, z, m = 0) { return [[-m, 0], [m, 0], [0, -m], [0, m]].every(([a, b]) => { const i = toTile(x + a), j = toTile(z + b); return inMap(i, j) && !(outer(i, j) && this.sim.cell(i, j) === 'idegen'); }); }      // van-e alatta föld
  open(x, z) { if (!this.firm(x, z, 0.35)) return false; const c = this.sim.cell(toTile(x), toTile(z)); return c === null || c === 'ut' || c === 'utalap' || !!c.tiles; }
  drive(m, dt) {
    const sim = this.sim, M = MACHINES[m.type], [turn, gas] = m.input || [0, 0]; m.pace = (m.pace ?? 1) + (sim.pace(m) - (m.pace ?? 1)) * Math.min(1, dt * 5);
    const want = gas * (gas < 0 ? 0.6 : 1) * sim.speedOf(m) * m.pace; m.v += (want - m.v) * Math.min(1, dt * 4); if (Math.abs(m.v) < 0.01) m.v = 0;
    m.h = q6(m.h - turn * dt * 1.7 * clamp(Math.abs(m.v) / 0.45, 0, 1) * Math.sign(m.v)); m.steer = -turn * 0.4;
    const s = Math.sin(m.h), c = Math.cos(m.h), d = m.v * dt, e = Math.sign(d) * 0.42, x = q6(m.x + s * d), z = q6(m.z + c * d), stuck = !this.open(m.x, m.z);
    if (d && ((stuck && this.firm(x, z)) || (this.open(x, z) && this.open(x + s * e, z + c * e)))) { m.x = x; m.z = z; sim.drove(m, Math.abs(d)); } else if (d) m.v = 0;
    // a vetőgép hátul, az aratóasztal elöl dolgozik, három csempényi ponton
    const r = m.type === 'kombajn' ? 0.5 : -0.5, wx = m.x + s * r, wz = m.z + c * r, f = sim.fieldAt(toTile(wx), toTile(wz)) || sim.fieldAt(toTile(m.x), toTile(m.z)); m.waiting = false;
    if (f) m.on = f; else if (m.on && !sim.fields.includes(m.on)) m.on = null; m.work = !!f && f.job === M.does;
    if (!m.work || !m.v) return;
    for (const o of [-0.4, 0, 0.4]) { const i = toTile(wx + c * o) - f.i, j = toTile(wz - s * o) - f.j; if (i < 0 || j < 0 || i >= f.w || j >= f.d || !sim.todo(f, j * f.w + i)) continue; if (!sim.workTile(f, j * f.w + i, true, m)) { m.waiting = true; m.v = 0; return; } }
    if (!f.busy && !sim.left(f)) { sim.jobDone(f); m.work = false; }
  }
  go(m, state, track) { m.state = state; m.track = track; m.s = 0; m.mark = 0; }
  home(m) { this.go(m, 'haza', new Track(roundPath(findPath(this.sim, [m.x, m.z], m.home)))); }
  dist(m, f) { return far(tileX(f.i + f.w / 2) - m.x, tileX(f.j + f.d / 2) - m.z); }
}
