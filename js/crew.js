// A felfogadott munkások figurái. A munkát a szimuláció végzi, itt csak az látszik, ki merre jár.
import * as THREE from 'three';
import { HALF, HUT, WATER_Y, tileX } from './map.js';
import { KERT } from './data.js';
import { Kit, mesh } from './kit.js';
import { farmer } from './models.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), SHIRT = ['#3f7a52', '#a34d6b', '#8a5a2a', '#6a4a8a', '#2f7f86'];
const TOOL = {
  etet: k => { k.cyl(0.05, 0.04, 0.08, '#c9ced2', 0, -0.09, 0, { seg: 12 }); k.cyl(0.044, 0.044, 0.01, '#e2bf62', 0, -0.02, 0, { seg: 12 }); },
  intezo: k => { k.box(0.13, 0.17, 0.014, '#8a6242', 0, -0.05, 0.03); k.box(0.11, 0.14, 0.016, '#fffaf0', 0, -0.04, 0.034); k.box(0.05, 0.02, 0.02, '#c9ced2', 0, 0.1, 0.034); },
  szerelo: k => { k.rod([0, 0.1, 0], [0, -0.1, 0.06], 0.013, '#c9ced2'); for (const s of [-1, 1]) k.box(0.014, 0.05, 0.02, '#c9ced2', s * 0.018, -0.15, 0.07); },
  kertesz: k => { k.rod([0, 0.2, -0.08], [0, -0.26, 0.16], 0.011, '#8a6242'); k.box(0.13, 0.012, 0.05, '#54565c', 0, -0.27, 0.17); },
  erdesz: k => { k.rod([0, 0.12, -0.05], [0, -0.16, 0.1], 0.013, '#8a6242'); k.box(0.02, 0.05, 0.1, '#c9ced2', 0, -0.17, 0.14); },
  halasz: k => { k.rod([0, 0, 0], [0, 0.42, 0.5], 0.01, '#8a6242', { r2: 0.004 }); k.rod([0, 0.42, 0.5], [0, -0.1, 0.62], 0.002, '#f6f1e6', { seg: 3 }); },
  elado: k => { k.cyl(0.075, 0.055, 0.07, '#d9b45c', 0, -0.1, 0.02, { seg: 12 }); for (let i = 0; i < 4; i++) k.ball(0.028, ['#cf3a2a', '#9ccb6a', '#f2a24a', '#cf3a2a'][i], (i - 1.5) * 0.03, -0.02, 0.02, { seg: 7, seg2: 5 }); },
  epito: k => { k.rod([0, 0.1, -0.04], [0, -0.13, 0.08], 0.012, '#8a6242'); k.box(0.05, 0.045, 0.1, '#54565c', 0, -0.17, 0.1); },
};

export class Crew {
  constructor(scene, sim, fx, life) { Object.assign(this, { scene, sim, fx, life, t: 0, men: new Map() }); }
  add(h) {
    const mesh_ = farmer(SHIRT[h.who % SHIRT.length]), n = this.men.size, m = { mesh: mesh_, x: -1.6 + n * 0.35, z: 0.9, h: 0, v: 0, phase: 0, tool: null, job: '', wait: 0, stuck: 0 }; this.scene.add(mesh_); this.men.set(h.id, m); return m;
  }
  // hová tart most; a második érték: dolgozik-e, ha odaért
  goal(h, m, n) {
    const s = this.sim, up = s.buildings.filter(b => !b.left), of = f => up.filter(f), rest = [-2.3 + n * 0.45, 1.0 + (n % 2) * 0.4, false];
    const list = { etet: () => of(b => b.n), intezo: () => of(b => ['haz', 'silo', 'pajta', 'gepszin'].includes(b.type)), szerelo: () => { const bad = s.machines.filter(q => q.broken || q.fix); return bad.length ? bad.map(q => q.gate ||= { at: q }) : of(b => b.type === 'gepszin'); }, kertesz: () => [...s.fields.filter(f => f.stage === 'no'), ...of(b => KERT[b.type] || b.type === 'szolo' || b.type === 'uveghaz')], erdesz: () => of(b => b.type === 'erdo'), halasz: () => of(b => b.type === 'to'), elado: () => of(b => b.type === 'bolt'), epito: () => s.buildings.filter(b => b.left || b.up) }[h.job]();
    if (!list.length) { m.yard = null; return rest; } if (!list.includes(m.yard) || m.wait <= 0) { const b = m.yard = list[Math.floor(Math.random() * list.length)]; m.wait = 12 + Math.random() * 12; m.near = 1e9; m.u = Math.random(); }
    const b = m.yard; if (b.at) return [b.at.x + Math.cos(b.at.h) * 0.6, b.at.z - Math.sin(b.at.h) * 0.6, true]; const cx = b.i - HALF + b.w / 2, cz = b.j - HALF + b.d / 2; if (b.tiles) return [tileX(b.i + Math.floor(m.u * b.w)), tileX(b.j + Math.floor(m.u * 7.3 % 1 * b.d)), true];
    if (HUT[b.type]) { const w = m.u * 7.3 % 1, [u, v] = b.left ? [-0.5, 5.3] : b.up ? [HUT[b.type][0], HUT[b.type][1] + 1.3] : { to: [3.3, 5.3], erdo: [2 + m.u * 6, 2.2 + w * 0.8], szolo: [2.4 + m.u * 5, 1.5 + w * 9] }[b.type]; return [(b.i < 0 ? -1 : 1) * (HALF + u), b.j - HALF + v, true]; }
    const q = { bolt: [0, 0.5], haz: [0.6, 1.1], uveghaz: [0, 0.95] }[b.type] || (KERT[b.type] ? [-1 + m.u * 2, 0.02] : null); return q ? [cx + q[0], cz + q[1], true] : [b.i - HALF + b.w * 0.72, b.j - HALF + b.d + (b.left || b.up ? 0.15 : 0.25), true];
  }
  step(m, gx, gz, dt, sp) {
    if (Math.hypot(gx - m.x, gz - m.z) < 0.14) { m.v += (0 - m.v) * Math.min(1, dt * 9); m.stuck = 0; m.path = null; return true; } let [tx, tz] = this.life.via(m.x, m.z, gx, gz); if (tx !== m.vx || tz !== m.vz) { m.vx = tx; m.vz = tz; m.near = 1e9; m.path = null; }
    if (m.path) { while (m.path.length > 1 && Math.hypot(m.path[0][0] - m.x, m.path[0][1] - m.z) < 0.22) { m.path.shift(); m.near = 1e9; } [tx, tz] = m.path[0]; }
    const dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz); 
    const want = Math.atan2(dx, dz), S = this.life, was = S.solid(m.x, m.z); let go = want; if (!was) for (const o of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3]) { const a = want + o * (m.side || 1); if (!S.solid(m.x + Math.sin(a) * 0.3, m.z + Math.cos(a) * 0.3)) { go = a; break; } }
    m.v += (sp - m.v) * Math.min(1, dt * 7); m.h += wrap(go - m.h) * Math.min(1, dt * 9); m.x += Math.sin(go) * m.v * dt; m.z += Math.cos(go) * m.v * dt;
    if (d < (m.near ?? 1e9) - 0.05) { m.near = d; m.stuck = 0; } else if ((m.stuck += dt) > 1.5 && !m.path) { m.path = this.life.detour(m.x, m.z, tx, tz); m.near = 1e9; if (!m.path) m.side = -(m.side || 1); } if (m.stuck > 11) { m.x = gx; m.z = gz; m.stuck = 0; m.near = 1e9; m.path = null; }      // ha végképp nem talál utat, odakerül
    return false;
  }
  update(dt, simDt) {
    this.t += dt; const run = simDt > 0, s = this.sim, fast = Math.min(2.6, Math.max(1, simDt / dt * 0.7)), poor = s.money < 0; let n = 0;
    for (const [id, m] of this.men) if (!s.hands.some(h => h.id === id)) { this.scene.remove(m.mesh); this.men.delete(id); }
    for (const h of s.hands) {
      const m = this.men.get(h.id) || this.add(h), u = m.mesh.userData, i = n++; if (m.job !== h.job) { if (m.tool) u.ra.remove(m.tool); const k = new Kit(); TOOL[h.job](k); m.tool = mesh(k.build()); m.tool.position.set(0, -0.19, 0.01); u.ra.add(m.tool); m.job = h.job; }
      if (run) m.wait -= dt; const [tx, tz, work] = poor ? [-2.3 + i * 0.45, 1.2, false] : this.goal(h, m, i); if (m.tx !== tx || m.tz !== tz) { m.tx = tx; m.tz = tz; m.near = 1e9; }
      const there = run ? this.step(m, tx, tz, dt, 1.3 * fast) : (m.v = 0, true), busy = there && work && run; m.phase += m.v * dt * 9.5; const sw = Math.sin(m.phase) * Math.min(0.75, m.v * 0.5), y = this.life.floor(m.x, m.z);
      m.mesh.position.set(m.x, y + 0.02 + Math.abs(Math.sin(m.phase)) * Math.min(1, m.v) * 0.018, m.z); m.mesh.rotation.y = m.h; u.ll.rotation.x = sw; u.rl.rotation.x = -sw; u.la.rotation.x = -sw * 0.8; u.ra.rotation.x = sw * 0.5; u.ra.rotation.z = 0.1; u.body.rotation.y = 0; if (m.tool) m.tool.rotation.x = -u.ra.rotation.x;
      if (busy && h.job === 'halasz') { const b = m.yard; m.h += wrap(Math.PI + 0.25 - m.h) * Math.min(1, dt * 4); u.ra.rotation.x = -1.15 + Math.sin(this.t * 0.9 + i) * 0.08; if (m.tool) m.tool.rotation.x = -u.ra.rotation.x; if (b && Math.random() < dt * 0.4) this.fx.spawn('viz', m.x + Math.sin(m.h) * 0.7, WATER_Y + 0.03, m.z + Math.cos(m.h) * 0.7, 0, 0.5, 0, 0.8); }
      else if (busy && ['erdesz', 'epito', 'szerelo', 'kertesz'].includes(h.job)) { const a = Math.sin(this.t * 6 * Math.min(1.5, fast) + i); u.body.rotation.y = a * 0.12; u.ra.rotation.x = -1.3 + a * 0.75; if (m.tool) m.tool.rotation.x = 0.5; if (a < -0.97 && Math.random() < dt * 20) this.fx.spawn(h.job === 'erdesz' ? 'pelyva' : 'por', m.x + Math.sin(m.h) * 0.3, y + 0.12, m.z + Math.cos(m.h) * 0.3, (Math.random() - 0.5) * 0.5, 0.4, (Math.random() - 0.5) * 0.5); }
      else if (busy) { m.h += wrap((h.job === 'elado' ? 0 : Math.PI) - m.h) * Math.min(1, dt * 4); u.ra.rotation.x = -0.9 + Math.sin(this.t * 3 + i) * 0.35; }
    }
  }
}
