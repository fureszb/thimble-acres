// Ami az ünnepekből a tanyán látszik: elrejtett hímes tojások, zászlófüzér, karácsonyi fények.
import * as THREE from 'three';
import { N, footing, tileX } from './map.js';
import { Kit, mesh, matProp } from './kit.js';

const M = new THREE.Matrix4(), PAINT = [['#c8202c', '#fbf6ea'], ['#3f6bb8', '#f1c53a'], ['#e8892b', '#fbf6ea'], ['#7a3f98', '#f1c53a']];
const egg = ([a, b]) => { const k = new Kit(); k.ball(0.13, a, 0, 0.15, 0, { s: [0.9, 1.25, 0.9], seg: 16, seg2: 12 }); k.cyl(0.121, 0.121, 0.03, b, 0, 0.14, 0, { seg: 18 }); for (let i = 0; i < 6; i++) k.ball(0.018, b, Math.cos(i * 1.05) * 0.092, 0.225, Math.sin(i * 1.05) * 0.092, { seg: 6, seg2: 5 }); return k.geo(); };

export class Feast {
  constructor(scene, sim, fx, life) {
    Object.assign(this, { sim, fx, life }); this.eggs = PAINT.map(c => { const m = new THREE.InstancedMesh(egg(c), matProp, 6); m.count = 0; m.castShadow = true; m.frustumCulled = false; scene.add(m); return m; });
    const k = new Kit(), col = ['#ffd86b', '#ff6a5a', '#7ec8ff', '#8fe08a'];      // égősor a ház, a kút és a gépszín között
    for (const [a, b, n] of [[[-0.1, 1.16, -1.0], [2.15, 1.14, -0.75], 14], [[-2.95, 1.14, -1.0], [-2.5, 1.28, 0.6], 10], [[2.15, 1.14, -0.75], [6.9, 1.14, -0.75], 26]]) { const at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 0.2, a[2] + (b[2] - a[2]) * t]; for (let i = 0; i < n; i++) { const p = at((i + 0.5) / n); k.rod(at(i / n), at((i + 1) / n), 0.006, '#2c4a35', { seg: 4 }); k.ball(0.032, col[i % 4], p[0], p[1] - 0.04, p[2], { glow: true, vary: 0, seg: 8, seg2: 6 }); } }
    this.lights = mesh(k.build()); this.lights.visible = false; scene.add(this.lights); this.place(); sim.on('fest', () => this.place()).on('egg', c => { const [x, y, z] = this.at(c); for (let i = 0; i < 12; i++) this.fx.spawn(i % 2 ? 'sziv' : 'erme', x, y + 0.2, z, (Math.random() - 0.5) * 0.9, 0.9, (Math.random() - 0.5) * 0.9, 0.7); this.place(); });
  }
  at(c) { const x = tileX(c % N), z = tileX(c / N | 0); return [x, footing(x, z), z]; }
  place() { const l = this.sim.fest?.eggs || [], n = [0, 0, 0, 0]; this.key = l.join(); for (const c of l) { const q = c % 4, [x, y, z] = this.at(c); if (n[q] < 6) this.eggs[q].setMatrixAt(n[q]++, M.makeRotationY(c).setPosition(x, y, z)); } this.eggs.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = true; }); }
  nearby(tryIt) { const f = this.life.f; for (const c of this.sim.fest?.eggs || []) { const [x, , z] = this.at(c); tryIt(Math.hypot(x - f.x, z - f.z) * 0.5, 0.6, { kind: 'himes', c }); } }
  // melyik tojásra koppintottak
  pick(ray, mode) { let best = null; const v = new THREE.Vector3(); for (const c of this.sim.fest?.eggs || []) { const [x, y, z] = this.at(c), d = ray.distanceToPoint(v.set(x, y + 0.15, z)), r = Math.max(0.22, v.distanceTo(ray.origin) * 0.016); if (d < r && (!best || d < best[1])) best = [c, d]; } return best && best[0]; }
  update(dt) {
    const q = this.sim.fest; this.lights.visible = q?.id === 'karacsony'; if ((q?.eggs || []).join() !== this.key) this.place();
    if (q?.eggs?.length && Math.random() < dt * 1.6) { const [x, y, z] = this.at(q.eggs[Math.floor(Math.random() * q.eggs.length)]); this.fx.spawn('erme', x + (Math.random() - 0.5) * 0.2, y + 0.35, z, 0, 0.5, 0, 0.6); }      // néha megcsillan egy
  }
}
