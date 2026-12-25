// A felfogadott munkások figurái. A munkát a szimuláció végzi, itt csak az látszik, ki merre jár.
import * as THREE from 'three';
import { HALF, footing, tileX } from './map.js';
import { Kit, mesh } from './kit.js';
import { farmer } from './models.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), SHIRT = ['#3f7a52', '#a34d6b', '#8a5a2a', '#6a4a8a', '#2f7f86'];
const TOOL = {
  etet: k => { k.cyl(0.05, 0.04, 0.08, '#c9ced2', 0, -0.09, 0, { seg: 12 }); k.cyl(0.044, 0.044, 0.01, '#e2bf62', 0, -0.02, 0, { seg: 12 }); },
  locsol: k => { k.cyl(0.045, 0.05, 0.085, '#3f6bb8', 0, -0.09, 0, { seg: 12 }); k.rod([0, -0.07, 0.04], [0, 0, 0.13], 0.01, '#3f6bb8'); k.cyl(0.02, 0.014, 0.015, '#3f6bb8', 0, 0, 0.135, { r: [0.9, 0, 0] }); },
  arat: k => { k.rod([0, 0.22, -0.1], [0, -0.28, 0.2], 0.011, '#8a6242'); k.box(0.3, 0.012, 0.04, '#c9ced2', -0.14, -0.29, 0.21, { r: [0, 0.25, 0] }); },
};

export class Crew {
  constructor(scene, sim, fx, life) { Object.assign(this, { scene, sim, fx, life, t: 0, men: new Map() }); }
  add(h) {
    const mesh_ = farmer(SHIRT[h.who % SHIRT.length]), n = this.men.size, m = { mesh: mesh_, x: -1.6 + n * 0.35, z: 0.9, h: 0, v: 0, phase: 0, tool: null, job: '', wait: 0, stuck: 0 }; this.scene.add(mesh_); this.men.set(h.id, m); return m;
  }
  // hová tart most; a második érték: dolgozik-e, ha odaért
  goal(h, m, n) {
    const f = h.f && this.sim.fields.find(q => q.id === h.f);
    if (f && h.job === 'arat') return [tileX(f.i + h.at % f.w), tileX(f.j + (h.at / f.w | 0)), true];
    if (f) { if (m.field !== f.id || m.wait <= 0) { m.field = f.id; m.wait = 4 + Math.random() * 4; m.at = [tileX(f.i + Math.random() * (f.w - 1)), tileX(f.j + Math.random() * (f.d - 1))]; } return [...m.at, true]; } m.field = 0;
    if (h.job === 'etet') { const l = this.sim.buildings.filter(b => b.n && !b.left); if (l.length) { if (!l.includes(m.yard) || m.wait <= 0) { m.yard = l[Math.floor(Math.random() * l.length)]; m.wait = 14 + Math.random() * 12; } const b = m.yard; return [b.i - HALF + b.w * 0.72, b.j - HALF + b.d + 0.25, true]; } }
    return [-2.3 + n * 0.45, 1.0 + (n % 2) * 0.4, false];
  }
  step(m, tx, tz, dt, sp) {
    const dx = tx - m.x, dz = tz - m.z, d = Math.hypot(dx, dz); if (d < 0.14) { m.v += (0 - m.v) * Math.min(1, dt * 9); m.stuck = 0; return true; }
    const want = Math.atan2(dx, dz), S = this.life, was = S.solid(m.x, m.z); let go = want; if (!was) for (const o of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3]) { const a = want + o * (m.side || 1); if (!S.solid(m.x + Math.sin(a) * 0.3, m.z + Math.cos(a) * 0.3)) { go = a; break; } }
    m.v += (sp - m.v) * Math.min(1, dt * 7); m.h += wrap(go - m.h) * Math.min(1, dt * 9); m.x += Math.sin(go) * m.v * dt; m.z += Math.cos(go) * m.v * dt;
    if (d < (m.near ?? 1e9) - 0.05) { m.near = d; m.stuck = 0; } else if ((m.stuck += dt) > 5) { m.side = -(m.side || 1); if (m.stuck > 11) { m.x = tx; m.z = tz; m.stuck = 0; m.near = 1e9; } }      // ha nem talál utat, odakerül
    return false;
  }
  update(dt, simDt) {
    this.t += dt; const run = simDt > 0, s = this.sim, fast = Math.min(2.6, Math.max(1, simDt / dt * 0.7)), poor = s.money < 0; let n = 0;
    for (const [id, m] of this.men) if (!s.hands.some(h => h.id === id)) { this.scene.remove(m.mesh); this.men.delete(id); }
    for (const h of s.hands) {
      const m = this.men.get(h.id) || this.add(h), u = m.mesh.userData, i = n++; if (m.job !== h.job) { if (m.tool) u.ra.remove(m.tool); const k = new Kit(); TOOL[h.job](k); m.tool = mesh(k.build()); m.tool.position.set(0, -0.19, 0.01); u.ra.add(m.tool); m.job = h.job; }
      if (run) m.wait -= dt; const [tx, tz, work] = poor ? [-2.3 + i * 0.45, 1.2, false] : this.goal(h, m, i); if (m.tx !== tx || m.tz !== tz) { m.tx = tx; m.tz = tz; m.near = 1e9; }
      const there = run ? this.step(m, tx, tz, dt, 1.3 * fast) : (m.v = 0, true), busy = there && work && run; m.phase += m.v * dt * 9.5; const sw = Math.sin(m.phase) * Math.min(0.75, m.v * 0.5), y = footing(m.x, m.z);
      m.mesh.position.set(m.x, y + 0.02 + Math.abs(Math.sin(m.phase)) * Math.min(1, m.v) * 0.018, m.z); m.mesh.rotation.y = m.h; u.ll.rotation.x = sw; u.rl.rotation.x = -sw; u.la.rotation.x = -sw * 0.8; u.ra.rotation.x = sw * 0.5; u.ra.rotation.z = 0.1; u.body.rotation.y = 0; if (m.tool) m.tool.rotation.x = -u.ra.rotation.x;
      if (busy && h.job === 'arat') { const a = Math.sin(this.t * 5 * fast + i); u.body.rotation.y = a * 0.4; u.ra.rotation.set(-0.7, 0, a * 0.7); u.la.rotation.x = -0.8; if (Math.random() < dt * 14) this.fx.spawn('pelyva', m.x + Math.sin(m.h) * 0.25, 0.25, m.z + Math.cos(m.h) * 0.25, (Math.random() - 0.5) * 0.8, 0.5, (Math.random() - 0.5) * 0.8); }
      else if (busy && h.job === 'locsol' && m.field) { u.ra.rotation.x = -1.2; if (m.tool) m.tool.rotation.x = 0.6; m.h += dt * 0.5; if (Math.random() < dt * 30) this.fx.spawn('viz', m.x + Math.sin(m.h) * 0.32, y + 0.34, m.z + Math.cos(m.h) * 0.32, Math.sin(m.h) * 0.6 + (Math.random() - 0.5) * 0.4, 0.3, Math.cos(m.h) * 0.6 + (Math.random() - 0.5) * 0.4, 1); }
      else if (busy) { m.h += wrap(Math.PI - m.h) * Math.min(1, dt * 4); u.ra.rotation.x = -0.9 + Math.sin(this.t * 3 + i) * 0.35; }
    }
  }
}
