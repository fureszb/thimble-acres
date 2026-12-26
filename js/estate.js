// Gyümölcsöskertek: a telkükön állnak, a képük az évszakot követi.
import * as THREE from 'three';
import { Kit, matProp, matTree, depthTree, reseed } from './kit.js';
import { FRUITS } from './data.js';

const PI = Math.PI, fa = '#8a6242', fa2 = '#a9835a', M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const at = (x, y, z, ry, s, sy = s) => M4.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, ry), S.set(s, sy, s));
const many = (g, geo, mat, list, depth) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); list.forEach((a, i) => m.setMatrixAt(i, at(...a))); m.count = list.length; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; if (depth) m.customDepthMaterial = depth; g.add(m); return m; };
const memo = {}, once = (k, f) => memo[k] ||= f();

// --- gyümölcsöskert: 4×2 csempe, gyümölcsönként más fa ----------------------
const TREES = [[-1.42, -0.42], [-0.47, -0.46], [0.47, -0.42], [1.42, -0.46], [-1.38, 0.5], [-0.45, 0.46], [0.5, 0.5]], ROWS = [-0.42, 0.42];
const FORM = { dio: [1.2, 1.12], korte: [0.86, 1.12], cseresznye: [0.98, 1.14], meggy: [0.9, 0.92], szilva: [0.92, 1.02], kajszi: [0.98, 0.9], barack: [0.9, 0.86] };      // szélesség, magasság
export const inOrchard = (x, z, k) => FRUITS[k].bush ? ROWS.some(r => Math.abs(z - r) < 0.14) && Math.abs(x) < 1.75 : TREES.some(([a, b]) => Math.hypot(x - a, z - b) < 0.16);
const berry = (k, id, c, x, y, z) => {
  if (id === 'korte') { k.ball(0.042, c, x, y, z, { seg: 7, seg2: 6 }); k.ball(0.026, c, x, y + 0.045, z, { seg: 6, seg2: 5 }); } else if (id === 'cseresznye' || id === 'meggy') for (const s of [-1, 1]) k.ball(0.026, c, x + s * 0.026, y - (s > 0 ? 0.012 : 0), z, { seg: 6, seg2: 5, vary: 0.1 });
  else k.ball(id === 'szilva' ? 0.034 : id === 'dio' ? 0.036 : 0.042, c, x, y, z, { seg: 6, seg2: 5, s: id === 'szilva' ? [0.85, 1.25, 0.85] : 1, vary: 0.12 });
};
const fruitGeo = id => once('f' + id, () => { reseed(77); const k = new Kit(), F = FRUITS[id], c = id === 'dio' ? '#8f9a4a' : F.color; if (F.bush) for (let i = 0; i < 26; i++) { const a = i * 2.4, e = (i % 6) / 6 * 1.2; k.ball(id === 'malna' ? 0.026 : 0.02, c, Math.cos(a) * 0.2, 0.12 + e * 0.24, Math.sin(a) * 0.17, { seg: 6, seg2: 4, vary: 0.14 }); if (id === 'ribizli') k.ball(0.017, c, Math.cos(a) * 0.2, 0.085 + e * 0.24, Math.sin(a) * 0.17, { seg: 5, seg2: 4 }); } else for (let i = 0; i < 22; i++) { const a = i * 2.4, e = (i % 7) / 7 * 1.3 - 0.35, r = 0.34; berry(k, id, c, Math.cos(a) * Math.cos(e) * r * 1.1, 0.71 + Math.sin(e) * r * 0.9, Math.sin(a) * Math.cos(e) * r); } return k.geo(); });
export function orchardBase(k, id) {
  const F = FRUITS[id]; k.fence(-1.92, -0.92, 1.92, -0.92); k.fence(-1.92, -0.92, -1.92, 0.92); k.fence(1.92, -0.92, 1.92, 0.92); k.fence(-1.92, 0.92, 0.7, 0.92); k.fence(1.3, 0.92, 1.92, 0.92);
  if (F.bush) for (const z of ROWS) { k.box(3.5, 0.035, 0.34, '#7a5a3c', 0, 0.02, z); if (id === 'malna') { for (let i = 0; i < 5; i++) k.box(0.05, 0.62, 0.05, fa, -1.7 + i * 0.85, 0, z); for (const y of [0.3, 0.55]) k.rod([-1.7, y, z], [1.7, y, z], 0.007, '#8b9196', { seg: 3 }); } } else for (const [x, z] of TREES) k.cyl(0.19, 0.21, 0.02, '#7a5a3c', x, 0.025, z, { seg: 12 });
  if (!F.bush) { k.box(0.34, 0.17, 0.25, fa2, 1.4, 0.03, 0.5); for (let i = 0; i < 6; i++) berry(k, id, F.color, 1.3 + (i % 3) * 0.1, 0.22, 0.45 + (i / 3 | 0) * 0.1); for (const s of [-1, 1]) k.rod([0.93 + s * 0.09, 0, 0.36], [0.93 + s * 0.05, 0.85, 0.02], 0.016, fa); for (let i = 0; i < 5; i++) k.rod([0.85, 0.12 + i * 0.15, 0.32 - i * 0.055], [1.01, 0.12 + i * 0.15, 0.32 - i * 0.055], 0.011, fa2); }
}
function orchard(g, id, treeGeo) {
  const F = FRUITS[id], [w, h] = FORM[id] || [1, 1], list = F.bush ? ROWS.flatMap((z, r) => Array.from({ length: 7 }, (_, i) => [-1.5 + i * 0.5, 0.03, z, i * 1.7 + r, id === 'malna' ? 0.85 : 1, id === 'malna' ? 1.7 : 1.05])) : TREES.map(([x, z], i) => { const q = 0.9 + (i % 3) * 0.07; return [x, 0.03, z, i * 1.9, w * q, h * q]; });
  many(g, once(F.bush ? 'bokor' : 'fa', () => { reseed(F.bush ? 505 : 808); return treeGeo[F.bush ? 'bokor' : 'gyumolcs'](); }), matTree, list, depthTree); const f = many(g, fruitGeo(id), matProp, list); g.userData.anim = (t, dt, w2, season) => { f.visible = season === F.season; };
}

export const BASE = Object.fromEntries(Object.keys(FRUITS).map(id => ['kert_' + id, k => orchardBase(k, id)]));
// a mozgó, példányosított részek az alapmodellre
export const dress = (g, type, treeGeo) => orchard(g, type.slice(5), treeGeo);
