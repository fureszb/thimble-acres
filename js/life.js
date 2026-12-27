// Ami mozog: gépek, teherautó, állatok, a gazda és a kutyája, gólya.
import * as THREE from 'three';
import { HALF, SOUTH, BRIDGE, bridgeHeight, bridgeEnds, streamInfo, sideOf, footing, ground, shown, edge, wingAt, inStreet, wingU, wingEdge, wingV, HUT, JETTY, WATER_Y, toTile, clamp, waterField, inMap } from './map.js';
import { BUILDINGS, NATURE, ANIMALS } from './data.js';
import { matAnimal, depthAnimal } from './kit.js';
import { figure, drop, gesture, seat } from './figure.js';
import { vehicle, animalGeo, petGeo, farmer, stork, inOrchard } from './models.js';
import { BLOCK } from './works.js';
import { inWood } from './wings.js';
import { Folk } from './folk.js';
import { Wild } from './wild.js';
import { Crew } from './crew.js';
import { Feast } from './feast.js';

const PENS = {                             // hol járkálhatnak az állatok a karám közepéhez képest: x0, x1, z0, z1
  tyuk: { a: [-1.2, 1.2, -0.25, 1.2], sp: 0.42, step: 26, turn: 8, r: 0.2 },
  juh: { a: [-1.65, 1.65, -0.1, 1.15], sp: 0.3, step: 17, turn: 3, r: 0.38 },
  tehen: { a: [-1.5, 1.05, 0.0, 1.15], sp: 0.24, step: 12, turn: 2, r: 0.55 },
  kecske: { a: [-1.15, 1.15, -0.1, 0.9], sp: 0.38, step: 18, turn: 4, r: 0.36 },
  diszno: { a: [-1.6, 1.6, -0.1, 0.95], sp: 0.22, step: 24, turn: 3, r: 0.44 },
  lo: { a: [-1.55, 1.55, -0.2, 1.5], sp: 0.5, step: 9, turn: 2, r: 0.6 },
  kacsa: { a: [-1.2, 1.2, -0.3, 1.2], sp: 0.34, step: 30, turn: 6, r: 0.24, peck: true },
  liba: { a: [-1.2, 1.2, -0.3, 1.2], sp: 0.34, step: 24, turn: 5, r: 0.3, peck: true },
  nyul: { a: [-0.72, 0.72, -0.2, 0.72], sp: 0.4, step: 26, turn: 7, r: 0.24 },
  alpaka: { a: [-1.65, 1.65, -0.2, 1.1], sp: 0.32, step: 14, turn: 3, r: 0.46 },
  bivaly: { a: [-1.4, 1.4, -0.3, 1.45], sp: 0.2, step: 12, turn: 2, r: 0.66 },
};
const SMOKE = { kemence: [0.8, 1.2, -0.28], lekvaros: [0.88, 0.6, -0.15], cukorfozo: [0.92, 1.5, -0.25], fustolo: [-0.3, 1.7, -0.35], cukraszda: [-0.9, 1.25, -0.5] };      // hol jön ki a füst
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), E = new THREE.Euler();
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export const SADDLE = 0.5;                 // ennyivel ül magasabban a lovas, mint ahogy áll
const PET = { macska: 20, nyuszi: 26, kacsa: 30, malac: 26, kiskutya: 24 };      // lépések sűrűsége

export class Life {
  constructor(scene, sim, fx, q) {
    this.scene = scene; this.sim = sim; this.fx = fx; this.q = q; this.t = 0;
    this.cars = new Map(); for (const m of sim.machines) this.addCar(m); sim.on('machineNew', m => this.addCar(m)).on('machineUp', m => this.regear(m));
    this.herd = {}; this.pets = new Map(); const add = this.addKind = (k, geo, cap) => {
      const g = geo(), act = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3); act.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aAct', act);
      const m = new THREE.InstancedMesh(g, matAnimal, cap); m.customDepthMaterial = depthAnimal; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); return this.herd[k] = { m, act, list: [] };
    }; for (const k of [...ANIMALS, 'puli', 'roka']) add(k, animalGeo[k], k === 'puli' || k === 'roka' ? 1 : 140);
    for (const b of sim.buildings) this.addHerd(b); sim.on('buildingNew', ({ b }) => this.addHerd(b)).on('buildingDone', b => this.addHerd(b)).on('herd', b => this.addHerd(b)).on('buildingGone', b => this.dropHerd(b)).on('moved', b => { this.dropHerd(b); this.addHerd(b); if (BUILDINGS[b.type]?.wing) this.ashore(); });
    this.come = false; this.dogHome = null;      // a kutya csak hívásra megy a gazdával, különben a helye körül tesz-vesz
    this.dog = { x: -0.6, z: 0.2, h: 0, tx: 0, tz: 1, wait: 1, phase: 0, amp: 0, head: 0, y: 0 }; this.herd.puli.list.push(this.dog);
    const [hx, hz] = sim.mine?.home || [-1.6, 0.3]; this.f = { x: hx, z: hz, y: 0, h: 0, v: 0, phase: 0, hop: 0, home: [hx, hz], mesh: sim.mine ? figure(sim.mine.fig) : farmer() }; scene.add(this.f.mesh);
    this.truck = vehicle('teher'); this.truck.visible = false; scene.add(this.truck); this.truckT = -1;
    this.bird = stork(true); this.bird.visible = false; scene.add(this.bird);
    sim.on('sale', () => { if (this.truckT < 0) this.truckT = 0; }); this.folk = new Folk(scene, sim, fx, this); this.wild = new Wild(scene, sim, fx, this); this.crew = new Crew(scene, sim, fx, this); this.feast = new Feast(scene, sim, fx, this);
  }
  dress(v) { const f = this.f, old = f.mesh; f.mesh = figure(v); f.mesh.position.copy(old.position); f.mesh.rotation.copy(old.rotation); this.scene.remove(old); drop(old); this.scene.add(f.mesh); }      // a saját figura átöltözik
  addCar(m) { const g = vehicle(m.type, m.lvl, m.parts); g.position.set(m.x, 0, m.z); g.userData.m = m; this.scene.add(g); this.cars.set(m, g); }
  regear(m) { this.scene.remove(this.cars.get(m)); this.cars.delete(m); this.addCar(m); }
  dropHerd(b) { for (const k in this.herd) this.herd[k].list = this.herd[k].list.filter(a => a.b !== b); }
  addHerd(b) {                             // annyi állat legyen kint, ahány az udvaré
    const B = BUILDINGS[b.type]; if (!B?.animal || b.left) return; const p = PENS[B.animal], cx = b.i - HALF + b.w / 2, cz = b.j - HALF + b.d / 2;
    const H = this.herd[B.animal], mine = H.list.filter(a => a.b === b); while (mine.length > b.n) { const a = mine.pop(); H.list.splice(H.list.indexOf(a), 1); }
    for (let i = mine.length; i < b.n; i++) H.list.push({ b, cx, cz, x: cx + p.a[0] + Math.random() * (p.a[1] - p.a[0]), z: cz + p.a[2] + Math.random() * (p.a[3] - p.a[2]), h: Math.random() * 6, tx: null, wait: Math.random() * 4, phase: 0, amp: 0, head: 0, s: 0.92 + Math.random() * 0.16, y: 0 });
  }

  update(dt, simDt, cam) {
    this.t += dt; this.wild.update(dt, simDt > 0 ? 1 : 0, cam); const run = simDt > 0 ? 1 : 0, season = this.sim.season, wx = this.sim.weather;
    // gépek
    for (const [m, g] of this.cars) {
      const u = g.userData; g.position.set(m.x, 0, m.z); g.rotation.y = m.h; const roll = m.v * simDt;
      for (const [w, r] of u.wheels) w.rotation.x += roll / r;
      const hurt = m.broken || m.fix, on = m.state !== 'all' && run && !hurt; if (m.broken && !m.fix && run && Math.random() < dt * 7) this.fx.spawn('korom', m.x + Math.sin(m.h) * 0.25, 0.5, m.z + Math.cos(m.h) * 0.25, 0.08, 0.4, 0.04);
      if (m.fix && run && Math.random() < dt * 5) this.fx.spawn('erme', m.x + Math.sin(m.h) * 0.2, 0.35, m.z + Math.cos(m.h) * 0.2, (Math.random() - 0.5) * 0.8, 0.7, (Math.random() - 0.5) * 0.8, 0.35); u.body.position.y = on ? Math.sin(this.t * 34) * 0.004 + Math.sin(this.t * 7 + m.id) * 0.006 : 0; u.body.rotation.z = on ? Math.sin(this.t * 5 + m.id) * 0.012 : 0;
      if (u.imp) u.imp.position.y += ((m.work ? -0.015 : 0.12) - u.imp.position.y) * Math.min(1, dt * 5);
      if (u.reel && m.work) u.reel.rotation.x += simDt * 5;
      if (on) {
        const s = Math.sin(m.h), c = Math.cos(m.h), at = (a, b) => [m.x + s * a + c * b, m.z + c * a - s * b];
        if (Math.random() < dt * 9) { const [x, z] = at(m.type !== 'kombajn' ? 0.3 : -0.5, m.type !== 'kombajn' ? 0.07 : -0.18); this.fx.spawn('fust', x, m.type !== 'kombajn' ? 0.56 : 0.76, z, 0.05, 0.35, 0, 0.45); }
        if (m.work) {
          if (m.type === 'permetezo') { for (let i = 0; i < 2; i++) if (Math.random() < dt * 30) { const [x, z] = at(-0.82, (Math.random() - 0.5) * 0.95); this.fx.spawn('viz', x, 0.14, z, 0, -0.1, 0, 0.6); } } else if (m.type === 'tragyaszoro') { if (Math.random() < dt * 40) { const [x, z] = at(-1.15, 0); this.fx.spawn('por', x, 0.2, z, -s * 0.6 + (Math.random() - 0.5) * 2, 0.5, -c * 0.6 + (Math.random() - 0.5) * 2); } }
          else if (Math.random() < dt * 34) { const [x, z] = at(-0.6, (Math.random() - 0.5) * 0.8); this.fx.spawn('por', x, 0.06, z, (Math.random() - 0.5) * 0.3, 0.25, (Math.random() - 0.5) * 0.3); }
          if ((m.type === 'kombajn' || m.type === 'balazo') && Math.random() < dt * (m.type === 'balazo' ? 20 : 60)) { const [x, z] = at(-0.75, (Math.random() - 0.5) * 0.3); this.fx.spawn('pelyva', x, 0.3, z, -s * 0.9 + (Math.random() - 0.5) * 0.6, 0.6 + Math.random() * 0.5, -c * 0.9 + (Math.random() - 0.5) * 0.6); }
        } else if (Math.random() < dt * 5) { const [x, z] = at(-0.3, (Math.random() - 0.5) * 0.4); this.fx.spawn('por', x, 0.04, z, 0, 0.12, 0, 0.7); }
      }
    }
    // állatok
    for (const k in PENS) {
      const H = this.herd[k], p = PENS[k];
      for (const a of H.list) {
        if (a.rid) continue; if (a.back) { const dx = a.cx - a.x, dz = a.cz - a.z, d = Math.hypot(dx, dz), v = 3 * dt; if (d < 0.6) a.back = false; else { a.h += wrap(Math.atan2(dx, dz) - a.h) * Math.min(1, dt * 6); a.x += dx / d * v; a.z += dz / d * v; a.y = footing(a.x, a.z); a.phase += v * p.step * 1.3; a.amp = 0.75; continue; } }      // leszállás után magától hazaüget
        a.wait -= dt * run;
        if (a.tx === null) { a.amp += (0 - a.amp) * Math.min(1, dt * 8); if (a.wait <= 0) { a.tx = a.cx + p.a[0] + Math.random() * (p.a[1] - p.a[0]); a.tz = a.cz + p.a[2] + Math.random() * (p.a[3] - p.a[2]); } a.wantHead = a.graze ? (k === 'tyuk' || p.peck ? 0.75 + Math.sin(this.t * 9 + a.cx + a.s * 90) * 0.35 : 0.95 + Math.sin(this.t * 2.4 + a.s * 50) * 0.06) : 0; }
        else {
          const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz), dh = wrap(Math.atan2(dx, dz) - a.h); a.h += dh * Math.min(1, dt * p.turn); const v = p.sp * Math.max(0, Math.cos(dh)) * run;
          a.x += Math.sin(a.h) * v * dt; a.z += Math.cos(a.h) * v * dt; a.phase += v * dt * p.step * 1.3; a.amp += (0.75 - a.amp) * Math.min(1, dt * 6); a.wantHead = 0;
          if (d < 0.12 || a.wait < -9) { a.tx = null; a.wait = 1.5 + Math.random() * 6; a.graze = Math.random() < 0.75; }
        }
        for (const o of H.list) if (o !== a && !o.rid && o.b === a.b) { const dx = a.x - o.x, dz = a.z - o.z, r = p.r, d = Math.hypot(dx, dz); if (d < r && d > 0.001) { const f = (r - d) * dt * 1.5; a.x += dx / d * f; a.z += dz / d * f; } }
        a.x = clamp(a.x, a.cx + p.a[0], a.cx + p.a[1]); a.z = clamp(a.z, a.cz + p.a[2], a.cz + p.a[3]);
        a.head += ((a.wantHead || 0) - a.head) * Math.min(1, dt * 5); a.jump = Math.max(0, (a.jump || 0) - dt * 2); a.y = Math.sin(a.jump * Math.PI) * 0.12;
      }
    }
    this.moveDog(dt); this.moveFarmer(dt); this.petOf(this.sim.me ?? 1, this.f, this.inside, dt); this.folk.update(dt, simDt); this.crew.update(dt, simDt); this.feast.update(dt); if (wx === 'jeg' && run) for (let i = 0; i < 3; i++) if (Math.random() < dt * 60) this.fx.spawn('jeg', (Math.random() - 0.5) * 26, 3.4, clamp(cam.position.z - 14, 0, SOUTH - HALF) + (Math.random() - 0.5) * 26, 0.4, -3, 0.2, 1.2);
    for (const k in this.herd) {
      const { m, act, list } = this.herd[k]; let n = 0, last = null;
      for (const a of list.slice(0, m.instanceMatrix.count)) { const s = (a.s || 1) * (a.b?.cub && a.b !== last && !a.rid ? 0.55 : 1); last = a.b; m.setMatrixAt(n, M.compose(P.set(a.x, (a.y || 0) + 0.02 + Math.abs(Math.sin(a.phase)) * a.amp * 0.012, a.z), a.roll ? Q.setFromEuler(E.set(0, a.h, a.roll, 'YXZ')) : Q.setFromAxisAngle(UP, a.h), S.set(s, s, s))); act.array.set([a.phase, a.amp, a.head], n * 3); n++; }
      m.count = n; m.instanceMatrix.needsUpdate = true; act.needsUpdate = true;
    }
    this.moveTruck(dt); this.moveBird(dt, season, wx);
    // kéményfüst, méhek
    if (Math.random() < dt * (season === 3 ? 5 : season === 2 ? 2.5 : 1)) this.fx.spawn('fust', -0.88, 1.56, -2.1, 0.12, 0.35, 0.02, 0.8);
    for (const b of this.sim.buildings) { const q = SMOKE[b.type]; if (q && !b.left && !b.off && !b.idle && Math.random() < dt * 5) this.fx.spawn('fust', b.i - HALF + b.w / 2 + q[0], q[1], b.j - HALF + b.d / 2 + q[2], 0.1, 0.4, 0.02, 0.9); }
    if (season < 2 && !['eso', 'vihar', 'jeg'].includes(wx)) for (const b of this.sim.buildings) if (b.type === 'mehes' && !b.left && Math.random() < dt * 8) this.fx.spawn('meh', b.i - HALF + 0.3 + Math.random() * 1.4, 0.35 + Math.random() * 0.35, b.j - HALF + 0.6 + Math.random() * 0.6);
  }

  // --- lovak és kedvencek -----------------------------------------------------
  // egy szabad ló kölcsönadása; ha nincs (a karám épp átépült), egy ideiglenes jön
  lend(x, z, only) { let best = null, d = 1e9; for (const a of this.herd.lo.list) { if (a.rid || (a.b?.cub && a === this.herd.lo.list.find(o => o.b === a.b))) continue; const q = Math.hypot(a.x - x, a.z - z); if (q < d) { d = q; best = a; } } if (!best && !only) { best = { temp: true, x, z, h: 0, phase: 0, amp: 0, head: 0, y: 0, s: 1 }; this.herd.lo.list.push(best); } if (best) { best.rid = true; best.back = false; best.head = 0; } return best; }
  giveBack(a) { if (!a) return; a.rid = false; if (a.temp) this.herd.lo.list = this.herd.lo.list.filter(o => o !== a); else { a.back = true; a.tx = null; } }
  ride(a) { if (this.horse || this.driving || a.rid) return false; a.rid = true; a.back = false; a.head = 0; this.horse = a; Object.assign(this.f, { x: a.x, z: a.z, h: a.h, v: 0 }); return true; }
  unride() { const a = this.horse, f = this.f; if (!a) return; this.horse = null; for (const s of [-1, 1, 0]) { const x = f.x + Math.cos(f.h) * 0.45 * s, z = f.z - Math.sin(f.h) * 0.45 * s; if (!this.solid(x, z) || !s) { f.x = x; f.z = z; break; } } f.v = 0; this.giveBack(a); }
  // valaki kedvence: a gazdája mellett üget; hide: épp nem látszik
  petOf(who, o, hide, dt) {
    const k = this.sim.team?.p[who]?.pet, was = this.pets.get(who); if (was && (was.k !== k || hide)) { this.dropPet(who); } if (!k || hide) return; const H = this.herd['k_' + k] || this.addKind('k_' + k, petGeo[k], 24); let a = this.pets.get(who);
    if (!a) { a = { k, x: o.x - 0.5, z: o.z - 0.4, h: o.h, phase: 0, amp: 0, head: 0, y: 0, s: 1, t: Math.random() * 9 }; this.pets.set(who, a); H.list.push(a); }
    a.t += dt; const tx = o.x + Math.sin(o.h + 2.5) * 0.62, tz = o.z + Math.cos(o.h + 2.5) * 0.62, dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz); if (d > 14) { a.x = tx; a.z = tz; return; } a.run = d > (a.run ? 0.12 : 0.4); let v = 0;
    if (a.run) { v = Math.min(d > 3 ? 5.5 : 3.2, d * 3.2 + 0.3); a.x += dx / d * v * dt; a.z += dz / d * v * dt; a.h += wrap(Math.atan2(dx, dz) - a.h) * Math.min(1, dt * 9); } else a.h += wrap(Math.atan2(o.x - a.x, o.z - a.z) - a.h) * Math.min(1, dt * 3);
    a.phase += v * dt * PET[k]; a.amp += ((v ? 0.8 : 0) - a.amp) * Math.min(1, dt * 8); a.head = v ? 0 : Math.max(0, Math.sin(a.t * 0.9)) * 0.35; a.y = footing(a.x, a.z) + (k === 'nyuszi' ? Math.abs(Math.sin(a.phase * 0.35)) * 0.11 * a.amp : 0);
  }
  dropPet(who) { const a = this.pets.get(who); if (!a) return; this.pets.delete(who); const H = this.herd['k_' + a.k]; H.list = H.list.filter(o => o !== a); }

  // hívás és maradj; home: hazamegy az udvarra
  yard() { const b = this.sim.buildings.find(q => q.type === 'kutyahaz' && !q.left); return b ? [b.i - HALF + 0.5, b.j - HALF + 1.1] : [-0.25, 1.4]; }      // a kutya helye: az óla, ha van
  stay(home) { const d = this.dog; this.come = false; this.dogHome = home ? null : shown(d.x, d.z, 2) ? [d.x, d.z] : [clamp(d.x, -11, 11), clamp(d.z, -12, SOUTH - 2)]; [d.tx, d.tz] = home ? this.yard() : [d.x, d.z]; d.wait = 4; }
  moveDog(dt) {
    const d = this.dog, f = this.f; let tx = d.tx, tz = d.tz, sp = 0.9; const df = Math.hypot(f.x - d.x, f.z - d.z);
    d.belly = Math.max(0, (d.belly || 0) - dt); const flop = d.belly > 0.25 ? 2.6 : 0; d.roll = (d.roll || 0) + (flop - (d.roll || 0)) * Math.min(1, dt * 7); if (d.roll < 0.02) d.roll = 0;
    if (d.belly > 0) { d.amp *= 1 - Math.min(1, dt * 6); d.phase += dt * 9; d.y = footing(d.x, d.z) + Math.sin(Math.min(d.roll, 1.57)) * 0.12; return; }      // hanyatt fekszik, vakarni kell
    if (d.hunt > 0 && this.folk.fox) { d.hunt -= dt; tx = this.folk.fox.x; tz = this.folk.fox.z; const a = Math.atan2(tx - d.x, tz - d.z); d.h += wrap(a - d.h) * Math.min(1, dt * 8); const nx = d.x + Math.sin(d.h) * 3 * dt, nz = d.z + Math.cos(d.h) * 3 * dt; if (shown(nx, nz, 1) || !shown(d.x, d.z, 1)) { d.x = nx; d.z = nz; } d.phase += dt * 60; d.amp = 1; d.y = footing(d.x, d.z) + Math.abs(Math.sin(d.phase * 0.5)) * 0.06; return; }
    if (!this.walking && this.come) this.stay(true); const come = this.come && this.walking, still = come && !this.driving && f.v < 0.15, side = still ? 0.75 : 2.6;     // ha a gazda megáll, elé ül
    if (come) { const far = this.driving ? 1.15 : 0.52; tx = f.x + Math.sin(f.h - side) * far; tz = f.z + Math.cos(f.h - side) * far; sp = df > 4 ? 5 : df > 1.6 ? 2.6 : 1.4; if (df > 22) { d.x = tx; d.z = tz; } }
    else { d.wait -= dt; if (d.wait < 0) { d.wait = 3 + Math.random() * 7; const [hx, hz] = this.dogHome || this.yard(); d.tx = hx + (Math.random() - 0.5) * 4.5; d.tz = hz + (Math.random() - 0.5) * 2.2; } }
    const dx = tx - d.x, dz = tz - d.z, l = Math.hypot(dx, dz), go = l > (come ? 0.22 : 0.1);
    if (go) { d.h += wrap(Math.atan2(dx, dz) - d.h) * Math.min(1, dt * 7); const v = Math.min(sp, l * 4); d.x += dx / l * v * dt; d.z += dz / l * v * dt; d.phase += v * dt * 22; }
    else if (still) d.h += wrap(Math.atan2(f.x - d.x, f.z - d.z) - d.h) * Math.min(1, dt * 6);
    d.amp += ((go ? 1 : 0) - d.amp) * Math.min(1, dt * 8); d.head = go ? 0 : Math.sin(this.t * 1.3) * 0.12; d.y = footing(d.x, d.z) + Math.abs(Math.sin(d.phase * 0.5)) * d.amp * 0.05;
  }

  // aki az áthelyezett birtokrészen állt, a tanya szélére kerül
  ashore() { for (const a of [this.f, this.dog]) if (!shown(a.x, a.z, 0.25) && this.solid(a.x, a.z)) { a.x = Math.sign(a.x) * (HALF - 0.6); if (this.solid(a.x, a.z)) [a.x, a.z] = this.f.home; a.y = footing(a.x, a.z); } }
  // --- séta ---------------------------------------------------------------
  solid(x, z) {
    if (inStreet(x, z)) return !this.utca || this.utca.solid(x, z); const w = wingAt(x, z, 0.25); if (w && !shown(x, z)) return this.wingSolid(w, x, z);
    if (!w && !shown(x, z, 0.25) && !(inStreet(x, z + 0.25) && shown(x - 0.25, z) && shown(x + 0.25, z))) return true;
    if (bridgeHeight(x, z) !== null) return false;
    if (waterField(x, z).w < 0.02) return true;
    const i = toTile(x), j = toTile(z), c = this.sim.cell(i, j);
    if (!inMap(i, j) || !c || !c.type) return false;
    const lx = x - (c.i - HALF + c.w / 2), lz = z - (c.j - HALF + c.d / 2), box = (a, b, e, f) => lx > a && lx < b && lz > e && lz < f;
    switch (c.type) {
      case 'fa': return false;
      case 'szikla': return Math.hypot(lx, lz) < 0.36;
      case 'banya': return box(-0.85, 0.85, -0.85, 0.2);
      case 'haz': return box(-1.3, 1.3, -0.85, 0.42);
      case 'gepszin': return box(-2.5, 2.5, -1.0, -0.65) || Math.abs(lx) > 2.2;
      case 'tyuk': return box(-1.25, 0.05, -1.35, -0.35);
      case 'juh': return box(-1.95, 0.45, -1.4, -0.3);
      case 'tehen': return box(-1.8, 1.8, -1.9, -0.45);
      case 'kecske': return box(-1.3, 0.2, -1.35, -0.45);
      case 'diszno': return box(-1.9, 0.5, -1.4, -0.45);
      case 'lo': return box(-1.75, 1.75, -1.9, -0.78);
      case 'madarijeszto': case 'lampa': case 'hinta': return false;
      case 'szokokut': return Math.hypot(lx, lz) < 0.8;
      case 'lekvaros': return box(-1.35, 0.35, -0.8, 0.45) || Math.hypot(lx - 0.88, lz + 0.15) < 0.4;
      case 'orlo': return box(-1.35, 0.35, -0.8, 0.45);
      case 'kemence': return box(-1.35, 0.25, -0.8, 0.45) || Math.hypot(lx - 0.8, lz + 0.1) < 0.5;
      case 'sajt': return box(-1.35, 0.45, -0.8, 0.45);
      case 'malom': return Math.hypot(lx, lz) < 0.78;
      case 'bala': case 'viragos': case 'silo': case 'gemes': return Math.abs(lx) < c.w / 2 - 0.02 && Math.abs(lz) < c.d / 2 - 0.02;
      case 'mehes': return Math.abs(lz) < 0.25;
      default: return c.type.startsWith('kert_') ? inOrchard(lx, lz, c.type.slice(5)) : BLOCK[c.type] ? BLOCK[c.type].some(q => box(...q)) : Math.hypot(lx, lz) < 0.3;
    }
  }
  // a tanya oldalához illesztett szőlőhegy, erdő és tó; a széle fal, kivéve ahol egy szinten folytatódik
  wingSolid(b, x, z) {
    if (b.left) return true; const u = wingU(b, x), v = wingV(b, z), [hu, hv] = HUT[b.type], y = ground(x, z), step = d => { const g = ground(x, z + d); return g === null || Math.abs(g - y) > 0.4; }; if (u > b.w - 0.25 || (v < 0.25 && step(-0.5)) || (v > b.d - 0.25 && step(0.5))) return true;
    if (b.type === 'to') return !(u > JETTY[0] && u < JETTY[1] && v > JETTY[2] && v < JETTY[3]) && y < WATER_Y + 0.06;
    return (b.type === 'szolo' ? Math.abs(u - hu) < 0.78 && Math.abs(v - hv) < 0.98 : Math.abs(u - hu) < 0.88 && Math.abs(v - hv) < 0.7 || inWood(u, v, b));
  }
  // a talaj magassága, a tó stégjével együtt
  floor(x, z) {
    const b = wingAt(x, z); if (b?.type === 'to') { const u = wingU(b, x), v = wingV(b, z); if (u > JETTY[0] && u < JETTY[1] && v > JETTY[2] && v < JETTY[3]) return 0.06; } return footing(x, z);
  }
  // merre induljon, aki a patak túlpartjára tart: előbb a hídfőhöz, aztán át a hídon
  via(x, z, tx, tz) {
    const bank = (x, z) => { const w = wingAt(x, z); return sideOf(w ? wingEdge(w) : x, z); }, a = bank(x, z), b = bank(tx, tz); if (a === b && bridgeHeight(x, z) === null) return [tx, tz];
    const e = this.ends ||= bridgeEnds().map(q => ({ ...q, side: streamInfo(q.x, q.z).side })), far = e.find(q => q.side === b) || e[1], near = e.find(q => q !== far); if (bridgeHeight(x, z) !== null) return Math.hypot(far.x - x, far.z - z) < 0.3 ? [tx, tz] : [far.x, far.z];
    return a === b ? [tx, tz] : Math.hypot(near.x - x, near.z - z) < 0.3 ? [far.x, far.z] : [near.x, near.z];
  }
  // kerülőút sűrű rácson, annak, aki elakadt; ha nincs, null
  detour(x, z, tx, tz) {
    const D = 0.35, W = 90, key = (a, b) => (b + 60) * W * 4 + a + W, ga = Math.round((tx - x) / D), gb = Math.round((tz - z) / D), from = new Map([[key(0, 0), null]]), open = [[0, 0, 0, 0]]; let n = 0;
    while (open.length && n++ < 5000) {
      let k = 0; for (let i = 1; i < open.length; i++) if (open[i][3] < open[k][3]) k = i; const [a, b, g] = open[k]; open[k] = open[open.length - 1]; open.pop();
      if (Math.abs(a - ga) <= 1 && Math.abs(b - gb) <= 1) { const out = [[tx, tz]]; for (let q = [a, b]; q; q = from.get(key(...q))) out.unshift([x + q[0] * D, z + q[1] * D]); return out.slice(1); }
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const p = a + i, q = b + j, c = key(p, q); if (from.has(c) || this.solid(x + p * D, z + q * D) || (i && j && (this.solid(x + a * D, z + q * D) || this.solid(x + p * D, z + b * D)))) continue; from.set(c, [a, b]); const d = g + Math.hypot(i, j); open.push([p, q, d, d + Math.hypot(p - ga, q - gb)]); }
    }
    return null;
  }
  pen(x, z) { const c = this.sim.cell(toTile(x), toTile(z)); return c && PENS[c.type] ? c : null; }
  moveFarmer(dt) {
    const f = this.f, u = f.mesh.userData, H = this.horse; let want = 0; f.mesh.visible = !this.driving; if (H && !this.herd.lo.list.includes(H)) { this.horse = null; f.v = 0; } if (this.driving) { const m = this.driving; Object.assign(f, { x: m.x, z: m.z, h: m.h, v: Math.max(0, m.v), y: 0 }); return; }
    if (this.walking && this.input) {
      const [ix, iz, yaw, run] = this.input, l = Math.min(1, Math.hypot(ix, iz));
      if (l > 0.08) {
        const a = Math.atan2(ix, iz) + yaw; f.h += wrap(a - f.h) * Math.min(1, dt * (H ? 6 : 10)); want = l * (H ? run ? 5 : 3 : run ? 2.7 : 1.5);
      }
    } else if (!this.walking) { f.wait = (f.wait ?? 3) - dt; if (f.wait < 0) { f.wait = 5 + Math.random() * 8; f.gx = f.home[0] + Math.random() * 3; f.gz = f.home[1] + Math.random() * 1.6; }
      if (f.gx !== undefined) { const dx = f.gx - f.x, dz = f.gz - f.z, l = Math.hypot(dx, dz); if (l > 8) { f.x = f.gx; f.z = f.gz; } else if (l > 0.12) { f.h += wrap(Math.atan2(dx, dz) - f.h) * Math.min(1, dt * 6); want = 0.7; } } }
    f.v += (want - f.v) * Math.min(1, dt * (H ? 3.5 : 9));
    const sx = Math.sin(f.h) * f.v * dt, sz = Math.cos(f.h) * f.v * dt, was = this.pen(f.x, f.z);
    if (f.v > 0.2 && Math.abs(f.x - BRIDGE.x) < 2.2 && Math.abs(f.z - BRIDGE.z) < 2.2) {      // a keskeny híd magához igazítja, aki rá akar menni
      const c = Math.cos(BRIDGE.a), s = Math.sin(BRIDGE.a), dx = f.x - BRIDGE.x, dz = f.z - BRIDGE.z, along = -dx * s + dz * c, off = dx * c + dz * s, go = -sx * s + sz * c; if (Math.abs(along) < BRIDGE.len / 2 + 0.6 && Math.abs(off) < 0.75 && Math.abs(go) > Math.abs(sx * c + sz * s) * 0.8 && (Math.abs(along) < BRIDGE.len / 2 || go * along < 0)) { const q = clamp(-off, -Math.abs(go) * 1.6, Math.abs(go) * 1.6); f.x += c * q; f.z += s * q; }
    }
    if (!this.solid(f.x + sx, f.z) || this.solid(f.x, f.z)) f.x = clamp(f.x + sx, edge.x0 + 0.3, edge.x1 - 0.3); if (!this.solid(f.x, f.z + sz) || this.solid(f.x, f.z)) f.z = clamp(f.z + sz, edge.z0 + 0.3, edge.z1 - 0.3);
    for (const [x, z] of this.trees?.() || []) { const dx = f.x - x, dz = f.z - z, d = Math.hypot(dx, dz); if (d < 0.2 && d > 0.001) { f.x = x + dx / d * 0.2; f.z = z + dz / d * 0.2; } }
    if (this.pen(f.x, f.z) !== was && f.hop <= 0) f.hop = 1;                       // átugrik a kerítésen
    f.hop = Math.max(0, f.hop - dt * 2.1);
    const g = this.floor(f.x, f.z); f.y += (g - f.y) * Math.min(1, dt * 14);
    if (this.horse) {                        // nyeregben: a ló lép, a gazda ül
      const y = f.y + Math.sin(f.hop * Math.PI) * 0.42; Object.assign(H, { x: f.x, z: f.z, h: f.h, y }); H.phase += f.v * dt * 9 * 1.3 * 0.75; H.amp += (Math.min(1, f.v * 0.35) - H.amp) * Math.min(1, dt * 8); f.mesh.position.set(f.x, y + SADDLE + Math.abs(Math.sin(H.phase)) * H.amp * 0.035, f.z); f.mesh.rotation.y = f.h; seat(f.mesh); u.body.rotation.z = 0; u.head.rotation.y = 0; if (this.sign) this.signal(dt); if (Math.floor(H.phase / Math.PI) !== H.beat) { H.beat = Math.floor(H.phase / Math.PI); this.step = f.v > 0.3; } return;
    }
    if (this.walking && Math.floor((f.phase + f.v * dt * 9.5) / Math.PI) !== Math.floor(f.phase / Math.PI)) this.step = true;
    f.phase += f.v * dt * 9.5; const sw = Math.sin(f.phase) * Math.min(0.85, f.v * 0.5);
    f.mesh.position.set(f.x, f.y + 0.02 + Math.sin(f.hop * Math.PI) * 0.42 + Math.abs(Math.sin(f.phase)) * Math.min(1, f.v) * 0.018, f.z); f.mesh.rotation.y = f.h;
    u.ll.rotation.x = sw; u.rl.rotation.x = -sw; u.la.rotation.x = -sw * 0.9 - f.hop; u.ra.rotation.x = sw * 0.9 - f.hop; u.la.rotation.z = -0.1; u.ra.rotation.z = 0.1; u.ll.rotation.z = u.rl.rotation.z = 0; if (this.sign) this.signal(dt); u.head.rotation.y = this.walking ? 0 : Math.sin(this.t * 0.6) * 0.4; u.body.rotation.z = Math.sin(f.phase) * 0.03;
    if (this.pet > 0) { this.pet -= dt; if (this.walking) u.ra.rotation.x = -1.5 + Math.sin(this.t * 14) * 0.2; }
  }
  signal(dt) { const s = this.sign; s.t += dt; if (s.t > (s.k === 'tanc' ? 4 : 2.4) || (s.k === 'tanc' && this.f.v > 0.4)) this.sign = null; else if (s.k !== 'tanc' || !this.horse) gesture(this.f.mesh, s.k, s.t); }
  // mi van a gazda közelében, amivel kezdeni lehet valamit
  nearby() {
    const f = this.f, got = {}; if (this.horse) return [{ kind: 'leszallo', d: 0 }]; if (this.folk.cast) return [{ kind: 'horgasz', up: this.folk.cast.up, on: true, d: 0 }];      // horgászat közben az F gomb a kapásé
    const tryIt = (d, r, o) => { const k = o.species === 'puli' ? 'puli' : o.kind; if (d < r && d < (got[k]?.d ?? 1e9)) got[k] = { ...o, d }; };
    for (const k in PENS) for (const a of this.herd[k].list) tryIt(Math.hypot(a.x - f.x, a.z - f.z) * 0.6, 0.45, { kind: 'pet', a, b: a.b, species: k });
    { const L = this.herd.lo.list; for (const a of L) if (!a.rid && a.b && !(a.b.cub && a === L.find(o => o.b === a.b))) tryIt(Math.hypot(a.x - f.x, a.z - f.z) * 0.5, 0.45, { kind: 'lovagol', a }); }
    const dog = Math.hypot(this.dog.x - f.x, this.dog.z - f.z); if (dog < 1.3) tryIt(0.95, 1, { kind: 'pet', a: this.dog, species: 'puli' });      // mindig kéznél van, de a többi teendő előbbre való
    this.folk.nearby(tryIt);
    this.feast.nearby(tryIt); for (const m of this.sim.machines) tryIt(Math.hypot(m.x - f.x, m.z - f.z) * 0.8, 0.9, m.broken || m.fix || m.by ? { kind: 'gepek' } : { kind: 'vezet', m });
    const c = this.sim.cell(toTile(f.x), toTile(f.z)), c2 = this.sim.cell(toTile(f.x + Math.sin(f.h) * 0.7), toTile(f.z + Math.cos(f.h) * 0.7)); const fl = c?.tiles ? c : c2?.tiles ? c2 : null; if (fl) tryIt(0.8, 1, { kind: 'tabla', f: fl });
    const yard = this.pen(f.x, f.z); if (yard?.n && !yard.fed && !yard.left) tryIt(0.35, 1, { kind: 'etet', b: yard });
    let tree = null, td = 1.15; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const q = this.sim.cell(toTile(f.x) + a, toTile(f.z) + b); if (!NATURE[q?.type] || q.left) continue; const e = Math.hypot(q.i - HALF + 0.5 - f.x, q.j - HALF + 0.5 - f.z); if (e < td) { td = e; tree = q; } } if (tree) tryIt(td * 0.6, 1, { kind: 'vag', b: tree });
    if (Math.hypot(f.x + 1.5, f.z + 1.6) < 1.5) { tryIt(0.65, 1, { kind: 'otthon' }); tryIt(0.7, 1, { kind: 'haz' }); }
    return Object.values(got).sort((a, b) => a.d - b.d).slice(0, 3);
  }
  // felszállás és leszállás
  mount(m) { this.driving = m; }
  dismount() {
    const m = this.driving, f = this.f; if (!m) return; this.driving = null; const s = Math.sin(m.h), c = Math.cos(m.h);
    for (const [a, b] of [[-0.62, 0], [0.62, 0], [0, -1.1], [0, 1.1], [-1, 0.6], [1, -0.6], [0, 0]]) { const x = m.x + c * -a + s * b, z = m.z + s * a + c * b; if (!this.solid(x, z) || (!a && !b)) { Object.assign(f, { x, z, v: 0, y: footing(x, z), h: m.h }); break; } }
  }
  doPet(n) {
    this.pet = 1; n.a.wait = 2; if (n.species === 'puli') { n.a.belly = 1.9; } else { n.a.jump = 1; n.a.tx = null; }
    for (let i = 0; i < 7; i++) this.fx.spawn('sziv', n.a.x + (Math.random() - 0.5) * 0.3, (n.a.y || 0) + 0.45, n.a.z + (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.4, 0.5, (Math.random() - 0.5) * 0.4); }

  // --- teherautó: az út végéről begurul, rakodik, elviszi az árut -----------
  moveTruck(dt) {
    if (this.truckT < 0) return; const T = this.truck, s0 = this.truckT; this.truckT += dt; T.visible = true;
    const len = 12.2, arc = 4.6, v = 2.6, total = len / v + arc / v + 1.6 + len / v; let s = this.truckT * v; const stop = len + arc * 0.5; if (s > stop) s = Math.max(stop, s - 1.6 * v);
    const at = q => { if (q < len) return [13.4 - q, 1.26]; q -= len; if (q < arc) { const a = q / arc * Math.PI * 1.45 - Math.PI * 0.225, r = 0.78; return [0.62 - Math.sin(a) * r - 0.03, 1.5 - Math.cos(a) * r * 0.78]; } q -= arc; return [1.2 + q, 1.76]; };
    const a = at(Math.max(0, s - 0.2)), b = at(s + 0.2), p = at(s); T.position.set((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2); const h = Math.atan2(b[0] - a[0], b[1] - a[1]); T.rotation.y += wrap(h - T.rotation.y) * Math.min(1, dt * 9); if (s0 === 0) T.rotation.y = -Math.PI / 2;
    const going = s > stop + 0.01; T.userData.load.visible = going; for (const [w, r] of T.userData.wheels) w.rotation.x += (s < stop - 0.01 || going) ? v * dt / r : 0; T.scale.setScalar(clamp(Math.min(this.truckT * 3, (13.6 - p[0]) * 2.5), 0.01, 1)); if (Math.random() < dt * 10) this.fx.spawn('por', T.position.x, 0.04, T.position.z, 0, 0.15, 0, 0.8);
    if (this.truckT > total || (going && p[0] > 13.6)) { this.truckT = -1; T.visible = false; }
  }
  moveBird(dt, season, wx) {
    const on = season !== 3 && wx !== 'vihar' && wx !== 'jeg' && this.sim.has('golya'); this.bird.visible = on; if (!on) return;
    const t = this.t * 0.16; this.bird.position.set(Math.cos(t) * 9.5, 4.6 + Math.sin(t * 2.3) * 0.7, Math.sin(t) * 8); this.bird.rotation.set(0, -t, 0.28 + Math.sin(this.t * 0.8) * 0.06); this.bird.scale.setScalar(1.5);
  }
}
