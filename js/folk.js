// Az élő tanya: szomszédok, róka, fészkek, és amit a gazda kézzel csinál (locsolás, horgászat, vezetés).
import * as THREE from 'three';
import { HALF, shown, WATER_Y, waterField, footing, ground, wingAt, toTile, clamp } from './map.js';
import { MACHINES, HAND } from './data.js';
import { Kit, mesh, matProp } from './kit.js';
import { person } from './models.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const NESTS = [[-1.12, -0.1], [-0.42, -0.16], [1.16, -0.75], [1.1, 0.95], [-1.05, 1.12]];      // fészkek a tyúkudvar közepéhez képest
const PATH = [[13.5, 1.2], [2.4, 1.2], [0.55, 0.75]];                                          // a vendég az úton jön, és az udvaron áll meg
const M = new THREE.Matrix4(), V = new THREE.Vector3();

const FOX_WAY = 16;
export class Folk {
  constructor(scene, sim, fx, life) {
    Object.assign(this, { scene, sim, fx, life, t: 0, can: 0, pour: 0, cast: null, guest: null, fox: null });
    const n = new Kit(); n.cyl(0.095, 0.07, 0.035, '#d9b45c', 0, 0, 0, { seg: 12 }); n.cyl(0.07, 0.06, 0.012, '#b8903c', 0, 0.03, 0, { seg: 12 }); for (const [x, z, c] of [[-0.028, 0, '#fbf1e0'], [0.03, 0.02, '#f0d3ae'], [0, -0.035, '#fffaf0']]) n.ball(0.032, c, x, 0.05, z, { s: [0.85, 1.1, 0.85], seg: 10, seg2: 7 });
    this.nests = new THREE.InstancedMesh(n.geo(), matProp, 60); this.nests.count = 0; this.nests.castShadow = this.nests.receiveShadow = true; this.nests.frustumCulled = false; scene.add(this.nests);
    const c = new Kit(); c.cyl(0.045, 0.05, 0.085, '#3f8f86', 0, -0.045, 0, { seg: 12 }); c.rod([0, -0.02, 0.04], [0, 0.045, 0.13], 0.01, '#3f8f86'); c.cyl(0.02, 0.014, 0.015, '#3f8f86', 0, 0.04, 0.135, { r: [0.9, 0, 0] }); c.rod([0, 0.04, -0.03], [0, 0.075, 0.02], 0.007, '#2c6a63');
    this.canMesh = mesh(c.build()); this.canMesh.position.set(0, -0.225, 0.01); this.canMesh.visible = false; life.f.mesh.userData.la.add(this.canMesh);
    const r = new Kit(); r.rod([0, 0, 0], [0, 0.42, 0.52], 0.011, '#8a6242', { r2: 0.004 }); r.cyl(0.02, 0.02, 0.03, '#2a2b30', 0, 0.03, 0.05, { r: [0, 0, Math.PI / 2] }); this.rod = mesh(r.build()); this.rod.visible = false; scene.add(this.rod);
    const b = new Kit(); b.ball(0.035, '#d3382b', 0, 0.012, 0); b.ball(0.034, '#ffffff', 0, -0.008, 0); b.rod([0, 0, 0], [0, 0.08, 0], 0.006, '#d3382b'); this.bob = mesh(b.build()); this.bob.visible = false; scene.add(this.bob);
    this.line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(27), 3)), new THREE.LineBasicMaterial({ color: '#f4f4f4', transparent: true, opacity: 0.75 })); this.line.frustumCulled = false; this.line.visible = false; scene.add(this.line);
    this.flags = this.bunting(); scene.add(this.flags);
    sim.on('visit', () => this.greet()).on('fox', () => this.foxIn()).on('foxGone', e => this.foxOut(e));
    if (sim.visit) { this.greet(); const g = this.guest; [g.x, g.z] = PATH[2]; g.leg = 3; } if (sim.fox) this.foxIn();
  }
  bunting() {                              // vásári zászlófüzér a ház, a gémeskút és a gépszín között
    const k = new Kit(), col = ['#d3382b', '#f1b92f', '#2b4a9b', '#f6f1e6', '#4d8a3c'];
    for (const [a, b, n] of [[[-0.1, 1.12, -1.0], [2.15, 1.1, -0.75], 12], [[-2.95, 1.1, -1.0], [-2.5, 1.25, 0.6], 8], [[2.15, 1.1, -0.75], [6.9, 1.1, -0.75], 22]]) {
      const at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 0.22, a[2] + (b[2] - a[2]) * t], ry = -Math.atan2(b[2] - a[2], b[0] - a[0]);
      for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 1) / n), m = at((i + 0.5) / n); k.rod(p, q, 0.006, '#f6f1e6', { seg: 4 }); const g = new THREE.ConeGeometry(0.075, 0.15, 3, 1); g.rotateX(Math.PI); g.scale(1, 1, 0.12); k.add(g, col[i % 5], { p: [m[0], m[1] - 0.075, m[2]], r: [0, ry, 0] }); }
    }
    const g = mesh(k.build()); g.visible = false; return g;
  }

  // --- vendég -------------------------------------------------------------
  greet() {
    const v = this.sim.visit, g = this.guest; if (g && (!v || g.id !== v.who)) { g.away = true; g.leg = Math.min(g.leg, 2); }
    if (v && g?.id !== v.who) { if (g) this.scene.remove(g.mesh); const m = person(v.who); m.position.set(...[PATH[0][0], 0, PATH[0][1]]); this.scene.add(m); this.guest = { id: v.who, mesh: m, x: PATH[0][0], z: PATH[0][1], h: -Math.PI / 2, v: 0, phase: 0, leg: 1, wave: 0, k: { bence: 1.25, luca: 1.2, pista: 0.8, vali: 0.85, imre: 0.9 }[v.who] || 1 }; }
  }
  moveGuest(dt, fast) {
    const g = this.guest; if (!g) return; const f = this.life.f, u = g.mesh.userData; let want = 0, face = null; const goal = g.away ? PATH[Math.max(0, g.leg - 1)] : PATH[g.leg];
    if (goal) { const dx = goal[0] - g.x, dz = goal[1] - g.z, d = Math.hypot(dx, dz); face = Math.atan2(dx, dz); want = 1.35 * g.k * fast; if (d < 0.12 * fast) { g.leg += g.away ? -1 : 1; if (g.away && g.leg < 1) { this.scene.remove(g.mesh); this.guest = null; return; } if (!g.away && g.leg === 3) g.wave = 2; } }
    else { const d = Math.hypot(f.x - g.x, f.z - g.z); face = d < 4 ? Math.atan2(f.x - g.x, f.z - g.z) : 0.45; if (Math.random() < dt * 0.12) g.wave = 1.4; }
    g.h += wrap(face - g.h) * Math.min(1, dt * 6); g.v += (want - g.v) * Math.min(1, dt * 8); g.x += Math.sin(g.h) * g.v * dt; g.z += Math.cos(g.h) * g.v * dt; g.phase += g.v * dt * 9.5; g.wave = Math.max(0, g.wave - dt);
    const sw = Math.sin(g.phase) * Math.min(0.7, g.v * 0.5); g.mesh.position.set(g.x, 0.02 + footing(g.x, g.z) + Math.abs(Math.sin(g.phase)) * Math.min(1, g.v) * 0.018, g.z); g.mesh.rotation.y = g.h; u.ll.rotation.x = sw; u.rl.rotation.x = -sw; u.la.rotation.x = -sw * 0.8; u.ra.rotation.x = g.wave > 0 ? -2.7 : sw * 0.8; u.ra.rotation.z = g.wave > 0 ? 0.3 + Math.sin(this.t * 12) * 0.3 : 0.1; u.head.rotation.y = want ? 0 : Math.sin(this.t * 0.7) * 0.25;
  }

  // --- róka ---------------------------------------------------------------
  // mindig ennyiről indul, bárhol áll is az udvar, hogy legyen idő közbelépni; délről jön, vagy arról, amerre elég hosszan van föld
  foxIn() {
    const b = this.sim.buildings.find(q => q.id === this.sim.fox?.b); if (!b) return; const cx = b.i - HALF + b.w / 2, cz = b.j - HALF + b.d / 2, tz = cz + 1.5, way = [[0, 1], [0, -1], [1, 0], [-1, 0]].map(([a, b]) => { let n = 0; while (n < FOX_WAY && shown(cx + a * (n + 1), tz + b * (n + 1), 0.6)) n++; return { a, b, n }; }).reduce((p, q) => q.n > p.n ? q : p), { a, b: c, n } = way;
    let x = cx + a * n, z = tz + c * n, s = (Math.random() - 0.5) * 9; if (shown(x + c * s, z + a * s, 2)) { x += c * s; z += a * s; }
    this.fox = { way, x, z, h: Math.atan2(-a, -c), phase: 0, amp: 0, head: 0, y: 0, s: 1, tx: cx, tz, wait: 0 }; this.life.herd.roka.list = [this.fox];
  }
  foxOut({ saved, mine }) {
    const x = this.fox; if (!x) return; const f = this.life.f; x.flee = true; const from = mine && this.life.walking ? f : saved ? this.life.dog : { x: x.tx, z: x.tz - 2 }; x.h = Math.atan2(x.x - from.x, x.z - from.z); const { a, b } = x.way; if (Math.sin(x.h) * a + Math.cos(x.h) * b < 0.2) x.h = Math.atan2(a, b) + (Math.sin(x.h) * b - Math.cos(x.h) * a < 0 ? -1.1 : 1.1);
    if (saved && !mine) this.life.dog.hunt = 2.6; if (!saved) for (let i = 0; i < 14; i++) this.fx.spawn('toll', x.tx + (Math.random() - 0.5), 0.35, x.tz - 0.6 + (Math.random() - 0.5), (Math.random() - 0.5) * 1.2, 0.9, (Math.random() - 0.5) * 1.2);
  }
  moveFox(dt, run) {
    const x = this.fox; if (!x) return; const f = this.life.f; let v = 0;
    if (x.flee) { v = 3.4; if (!shown(x.x, x.z, 0.45)) { this.fox = null; this.life.herd.roka.list = []; return; } }
    else {
      if (this.life.walking && Math.hypot(f.x - x.x, f.z - x.z) < 1.5) { if (!x.shoo) { x.shoo = true; this.send('roka', []); } return; }
      const dx = x.tx - x.x, dz = x.tz - x.z, d = Math.hypot(dx, dz); x.wait -= dt * run; if (x.wait < -2.2) x.wait = 0.9;      // lopakodik: megáll, fülel, továbbmegy
      if (d < 0.3) return this.sim.shared ? undefined : this.sim.foxArrives(); if (x.wait < 0) { v = 0.95 * run; x.h += wrap(Math.atan2(dx, dz) - x.h) * Math.min(1, dt * 5); }
    }
    x.x += Math.sin(x.h) * v * dt; x.z += Math.cos(x.h) * v * dt; x.phase += v * dt * 17; x.amp += ((v ? 1 : 0) - x.amp) * Math.min(1, dt * 8); x.head += ((v ? 0.25 : -0.25) - x.head) * Math.min(1, dt * 5); x.y = Math.max(0, footing(x.x, x.z));
  }

  // --- horgászat ------------------------------------------------------------
  pond(x, z) { const b = wingAt(x, z); return b?.type === 'to' && !b.left; }
  wet(x, z) { return this.pond(x, z) ? ground(x, z) < WATER_Y - 0.12 : shown(x, z, 0.3) && waterField(x, z).w < -0.22; }
  shore(f) {                               // hová eshet az úszó; a hely ritkán változik, ezért megjegyzi
    if (this.sh && Math.hypot(this.sh.x - f.x, this.sh.z - f.z) < 0.12) return this.sh.at; let at = null;
    if (waterField(f.x, f.z).w < 1.5 || [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => this.pond(f.x + a * 1.2, f.z + b * 1.2))) for (const r of [1.5, 1.1, 0.8]) for (let i = 0; i < 12 && !at; i++) { const a = f.h + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.5, x = f.x + Math.sin(a) * r, z = f.z + Math.cos(a) * r; if (this.wet(x, z)) at = [x, z]; }
    this.sh = { x: f.x, z: f.z, at }; return at;
  }
  get bites() { const s = this.sim; return s.bites > 0 || s.raceFish(s.me ?? 1); }      // horgászversenyen nem fogy a napi kapás
  fish(caught) {
    const f = this.life.f, c = this.cast; if (!c) { const at = this.shore(f); if (!at) return null; f.h = Math.atan2(at[0] - f.x, at[1] - f.z); this.cast = { at, t: 0, bite: 1.6 + Math.random() * 3.6, up: false }; this.splash(at, 5); return 'dob'; }
    if (!c.up) { this.cast = null; return 'be'; }
    this.splash(c.at, 14); Object.assign(c, { t: 0, bite: 1.8 + Math.random() * 3.6, up: false }); this.send('horgasz', [], kg => { if (!this.bites) this.cast = null; caught?.(kg); }); return 'huz';
  }
  splash([x, z], n) { for (let i = 0; i < n; i++) this.fx.spawn('viz', x, WATER_Y + 0.05, z, (Math.random() - 0.5) * 0.9, 1 + Math.random() * 0.9, (Math.random() - 0.5) * 0.9, 1.2); }
  moveLine(dt, run) {
    const c = this.cast, f = this.life.f, on = !!c; this.rod.visible = this.bob.visible = this.line.visible = on; if (!on) return; if (!this.life.walking || f.v > 0.25 || this.life.driving || this.life.horse) { this.cast = null; return; }
    c.t += dt * run; if (!c.up && c.t > c.bite) { c.up = true; c.t = 0; this.splash(c.at, 6); this.onBite?.(); } else if (c.up && c.t > 1.5) { Object.assign(c, { up: false, t: 0, bite: 1.5 + Math.random() * 3 }); this.onMiss?.(); }
    const s = Math.sin(f.h), k = Math.cos(f.h), x = f.x - k * 0.13 + s * 0.14, z = f.z + s * 0.13 + k * 0.14, y = f.y + 0.36, tip = [x + s * 0.52, y + 0.42 - (c.up ? 0.07 + Math.sin(this.t * 40) * 0.02 : 0), z + k * 0.52], by = WATER_Y + (c.up ? -0.02 + Math.sin(this.t * 26) * 0.035 : 0.03 + Math.sin(this.t * 2.4) * 0.012);
    this.rod.position.set(x, y, z); this.rod.rotation.set(c.up ? 0.12 : 0, f.h, 0, 'YXZ'); this.bob.position.set(c.at[0], by, c.at[1]); const p = this.line.geometry.attributes.position; for (let i = 0; i < 9; i++) { const t = i / 8; p.setXYZ(i, tip[0] + (c.at[0] - tip[0]) * t, tip[1] + (by + 0.07 - tip[1]) * t - (c.up ? 0 : Math.sin(t * Math.PI) * 0.1), tip[2] + (c.at[1] - tip[2]) * t); } p.needsUpdate = true;
    f.mesh.userData.ra.rotation.x = -1.15;
  }

  // --- teendők a gazda körül --------------------------------------------------
  nestAt(b, i) { return [b.i - HALF + b.w / 2 + NESTS[i][0], b.j - HALF + b.d / 2 + NESTS[i][1]]; }
  fieldNear() { const f = this.life.f, s = this.sim; return s.fieldAt(toTile(f.x), toTile(f.z)) || s.fieldAt(toTile(f.x + Math.sin(f.h) * 0.6), toTile(f.z + Math.cos(f.h) * 0.6)); }
  nearby(tryIt) {
    const s = this.sim, f = this.life.f, dist = (x, z) => Math.hypot(x - f.x, z - f.z);
    if (this.guest && !this.guest.away) tryIt(dist(this.guest.x, this.guest.z) * 0.5, 0.8, { kind: 'beszel', id: this.guest.id });
    if (this.fox && !this.fox.flee) tryIt(dist(this.fox.x, this.fox.z) * 0.1, 0.4, { kind: 'uz' });
    for (const b of s.buildings) if (b.type === 'tyuk') for (let i = 0; i < (s.nests[b.id] || 0); i++) { const [x, z] = this.nestAt(b, i); tryIt(dist(x, z) * 0.7, 0.5, { kind: 'tojas', b, x, z }); }
    const well = s.buildings.find(b => b.type === 'gemes'), wet = this.shore(f); if (this.can < HAND.can && ((well && dist(well.i - HALF + 0.5, well.j - HALF + 0.5) < 1.3) || (wet && s.season !== 3))) tryIt(0.75, 1, { kind: 'kanna' });
    if (wet && s.season !== 3 && this.bites) tryIt(0.6, 1, { kind: 'horgasz' });
    const q = this.can > 0 && this.fieldNear(); if (q && q.stage === 'no' && q.moist < 88) tryIt(0.5, 1, { kind: 'locsol', f: q });
  }
  driving() {                              // vezetés közbeni teendők
    const m = this.life.driving, s = this.sim, f = s.fieldAt(toTile(m.x), toTile(m.z)) || s.fieldAt(toTile(m.x + Math.sin(m.h) * 0.9), toTile(m.z + Math.cos(m.h) * 0.9)), out = [{ kind: 'leszall' }];
    if (f && !s.taken(f)) { if (MACHINES[m.type].does === 'sow' ? ['ures', 'tarlo'].includes(f.stage) : false) out.unshift({ kind: 'tabla', f }); if (MACHINES[m.type].does === 'harvest' && f.stage === 'erett') out.unshift({ kind: 'arat', f }); } return out;
  }
  water(q) { this.can--; this.pour = 0.75; this.send('locsol', [q.id]); const f = this.life.f; for (let i = 0; i < 26; i++) this.fx.spawn('viz', f.x + Math.sin(f.h) * 0.3 + (Math.random() - 0.5) * 0.12, f.y + 0.36, f.z + Math.cos(f.h) * 0.3 + (Math.random() - 0.5) * 0.12, Math.sin(f.h) * (0.5 + Math.random() * 0.7) + (Math.random() - 0.5) * 0.7, 0.3 + Math.random() * 0.5, Math.cos(f.h) * (0.5 + Math.random() * 0.7) + (Math.random() - 0.5) * 0.7, 1.1); }

  update(dt, simDt) {
    this.t += dt; const s = this.sim, run = simDt > 0 ? 1 : 0, u = this.life.f.mesh.userData; let n = 0;
    for (const b of s.buildings) if (b.type === 'tyuk') for (let i = 0; i < (s.nests[b.id] || 0) && n < 60; i++) { const [x, z] = this.nestAt(b, i); this.nests.setMatrixAt(n++, M.makeRotationY(i * 1.7).setPosition(x, 0.03, z)); }
    this.nests.count = n; this.nests.instanceMatrix.needsUpdate = true;
    this.moveGuest(dt * run, clamp(simDt / dt * 0.6, 1, 2.5)); this.moveFox(dt, run); this.moveLine(dt, run); this.flags.visible = !!s.fair || s.fest?.id === 'aratobal';
    this.pour = Math.max(0, this.pour - dt); this.canMesh.visible = this.life.walking && !this.life.horse && (this.can > 0 || this.pour > 0); if (this.canMesh.visible && this.pour > 0) { u.la.rotation.x = -1.25; this.canMesh.rotation.x = 0.7; } else this.canMesh.rotation.x = this.pour ? 0.7 : -u.la.rotation.x;
  }
}
