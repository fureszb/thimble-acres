// A tanya oldalához illesztett nagy birtokrészek: teraszos szőlőhegy, erdő, horgásztó. Egybefüggnek a tanya földjével, a képük a szimuláció állapotát követi.
// Helyi koordináták: u a tanya szélétől kifelé, v észak-déli irányban.
import * as THREE from 'three';
import { HALF, WING, WATER_Y, LAKE_AT, LAKE_R, JETTY, HUT, height, wingHeight, wingU, wingX, terrace, noise, hash, smooth, lerp, clamp } from './map.js';
import { PIECES, BUILDINGS } from './data.js';
import { Kit, mesh, std, matProp, matTree, matGrass, depthTree, reseed, rnd } from './kit.js';
import { farTree, vineGeo, grapeGeo, rockGeo, adorn } from './models.js';

const PI = Math.PI, fa = '#8a6242', fa2 = '#a9835a', M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const at = (x, y, z, ry, s, sy = s) => M4.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, ry), S.set(s, sy, s));
const many = (g, geo, mat, list, depth) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)); list.forEach((a, i) => m.setMatrixAt(i, at(...a))); m.count = list.length; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; if (depth) m.customDepthMaterial = depth; g.add(m); return m; };
const memo = {}, once = (k, f) => memo[k] ||= f();
const seg = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const PATH = { szolo: [[-0.5, 10.6, 1, 10.6], [1, 10.6, 1, 9.4]], erdo: [[-0.5, 2.5, 1.7, 2.7], [1.7, 2.7, 1.9, 3.8]], to: [[-0.5, 5.3, 1.8, 5.3]] };      // ösvény a tanya felől
const path = (type, u, v) => Math.min(...PATH[type].map(p => seg(u, v, ...p))) - 0.3 + (noise(u * 1.7, v * 1.7) - 0.5) * 0.2;

// az erdő fái; o: milyen sűrűségnél áll még
const WOOD = []; for (let j = 0; j < 11; j++) for (let i = 0; i < 9; i++) { const h = hash(i * 3.7 + 1, j * 2.1 + 4), u = 0.7 + i * 1.04 + (hash(i, j) - 0.5) * 0.6, v = 0.7 + j * 1.05 + (hash(j, i + 9) - 0.5) * 0.6; if (u < 9.8 && path('erdo', u, v) > 0.45 && Math.hypot(u - HUT.erdo[0], v - HUT.erdo[1]) > 1.6) WOOD.push({ k: h < 0.46 ? 'fenyo' : h < 0.84 ? 'akac' : 'nyar', u, v, r: h * 40, s: 0.85 + hash(i + 5, j) * 0.5, o: hash(i * 1.9, j * 5.3) }); }
export const inWood = (u, v, b) => WOOD.some(t => t.o < 0.12 + b.p.health / 100 * 0.88 && Math.hypot(u - t.u, v - t.v) < 0.15);

// --- épületek, tárgyak ---------------------------------------------------------
function pressHouse(k, x, y, z, s = 1) {
  k.box(1.3, 0.62 + 0.3, 1.7, '#f6f1e6', x, y - 0.3, z); k.box(1.34, 0.14, 1.74, '#b5aa98', x, y, z); k.box(0.42, 0.44, 0.05, '#4d7a3c', x, y + 0.02, z + 0.86); k.box(0.05, 0.3, 0.3, '#4a372a', x - 0.66 * s, y + 0.2, z + 0.25);
  k.gable(1.3, 1.7, 0.5, '#f6f1e6', x, y + 0.62, z); k.roof(1.3, 1.72, 0.55, '#c9a765', x, y + 0.6, z, { rows: 6, over: 0.12 });
  for (const b of [0.55, 0.05]) { k.cyl(0.17, 0.17, 0.36, fa, x + 0.9 * s, y + 0.01, z + b, { r: [PI / 2, 0, 0], seg: 14 }); for (const q of [-0.13, 0, 0.13]) k.cyl(0.178, 0.178, 0.025, '#54565c', x + 0.9 * s, y + 0.175, z + b + q, { r: [PI / 2, 0, 0], seg: 14 }); }
  k.cyl(0.2, 0.17, 0.2, fa2, x - 0.35, y, z + 1.15, { seg: 14 }); for (let i = 0; i < 9; i++) k.ball(0.05, i % 3 ? '#6a3b86' : '#7d4a9c', x - 0.35 + (rnd() - 0.5) * 0.24, y + 0.2 + rnd() * 0.04, z + 1.15 + (rnd() - 0.5) * 0.24, { seg: 6, seg2: 4 });
}
function cabin(k, x, y, z) {
  k.box(1.5, 0.12 + 0.3, 1.15, '#8d8578', x, y - 0.3, z); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { k.rod([x - 0.76, y + 0.16 + i * 0.1, z + s * 0.48], [x + 0.76, y + 0.16 + i * 0.1, z + s * 0.48], 0.052, '#94704a', { seg: 7, vary: 0.12 }); k.rod([x + s * 0.68, y + 0.2 + i * 0.1, z - 0.58], [x + s * 0.68, y + 0.2 + i * 0.1, z + 0.58], 0.052, fa, { seg: 7, vary: 0.12 }); }
  k.gable(1.4, 0.95, 0.36, '#94704a', x, y + 0.74, z); k.roof(1.45, 1.0, 0.42, '#5f7a4a', x, y + 0.74, z, { rows: 4 }); k.box(0.3, 0.46, 0.04, '#4a372a', x - 0.2, y + 0.12, z + 0.53); k.window(0.2, 0.18, x + 0.32, y + 0.36, z + 0.54, 0, '#4d7a3c'); k.box(0.16, 0.34, 0.16, '#8d8578', x + 0.42, y + 1.0, z - 0.12);
}
const boatMesh = () => { const b = new Kit(); b.box(0.46, 0.06, 1.2, '#7d5a3c', 0, -0.04, 0, { bev: 0.03 }); for (const s of [-1, 1]) { b.box(0.045, 0.17, 1.16, '#2b4a9b', s * 0.24, 0, 0, { r: [0, 0, s * -0.22] }); b.box(0.5, 0.17, 0.05, '#2b4a9b', 0, 0, s * 0.6, { r: [s * 0.25, 0, 0] }); b.box(0.44, 0.03, 0.14, fa2, 0, 0.1, s * 0.26); } b.rod([-0.1, 0.15, -0.5], [0.12, 0.15, 0.55], 0.015, '#c7a36c'); return mesh(b.build()); };
const reed = (k, x, y, z) => { for (let c = 0; c < 4; c++) { const b = rnd() * 6, l = 0.38 + rnd() * 0.4, X = x + (rnd() - 0.5) * 0.26, Z = z + (rnd() - 0.5) * 0.26; k.rod([X, y, Z], [X + Math.cos(b) * 0.06, y + l, Z + Math.sin(b) * 0.06], 0.012, '#7d9a4a', { seg: 4, r2: 0.005 }); if (c < 2) k.rod([X + Math.cos(b) * 0.06, y + l, Z + Math.sin(b) * 0.06], [X + Math.cos(b) * 0.07, y + l + 0.11, Z + Math.sin(b) * 0.07], 0.02, '#6e4a2c', { seg: 5 }); } };
const logPile = () => { const s = new Kit(); for (let r = 0; r < 3; r++) for (let c = 0; c < 4 - r; c++) { const Z = 0.17 * (c - (3 - r) / 2), Y = 0.085 + r * 0.146; s.cyl(0.082, 0.082, 1.0, fa, 0, Y - 0.5, Z, { r: [0, 0, PI / 2], seg: 9, vary: 0.12 }); for (const e of [-1, 1]) s.cyl(0.07, 0.07, 0.012, '#d9b88a', e * 0.503, Y - 0.006, Z, { r: [0, 0, PI / 2], seg: 9 }); } return mesh(s.build()); };

// --- talaj és talapzat; világkoordinátákban, hogy a fű mintája a tanyáéval folytatódjon ---------
function terrain(o, b, world) {
  const { x0, x1, z0, z1 } = o, nx = WING.w * 4, nz = WING.d * 4, n = (nx + 1) * (nz + 1), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), mask = new Float32Array(n * 3), index = [], e = 0.1, h = (x, z) => wingU(b, x) <= 0 ? height(x, z) : wingHeight(b, x, z);
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const k = (j * (nx + 1) + i) * 3, x = lerp(x0, x1, i / nx), z = lerp(z0, z1, j / nz), y = wingHeight(b, x, z), p = h(x - e, z) - h(x + e, z), q = h(x, z - e) - h(x, z + e), l = Math.hypot(p, 2 * e, q);
    pos.set([x, y, z], k); nor.set([p / l, 2 * e / l, q / l], k); mask.set([1 - smooth(-0.12, 0.14, path(b.type, wingU(b, x), z - z0)), b.type === 'to' ? 1 - smooth(-0.24, 0, y) : 0, smooth(0.3, 0.75, Math.hypot(p, q) / l)], k);
    if (i < nx && j < nz) { const A = j * (nx + 1) + i; index.push(A, A + nx + 1, A + 1, A + 1, A + nx + 1, A + nx + 2); }
  }
  const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['aMask', mask, 3], ['aWild', new Float32Array(n), 1]]) g.setAttribute(k, new THREE.BufferAttribute(a, s)); g.setIndex(index);
  const m = new THREE.Mesh(g, world.ground.material); m.castShadow = m.receiveShadow = true; o.land.add(m);
}
function skirt(o, b) {                     // metszett földrétegek a szabad oldalakon
  const { x0, x1, z0, z1, s } = o, rows = 16, bot = -2.25, pos = [], colr = [], index = [], c = new THREE.Color(); let base = 0;
  const layer = (y, u) => { const d = y + (noise(u * 0.7, 3) - 0.5) * 0.35 + (noise(u * 2.3, 8) - 0.5) * 0.12; return d > -0.2 ? '#5d3f2a' : d > -0.55 ? '#7b5232' : d > -0.98 ? '#b98f52' : d > -1.12 ? '#8d8578' : d > -1.62 ? '#c5a66c' : '#8f7f73'; };
  const side = (ax, az, bx, bz, nx, nz) => {
    const cnt = Math.round(Math.hypot(bx - ax, bz - az) * 4);
    for (let i = 0; i <= cnt; i++) {
      const x = lerp(ax, bx, i / cnt), z = lerp(az, bz, i / cnt), top = wingHeight(b, x, z), u = x + z * 1.7;
      for (let r = 0; r <= rows; r++) {
        const y = lerp(top, bot, r / rows), out = r ? (noise(u * 1.9, y * 3.2) - 0.35) * 0.13 : 0; pos.push(x + nx * out, y, z + nz * out);
        c.set(layer(y - top * 0.55, u)); const k = 0.86 + noise(u * 9, y * 14) * 0.26; colr.push(c.r * k, c.g * k, c.b * k);
        if (i < cnt && r < rows) { const p = base + i * (rows + 1) + r, q = p + rows + 1; index.push(p, p + 1, q, q, p + 1, q + 1); }
      }
    }
    base += (cnt + 1) * (rows + 1);
  };
  side(x0, z1, x1, z1, 0, 1); side(x1, z0, x0, z0, 0, -1); if (s > 0) side(x1, z1, x1, z0, 1, 0); else side(x0, z0, x0, z1, -1, 0);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setIndex(index); g.computeVertexNormals();
  const m = new THREE.Mesh(g, once('skirt', () => std({ roughness: 1 }))); m.castShadow = m.receiveShadow = true; o.land.add(m);
}
function plinth(o, b, world) {
  const k = new Kit(), w = WING.w + 1.5, d = WING.d + 1.5, { cx, cz, s } = o; reseed(b.type.length * 13);
  k.box(w, 0.95, d, '#7d4a2c', cx, -3.322, cz, { bev: 0.16, vary: 0 }); k.box(w - 0.75, 0.22, d - 0.75, '#93592f', cx, -2.442, cz, { bev: 0.08, vary: 0 });
  for (let i = 0; i < 24; i++) { const y = -3.2 + rnd() * 0.72, l = 0.6 + rnd() * 3, c = i % 2 ? '#6d3f25' : '#8c5533', q = i % 4 < 2 ? 1 : -1; if (i % 2) k.box(l, 0.012, 0.01, c, cx + (rnd() - 0.5) * (w - l - 1), y, cz + q * (d / 2 + 0.002)); else k.box(0.01, 0.012, l, c, cx + s * (w / 2 + 0.002), y, cz + (rnd() - 0.5) * (d - l - 1)); }
  o.land.add(mesh(k.build(), once('plinth', () => std({ roughness: 0.45 }))));
  const ao = new THREE.Mesh(new THREE.PlaneGeometry(w * 2.03, d * 2.03), world.ao.material); ao.rotation.x = -PI / 2; ao.position.set(cx, -3.355, cz); o.land.add(ao);
  const p = world.plate(() => BUILDINGS[b.type].name, 3.1, 0.46), front = b.j === 0 || b.j === 42; if (front) p.position.set(cx, -2.86, o.z1 + 0.78); else { p.position.set(cx + s * (w / 2 + 0.03), -2.86, cz); p.rotation.y = s * PI / 2; } o.land.add(p); o.g.userData.plate = world.plates.at(-1);
}
function grass(o, b, world) {
  const list = []; for (let v = 0; v < WING.d; v++) for (let u = 0; u < WING.w; u++) for (let a = 0; a < world.q.grass; a++) {
    const q = (u + b.i) * 37 + (v + b.j) * 991 + a * 7.7, U = Math.min(u + hash(q, 1), WING.w - 0.05), W = Math.min(v + hash(q, 2), WING.d - 0.05), x = wingX(b, U), z = o.z0 + W; if (path(b.type, U, W) < 0.1) continue; const y = wingHeight(b, x, z); if (y > -0.02) list.push([x, y - 0.005, z, hash(q, 3) * 6.28, 0.75 + hash(q, 4) * 0.8]);
  }
  many(o.land, world.tuft, matGrass, list).castShadow = false;
}

// --- a három birtokrész: o.stuff az építkezés közben alulról fölfelé készül el ------------------
const KIND = {
  szolo(o, b) {
    const vines = []; reseed(311);
    for (let v = 0.5; v < WING.d - 0.3; v += 0.56) for (let l = 1; l < 6; l++) {      // a sorok a teraszokat követik
      let p = null, q = null; for (let u = 0; u < WING.w; u += 0.05) { const t = terrace(u, o.z0 + v); if (p === null && t > l + 0.03) p = u; if (t > l + 0.6) { q = u; break; } } if (p === null) continue; q ??= WING.w - 0.3; const rows = q - p > 1.5 ? 2 : 1;
      for (let r = 0; r < rows; r++) { const u = lerp(p, q, (r + 0.6) / rows), a = (rnd() - 0.5) * 0.14 + (r % 2 ? PI : 0), s = 0.92 + rnd() * 0.18; if (u < WING.w - 0.2) vines.push([o.X(u), o.h(u, v), o.Z(v), a, s]); }
    }
    many(o.stuff, once('vine', () => { reseed(12); return vineGeo(); }), matTree, vines, depthTree); const f = many(o.stuff, once('grape', () => { reseed(14); return grapeGeo(); }), matProp, vines), P = PIECES.szolo; f.count = 0; let shown = -1;
    const k = new Kit(), [u, v] = HUT.szolo; reseed(5); pressHouse(k, o.X(u), o.h(u, v), o.Z(v), o.s); o.hard(k);
    return (B, s) => {                     // a fürtök nyár közepétől látszanak, szüretkor fogynak
      const d = s.dayOfSeason, size = s.season === 1 ? smooth(4, 12, d) : s.season === 2 && d <= P.to ? 1 : 0, part = s.season === 2 ? 1 - clamp((d - 1 + s.time - P.from) / (P.to - P.from), 0, 1) : 1, key = Math.round(size * 12) * 100 + Math.round(part * 40); if (key === shown) return; shown = key;
      const n = size ? Math.round(vines.length * part) : 0; for (let i = 0; i < n; i++) { const [x, y, z, r, q] = vines[i]; f.setMatrixAt(i, at(x, y, z, r, Math.max(0.01, size) * q, q)); } f.count = n; f.instanceMatrix.needsUpdate = true;
    };
  },
  erdo(o, b) {
    const list = WOOD.map(t => [o.X(t.u), o.h(t.u, t.v), o.Z(t.v), t.r, t.s]), wood = {}; for (const id of ['fenyo', 'akac', 'nyar', 'bokor']) wood[id] = many(o.stuff, once('w' + id, () => { reseed(id.length * 101); return farTree(id); }), matTree, list, depthTree);
    const stumps = many(o.stuff, once('stump', () => { const s = new Kit(); s.cyl(0.075, 0.1, 0.13, fa, 0, -0.03, 0, { seg: 9 }); s.cyl(0.07, 0.07, 0.008, '#d9b88a', 0, 0.1, 0, { seg: 9 }); return s.geo(); }), matProp, list);
    const k = new Kit(), [u, v] = HUT.erdo, x = o.X(u), y = o.h(u, v), z = o.Z(v); cabin(k, x, y, z); o.hard(k); const piles = [[0.72, 4.1], [0.74, 5.1]].map(([a, c]) => { const m = logPile(); m.position.set(o.X(a), o.h(a, c), o.Z(c)); o.stuff.add(m); return m; });
    let shown = -99; const draw = health => {                       // annyi fa áll, amennyit az erdő sűrűsége mutat
      const n = { fenyo: 0, akac: 0, nyar: 0, bokor: 0 }; let q = 0; shown = health; WOOD.forEach((t, i) => { if (t.o < 0.12 + health / 100 * 0.88) { wood[t.k].setMatrixAt(n[t.k]++, at(...list[i])); if (t.o * 977 % 1 < 0.35 && t.u < 9) wood.bokor.setMatrixAt(n.bokor++, at(o.X(t.u + 0.42), o.h(t.u + 0.42, t.v), list[i][2], t.r, 0.7)); } else stumps.setMatrixAt(q++, at(...list[i])); });
      for (const id in n) { wood[id].count = n[id]; wood[id].instanceMatrix.needsUpdate = true; } stumps.count = q; stumps.instanceMatrix.needsUpdate = true;
    }; draw(b.p.health);
    return (B, s, dt, run, fx) => { if (Math.abs(B.p.health - shown) > 1.5) draw(B.p.health); piles[0].visible = B.p.mode > 0; piles[1].visible = B.p.mode > 1; if (Math.random() < dt * 1.5) fx.spawn('fust', o.cx + x + 0.42, y + 1.36, o.cz + z - 0.12, 0.1, 0.35, 0, 0.7); };
  },
  to(o, b, world) {
    const nx = WING.w * 4, nz = WING.d * 4, pos = [], dep = [], index = [], ids = new Map(), hh = (i, j) => o.h(i / 4, j / 4), id = (i, j) => { const k = j * (nx + 1) + i; if (!ids.has(k)) { ids.set(k, pos.length / 3); pos.push(o.X(i / 4), 0, o.Z(j / 4)); dep.push(clamp((WATER_Y - hh(i, j)) / 0.6, 0, 1)); } return ids.get(k); };
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if ([[0, 0], [1, 0], [0, 1], [1, 1]].some(([p, q]) => hh(i + p, j + q) <= WATER_Y)) { const p = id(i, j), q = id(i + 1, j), r = id(i, j + 1), s = id(i + 1, j + 1); index.push(...(o.s > 0 ? [p, r, q, q, r, s] : [p, q, r, q, s, r])); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aDep', new THREE.Float32BufferAttribute(dep, 1)); g.setIndex(index); g.computeVertexNormals(); const w = new THREE.Mesh(g, world.waterMat); w.position.y = WATER_Y; w.receiveShadow = true; o.land.add(w); w.position.set(o.cx, WATER_Y, o.cz);
    const k = new Kit(), [ju0, ju1, jv0, jv1] = JETTY, jz = o.Z((jv0 + jv1) / 2), [cu, cv] = LAKE_AT, [ra, rb] = LAKE_R; reseed(63); const n = Math.round((ju1 - ju0) / 0.21); for (let i = 0; i < n; i++) k.box(0.19, 0.04, 0.62, i % 2 ? fa2 : '#997249', o.X(ju0 + 0.1 + i * 0.21), 0.02, jz, { vary: 0.12 }); for (const u of [2.3, 3.5]) for (const s of [-1, 1]) k.box(0.07, 0.75, 0.07, '#7d5a3c', o.X(u), -0.55, jz + s * 0.3); o.hard(k);
    const r = new Kit(); for (let i = 0; i < 170; i++) { const a = rnd() * 6.28, q = 0.88 + rnd() * 0.2, u = cu + Math.cos(a) * ra * q, v = cv + Math.sin(a) * rb * q, y = o.h(u, v); if (y < -0.42 || y > 0.02 || Math.hypot(u - 2.4, v - 5.3) < 1) continue; if (i % 4 === 0) r.blob(0.06 + rnd() * 0.12, ['#b0a797', '#938a7c', '#cfc5b0'][i % 3], o.X(u), y + 0.02, o.Z(v), { det: 1, rough: 0.2, s: [1.2, 0.75, 1] }); else reed(r, o.X(u), y, o.Z(v)); }
    for (let i = 0; i < 18; i++) { const a = -1.1 + rnd() * 2.2, q = 0.45 + rnd() * 0.35, x = o.X(cu + Math.cos(a) * ra * q), z = o.Z(cv + Math.sin(a) * rb * q); r.cyl(0.13, 0.13, 0.012, '#4f9a4a', x, WATER_Y + 0.004, z, { seg: 9, vary: 0.12 }); if (i % 4 === 0) r.ball(0.05, '#fbe6f0', x, WATER_Y + 0.05, z, { seg: 7, seg2: 5, s: [1, 0.7, 1] }); } o.stuff.add(mesh(r.build()));
    many(o.stuff, once('wakac', () => { reseed(404); return farTree('akac'); }), matTree, [[9.2, 1.2, 1.25], [9.1, 10.9, 1.1], [1.9, 11.0, 1.2], [1.3, 1.1, 0.9]].map(([u, v, s], i) => [o.X(u), o.h(u, v), o.Z(v), i * 1.7, s]), depthTree);
    const boat = boatMesh(); boat.position.set(o.X(4.3), WATER_Y + 0.03, o.Z(7.1)); boat.rotation.y = 0.5; o.stuff.add(boat);
    const f = new Kit(); f.ball(0.07, '#9aa7b2', 0, 0, 0, { s: [0.55, 0.9, 2], seg: 9, seg2: 7 }); f.add(new THREE.ConeGeometry(0.06, 0.12, 4), '#7f8d99', { p: [0, 0, -0.17], r: [PI / 2, 0, 0], s: [0.35, 1, 1] }); const fish = mesh(f.build()); fish.visible = false; o.stuff.add(fish); let next = 3, arc = null, T = 0;
    return (B, s, dt, run, fx) => {
      const ice = s.season === 3, q = ice ? 0 : 1; T += dt; boat.position.y = WATER_Y + 0.03 + q * Math.sin(T * 1.4) * 0.018; boat.rotation.set(q * Math.sin(T * 1.1) * 0.03, 0.5 + q * Math.sin(T * 0.37) * 0.12, q * Math.sin(T * 1.7) * 0.05);
      if (B.p.fish > 0 && !ice) { next -= dt * (0.4 + B.p.fish / 60); if (next < 0) { next = 2.5 + Math.random() * 6; const a = Math.random() * 6.28, r = Math.random() * 0.5; arc = { x: o.X(cu) + Math.cos(a) * ra * r, z: o.Z(cv) + Math.sin(a) * rb * r, a: Math.random() * 6.28, t: 0 }; fx.burst('viz', o.cx + arc.x, WATER_Y + 0.02, o.cz + arc.z, 10, 0.6); } }
      fish.visible = !!arc; if (arc) { arc.t += dt * 1.5; const u = arc.t; fish.position.set(arc.x + Math.sin(arc.a) * u * 0.8, WATER_Y - 0.05 + Math.sin(u * PI) * 0.55, arc.z + Math.cos(arc.a) * u * 0.8); fish.rotation.set(-(1 - 2 * u) * 1.1, arc.a, 0, 'YXZ'); if (u >= 1) { fx.burst('viz', o.cx + fish.position.x, WATER_Y + 0.02, o.cz + fish.position.z, 12, 0.7); arc = null; } }
    };
  },
};

export function wing(world, b) {
  const s = b.i < 0 ? -1 : 1, x0 = b.i - HALF, z0 = b.j - HALF, cx = x0 + WING.w / 2, cz = z0 + WING.d / 2, g = new THREE.Group(), land = new THREE.Group(), stuff = new THREE.Group(); land.position.set(-cx, 0, -cz); g.add(land, stuff);
  const o = { g, land, stuff, s, x0, x1: x0 + WING.w, z0, z1: z0 + WING.d, cx, cz, X: u => s * (u - WING.w / 2), Z: v => v - WING.d / 2, h: (u, v) => wingHeight(b, wingX(b, u), z0 + v), hard: k => { const m = g.userData.hard = mesh(k.build()); stuff.add(m); } };
  terrain(o, b, world); skirt(o, b); plinth(o, b, world); grass(o, b, world); const fall = world.shower(o.land, cx, cz, WING.w, WING.d); g.userData.live = KIND[b.type](o, b, world); g.userData.anim = () => { for (const [r, m] of fall) m.visible = r.visible; };
  const [u, v, w, d] = HUT[b.type]; g.userData.hut = { x: o.X(u), y: o.h(u, v), z: o.Z(v), w, d }; g.userData.stuff = stuff; if (b.lvl > 1) { const a = adorn(b.type, b.lvl, w, d, 1.3); a.position.set(o.X(u), o.h(u, v), o.Z(v)); stuff.add(a); }
  return g;
}

// bolti kép: jelzésnyi darab ugyanazokból az elemekből
export function wingIcon(type) {
  const g = new THREE.Group(), k = new Kit(); reseed(63); k.box(4.4, 0.16, 3.2, '#86ab4c', 0, -0.16, 0, { bev: 0.05 });
  if (type === 'szolo') { for (let i = 0; i < 3; i++) k.box(4.4 - (i + 1) * 0.95, 0.24, 3.2, '#8a9a4c', (i + 1) * 0.475, i * 0.24, 0, { bev: 0.04 }); pressHouse(k, -1.45, 0, -0.35); many(g, vineGeo(), matTree, [0, 1, 2].flatMap(r => Array.from({ length: 5 }, (_, i) => [-0.78 + r * 0.95 + (r === 2 ? 0.45 : 0), 0.24 * (r + 1), -1.2 + i * 0.6, r * PI, 1.05])), depthTree); }
  else if (type === 'fold') {              // eladásra váró telek: föld a gyep alatt, fák, szikla, a sarkain karó, elöl tábla
    k.box(4.4, 0.42, 3.2, '#7a5433', 0, -0.58, 0, { bev: 0.05 }); for (const x of [-2, 2]) for (const z of [-1.4, 1.4]) { k.box(0.13, 0.62, 0.13, '#f0e2c4', x, 0, z, { vary: 0 }); k.box(0.14, 0.17, 0.14, '#d0331f', x, 0.5, z, { vary: 0 }); }
    k.box(0.11, 0.85, 0.11, fa2, 0.95, 0, 0.75); k.box(1.15, 0.6, 0.09, '#fff3d6', 0.95, 0.62, 0.82, { vary: 0, bev: 0.03 }); k.box(0.62, 0.11, 0.05, '#2f8a3c', 0.95, 0.87, 0.88, { vary: 0 }); k.box(0.11, 0.36, 0.05, '#2f8a3c', 0.95, 0.745, 0.88, { vary: 0 });
    for (const [id, l] of Object.entries({ fenyo: [[-1.35, -0.8], [0.35, -1]], akac: [[-0.5, -0.5], [1.4, -0.7]] })) many(g, farTree(id), matTree, l.map(([x, z], i) => [x, 0, z, i, 0.85]), depthTree); many(g, rockGeo(), matProp, [[-1.05, 0, 0.75, 0.6, 1.25], [-0.1, 0, 0.95, 2.4, 0.7]]);
  }
  else if (type === 'erdo') { cabin(k, 0.6, 0.02, 0.6); for (const [id, l] of Object.entries({ fenyo: [[-1.6, -0.9], [0.2, -1.1], [1.8, -0.6]], akac: [[-0.8, -0.5], [-1.5, 0.7]] })) many(g, farTree(id), matTree, l.map(([x, z], i) => [x, 0, z, i, 1]), depthTree); }
  else { k.cyl(1, 1, 0.02, '#4fa9b8', 0.2, 0, 0, { seg: 40, s: [1.75, 1, 1.35], vary: 0 }); for (let i = 0; i < 7; i++) k.box(0.19, 0.04, 0.6, i % 2 ? fa2 : '#997249', -2 + i * 0.21, 0.12, 0.2, { vary: 0.12 }); for (let i = 0; i < 9; i++) { const a = -1.9 + i * 0.27; reed(k, 0.2 + Math.cos(a) * 1.8, 0, Math.sin(a) * 1.38); } const b = boatMesh(); b.position.set(0.7, 0.06, 0.25); b.rotation.y = 0.9; g.add(b); }
  g.add(mesh(k.build())); return g;
}
