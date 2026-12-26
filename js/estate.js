// A tanya zöld birtokrészei: gyümölcsöskertek, szőlőhegy, erdő, halastó. A telkükön állnak, a képük a szimuláció állapotát követi.
import * as THREE from 'three';
import { Kit, mesh, matProp, matTree, depthTree, reseed, rnd } from './kit.js';
import { FRUITS, PIECES } from './data.js';
import { hash, smooth, clamp } from './map.js';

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

// --- szőlőhegy ---------------------------------------------------------------
const VINES = []; for (let r = 0; r < 6; r++) for (let i = 0; i < 6; i++) if (!(r > 3 && i < 2)) VINES.push([-1.95 + r * 0.78, 0.07, -1.35 + i * 0.54, (hash(r, i) - 0.5) * 0.14 + (r % 2 ? PI : 0), 0.95 + hash(i, r) * 0.16]);
export function szoloBase(k) {
  for (let r = 0; r < 6; r++) { const x = -1.95 + r * 0.78, cut = r > 3; k.box(0.36, 0.05, cut ? 2.2 : 3.3, '#8a6644', x, 0.02, cut ? 0.55 : 0, { bev: 0.02 }); }
  for (let i = 0; i < 34; i++) k.blob(0.09 + rnd() * 0.05, ['#b5aa98', '#938a7c', '#c9bda6'][i % 3], -2.35 + i * 0.142, 0.07 + (i % 2) * 0.09, -1.84, { det: 1, rough: 0.2, s: [1.2, 0.85, 0.8] });      // terméskő támfal
  const x = 1.62, z = -1.22; k.box(1.3, 0.62, 0.95, '#f6f1e6', x, 0, z); k.box(1.34, 0.14, 0.99, '#b5aa98', x, 0, z); k.gable(1.3, 0.95, 0.42, '#f6f1e6', x, 0.62, z); k.roof(1.3, 0.97, 0.48, '#c9a765', x, 0.6, z, { rows: 5, over: 0.1 }); k.box(0.36, 0.44, 0.05, '#4d7a3c', x - 0.25, 0.02, z + 0.48); k.window(0.2, 0.18, x + 0.3, 0.3, z + 0.49, 0, '#4d7a3c');
  for (const a of [0.95, 1.4]) { k.cyl(0.16, 0.16, 0.34, fa, a, 0, -0.5, { r: [PI / 2, 0, 0], seg: 14 }); for (const s of [-0.12, 0, 0.12]) k.cyl(0.168, 0.168, 0.022, '#54565c', a, 0.16, -0.5 + s, { r: [PI / 2, 0, 0], seg: 14 }); } k.cyl(0.19, 0.16, 0.2, fa2, 1.95, 0.02, -0.5, { seg: 14 }); for (let i = 0; i < 9; i++) k.ball(0.05, i % 3 ? '#6a3b86' : '#7d4a9c', 1.95 + (rnd() - 0.5) * 0.24, 0.22 + rnd() * 0.04, -0.5 + (rnd() - 0.5) * 0.24, { seg: 6, seg2: 4 });
}
function szolo(g, models) {
  many(g, once('vine', () => { reseed(12); return models.vineGeo(); }), matTree, VINES, depthTree); const f = many(g, once('grape', () => { reseed(14); return models.grapeGeo(); }), matProp, VINES); let shown = -1;
  g.userData.live = (b, s) => {            // a fürtök nyár közepétől látszanak, szüretkor fogynak
    const P = PIECES.szolo, d = s.dayOfSeason, size = s.season === 1 ? smooth(4, 12, d) : s.season === 2 && d <= P.to ? 1 : 0, part = s.season === 2 ? 1 - clamp((d - 1 + s.time - P.from) / (P.to - P.from), 0, 1) : 1, key = Math.round(size * 12) * 100 + Math.round(part * 40); if (key === shown) return; shown = key;
    const n = size ? Math.round(VINES.length * part) : 0; for (let i = 0; i < n; i++) { const [x, y, z, r, q] = VINES[i]; f.setMatrixAt(i, at(x, y, z, r, Math.max(0.01, size) * q, q)); } f.count = n; f.instanceMatrix.needsUpdate = true;
  };
}

// --- erdő ----------------------------------------------------------------------
const WOOD = []; for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { const h = hash(i * 3.7 + 1, j * 2.1 + 4), x = -2.05 + i * 0.82 + (hash(i, j) - 0.5) * 0.36, z = -1.55 + j * 0.76 + (hash(j, i + 9) - 0.5) * 0.3; if (x > 0.65 && z > 0.05) continue; WOOD.push({ k: h < 0.46 ? 'fenyo' : h < 0.84 ? 'akac' : 'nyar', a: [x, 0.02, z, h * 40, 0.72 + hash(i + 5, j) * 0.36], o: hash(i * 1.9, j * 5.3) }); }
export const inWood = (x, z, b) => WOOD.some(t => t.o < 0.12 + b.p.health / 100 * 0.88 && Math.hypot(x - t.a[0], z - t.a[2]) < 0.13);
export function erdoBase(k) {
  for (let i = 0; i < 26; i++) k.blob(0.05 + rnd() * 0.05, ['#6d8f3f', '#8a7a4a', '#a5a07a'][i % 3], (rnd() - 0.5) * 4.6, 0.03, (rnd() - 0.5) * 3.6, { det: 1, s: [1.5, 0.5, 1.2] });
  const x = 1.62, z = 0.72, y = 0.02; k.box(1.4, 0.1, 1.1, '#8d8578', x, y, z); for (let i = 0; i < 6; i++) { for (const s of [-1, 1]) { k.rod([x - 0.72, y + 0.15 + i * 0.1, z + s * 0.45], [x + 0.72, y + 0.15 + i * 0.1, z + s * 0.45], 0.052, '#94704a', { seg: 7, vary: 0.12 }); k.rod([x + s * 0.64, y + 0.19 + i * 0.1, z - 0.54], [x + s * 0.64, y + 0.19 + i * 0.1, z + 0.54], 0.052, fa, { seg: 7, vary: 0.12 }); } }
  k.gable(1.3, 0.9, 0.34, '#94704a', x, y + 0.73, z); k.roof(1.35, 0.95, 0.4, '#5f7a4a', x, y + 0.73, z, { rows: 4 }); k.box(0.3, 0.46, 0.04, '#4a372a', x - 0.2, y + 0.11, z + 0.5); k.window(0.2, 0.18, x + 0.32, y + 0.34, z + 0.51, 0, '#4d7a3c'); k.box(0.15, 0.32, 0.15, '#8d8578', x + 0.4, y + 0.98, z - 0.12);
}
const LOGS = [[0.98, -0.02], [2.1, -0.12]];
function erdo(g, models) {
  const wood = {}; for (const id of ['fenyo', 'akac', 'nyar', 'bokor']) wood[id] = many(g, once('w' + id, () => models.farTree(id)), matTree, WOOD.map(() => [0, 0, 0, 0, 1]), depthTree);
  const stumps = many(g, once('stump', () => { const s = new Kit(); s.cyl(0.075, 0.1, 0.13, fa, 0, -0.03, 0, { seg: 9 }); s.cyl(0.07, 0.07, 0.008, '#d9b88a', 0, 0.1, 0, { seg: 9 }); return s.geo(); }), matProp, WOOD.map(t => t.a));
  const piles = LOGS.map(([x, z]) => { const s = new Kit(); for (let r = 0; r < 3; r++) for (let c = 0; c < 4 - r; c++) { const Z = 0.15 * (c - (3 - r) / 2), Y = 0.085 + r * 0.13; s.cyl(0.074, 0.074, 0.8, fa, 0, Y - 0.4, Z, { r: [0, 0, PI / 2], seg: 9, vary: 0.12 }); for (const e of [-1, 1]) s.cyl(0.063, 0.063, 0.012, '#d9b88a', e * 0.403, Y - 0.006, Z, { r: [0, 0, PI / 2], seg: 9 }); } const m = mesh(s.build()); m.position.set(x, 0.02, z); g.add(m); return m; });
  let shown = -99; const draw = health => {                       // annyi fa áll, amennyit az erdő sűrűsége mutat
    const n = { fenyo: 0, akac: 0, nyar: 0, bokor: 0 }; let q = 0; shown = health; for (const t of WOOD) if (t.o < 0.12 + health / 100 * 0.88) { wood[t.k].setMatrixAt(n[t.k]++, at(...t.a)); if (t.o * 977 % 1 < 0.3) wood.bokor.setMatrixAt(n.bokor++, at(t.a[0] + 0.32, 0.02, t.a[2] + 0.16, t.a[3], 0.62)); } else stumps.setMatrixAt(q++, at(...t.a));
    for (const id in n) { wood[id].count = n[id]; wood[id].instanceMatrix.needsUpdate = true; } stumps.count = q; stumps.instanceMatrix.needsUpdate = true;
  }; draw(100);
  g.userData.live = (b, s, dt, run, fx) => { if (Math.abs(b.p.health - shown) > 1.5) draw(b.p.health); piles[0].visible = b.p.mode > 0; piles[1].visible = b.p.mode > 1; if (Math.random() < dt * 1.2) fx.spawn('fust', g.position.x + 2.02, 1.36, g.position.z + 0.6, 0.1, 0.35, 0, 0.7); };
}

// --- halastó ---------------------------------------------------------------------
export const LAKE_Y = 0.11, LAKE_R = [2.05, 1.55];      // a gáttal körbevett víz magassága és méretei
export const inLake = (x, z, k = 1) => Math.hypot(x / (LAKE_R[0] * k), z / (LAKE_R[1] * k)) < 1;
export function toBase(k) {
  const [a, b] = LAKE_R; k.cyl(1, 1, 0.012, '#4fa9b8', 0, LAKE_Y - 0.03, 0, { seg: 44, s: [a * 0.98, 1, b * 0.98], vary: 0 });
  for (let i = 0; i < 60; i++) { const t = i / 60 * PI * 2, w = 1.04 + (i % 3) * 0.012, x = Math.cos(t) * a * w, z = Math.sin(t) * b * w; k.blob(0.15, i % 4 ? '#94a75a' : '#a98f62', x, 0.06, z, { det: 1, rough: 0.18, s: [1.15, 0.75, 1.15], vary: 0.1 }); if (i % 5 === 0) k.blob(0.08, '#b0a797', x * 1.04, 0.1, z * 1.04, { det: 1 }); }
  for (let i = 0; i < 9; i++) k.box(0.44, 0.03, 0.13, i % 2 ? fa2 : '#997249', 0.9, 0.2, 1.72 - i * 0.142, { vary: 0.12 }); for (const z of [1.6, 1.1, 0.62]) for (const s of [-1, 1]) k.box(0.05, 0.3, 0.05, '#7d5a3c', 0.9 + s * 0.2, 0, z);
  for (let i = 0; i < 26; i++) { const t = 2.6 + rnd() * 2.6, r = 0.9 + rnd() * 0.1, x = Math.cos(t) * a * r, z = Math.sin(t) * b * r, l = 0.34 + rnd() * 0.3; k.rod([x, 0.05, z], [x + 0.03, 0.1 + l, z], 0.012, '#7d9a4a', { seg: 4, r2: 0.005 }); if (i % 2) k.rod([x + 0.03, 0.1 + l, z], [x + 0.035, 0.2 + l, z], 0.02, '#6e4a2c', { seg: 5 }); }
  for (let i = 0; i < 9; i++) { const t = 2 + rnd() * 2, r = 0.4 + rnd() * 0.4, x = Math.cos(t) * a * r, z = Math.sin(t) * b * r; k.cyl(0.12, 0.12, 0.012, '#4f9a4a', x, LAKE_Y + 0.006, z, { seg: 9, vary: 0.12 }); if (i % 3 === 0) k.ball(0.05, '#fbe6f0', x, LAKE_Y + 0.05, z, { seg: 7, seg2: 5, s: [1, 0.7, 1] }); }
}
function to(g, models, waterMat) {
  const b = new Kit(); b.box(0.42, 0.06, 1.0, '#7d5a3c', 0, -0.03, 0, { bev: 0.03 }); for (const s of [-1, 1]) { b.box(0.045, 0.16, 0.98, '#2b4a9b', s * 0.22, 0, 0, { r: [0, 0, s * -0.22] }); b.box(0.46, 0.16, 0.05, '#2b4a9b', 0, 0, s * 0.5, { r: [s * 0.25, 0, 0] }); b.box(0.4, 0.03, 0.13, fa2, 0, 0.1, s * 0.22); } b.rod([-0.1, 0.15, -0.42], [0.12, 0.15, 0.48], 0.014, '#c7a36c'); const boat = mesh(b.build()); boat.position.set(0.25, LAKE_Y + 0.03, 0.2); boat.rotation.y = 0.6; g.add(boat);
  const f = new Kit(); f.ball(0.07, '#9aa7b2', 0, 0, 0, { s: [0.55, 0.9, 2], seg: 9, seg2: 7 }); f.add(new THREE.ConeGeometry(0.06, 0.12, 4), '#7f8d99', { p: [0, 0, -0.17], r: [PI / 2, 0, 0], s: [0.35, 1, 1] }); const fish = mesh(f.build()); fish.visible = false; g.add(fish);
  if (waterMat) { const geo = once('lake', () => { const c = new THREE.RingGeometry(0, 1, 44, 6); c.rotateX(-PI / 2); c.scale(LAKE_R[0], 1, LAKE_R[1]); const p = c.attributes.position, d = new Float32Array(p.count); for (let i = 0; i < p.count; i++) d[i] = clamp((1 - Math.hypot(p.getX(i) / LAKE_R[0], p.getZ(i) / LAKE_R[1])) * 1.5, 0, 1); c.setAttribute('aDep', new THREE.BufferAttribute(d, 1)); return c; }), m = new THREE.Mesh(geo, waterMat); m.position.y = LAKE_Y; m.receiveShadow = true; g.add(m); }
  let next = 3, arc = null; g.userData.live = (B, s, dt, run, fx) => {
    const T = g.userData.clock = (g.userData.clock || 0) + dt, ice = s.season === 3, X = g.position.x, Z = g.position.z; if (!ice) { boat.position.y = LAKE_Y + 0.03 + Math.sin(T * 1.4) * 0.014; boat.rotation.y = 0.6 + Math.sin(T * 0.37) * 0.14; }
    if (B.p.fish > 0 && !ice) { next -= dt * (0.4 + B.p.fish / 60); if (next < 0) { next = 2.5 + Math.random() * 6; const a = 2.2 + Math.random() * 2.6, r = 0.2 + Math.random() * 0.4; arc = { x: Math.cos(a) * LAKE_R[0] * r, z: Math.sin(a) * LAKE_R[1] * r, a: Math.random() * 6.28, t: 0 }; fx.burst('viz', X + arc.x, LAKE_Y + 0.02, Z + arc.z, 9, 0.5); } }
    fish.visible = !!arc; if (arc) { arc.t += dt * 1.5; const u = arc.t; fish.position.set(arc.x + Math.sin(arc.a) * u * 0.6, LAKE_Y - 0.05 + Math.sin(u * PI) * 0.5, arc.z + Math.cos(arc.a) * u * 0.6); fish.rotation.set(-(1 - 2 * u) * 1.1, arc.a, 0, 'YXZ'); if (u >= 1) { fx.burst('viz', X + fish.position.x, LAKE_Y + 0.02, Z + fish.position.z, 10, 0.5); arc = null; } }
  };
}
export const BASE = { szolo: szoloBase, erdo: erdoBase, to: toBase }; for (const id in FRUITS) BASE['kert_' + id] = k => orchardBase(k, id);
// a mozgó, példányosított részek az alapmodellre
export function dress(g, type, models, waterMat) { if (type.startsWith('kert_')) orchard(g, type.slice(5), models.treeGeo); else ({ szolo, erdo, to })[type](g, models, waterMat); }
