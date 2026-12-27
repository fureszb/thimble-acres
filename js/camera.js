// Kamera: minden nézet ugyanazt a célpózt (célpont, irány, dőlés, távolság) állítja, ezért közöttük mindig sima az átmenet.
import * as THREE from 'three';
import { clamp, lerp, ground, edge, wings } from './map.js';

const V = new THREE.Vector3();
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const MODES = ['szabad', 'gep', 'film', 'seta'];

export class Rig {
  constructor(cam, dom, hooks) {
    this.cam = cam; this.dom = dom; this.hooks = hooks; this.mode = 'szabad';
    this.goal = { x: 1, y: 0, z: 1.5, yaw: 0.5, pitch: 0.72, dist: 44, fov: 26 }; this.cur = { ...this.goal };
    this.stiff = 6; this.idle = 0; this.keys = new Set(); this.ptr = new Map(); this.shot = null; this.stick = [0, 0]; this.shake = 0;
    this.bind();
  }
  get far() { const a = this.cam.aspect; const m = (wings.length ? 104 : 88) * Math.max(1, (edge.x1 - edge.x0) / 48, (edge.z1 - edge.z0) / 55); return (a > 1.25 ? m : m * Math.min(2, 1.25 / a)) * (this.high ? 1.8 : 1); }      // high: helyválasztás közben az egész tanyának bele kell férnie
  snap() { Object.assign(this.cur, this.goal); }
  setMode(m) {
    if (this.mode === 'film' && m !== 'film') { this.shot = null; }
    const g = this.goal, prev = this.mode; this.mode = m; this.stiff = 4; this.event = null;
    if (m === 'szabad') { g.fov = 26; if (prev !== 'szabad') { g.dist = clamp(g.dist * 2.2, 16, this.far); g.pitch = clamp(g.pitch, 0.45, 1.1); g.y = 0; } }
    if (m === 'gep') { g.fov = 34; g.dist = 5; g.pitch = 0.36; this.off = 0.35; }
    if (m === 'seta') { g.fov = 44; g.dist = 2.7; g.pitch = 0.3; }
    if (m === 'film') { this.shots = null; this.nextShot(); }
    this.hooks.mode?.(m);
  }
  focusOn(x, z, dist) { if (this.mode !== 'szabad') return; Object.assign(this.goal, { x, z }); if (dist) this.goal.dist = Math.min(this.goal.dist, dist); this.stiff = 4; }

  // --- filmes snittek ------------------------------------------------------
  nextShot() {
    if (!this.shots?.length) this.shots = this.hooks.shots();
    const s = this.shots.shift(); if (!s) return;
    this.shot = { ...s, t: 0 };
    if (s.cut) { this.fade = 1; Object.assign(this.goal, s.a); this.snap(); }
  }
  playEvent(s) {                           // rövid közbevágás szabad nézetből, majd vissza
    if (this.mode !== 'szabad' || this.idle < 5 || this.event) return false;
    this.back = { ...this.goal }; this.event = { ...s, t: 0 }; return true;
  }
  endEvent() { if (!this.event) return; this.event = null; Object.assign(this.goal, this.back); this.stiff = 2.6; }

  // --- bevitel --------------------------------------------------------------
  touched() { this.idle = 0; if (this.event) this.endEvent(); if (this.mode === 'film' || this.intro) this.hooks.wake?.(); }
  bind() {
    const d = this.dom, P = this.ptr; d.style.touchAction = 'none';
    d.addEventListener('contextmenu', e => e.preventDefault());
    d.addEventListener('pointerdown', e => {
      this.touched(); if (e.isPrimary) P.clear(); try { d.setPointerCapture(e.pointerId); } catch {}
      P.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, b: e.button, moved: false, touch: e.pointerType === 'touch' });
      const tool = this.mode === 'szabad' && P.size === 1 && e.button === 0 && !e.shiftKey && this.hooks.toolDown(e.clientX, e.clientY);
      P.get(e.pointerId).tool = tool;
      if (P.size === 2) { for (const p of P.values()) if (p.tool) { p.tool = false; this.hooks.toolCancel(); } this.pinch = null; }
    });
    d.addEventListener('pointermove', e => {
      const p = P.get(e.pointerId); if (!p) { this.hooks.hover(e.clientX, e.clientY); return; }
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (!p.moved && Math.hypot(p.x - p.sx, p.y - p.sy) > (p.touch ? 9 : 5)) p.moved = true;
      if (p.tool) { this.hooks.toolMove(p.x, p.y); return; }
      if (P.size === 2) return this.two();
      if (!p.moved) return;
      this.idle = 0; this.stiff = 14;
      if (this.mode !== 'szabad' || p.b === 2 || p.b === 1 || e.shiftKey) this.turn(dx, dy); else this.pan(dx, dy);
    });
    const up = e => {
      const p = P.get(e.pointerId); if (!p) return; P.delete(e.pointerId); this.pinch = null;
      if (e.type === 'pointercancel') { if (p.tool) this.hooks.toolCancel(); return; }
      if (p.tool) this.hooks.toolUp(p.x, p.y); else if (!p.moved && p.b === 0 && P.size === 0) this.hooks.click(p.x, p.y);
      for (const q of P.values()) q.moved = true;
    };
    d.addEventListener('pointerup', up); d.addEventListener('pointercancel', up);
    d.addEventListener('wheel', e => { e.preventDefault(); this.touched(); this.stiff = 9; const k = Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * (e.ctrlKey ? 0.006 : 0.0016)); this.zoom(k, e.clientX, e.clientY); }, { passive: false });
    addEventListener('keydown', e => { if (e.target.closest?.('input,textarea,select')) return; if (!e.metaKey && !e.ctrlKey) this.keys.add(e.code); });
    addEventListener('keyup', e => this.keys.delete(e.code)); addEventListener('blur', () => this.keys.clear());
  }
  turn(dx, dy) { const g = this.goal, k = this.mode === 'szabad' ? 0.0052 : 0.0065; if (this.mode === 'gep') this.off -= dx * k; else g.yaw -= dx * k; g.pitch = clamp(g.pitch + dy * k, this.mode === 'seta' ? -0.12 : this.free ? 0.02 : 0.12, 1.48); }
  pan(dx, dy) {
    const g = this.goal, s = 2 * this.cur.dist * Math.tan(this.cur.fov * Math.PI / 360) / innerHeight, f = dy * s / Math.max(0.35, Math.sin(this.cur.pitch)), r = -dx * s, c = Math.cos(g.yaw), n = Math.sin(g.yaw);
    g.x = clamp(g.x + r * c - f * n, edge.x0, edge.x1); g.z = clamp(g.z - r * n - f * c, edge.z0, edge.z1);
  }
  zoom(k, x, y) {
    const g = this.goal, lim = { szabad: [4.5, this.far], gep: [2.6, 16], seta: [1.2, 7], film: [5, 60] }[this.mode], d = clamp(g.dist * k, ...lim), r = d / g.dist;
    if (this.mode === 'szabad' && x !== undefined && r < 1) { const p = this.hooks.ground(x, y); if (p) { g.x = clamp(lerp(p.x, g.x, r), edge.x0, edge.x1); g.z = clamp(lerp(p.z, g.z, r), edge.z0, edge.z1); } }
    g.dist = d;
  }
  two() {
    const [a, b] = [...this.ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y), an = Math.atan2(b.y - a.y, b.x - a.x), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, q = this.pinch; this.idle = 0; this.stiff = 14;
    if (q) { this.zoom(q.d / Math.max(20, d)); const t = wrap(an - q.an); if (this.mode === 'gep') this.off += t; else this.goal.yaw += t; if (this.mode === 'szabad') { this.pan(mx - q.mx, 0); this.goal.pitch = clamp(this.goal.pitch + (my - q.my) * 0.004, 0.12, 1.48); } }
    this.pinch = { d, an, mx, my };
  }

  // --- képkocka -------------------------------------------------------------
  update(dt, ctx) {
    const g = this.goal, c = this.cur, K = this.keys; this.idle += dt; this.fade = Math.max(0, (this.fade || 0) - dt * 1.6);
    if (this.intro) { this.intro.t += dt; const t = this.intro.t; Object.assign(g, { x: 0.5, y: 0, z: 1.2, yaw: this.intro.yaw + t * 0.045, pitch: 0.5 + Math.sin(t * 0.11) * 0.1, dist: (this.cam.aspect < 1 ? 52 : 40) + Math.sin(t * 0.13) * 5, fov: 26 }); this.stiff = 1.6; }
    else if (this.event) { const e = this.event; e.t += dt; this.stiff = 2.2; Object.assign(g, e.a); g.yaw = e.a.yaw + e.t * 0.09; if (e.t > e.dur) this.endEvent(); }
    else if (this.mode === 'szabad') {
      const r = (K.has('KeyD') || K.has('ArrowRight') ? 1 : 0) - (K.has('KeyA') || K.has('ArrowLeft') ? 1 : 0), f = (K.has('KeyW') || K.has('ArrowUp') ? 1 : 0) - (K.has('KeyS') || K.has('ArrowDown') ? 1 : 0), t = (K.has('KeyQ') ? 1 : 0) - (K.has('KeyE') ? 1 : 0), v = g.dist * 0.5 * dt;
      if (r || f || t) { this.idle = 0; this.stiff = 9; g.x = clamp(g.x + (r * Math.cos(g.yaw) - f * Math.sin(g.yaw)) * v, edge.x0, edge.x1); g.z = clamp(g.z - (r * Math.sin(g.yaw) + f * Math.cos(g.yaw)) * v, edge.z0, edge.z1); g.yaw += t * dt * 1.5; }
      g.dist = Math.min(g.dist, this.far);
    } else if (this.mode === 'gep' && ctx.machine) {
      const m = ctx.machine; if (this.idle > 6) this.off += dt * 0.05;
      Object.assign(g, { x: m.x, y: 0.35, z: m.z }); g.yaw += wrap(m.h + Math.PI + this.off - g.yaw) * (1 - Math.exp(-dt * 2.2)); this.stiff = 7;
    } else if (this.mode === 'seta') { const p = ctx.farmer; Object.assign(g, { x: p.x, y: p.y + 0.5, z: p.z }); this.stiff = 10; }
    else if (this.mode === 'film' && this.shot) {
      const s = this.shot; s.t += dt; const t = Math.min(1, s.t / s.dur), e = t * t * (3 - 2 * t), at = s.track?.();
      for (const k in s.a) g[k] = lerp(s.a[k], s.b[k] ?? s.a[k], e); if (at) { g.x = at.x; g.z = at.z; } this.stiff = 1.9; if (t >= 1) this.nextShot();
    }
    const k = 1 - Math.exp(-dt * this.stiff);
    for (const n of ['x', 'y', 'z', 'pitch', 'fov']) c[n] += (g[n] - c[n]) * k;
    c.yaw += (Math.abs(g.yaw - c.yaw) > Math.PI ? wrap(g.yaw - c.yaw) : g.yaw - c.yaw) * k; c.dist *= Math.exp(Math.log(g.dist / c.dist) * k);
    // séta közben az épület elé húzódik, hogy a gazda mindig látszódjon
    const cp = Math.cos(c.pitch), dir = [Math.sin(c.yaw) * cp, Math.sin(c.pitch), Math.cos(c.yaw) * cp], free = this.mode === 'seta' ? this.hooks.clear(c, dir, c.dist) : c.dist;
    this.near = free < (this.near ?? free) ? free : Math.min(free, (this.near ?? free) + dt * 4); if (this.mode !== 'seta') this.near = c.dist;
    const D = Math.min(c.dist, this.near), px = c.x + dir[0] * D, pz = c.z + dir[2] * D; let py = c.y + dir[1] * D;
    const low = ground(px, pz); py = Math.max(py, low !== null ? Math.max(low, -0.2) + 0.22 : -2.6);
    this.shake = Math.max(0, this.shake - dt * 1.4); const q = this.shake * 0.05 * c.dist / 20;
    this.cam.position.set(px + (Math.random() - 0.5) * q, py + (Math.random() - 0.5) * q, pz); this.cam.lookAt(V.set(c.x, c.y, c.z));
    if (Math.abs(this.cam.fov - c.fov) > 0.01) { this.cam.fov = c.fov; }
    this.cam.near = c.dist > 12 ? 1 : 0.12; this.cam.far = Math.max(400, this.cam.position.length() + 310); this.cam.updateProjectionMatrix();
    this.focus = this.cam.position.distanceTo(V);
  }
}
