// A falusi utca látványa: talaj, út, házak, kerítések, kiskertek, névtáblák, és hogy hol lehet járni. A szabályai: utca.js.
import * as THREE from 'three';
import { HALF, SOUTH, N, UTCA, street, setStreet, inStreet, streetHeight, height, shown, portaAt, portaXZ, portaUV, hash, noise, smooth } from './map.js';
import { Kit, mesh, matProp, matGrass, reseed, rnd } from './kit.js';
import { szakaszok, erett, osveny, BLOCK, HAZ, AGYAK, KAPU, KERITES as B, HAZIG, RACS } from './utca.js';

const PI = Math.PI, V = UTCA.sor, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
export const FAL = ['#f7f3ea', '#f1d492', '#bfd8ae', '#a9c8e4', '#efb3a0', '#cdb4dc'], TETO = ['#a65138', '#7b4a35', '#5a6a7c', '#4b7a55', '#caa650'], VIRAG = [null, '#e23a4b', '#8a63c9', '#f27fa6', '#f2b51d'];
const DEKOR_R = { pad: 0.35, torpe: 0.15, madarhaz: 0.12, lampas: 0.12, szelforgo: 0.12, kut: 0.42, hinta: 0, szokokut: 0.6 };

const viragok = (k, x, y, z, n, szel, szin) => { for (let i = 0; i < n; i++) { const a = x + ((i + 0.5) / n - 0.5) * szel, h = 0.05 + rnd() * 0.06, b = z + (rnd() - 0.5) * 0.08; k.rod([a, y, b], [a, y + h, b], 0.008, '#5d8a3a', { seg: 4 }); k.ball(0.034, szin, a, y + h + 0.015, b, { seg: 6, seg2: 5, vary: 0.12 }); } };
const KERITES_RAJZ = [
  (k, a, b, c, d) => k.fence(a, b, c, d, '#a9835a'),
  (k, a, b, c, d) => { const l = Math.hypot(c - a, d - b), n = Math.round(l / 0.17), r = -Math.atan2(d - b, c - a); for (let i = 0; i <= n; i++) k.box(0.08, 0.4, 0.028, '#f4f1e8', a + (c - a) * i / n, 0, b + (d - b) * i / n, { r: [0, r, 0], vary: 0.03 }); for (const y of [0.1, 0.27]) k.box(l, 0.035, 0.03, '#e6e1d3', (a + c) / 2, y, (b + d) / 2, { r: [0, r, 0] }); },
  (k, a, b, c, d) => { const l = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(l / 0.32)); for (let i = 0; i <= n; i++) k.blob(0.2, '#4f8a3c', a + (c - a) * i / n, 0.2, b + (d - b) * i / n, { det: 1, rough: 0.16, s: [1, 1.1, 1], vary: 0.12 }); },
  (k, a, b, c, d) => { const l = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(l / 0.3)), r = -Math.atan2(d - b, c - a); for (let s = 0; s < 2; s++) for (let i = 0; i < n; i++) k.box(l / n * 0.97, 0.16, 0.16, ['#a79d90', '#8f867b', '#bcb2a2'][(i + s) % 3], a + (c - a) * (i + 0.5) / n, s * 0.155, b + (d - b) * (i + 0.5) / n, { r: [0, r, 0], vary: 0.1, bev: 0.03 }); k.box(l, 0.05, 0.2, '#cfc5b4', (a + c) / 2, 0.31, (b + d) / 2, { r: [0, r, 0] }); },
];
const DISZEK_RAJZ = {
  pad: (k, x, z) => { k.box(0.72, 0.04, 0.24, '#a9835a', x, 0.2, z); k.box(0.72, 0.18, 0.035, '#a9835a', x, 0.29, z - 0.12, { r: [-0.15, 0, 0] }); for (const s of [-0.28, 0.28]) k.box(0.05, 0.2, 0.2, '#5a4a40', x + s, 0, z); },
  torpe: (k, x, z) => { k.cyl(0.07, 0.1, 0.16, '#3f6fa8', x, 0, z); k.ball(0.07, '#f0c39c', x, 0.21, z); k.blob(0.055, '#f7f3ea', x, 0.17, z + 0.05, { det: 1 }); k.add(new THREE.ConeGeometry(0.075, 0.18, 10), '#d3382b', { p: [x, 0.34, z] }); },
  madarhaz: (k, x, z) => { k.rod([x, 0, z], [x, 0.85, z], 0.025, '#7d5a3c'); k.box(0.2, 0.18, 0.18, '#f1d492', x, 0.85, z); k.cyl(0.03, 0.03, 0.01, '#3b2a20', x, 0.93, z + 0.09, { r: [PI / 2, 0, 0] }); k.roof(0.2, 0.18, 0.1, '#a65138', x, 1.02, z, { rows: 2, over: 0.04 }); },
  lampas: (k, x, z) => { k.cyl(0.07, 0.09, 0.08, '#3c4049', x, 0, z); k.rod([x, 0.05, z], [x, 1.05, z], 0.022, '#3c4049'); k.box(0.15, 0.18, 0.15, '#ffdf9a', x, 1.05, z, { glow: true, vary: 0 }); k.add(new THREE.ConeGeometry(0.14, 0.1, 4), '#3c4049', { p: [x, 1.28, z], r: [0, PI / 4, 0] }); },
  szelforgo: (k, x, z) => { k.rod([x, 0, z], [x, 0.8, z], 0.018, '#f4f1e8'); for (let i = 0; i < 6; i++) { const a = i * PI / 3; k.box(0.11, 0.24, 0.015, ['#d3382b', '#f2b51d', '#3f6fa8'][i % 3], x + Math.sin(a) * 0.14, 0.68 + Math.cos(a) * 0.14, z + 0.04, { r: [0, 0.35, -a] }); } k.ball(0.035, '#f4f1e8', x, 0.8, z + 0.05); },
  kut: (k, x, z) => { for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; k.box(0.24, 0.3, 0.11, '#a79d90', x + Math.sin(a) * 0.3, 0, z + Math.cos(a) * 0.3, { r: [0, a, 0], vary: 0.1 }); } k.cyl(0.26, 0.26, 0.02, '#2f6f8a', x, 0.18, z); for (const s of [-0.3, 0.3]) k.box(0.05, 0.75, 0.05, '#7d5a3c', x + s, 0.25, z); k.rod([x - 0.32, 0.82, z], [x + 0.32, 0.82, z], 0.03, '#7d5a3c'); k.roof(0.62, 0.5, 0.2, '#a65138', x, 1, z, { rows: 3, over: 0.06 }); k.cyl(0.06, 0.05, 0.1, '#8d8578', x, 0.45, z); },
  hinta: (k, x, z) => { for (const s of [-0.42, 0.42]) for (const t of [-0.25, 0.25]) k.rod([x + s, 0, z + t], [x + s, 0.95, z], 0.026, '#7d5a3c'); k.rod([x - 0.46, 0.95, z], [x + 0.46, 0.95, z], 0.028, '#7d5a3c'); for (const s of [-0.16, 0.16]) k.rod([x + s, 0.95, z], [x + s, 0.27, z + 0.06], 0.008, '#d8c9a4'); k.box(0.4, 0.03, 0.15, '#d3382b', x, 0.25, z + 0.06); },
  szokokut: (k, x, z) => { k.cyl(0.55, 0.58, 0.18, '#c3b8a4', x, 0, z, { seg: 20 }); k.cyl(0.48, 0.48, 0.02, '#4fb3c4', x, 0.17, z, { seg: 20 }); k.cyl(0.07, 0.1, 0.42, '#d6ccb9', x, 0.1, z); k.cyl(0.25, 0.09, 0.09, '#d6ccb9', x, 0.5, z, { seg: 16 }); k.cyl(0.21, 0.21, 0.015, '#4fb3c4', x, 0.585, z, { seg: 16 }); for (let i = 0; i < 6; i++) { const a = i * PI / 3; k.rod([x + Math.sin(a) * 0.23, 0.58, z + Math.cos(a) * 0.23], [x + Math.sin(a) * 0.34, 0.19, z + Math.cos(a) * 0.34], 0.012, '#bfe6ee', { seg: 4 }); } k.ball(0.06, '#bfe6ee', x, 0.68, z); },
};
// egy növény a kiskertben, t: mennyire nőtt meg
const NOVENY = {
  hagyma: (k, x, z, t) => { for (let i = 0; i < 4; i++) k.rod([x, 0.06, z], [x + (i - 1.5) * 0.035 * t, 0.06 + 0.24 * t, z + (i % 2 - 0.5) * 0.05], 0.011, '#6fa348', { seg: 4, r2: 0.004 }); if (t === 1) k.ball(0.045, '#c98d4a', x, 0.07, z, { seg: 7, seg2: 5 }); },
  napraforgo: (k, x, z, t) => { k.rod([x, 0.05, z], [x, 0.08 + 0.6 * t, z], 0.014, '#5d8a3a', { seg: 5 }); k.blob(0.05 + 0.04 * t, '#5d9a3a', x, 0.08 + 0.25 * t, z, { det: 0, s: [1.4, 0.5, 1] }); if (t > 0.6) { k.cyl(0.095, 0.095, 0.02, '#f2b51d', x, 0.68 * t, z + 0.02, { r: [1.2, 0, 0], seg: 10 }); k.cyl(0.05, 0.05, 0.028, '#5b3a22', x, 0.68 * t, z + 0.025, { r: [1.2, 0, 0], seg: 8 }); } },
  paradicsom: (k, x, z, t) => { k.rod([x, 0.05, z], [x, 0.1 + 0.36 * t, z], 0.01, '#a9835a', { seg: 4 }); k.blob(0.05 + 0.08 * t, '#4f8f3a', x, 0.1 + 0.17 * t, z, { det: 1, s: [1, 1.3, 1] }); if (t > 0.6) for (let i = 0; i < 4; i++) k.ball(0.034, t === 1 ? '#d8321f' : '#9fae3a', x + Math.sin(i * 1.7) * 0.11, 0.17 + i * 0.05, z + Math.cos(i * 1.7) * 0.11, { seg: 6, seg2: 5 }); },
  eper: (k, x, z, t) => { k.blob(0.05 + 0.06 * t, '#4b8d3e', x, 0.08, z, { det: 1, s: [1.3, 0.7, 1.3] }); if (t > 0.6) for (let i = 0; i < 4; i++) k.ball(0.03, t === 1 ? '#e0243a' : '#f3ead6', x + Math.sin(i * 1.6) * 0.11, 0.1, z + Math.cos(i * 1.6) * 0.11, { seg: 6, seg2: 5 }); },
  tok: (k, x, z, t) => { for (let i = 0; i < 3; i++) k.blob(0.04 + 0.06 * t, '#5d9440', x + Math.sin(i * 2.1) * 0.1 * t, 0.09, z + Math.cos(i * 2.1) * 0.1 * t, { det: 0, s: [1.3, 0.5, 1.3] }); if (t > 0.6) k.ball(0.07 + 0.045 * (t === 1 ? 1 : 0.2), t === 1 ? '#e5811f' : '#a3a23c', x + 0.05, 0.11, z + 0.03, { s: [1, 0.75, 1], seg: 9 }); },
};
const AGYASOK = (k, x, z, w, d, viz) => { k.box(w + 0.08, 0.07, d + 0.08, '#8c6a45', x, 0, z, { bev: 0.02 }); k.box(w, 0.08, d, viz ? '#3f2a1c' : '#6b4a30', x, 0, z, { bev: 0.02 }); };
// egy dísz és egy érett palánta magában: a kártyák képéhez és az elhelyezés előnézetéhez
export const diszModell = d => { reseed(5); const k = new Kit(); DISZEK_RAJZ[d](k, 0, 0); return mesh(k.build()); };
export const palantaModell = n => { reseed(31); const k = new Kit(); AGYASOK(k, 0, 0, 0.62, 0.46); for (const [x, z] of [[-0.15, -0.09], [0.15, 0.09]]) NOVENY[n](k, x, z, 1); return mesh(k.build()); };
const ures = g => { g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.userData.sajat) { o.material.map?.dispose(); o.material.dispose(); } } }); };

export class Utca {
  // nev(id): egy tag neve
  constructor(scene, world, sim, q, nev) { Object.assign(this, { scene, world, sim, q, nev, hazak: new Map(), t: 0, n: 0, rejt: null }); this.rajzol(); this.frissit(); }

  // --- talaj ------------------------------------------------------------------
  rajzol() {
    const w = this.world, n = szakaszok(this.sim.team.utca); if (this.G) { ures(this.fold); w.showers = w.showers.filter(([, m]) => m.parent !== this.G); this.scene.remove(this.G); this.fu.dispose(); }
    this.n = n; setStreet(n); const G = this.G = new THREE.Group(), F = this.fold = new THREE.Group(), x0 = street.x0, x1 = street.x1, W = x1 - x0, D = UTCA.d, cx = (x0 + x1) / 2, cz = SOUTH + D / 2, z1 = SOUTH + D;
    const m = new THREE.Mesh(this.talaj(x0, W), w.ground.material); m.receiveShadow = true; F.add(m);
    F.add(w.cut([[u => [x0 + u, z1], 0, 1, W], [u => [x1, z1 - u], 1, 0, D], [u => [x0, SOUTH + u], -1, 0, D], ...(x1 > HALF ? [[u => [x1 - u, SOUTH], 0, -1, x1 - HALF]] : []), ...(x0 < -HALF ? [[u => [-HALF - u, SOUTH], 0, -1, -HALF - x0]] : [])], (x, z) => streetHeight(x, z)));
    reseed(300); const k = new Kit(), b = new Kit(), BW = W + 1.5, BD = D + 1.5;
    for (let i = 0; i < 12 * n + 16; i++) { const y = -0.7 - rnd() * 1.4, p = i % 3 ? [x0 + rnd() * W, y, z1] : [i % 2 ? x0 : x1, y, SOUTH + 1 + rnd() * (D - 2)]; k.blob(0.06 + rnd() * 0.13, ['#a79d90', '#8b8279', '#c3b8a4'][i % 3], ...p, { det: 1, rough: 0.25, s: [1.2, 0.8, 1.2] }); } F.add(mesh(k.build()));
    b.box(BW, 0.95, BD, '#7d4a2c', cx, -3.322, cz, { bev: 0.16, vary: 0 }); b.box(BW - 0.75, 0.22, BD - 0.75, '#93592f', cx, -2.442, cz, { bev: 0.08, vary: 0 });
    for (let i = 0; i < 20 * n; i++) { const l = 1 + rnd() * 4; b.box(l, 0.012, 0.01, i % 2 ? '#6d3f25' : '#8c5533', cx + (rnd() - 0.5) * (BW - l - 1), -3.2 + rnd() * 0.72, cz + BD / 2 + 0.002); } F.add(mesh(b.build(), w.baseMat));
    const ao = new THREE.Mesh(new THREE.PlaneGeometry(BW * 2.03, BD * 2.03), w.ao.material); ao.rotation.x = -PI / 2; ao.position.set(cx, -3.356, cz); F.add(ao);
    G.add(F); w.showers.push(...w.shower(G, cx, cz, W, D)); w.tabla.position.set(cx, -2.86, z1 + 0.78); this.gyep(x0, W); this.scene.add(G);
  }
  // 0: gyep, 1: út; az út a két sor között, és szakaszonként egy átjáró a tanya felé
  ut(x, z) { const v = z - SOUTH, [a, b] = UTCA.ut, kozep = Math.abs(x - Math.round(x / N) * N), w = (noise(x * 1.7, z * 1.7) - 0.5) * 0.22; return Math.max(smooth(1.18, 0.95, Math.abs(v - (a + b) / 2) + w), v < (a + b) / 2 ? smooth(0.72, 0.5, kozep + w) : 0); }
  talaj(x0, W) {
    const nx = W * 4 + 1, nz = UTCA.d * 4 + 1, pos = [], nor = [], mask = [], index = [], e = 0.12;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const x = x0 + i / 4, z = SOUTH + j / 4, a = streetHeight(x - e, z) - streetHeight(x + e, z), b = streetHeight(x, z - e) - streetHeight(x, z + e), l = Math.hypot(a, 2 * e, b); pos.push(x, streetHeight(x, z), z); nor.push(a / l, 2 * e / l, b / l); mask.push(this.ut(x, z), 0, 0);
      if (i < nx - 1 && j < nz - 1) { const k = j * nx + i; index.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1); }
    }
    const g = new THREE.BufferGeometry(); for (const [k, v] of [['position', pos], ['normal', nor], ['aMask', mask]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('aWild', new THREE.BufferAttribute(new Float32Array(nx * nz), 1)); g.setIndex(index); return g;
  }
  gyep(x0, W) {
    const M = this.szalak = []; for (let j = 0; j < UTCA.d; j++) for (let i = 0; i < W; i++) for (let q = 0; q < this.q.grass; q++) { const s = j * 991 + (i + x0) * 37 + q * 7.7 + 5e3, x = x0 + i + hash(s, 1), z = SOUTH + j + hash(s, 2); if (this.ut(x, z) < 0.15) M.push([x, z, hash(s, 3) * 6.28, 0.75 + hash(s, 4) * 0.8]); }
    const m = this.fu = new THREE.InstancedMesh(this.world.tuft, matGrass, M.length); m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(x0 + W / 2, 0.5, SOUTH + UTCA.d / 2), Math.hypot(W, UTCA.d) / 2 + 2); this.G.add(m);
  }
  // a ház, az ágyások és a gyalogút alatt nem nő fű
  nyir() {
    let n = 0; for (const [x, z, r, s] of this.szalak) { const t = portaUV(x, z), lakott = t && this.lakok.has(t.h); if (lakott && ((Math.abs(t.u - HAZ.u) < 1.35 && Math.abs(t.v - HAZ.v) < 1) || (t.u > 1.2 && t.u < 2.85 && t.v > 2.6 && t.v < 5.35) || (t.v < HAZIG + 0.1 && Math.abs(t.u - osveny(t.v)) < 0.28))) continue; this.fu.setMatrixAt(n++, M4.compose(P3.set(x, streetHeight(x, z) - 0.005, z), Q.setFromAxisAngle(UP, r), S3.set(s, s, s))); }
    this.fu.count = n; this.fu.instanceMatrix.needsUpdate = true;
  }

  // --- porták -----------------------------------------------------------------
  // rejt: { id, k }, akinek ezt a díszét épp áthelyezik, addig nem látszik a régi helyén
  frissit() {
    const U = this.sim.team.utca; if (szakaszok(U) !== this.n) { this.rajzol(); this.uresKulcs = ''; }
    const lakok = new Map(); for (const id in U) if (U[id].h >= 0) lakok.set(U[id].h, +id); this.lakok = lakok;
    for (const [h, q] of this.hazak) if (lakok.get(h) !== q.id) { this.scene.remove(q.g); ures(q.g); this.hazak.delete(h); }
    for (const [h, id] of lakok) {
      const p = U[id], nev = this.nev(id), disz = Object.entries(p.disz).filter(([k]) => this.rejt?.id !== id || this.rejt.k !== k), kulcs = [nev, p.fal, p.teto, p.kerites, p.virag, ...disz].join('|'), kert = p.kert.map(a => a ? `${a.k}${erett(a) ? 4 : Math.floor(a.g * 3.99)}${a.w}` : '').join('|'); let q = this.hazak.get(h);
      if (!q) { q = { id, g: new THREE.Group() }; const o = portaAt(h); q.g.position.set(o.x, 0, o.kapu); q.g.rotation.y = o.s > 0 ? 0 : PI; this.scene.add(q.g); this.hazak.set(h, q); }
      if (q.kulcs !== kulcs) { if (q.haz) { q.g.remove(q.haz); ures(q.haz); } q.g.add(q.haz = this.haz(h, p, nev, disz)); q.g.userData.hard = q.haz.children[0]; q.kulcs = kulcs; } if (q.kertKulcs !== kert) { if (q.kert) { q.g.remove(q.kert); ures(q.kert); } q.g.add(q.kert = this.kert(p)); q.kertKulcs = kert; }
    }
    const kulcs = `${this.n}:${[...lakok.keys()].sort((a, b) => a - b)}`; if (kulcs === this.uresKulcs) return; this.uresKulcs = kulcs; if (this.karok) { this.scene.remove(this.karok); ures(this.karok); }      // szabad telkek: sarokkarók és egy kis tábla
    reseed(7); const k = new Kit(); for (let h = 0; h < this.n * BLOCK; h++) if (!lakok.has(h)) { for (const [u, v] of [[-B, 0.2], [B, 0.2], [-B, V - 0.2], [B, V - 0.2]]) { const [x, z] = portaXZ(h, u, v); k.box(0.06, 0.3, 0.06, '#a9835a', x, 0, z, { vary: 0.15 }); k.box(0.066, 0.06, 0.066, '#d3382b', x, 0.24, z); } const [x, z] = portaXZ(h, 0, 0.5); k.box(0.05, 0.42, 0.05, '#7d5a3c', x, 0, z); k.box(0.5, 0.24, 0.035, '#cda26a', x, 0.36, z); k.box(0.2, 0.09, 0.045, '#5a9a4a', x, 0.41, z); k.add(new THREE.ConeGeometry(0.16, 0.08, 4), '#a65138', { p: [x, 0.54, z], s: [1, 1, 0.2], r: [0, 0, 0] }); }
    this.karok = k.parts.length ? mesh(k.build()) : new THREE.Group(); this.scene.add(this.karok); this.nyir();
  }
  haz(h, p, nev, disz) {
    reseed(900 + h * 13); const G = new THREE.Group(), k = new Kit(), { u: x, v, w, d } = HAZ, z = -v, fal = FAL[p.fal], cs = TETO[p.teto], fa = '#7d5a3c', c = p.fal ? '#f7f3ea' : '#3f6fa8', virag = VIRAG[p.virag], F = z + d / 2;
    k.box(w + 0.24, 0.08, d + 0.34, '#cfc3ae', x, 0, z + 0.08); k.box(w, 0.72, d, fal, x, 0.06, z); k.box(w + 0.04, 0.13, d + 0.04, '#9a8f80', x, 0.06, z); k.gable(w, d, 0.56, fal, x, 0.76, z); k.roof(w, d, 0.62, cs, x, 0.74, z, { rows: 7, over: 0.16 });
    k.box(0.36, 0.54, 0.05, fa, x, 0.08, F); k.ball(0.022, '#e3c15a', x + 0.12, 0.34, F + 0.035, { seg: 6 }); for (const s of [-0.75, 0.75]) k.window(0.34, 0.32, x + s, 0.34, F + 0.005, 0, c); for (const s of [1, -1]) k.window(0.28, 0.28, x + s * (w / 2 + 0.005), 0.36, z, s * PI / 2, c);
    k.box(0.22, 0.44, 0.22, '#b98a6a', x + 0.62, 1.14, z - 0.16); k.box(0.28, 0.05, 0.28, '#8f6a50', x + 0.62, 1.56, z - 0.16);
    for (let i = 0; i < 9; i++) { const t = (i + 0.4) / 9 * HAZIG; k.cyl(0.15, 0.16, 0.03, ['#b5aa98', '#a79d90', '#c3b8a4'][i % 3], osveny(t) + (rnd() - 0.5) * 0.08, 0, -t, { seg: 8, vary: 0.08 }); }
    const f = (a, b, e, g) => KERITES_RAJZ[p.kerites](k, a, -b, e, -g), KU = KAPU + 0.08; f(-B, 0.2, -KU, 0.2); f(KU, 0.2, B, 0.2); f(-B, 0.2, -B, V - 0.2); f(B, 0.2, B, V - 0.2); f(-B, V - 0.2, B, V - 0.2);
    for (const s of [-KU, KU]) k.box(0.09, 1.02, 0.09, fa, s, 0, -0.2); k.box(KU * 2 + 0.3, 0.07, 0.11, fa, 0, 0.98, -0.2);      // a kapu fölött a gazda neve
    k.rod([KU + 0.32, 0, 0.02], [KU + 0.32, 0.46, 0.02], 0.024, fa); k.box(0.17, 0.15, 0.27, '#d3382b', KU + 0.32, 0.45, 0.04); k.box(0.1, 0.015, 0.012, '#5d1a12', KU + 0.32, 0.54, 0.178); k.box(0.015, 0.1, 0.05, '#f2b51d', KU + 0.415, 0.55, 0.02);
    if (virag) { for (const s of [-0.75, 0.75]) { k.box(0.38, 0.06, 0.09, fa, x + s, 0.25, F + 0.07); viragok(k, x + s, 0.3, F + 0.07, 7, 0.32, virag); } for (const s of [-1, 1]) { k.box(1.6, 0.05, 0.2, '#5a3d28', s * 2.1, 0, 0.03); viragok(k, s * 2.1, 0.05, 0.03, 16, 1.5, virag); } }
    for (const [d, [a, b, r]] of disz) { const x = a / RACS, z = -b / RACS, volt = [k.parts.length, k.glows.length]; DISZEK_RAJZ[d](k, x, z); if (r) for (const g of [...k.parts.slice(volt[0]), ...k.glows.slice(volt[1])]) g.translate(-x, 0, -z).rotateY(r * PI / 2).translate(x, 0, z); } G.add(mesh(k.build()));
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const g = cv.getContext('2d'), t = new THREE.CanvasTexture(cv); g.fillStyle = '#e9cf9c'; g.fillRect(0, 0, 512, 128); g.strokeStyle = '#7d5a3c'; g.lineWidth = 10; g.strokeRect(5, 5, 502, 118); g.fillStyle = '#4a2f1b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '66px "Paytone One", Georgia, serif'; g.fillText(nev || '…', 256, 68, 470); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const b = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.31), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 })); b.userData.sajat = true; b.position.set(0, 1.2, -0.14); const b2 = new THREE.Mesh(b.geometry, b.material); b2.position.set(0, 1.2, -0.26); b2.rotation.y = PI; const l = new Kit(); l.box(1.28, 0.35, 0.1, fa, 0, 1.025, -0.2); G.add(b, b2, mesh(l.build())); return G;
  }
  kert(p) {
    reseed(31); const k = new Kit(); p.kert.forEach((a, i) => { const [x, v] = AGYAK[i], z = -v; AGYASOK(k, x, z, 0.62, 1.2, a?.w); if (a) { const t = erett(a) ? 1 : 0.25 + Math.floor(a.g * 3.99) * 0.2; for (let q = 0; q < 6; q++) NOVENY[a.k](k, x + (q % 2 ? 0.15 : -0.15), z + ((q >> 1) - 1) * 0.38, t); } }); return mesh(k.build());
  }

  // --- séta, kattintás ----------------------------------------------------------
  solid(x, z) {
    if (x < street.x0 + 0.25 || x > street.x1 - 0.25 || z > SOUTH + UTCA.d - 0.25 || (z < SOUTH + 0.25 && !(shown(x - 0.25, SOUTH) && shown(x + 0.25, SOUTH)))) return true;
    const t = portaUV(x, z), id = t && this.lakok.get(t.h); if (!id) return false; const { u, v } = t, r = 0.12, a = Math.abs(u); if ((a > B - r && a < B + r && v > 0.2 - r && v < V - 0.2 + r) || (Math.abs(v - 0.2) < r && a > KAPU - 0.1 && a < B + r) || (Math.abs(v - V + 0.2) < r && a < B + r)) return true;
    if (Math.abs(u - HAZ.u) < HAZ.w / 2 + 0.1 && Math.abs(v - HAZ.v) < HAZ.d / 2 + 0.12) return true; const p = this.sim.team.utca[id]; return Object.entries(p.disz).some(([k, [a, b]]) => Math.hypot(u - a / RACS, v - b / RACS) < DEKOR_R[k]);
  }
  // kinek a portáján áll; k: ennyivel a kapun kívül is; 0: senkién
  itt(x, z, k = 0) { if (!inStreet(x, z)) return 0; const t = portaUV(x, z); if (t) return this.lakok.get(t.h) || 0; if (!k) return 0; const f = portaUV(x, z - k) || portaUV(x, z + k); return f && Math.abs(f.u) < 1.6 ? this.lakok.get(f.h) || 0 : 0; }
  hely(x, z) { const t = inStreet(x, z) && portaUV(x, z); return t ? t.h : -1; }
  kapu(id) { const p = this.sim.porta(id); return p && portaAt(p.h); }
  update(dt) { if ((this.t -= dt) < 0) { this.t = 0.4; this.frissit(); } }
}
