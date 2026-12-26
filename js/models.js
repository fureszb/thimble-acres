// Az összes makettdarab: épületek, gépek, állatok, növények. Minden kódból épül, külső modell nélkül.
import * as THREE from 'three';
import { Kit, mesh, matProp, matMetal, matTree, matAnimal, reseed, rnd } from './kit.js';
import { ANIMALS, KERT, PIECES } from './data.js';
import { WORKS } from './works.js';
import { BASE, dress, inOrchard } from './estate.js';
import { flora, FLORA_GRID } from './flora.js';

const PI = Math.PI;
const C = {
  meszelt: '#f6f1e6', kek: '#2b4a9b', cserep: '#c4553a', cserep2: '#a8452f', fa: '#8a6242', fa2: '#a9835a', sotet: '#4a372a',
  nad: '#c9a765', piros: '#d3382b', acel: '#c9ced2', gumi: '#26272b', sarga: '#f1b92f', fold: '#a98c62', szalma: '#e2bf62', zold: '#4d8a3c',
};
const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };

// --- épületek -------------------------------------------------------------
const flowers = (k, x, y, z, n, w, cols) => { for (let i = 0; i < n; i++) k.ball(0.028, cols[i % cols.length], x + (rnd() - 0.5) * w, y + rnd() * 0.05, z + (rnd() - 0.5) * 0.06, { seg: 6, seg2: 4 }); };

export { inOrchard };
const B = { ...WORKS, ...BASE,
  haz(k) {
    k.box(2.62, 0.08, 1.72, '#cfc3ae', 0, 0, 0.02);
    k.box(2.3, 0.66, 1.0, C.meszelt, 0, 0.06, -0.18); k.box(2.34, 0.16, 1.04, C.kek, 0, 0.06, -0.18);
    k.gable(2.3, 1.38, 0.5, C.meszelt, 0, 0.68, 0);
    k.roof(2.3, 1.46, 0.62, C.cserep, 0, 0.66, 0.0, { rows: 7 });
    for (const x of [-1.05, -0.35, 0.35, 1.05]) { k.cyl(0.05, 0.06, 0.56, C.meszelt, x, 0.08, 0.68); k.box(0.15, 0.05, 0.15, C.kek, x, 0.07, 0.68); }
    k.box(2.3, 0.06, 0.09, C.fa, 0, 0.63, 0.68);
    for (const x of [-0.72, 0.72]) k.window(0.3, 0.3, x, 0.3, 0.335, 0, C.kek);
    k.box(0.34, 0.5, 0.04, C.kek, 0, 0.08, 0.33); k.box(0.24, 0.16, 0.05, '#2c3f55', 0, 0.38, 0.335, { glow: true, vary: 0 });
    for (const s of [1, -1]) { k.window(0.24, 0.26, s * 1.155, 0.32, -0.2, s * PI / 2, C.kek); k.ball(0.07, C.kek, s * 1.16, 0.95, -0.18, { s: [0.3, 1, 1] }); }
    k.box(0.2, 0.42, 0.2, C.meszelt, 0.62, 1.06, -0.12); k.box(0.26, 0.05, 0.26, C.cserep2, 0.62, 1.46, -0.12);
    for (const x of [-0.72, 0.72]) { k.box(0.34, 0.06, 0.09, C.cserep2, x, 0.24, 0.4); flowers(k, x, 0.32, 0.4, 9, 0.3, ['#e23a4b', '#ff6a78', '#d42338']); }
    for (const x of [-0.98, -0.44, 0.44, 0.98]) for (let i = 0; i < 6; i++) k.add(new THREE.ConeGeometry(0.022, 0.07, 5), '#c81e16', { p: [x + (i % 2 ? 0.02 : -0.02), 0.6 - i * 0.045, 0.73], r: [PI, 0, (i % 2 ? 0.5 : -0.5)] });
    k.box(0.5, 0.035, 0.14, C.fa, -0.35 + 0.75, 0.2, 0.5); k.box(0.04, 0.12, 0.12, C.fa, 0.2, 0.08, 0.5); k.box(0.04, 0.12, 0.12, C.fa, 0.6, 0.08, 0.5);
  },
  gepszin(k) {
    k.box(4.8, 0.05, 1.8, '#b9ab93', 0, 0, 0);
    for (const x of [-2.3, -1.15, 0, 1.15, 2.3]) { k.box(0.1, 1.0, 0.1, C.fa, x, 0.04, 0.78); k.box(0.1, 0.78, 0.1, C.fa, x, 0.04, -0.8); }
    for (let i = 0; i < 24; i++) k.box(0.19, 0.74, 0.035, i % 5 ? C.fa2 : '#94704a', -2.28 + i * 0.198, 0.05, -0.84, { vary: 0.1 });
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) k.box(0.035, 0.74 + i * 0.028, 0.19, C.fa2, s * 2.36, 0.05, -0.72 + i * 0.2, { vary: 0.1 });
    for (let i = 0; i < 20; i++) k.box(0.255, 0.035, 2.05, i % 7 === 3 ? '#8d3f2c' : '#a65138', -2.42 + i * 0.255, 0.98, 0, { r: [-0.125, 0, 0], vary: 0.06, bev: 0.01 });
    k.box(0.7, 0.34, 0.3, C.fa, -1.7, 0.05, -0.6); k.box(0.3, 0.3, 0.3, C.kek, -0.8, 0.05, -0.62); k.cyl(0.13, 0.13, 0.32, C.piros, 0.5, 0.05, -0.62); k.cyl(0.13, 0.13, 0.32, C.kek, 0.8, 0.05, -0.62);
    k.rod([1.4, 0.05, -0.72], [1.5, 0.72, -0.78], 0.015, C.fa); k.rod([1.62, 0.05, -0.72], [1.64, 0.7, -0.78], 0.015, C.fa);
  },
  gemes(k) {
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; k.box(0.15, 0.2, 0.09, '#b5aa98', Math.sin(a) * 0.17 + 0.18, 0, Math.cos(a) * 0.17, { r: [0, a, 0], vary: 0.12 }); }
    k.cyl(0.13, 0.13, 0.02, '#24465c', 0.18, 0.1, 0);
    k.rod([-0.3, 0, 0], [-0.3, 0.92, 0], 0.04, C.fa, { r2: 0.03 }); k.rod([-0.3, 0.86, 0], [-0.35, 1.02, 0.06], 0.02, C.fa); k.rod([-0.3, 0.86, 0], [-0.35, 1.02, -0.06], 0.02, C.fa);
    k.rod([-0.86, 0.5, 0], [0.18, 1.42, 0], 0.03, C.fa2, { r2: 0.016 }); k.box(0.12, 0.14, 0.12, '#8d8578', -0.82, 0.42, 0);
    k.rod([0.18, 1.42, 0], [0.18, 0.42, 0], 0.009, C.sotet); k.cyl(0.055, 0.045, 0.1, C.fa, 0.18, 0.32, 0);
    k.box(0.5, 0.1, 0.16, C.fa, 0.1, 0, 0.34); k.box(0.44, 0.02, 0.1, '#4c8fb0', 0.1, 0.085, 0.34);
  },
  malom(k) {
    k.cyl(0.62, 0.72, 0.14, '#a99d8a', 0, -0.06, 0, { seg: 20 });
    k.cyl(0.4, 0.6, 1.35, C.meszelt, 0, 0.06, 0, { seg: 20 }); k.cyl(0.575, 0.6, 0.12, C.kek, 0, 0.07, 0, { seg: 20 });
    k.add(new THREE.ConeGeometry(0.52, 0.5, 18), C.fa, { p: [0, 1.65, 0], vary: 0 }); k.cyl(0.52, 0.5, 0.05, C.sotet, 0, 1.38, 0, { seg: 18 });
    k.box(0.24, 0.42, 0.06, C.kek, 0, 0.06, 0.575, { r: [-0.13, 0, 0] });
    k.window(0.16, 0.2, 0, 0.75, 0.5, 0, C.kek); k.window(0.16, 0.2, 0.5, 0.62, 0, PI / 2, C.kek);
    k.rod([0, 1.5, 0.2], [0, 1.53, 0.68], 0.04, C.sotet);
  },
  silo(k) {
    k.box(1.8, 0.07, 1.8, '#b9b4aa', 0, 0, 0);
    for (const [x, z, h, r] of [[-0.42, -0.32, 1.65, 0.42], [0.45, 0.3, 1.25, 0.38]]) {
      for (let i = 0; i < 9; i++) k.cyl(r, r, h / 9 - 0.012, i % 2 ? '#d5d9db' : '#c3c9cd', x, 0.07 + i * h / 9, z, { seg: 20, vary: 0.02 });
      k.cyl(r - 0.012, r - 0.012, h, '#9ba3a8', x, 0.07, z, { seg: 20 });
      k.add(new THREE.ConeGeometry(r + 0.05, 0.28, 20), C.piros, { p: [x, h + 0.21, z] }); k.cyl(0.06, 0.06, 0.08, C.acel, x, h + 0.32, z);
      for (let i = 0; i < h * 8; i++) k.box(0.13, 0.012, 0.012, '#6d7478', x, 0.15 + i * 0.12, z + r + 0.03);
      for (const s of [-1, 1]) k.rod([x + s * 0.065, 0.07, z + r + 0.03], [x + s * 0.065, h + 0.1, z + r + 0.03], 0.008, '#6d7478');
    }
    k.rod([-0.42, 1.95, -0.32], [0.45, 1.6, 0.3], 0.035, C.sarga); k.rod([0.45, 1.6, 0.3], [0.45, 1.45, 0.3], 0.035, C.sarga);
    k.box(0.36, 0.3, 0.3, C.kek, -0.45, 0.07, 0.55); k.rod([-0.45, 0.2, 0.5], [-0.42, 1.95, -0.32], 0.028, C.sarga);
  },
  tyuk(k) {
    k.box(2.86, 0.03, 2.86, '#b99b6d', 0, 0, 0, { bev: 0.01 });
    k.fence(-1.42, -1.42, 1.42, -1.42); k.fence(-1.42, -1.42, -1.42, 1.42); k.fence(1.42, -1.42, 1.42, 1.42); k.fence(-1.42, 1.42, 0.3, 1.42); k.fence(0.85, 1.42, 1.42, 1.42);
    for (const [x, z] of [[-1.05, -1.15], [-0.15, -1.15], [-1.05, -0.55], [-0.15, -0.55]]) k.box(0.07, 0.26, 0.07, C.fa, x, 0, z);
    k.box(1.05, 0.5, 0.75, '#e8dcc2', -0.6, 0.25, -0.85); for (let i = 0; i < 9; i++) k.box(0.018, 0.5, 0.77, '#cbbd9e', -1.08 + i * 0.12, 0.25, -0.85);
    k.gable(1.0, 0.72, 0.26, '#e8dcc2', -0.6, 0.74, -0.85); k.roof(1.0, 0.75, 0.32, C.piros, -0.6, 0.72, -0.85, { rows: 4, over: 0.08 });
    k.box(0.2, 0.24, 0.03, C.sotet, -0.6, 0.27, -0.465); k.window(0.16, 0.14, -0.28, 0.45, -0.465, 0, C.fa);
    for (let i = 0; i < 7; i++) k.box(0.2, 0.02, 0.07, C.fa, -0.6, 0.235 - i * 0.036, -0.42 + i * 0.07, { r: [0.48, 0, 0] });
    k.box(0.6, 0.07, 0.13, C.fa, 0.75, 0.02, -0.9); k.box(0.54, 0.03, 0.08, C.sarga, 0.75, 0.07, -0.9);
    k.cyl(0.14, 0.14, 0.05, C.acel, 0.95, 0.03, 0.55); k.cyl(0.12, 0.12, 0.02, '#5fa3c4', 0.95, 0.07, 0.55);
  },
  juh(k) {
    k.box(3.86, 0.03, 2.86, '#a5a65c', 0, 0, 0, { bev: 0.01 });
    k.fence(-1.92, -1.42, 1.92, -1.42); k.fence(-1.92, -1.42, -1.92, 1.42); k.fence(1.92, -1.42, 1.92, 1.42); k.fence(-1.92, 1.42, 0.6, 1.42); k.fence(1.2, 1.42, 1.92, 1.42);
    k.box(2.1, 0.4, 0.95, C.meszelt, -0.75, 0, -0.85); k.box(0.5, 0.36, 0.04, C.sotet, -0.75, 0.02, -0.37); k.box(2.14, 0.1, 0.99, '#c3b79f', -0.75, 0, -0.85);
    k.gable(2.1, 0.95, 0.5, '#d8c9a4', -0.75, 0.4, -0.85);
    for (const s of [1, -1]) for (let r = 0; r < 4; r++) for (let i = 0; i < 11; i++) k.box(0.225, 0.07, 0.27, C.nad, -0.75 - 1.12 + i * 0.224, 0.98 - r * 0.16 + rnd() * 0.02, -0.85 + s * (0.1 + r * 0.155), { r: [s * 0.8, 0, 0], vary: 0.14, bev: 0.02 });
    k.box(2.5, 0.08, 0.16, '#b08f4d', -0.75, 1.06, -0.85);
    k.box(0.9, 0.08, 0.2, C.fa, 1.0, 0.1, -0.95); for (const x of [0.62, 1.38]) k.box(0.05, 0.12, 0.2, C.fa, x, 0, -0.95); k.blob(0.12, C.szalma, 0.85, 0.2, -0.95, { det: 1, s: [1.6, 0.7, 0.8] }); k.blob(0.12, C.szalma, 1.15, 0.2, -0.95, { det: 1, s: [1.6, 0.7, 0.8] });
  },
  tehen(k) {
    k.box(3.86, 0.03, 3.86, '#8fa550', 0, 0, 0, { bev: 0.01 });
    k.fence(-1.92, -1.92, 1.92, -1.92); k.fence(-1.92, -1.92, -1.92, 1.92); k.fence(1.92, -1.92, 1.92, 1.92); k.fence(-1.92, 1.92, 0.8, 1.92); k.fence(1.5, 1.92, 1.92, 1.92);
    k.box(3.3, 0.62, 1.3, C.meszelt, 0, 0, -1.15); k.box(3.34, 0.18, 1.34, '#b0563f', 0, 0, -1.15);
    k.gable(3.3, 1.3, 0.72, C.fa, 0, 0.62, -1.15); k.roof(3.3, 1.3, 0.78, C.cserep2, 0, 0.6, -1.15, { rows: 7 });
    for (const x of [-1.1, 0, 1.1]) { k.box(0.56, 0.5, 0.04, C.sotet, x, 0, -0.49); k.box(0.62, 0.05, 0.05, C.fa2, x, 0.5, -0.48); }
    for (const x of [-0.55, 0.55]) k.window(0.2, 0.18, x, 0.34, -0.495, 0, C.fa);
    k.window(0.24, 0.24, 1.67, 0.85, -1.15, PI / 2, C.fa); k.window(0.24, 0.24, -1.67, 0.85, -1.15, -PI / 2, C.fa);
    k.box(1.3, 0.13, 0.28, '#9b9384', -0.9, 0, 1.62); k.box(1.2, 0.03, 0.18, '#5fa3c4', -0.9, 0.105, 1.62);
    for (const [x, z] of [[1.5, -0.1], [1.5, 0.3]]) k.cyl(0.19, 0.19, 0.3, C.szalma, x, 0.05, z, { r: [0, 0, PI / 2], seg: 14 });
    for (const x of [1.0, 1.16]) k.cyl(0.055, 0.06, 0.15, C.acel, x, 0.02, -0.36, { seg: 10 });
  },
  mehes(k) {
    k.box(1.86, 0.03, 0.8, '#9aa858', 0, 0, 0);
    ['#e8b730', '#3f6bb8', '#f3efe4', '#d8573f'].forEach((c, i) => {
      const x = -0.66 + i * 0.44; k.box(0.26, 0.1, 0.26, C.fa, x, 0.02, 0); k.box(0.31, 0.17, 0.31, c, x, 0.12, 0); k.box(0.31, 0.15, 0.31, c, x, 0.3, 0); k.box(0.36, 0.05, 0.36, '#c9ced2', x, 0.45, 0); k.box(0.16, 0.025, 0.02, C.sotet, x, 0.14, 0.158);
    });
    for (let i = 0; i < 10; i++) { const x = -0.8 + i * 0.18, z = i % 2 ? 0.33 : -0.33; k.rod([x, 0, z], [x, 0.12, z], 0.008, C.zold); k.ball(0.03, ['#8a63c9', '#f2d53c', '#f5f0ff'][i % 3], x, 0.13, z, { seg: 6, seg2: 4 }); }
  },
  szelkut(k) {
    const h = 1.75; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.rod([x * 0.3, 0, z * 0.3], [x * 0.06, h, z * 0.06], 0.02, '#8b9196');
    for (let i = 0; i < 4; i++) { const t = i / 4 + 0.08, r = 0.3 - 0.24 * t, y = h * t, c = [[-r, -r], [r, -r], [r, r], [-r, r]]; for (let q = 0; q < 4; q++) { const a = c[q], b = c[(q + 1) % 4]; k.rod([a[0], y, a[1]], [b[0], y, b[1]], 0.01, '#a4abb0', { seg: 4 }); k.rod([a[0], y, a[1]], [b[0] * 0.82, y + h * 0.2, b[1] * 0.82], 0.007, '#a4abb0', { seg: 4 }); } }
    k.cyl(0.2, 0.22, 0.16, '#a99d8a', 0, 0, 0); k.cyl(0.17, 0.17, 0.02, '#4c8fb0', 0, 0.15, 0);
    k.rod([0, h, -0.42], [0, h, 0.16], 0.022, '#6d7478'); k.box(0.02, 0.22, 0.26, C.piros, 0, h - 0.11, -0.5);
  },
  // kőbánya: lépcsős fejtés, daru és csille
  banya(k) {
    k.box(1.88, 0.05, 1.88, '#8f877a', 0, 0, 0); const S = ['#a39b8e', '#8d867a', '#b5ad9e', '#79736a'];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6 - r; i++) k.box(0.32, 0.26, 0.34, S[(i + r) % 4], -0.8 + r * 0.05 + i * 0.32, 0.04 + r * 0.25, -0.72 + r * 0.03, { bev: 0.05, vary: 0.12, r: [0, (rnd() - 0.5) * 0.2, 0] });
    for (let r = 0; r < 2; r++) for (let i = 0; i < 3 - r; i++) k.box(0.34, 0.26, 0.32, S[(i + r + 1) % 4], -0.76, 0.04 + r * 0.25, -0.38 + i * 0.32, { bev: 0.05, vary: 0.12, r: [0, (rnd() - 0.5) * 0.2, 0] });
    k.rod([0.5, 0, -0.3], [0.5, 1.45, -0.3], 0.045, C.fa); k.rod([0.5, 1.4, -0.3], [-0.3, 1.2, 0.2], 0.03, C.fa2); k.rod([0.5, 0.75, -0.3], [0.05, 1.27, -0.02], 0.022, C.fa); k.rod([-0.3, 1.2, 0.2], [-0.3, 0.52, 0.2], 0.008, C.sotet); k.box(0.24, 0.18, 0.22, S[2], -0.3, 0.35, 0.2, { bev: 0.04 });
    for (const x of [0.28, 0.56]) k.box(0.025, 0.025, 1.3, '#6d7478', x, 0.05, 0.28); for (let i = 0; i < 6; i++) k.box(0.42, 0.02, 0.06, C.fa, 0.42, 0.045, -0.25 + i * 0.22);
    k.box(0.36, 0.18, 0.44, '#54565c', 0.42, 0.14, 0.48, { bev: 0.03 }); for (const x of [0.26, 0.58]) for (const z of [0.36, 0.6]) k.cyl(0.06, 0.06, 0.03, C.gumi, x, 0.09, z, { r: [0, 0, PI / 2], seg: 10 }); for (let i = 0; i < 6; i++) k.blob(0.075, S[i % 4], 0.32 + (i % 3) * 0.1, 0.34, 0.38 + (i >> 1) * 0.1, { det: 1 });
    for (let i = 0; i < 9; i++) k.blob(0.05 + rnd() * 0.05, S[i % 4], -0.4 + rnd() * 0.6, 0.08, 0.45 + rnd() * 0.4, { det: 1 });
  },
  szikla(k) { rock(k); },
  golya(k) {
    k.rod([0, 0, 0], [0, 1.6, 0], 0.04, C.fa); k.box(0.36, 0.04, 0.36, C.fa2, 0, 1.58, 0);
    for (let i = 0; i < 46; i++) { const a = rnd() * PI * 2, r = 0.2 + rnd() * 0.07, y = 1.63 + rnd() * 0.16; k.rod([Math.sin(a) * r, y, Math.cos(a) * r], [Math.sin(a + 1.1) * r, y + rnd() * 0.05, Math.cos(a + 1.1) * r], 0.009, i % 2 ? '#8b6b47' : '#6e5236', { seg: 4 }); }
    k.cyl(0.2, 0.17, 0.1, '#a88a58', 0, 1.62, 0);
  },
  orlo(k) {
    k.box(2.76, 0.05, 1.76, '#b9ab93', 0, 0, 0); k.box(1.55, 0.62, 1.12, C.meszelt, -0.5, 0.05, -0.2); k.box(1.59, 0.14, 1.16, '#a99d8a', -0.5, 0.05, -0.2);
    k.gable(1.55, 1.12, 0.46, C.fa2, -0.5, 0.67, -0.2); k.roof(1.55, 1.14, 0.52, C.cserep, -0.5, 0.65, -0.2, { rows: 6 }); k.box(0.34, 0.46, 0.04, C.kek, -0.75, 0.06, 0.37); k.window(0.22, 0.22, -0.15, 0.34, 0.375, 0, C.kek);
    for (const [y, r] of [[0.05, 0.4], [0.2, 0.36], [0.3, 0.3]]) k.cyl(r, r, 0.11, y > 0.25 ? '#cfc6b6' : '#a99d8a', 0.85, y, -0.2, { seg: 20 }); k.cyl(0.2, 0.07, 0.26, C.fa, 0.85, 0.5, -0.2, { seg: 4, r: [0, PI / 4, 0] }); for (const s of [-1, 1]) k.rod([0.85 + s * 0.3, 0.2, -0.2], [0.85 + s * 0.2, 0.72, -0.2], 0.025, C.fa);
    for (const [x, z, c] of [[0.5, 0.55, '#efe6d2'], [0.78, 0.6, '#e6dabf'], [1.06, 0.52, '#efe6d2'], [0.66, 0.42, '#e0c9a0']]) { k.blob(0.14, c, x, 0.17, z, { det: 1, rough: 0.08, s: [0.9, 1.15, 0.8] }); k.cyl(0.04, 0.06, 0.06, c, x, 0.29, z, { seg: 8 }); }
  },
  kemence(k) {
    k.box(2.76, 0.05, 1.76, '#c4a884', 0, 0, 0); k.box(1.45, 0.6, 1.12, '#f3dfb8', -0.55, 0.05, -0.2); k.box(1.49, 0.13, 1.16, '#b0563f', -0.55, 0.05, -0.2);
    k.gable(1.45, 1.12, 0.46, '#f3dfb8', -0.55, 0.65, -0.2); k.roof(1.45, 1.14, 0.52, C.cserep2, -0.55, 0.63, -0.2, { rows: 6 }); k.box(0.34, 0.46, 0.04, '#6e4a2c', -0.9, 0.06, 0.37); k.window(0.4, 0.24, -0.32, 0.32, 0.375, 0, '#6e4a2c'); k.box(0.56, 0.03, 0.26, C.piros, -0.32, 0.62, 0.48, { r: [0.4, 0, 0] });
    k.cyl(0.5, 0.52, 0.24, '#d9c8a8', 0.8, 0.05, -0.1, { seg: 20 }); k.ball(0.46, C.meszelt, 0.8, 0.28, -0.1, { seg: 18, seg2: 12, s: [1, 0.85, 1] }); k.box(0.24, 0.2, 0.12, '#2a1c14', 0.8, 0.28, 0.3); k.box(0.16, 0.1, 0.14, '#ff9a3c', 0.8, 0.28, 0.3, { glow: true, vary: 0 }); k.box(0.36, 0.06, 0.16, '#a99d8a', 0.8, 0.22, 0.34); k.box(0.19, 0.55, 0.19, C.meszelt, 0.8, 0.55, -0.32); k.box(0.24, 0.05, 0.24, C.cserep2, 0.8, 1.08, -0.32);
    for (let i = 0; i < 9; i++) k.cyl(0.045, 0.045, 0.34, C.fa, 1.24, 0.06 + (i / 3 | 0) * 0.085, 0.3 + (i % 3) * 0.095, { r: [0, 0, PI / 2], seg: 7, vary: 0.15 });
    k.box(0.62, 0.03, 0.24, C.fa2, 0.15, 0.25, 0.62); for (const s of [-0.26, 0.26]) k.box(0.04, 0.2, 0.2, C.fa, 0.15 + s, 0.05, 0.62); for (const x of [-0.05, 0.15, 0.35]) k.ball(0.085, '#c98a45', x, 0.32, 0.62, { s: [1, 0.62, 1.15], vary: 0.12 });
  },
  sajt(k) {
    k.box(2.76, 0.05, 1.76, '#b7b1a4', 0, 0, 0); k.box(1.7, 0.26, 1.16, '#a79d90', -0.45, 0.05, -0.2); for (let i = 0; i < 22; i++) k.box(0.2, 0.1, 0.03, ['#b5aa98', '#938a7c', '#c3b8a4'][i % 3], -1.2 + (i % 8) * 0.215, 0.07 + (i / 8 | 0) * 0.08, 0.385, { vary: 0.1 }); k.box(1.66, 0.4, 1.12, C.meszelt, -0.45, 0.3, -0.2);
    k.gable(1.66, 1.12, 0.48, C.fa, -0.45, 0.7, -0.2); k.roof(1.66, 1.14, 0.54, '#5d7488', -0.45, 0.68, -0.2, { rows: 6 }); k.box(0.36, 0.5, 0.04, '#3f7a72', -0.95, 0.06, 0.4); for (const x of [-0.4, 0.05]) k.window(0.24, 0.22, x, 0.4, 0.37, 0, '#3f7a72');
    for (const s of [-1, 1]) for (const z of [-0.5, 0.2]) k.box(0.05, 0.86, 0.05, C.fa, 0.92 + s * 0.3, 0.05, z); for (const y of [0.2, 0.46, 0.72]) { k.box(0.7, 0.03, 0.8, C.fa2, 0.92, y, -0.15); for (const x of [0.76, 1.08]) for (const z of [-0.4, -0.12, 0.14]) k.cyl(0.115, 0.115, 0.11, (x + z) % 0.2 > 0.05 ? '#f2c84b' : '#e8b33a', x, y + 0.03, z, { seg: 14, vary: 0.08 }); } k.box(0.86, 0.04, 0.96, '#5d7488', 0.92, 0.95, -0.15, { r: [0.08, 0, 0] });
    for (const x of [0.62, 0.86]) { k.cyl(0.08, 0.09, 0.2, C.acel, x, 0.05, 0.6, { seg: 12 }); k.cyl(0.05, 0.08, 0.05, C.acel, x, 0.25, 0.6, { seg: 12 }); }
  },
  kecske(k) {
    k.box(2.86, 0.03, 2.86, '#a3a763', 0, 0, 0, { bev: 0.01 });
    k.fence(-1.42, -1.42, 1.42, -1.42); k.fence(-1.42, -1.42, -1.42, 1.42); k.fence(1.42, -1.42, 1.42, 1.42); k.fence(-1.42, 1.42, 0.3, 1.42); k.fence(0.85, 1.42, 1.42, 1.42);
    k.box(1.4, 0.44, 0.8, C.fa2, -0.55, 0, -0.9); for (let i = 0; i < 12; i++) k.box(0.02, 0.44, 0.82, C.fa, -1.2 + i * 0.118, 0, -0.9); k.box(0.36, 0.34, 0.03, C.sotet, -0.75, 0.01, -0.49); k.window(0.18, 0.15, -0.2, 0.2, -0.49, 0, C.meszelt);
    k.gable(1.4, 0.8, 0.28, C.fa2, -0.55, 0.44, -0.9); k.roof(1.4, 0.82, 0.34, '#5c7f4a', -0.55, 0.42, -0.9, { rows: 4, over: 0.1 });
    for (const [x, z, h] of [[0.75, -0.75, 0.3], [1.05, -0.95, 0.18], [0.95, -0.45, 0.14]]) k.box(0.34, h, 0.3, '#a19a8f', x, 0, z, { bev: 0.05, vary: 0.1, r: [0, x, 0] });      // kövek, amikre felmásznak
    k.box(0.6, 0.08, 0.16, C.fa, 0.85, 0.05, 1.1); k.blob(0.1, C.szalma, 0.72, 0.15, 1.1, { det: 1, s: [1.6, 0.7, 0.8] }); k.blob(0.1, C.szalma, 1.0, 0.15, 1.1, { det: 1, s: [1.6, 0.7, 0.8] });
  },
  diszno(k) {
    k.box(3.86, 0.03, 2.86, '#a3855c', 0, 0, 0, { bev: 0.01 });
    k.fence(-1.92, -1.42, 1.92, -1.42); k.fence(-1.92, -1.42, -1.92, 1.42); k.fence(1.92, -1.42, 1.92, 1.42); k.fence(-1.92, 1.42, 0.6, 1.42); k.fence(1.2, 1.42, 1.92, 1.42);
    k.box(2.3, 0.4, 0.86, '#c98f74', -0.7, 0, -0.93); k.box(2.34, 0.1, 0.9, '#8f4b38', -0.7, 0, -0.93); for (const x of [-1.4, -0.7, 0]) { k.box(0.42, 0.3, 0.03, C.sotet, x, 0.01, -0.49); k.box(0.48, 0.04, 0.05, C.fa2, x, 0.31, -0.485); }
    k.gable(2.3, 0.86, 0.3, '#c98f74', -0.7, 0.4, -0.93); k.roof(2.3, 0.88, 0.36, C.cserep, -0.7, 0.38, -0.93, { rows: 4, over: 0.08 });
    k.cyl(0.55, 0.55, 0.012, '#6b4a31', 1.05, 0.026, -0.35, { seg: 22, s: [1.15, 1, 0.8] }); k.cyl(0.44, 0.44, 0.012, '#5a3d29', 1.1, 0.032, -0.33, { seg: 22, s: [1.1, 1, 0.75] }); for (let i = 0; i < 7; i++) k.blob(0.05, '#7a583b', 1.05 + Math.cos(i) * 0.6, 0.03, -0.35 + Math.sin(i) * 0.42, { det: 1, s: [1.4, 0.5, 1] });
    k.box(1.1, 0.1, 0.2, C.fa, -1.0, 0.02, 1.2); k.box(1.0, 0.03, 0.13, '#e0c58a', -1.0, 0.095, 1.2); for (let i = 0; i < 5; i++) k.ball(0.045, ['#e8892b', '#c9a35a'][i % 2], -1.35 + i * 0.17, 0.14, 1.2, { seg: 7, seg2: 5 });
  },
  lo(k) {
    k.box(3.86, 0.03, 3.86, '#c2a877', 0, 0, 0, { bev: 0.01 }); k.box(3.2, 0.01, 2.3, '#cdb486', 0, 0.026, 0.55);
    for (const s of [[-1.92, -1.92, 1.92, -1.92], [-1.92, -1.92, -1.92, 1.92], [1.92, -1.92, 1.92, 1.92], [-1.92, 1.92, 0.8, 1.92], [1.5, 1.92, 1.92, 1.92]]) k.fence(...s);
    k.box(3.3, 0.66, 1.0, '#efe3cb', 0, 0, -1.35); k.box(3.34, 0.14, 1.04, C.fa, 0, 0, -1.35); k.gable(3.3, 1.0, 0.5, C.fa, 0, 0.66, -1.35); k.roof(3.3, 1.02, 0.56, '#5d7488', 0, 0.64, -1.35, { rows: 6 });
    for (const x of [-1.15, -0.38, 0.38, 1.15]) { k.box(0.48, 0.5, 0.04, C.sotet, x, 0.02, -0.84); k.box(0.5, 0.24, 0.05, '#2f6f63', x, 0.02, -0.83); k.rod([x - 0.22, 0.05, -0.8], [x + 0.22, 0.23, -0.8], 0.012, C.meszelt); k.box(0.56, 0.05, 0.05, C.fa2, x, 0.52, -0.83); }
    for (const [x, z, c] of [[-0.9, 0.6, C.piros], [0.95, 0.75, C.kek]]) { for (const s of [-1, 1]) { k.box(0.06, 0.32, 0.06, C.meszelt, x + s * 0.34, 0, z); k.box(0.12, 0.03, 0.22, C.fa, x + s * 0.34, 0, z); } for (const y of [0.12, 0.24]) for (let i = 0; i < 4; i++) k.rod([x - 0.32 + i * 0.16, y, z], [x - 0.16 + i * 0.16, y, z], 0.02, i % 2 ? C.meszelt : c); }      // ugratóakadályok
    k.box(0.5, 0.12, 0.2, '#9b9384', -1.55, 0, 1.6); k.box(0.44, 0.02, 0.14, '#5fa3c4', -1.55, 0.105, 1.6); k.ball(0.06, '#f1c53a', 0, 1.18, -0.85, { s: [1, 1, 0.3] });
  },
  lekvaros(k) {
    k.box(2.76, 0.05, 1.76, '#bfae94', 0, 0, 0); k.box(1.6, 0.62, 1.12, '#f4d9c4', -0.5, 0.05, -0.2); k.box(1.64, 0.14, 1.16, '#a8421f', -0.5, 0.05, -0.2); k.gable(1.6, 1.12, 0.46, '#f4d9c4', -0.5, 0.67, -0.2); k.roof(1.6, 1.14, 0.52, '#8a3b52', -0.5, 0.65, -0.2, { rows: 6 });
    k.box(0.34, 0.46, 0.04, '#6e4a2c', -1.0, 0.06, 0.37); for (const x of [-0.5, -0.05]) k.window(0.24, 0.24, x, 0.34, 0.375, 0, '#a8421f'); k.box(0.16, 0.4, 0.16, C.meszelt, -0.1, 1.0, -0.35); k.box(0.2, 0.04, 0.2, '#a8421f', -0.1, 1.4, -0.35);
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; k.blob(0.075, '#8b857b', 0.88 + Math.cos(a) * 0.3, 0.09, -0.15 + Math.sin(a) * 0.3, { det: 1 }); } k.cyl(0.2, 0.2, 0.03, '#ff9a3c', 0.88, 0.05, -0.15, { glow: true, vary: 0 }); k.cyl(0.3, 0.22, 0.26, '#b8683a', 0.88, 0.2, -0.15, { seg: 20 }); k.cyl(0.27, 0.27, 0.012, '#8e2436', 0.88, 0.45, -0.15, { seg: 20 }); k.rod([0.8, 0.4, -0.1], [1.12, 0.85, 0.05], 0.018, C.fa2);      // üst
    k.box(1.1, 0.04, 0.26, C.fa2, 0.45, 0.28, 0.62); for (const s of [-0.48, 0.48]) k.box(0.04, 0.24, 0.22, C.fa, 0.45 + s, 0.05, 0.62); for (let i = 0; i < 6; i++) { const x = 0.02 + i * 0.17, c = i % 2 ? '#ee9a35' : '#a8321f'; k.cyl(0.055, 0.055, 0.12, c, x, 0.32, 0.62, { seg: 12 }); k.cyl(0.06, 0.06, 0.03, i % 2 ? C.kek : '#f6f1e6', x, 0.44, 0.62, { seg: 12 }); }
  },
  // ünnepi díszek
  himes(k) {
    k.cyl(0.34, 0.38, 0.1, '#b5aa98', 0, 0, 0, { seg: 20 }); for (let i = 0; i < 16; i++) k.rod([Math.cos(i * 0.4) * 0.24, 0.1, Math.sin(i * 0.4) * 0.24], [Math.cos(i * 0.4) * 0.3, 0.2 + (i % 3) * 0.03, Math.sin(i * 0.4) * 0.3], 0.012, C.zold, { seg: 4 });
    k.ball(0.27, '#c8202c', 0, 0.42, 0, { s: [0.95, 1.28, 0.95], seg: 26, seg2: 18 }); const at = y => Math.sqrt(Math.max(0, 1 - ((y - 0.42) / 0.346) ** 2)) * 0.257; for (const y of [0.3, 0.55]) k.cyl(at(y) + 0.006, at(y) + 0.006, 0.022, '#fbf6ea', 0, y, 0, { seg: 26 });
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; k.ball(0.03, i % 2 ? '#f1c53a' : '#fbf6ea', Math.cos(a) * 0.262, 0.43, Math.sin(a) * 0.262, { seg: 8, seg2: 6 }); if (i % 2) for (const y of [0.225, 0.66]) k.ball(0.022, '#f1c53a', Math.cos(a) * at(y), y, Math.sin(a) * at(y), { seg: 7, seg2: 5 }); }
  },
  koszoru(k) {
    k.cyl(0.2, 0.24, 0.07, '#b5aa98', 0, 0, 0, { seg: 16 }); k.rod([0, 0, 0], [0, 1.3, 0], 0.032, C.fa); k.rod([-0.3, 1.25, 0], [0.3, 1.25, 0], 0.02, C.fa);
    for (let i = 0; i < 30; i++) { const a = i / 30 * PI * 2, x = Math.cos(a) * 0.28, z = Math.sin(a) * 0.28; k.blob(0.055, i % 3 ? '#e2bf62' : '#c99a3a', x, 0.8, z, { det: 1, s: [1, 1.2, 1] }); if (i % 5 === 0) { k.ball(0.035, i % 2 ? C.piros : '#3f6bb8', x * 1.15, 0.82, z * 1.15, { seg: 8, seg2: 6 }); k.rod([x, 0.75, z], [x * 1.1, 0.48, z * 1.1], 0.013, i % 2 ? C.piros : C.meszelt); } }
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.78; for (let q = 0; q < 7; q++) { const t = q / 6, r = 0.28 * Math.cos(t * 1.5); k.blob(0.042, q % 2 ? '#e2bf62' : '#d0a544', Math.cos(a) * r, 0.82 + Math.sin(t * 1.5) * 0.36, Math.sin(a) * r, { det: 1 }); } } k.ball(0.055, C.piros, 0, 1.33, 0);
  },
  fenyo(k) {
    k.cyl(0.16, 0.13, 0.16, C.piros, 0, 0, 0, { seg: 14 }); k.rod([0, 0.1, 0], [0, 0.4, 0], 0.04, C.fa);
    for (let i = 0; i < 5; i++) k.add(new THREE.ConeGeometry(0.4 * (1 - i * 0.18), 0.4, 13, 1), i % 2 ? '#2f6a45' : '#387a50', { p: [0, 0.44 + i * 0.21, 0], r: [0, i, 0] });
    for (let i = 0; i < 26; i++) { const t = i / 26, a = i * 1.15, r = 0.37 * (1 - t * 0.86); k.ball(0.028, ['#ffd86b', '#ff6a5a', '#7ec8ff', '#fff2c4'][i % 4], Math.cos(a) * r, 0.34 + t * 1.02, Math.sin(a) * r, { glow: true, vary: 0, seg: 8, seg2: 6 }); }
    k.add(new THREE.OctahedronGeometry(0.09), '#ffd23e', { p: [0, 1.56, 0], s: [1, 1.3, 0.5] }); for (const [x, z, c] of [[0.28, 0.26, '#2b4a9b'], [-0.27, 0.28, '#f1b92f'], [0.02, 0.36, '#d3382b']]) { k.box(0.16, 0.13, 0.16, c, x, 0, z); k.box(0.165, 0.135, 0.03, '#fbf6ea', x, 0, z); }
  },
  kupa(k) {
    k.box(0.5, 0.12, 0.5, '#8a8377', 0, 0, 0, { bev: 0.02 }); k.box(0.36, 0.42, 0.36, '#c9c2b4', 0, 0.12, 0, { bev: 0.03 }); k.box(0.24, 0.12, 0.012, '#e8b730', 0, 0.28, 0.182); k.box(0.42, 0.05, 0.42, '#8a8377', 0, 0.54, 0);
    const g = '#f1c53a'; k.cyl(0.07, 0.12, 0.05, g, 0, 0.59, 0, { seg: 18 }); k.cyl(0.03, 0.045, 0.1, g, 0, 0.64, 0, { seg: 14 }); k.cyl(0.17, 0.07, 0.2, g, 0, 0.73, 0, { seg: 22 }); k.cyl(0.185, 0.18, 0.03, '#ffdf7a', 0, 0.92, 0, { seg: 22 });
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = -1.3 + i * 0.5, b = a + 0.5; k.rod([s * (0.14 + Math.cos(a) * 0.1), 0.83 + Math.sin(a) * 0.08, 0], [s * (0.14 + Math.cos(b) * 0.1), 0.83 + Math.sin(b) * 0.08, 0], 0.014, g, { seg: 6 }); }
  },
  bala(k) { for (const [x, y, z] of [[-0.22, 0, 0], [0.22, 0, 0], [0, 0.36, 0]]) { k.cyl(0.21, 0.21, 0.62, C.szalma, x, y - 0.1, z, { r: [PI / 2, 0, 0], seg: 16, vary: 0.08 }); for (const s of [-0.18, 0, 0.18]) k.cyl(0.214, 0.214, 0.02, '#c69b3f', x, y + 0.2, z + s, { r: [PI / 2, 0, 0], seg: 16 }); } },
  viragos(k) {
    k.box(0.86, 0.09, 0.86, '#b5aa98', 0, 0, 0); k.box(0.76, 0.05, 0.76, '#5b4030', 0, 0.06, 0);
    for (let i = 0; i < 26; i++) { const x = (rnd() - 0.5) * 0.66, z = (rnd() - 0.5) * 0.66, h = z < -0.05 ? 0.35 + rnd() * 0.25 : 0.14 + rnd() * 0.1; k.rod([x, 0.1, z], [x, 0.1 + h, z], 0.009, C.zold, { seg: 4 }); const cs = ['#e8385a', '#ffd23e', '#f7f2ff', '#c33fa0', '#ff7a3c']; for (let q = 0; q < (z < -0.05 ? 4 : 1); q++) k.ball(0.04 - q * 0.004, cs[i % 5], x, 0.1 + h - q * 0.075, z + (q % 2) * 0.02, { seg: 7, seg2: 5 }); }
  },
};

// szikla: három összenőtt kőtömb
function rock(k) { reseed(29); const S = ['#a19a8f', '#8b857b', '#b4ada0']; k.blob(0.34, S[0], 0, 0.17, 0, { det: 1, rough: 0.3, s: [1, 0.85, 0.9] }); k.blob(0.23, S[1], 0.24, 0.1, 0.12, { det: 1, rough: 0.3 }); k.blob(0.18, S[2], -0.25, 0.08, 0.16, { det: 1, rough: 0.3 }); k.blob(0.07, S[1], 0.05, 0.04, 0.36, { det: 1 }); }
export const rockGeo = () => { const k = new Kit(); rock(k); return k.geo(); };

// épületszintek: minden szint kap valami láthatót
const SIZE = { haz: [2.62, 1.72, 1.5], gepszin: [4.8, 1.8, 1.05] };
function adorn(type, lvl, w, d, h) {
  const k = new Kit(), x = w / 2 - 0.1, z = d / 2 - 0.1; reseed(lvl * 31 + type.length);
  if (type === 'haz') {
    if (lvl >= 2) { k.box(0.62, 0.66, 0.62, C.meszelt, -1.12, 0.05, 0.5); k.box(0.66, 0.14, 0.66, C.kek, -1.12, 0.05, 0.5); k.window(0.24, 0.26, -1.12, 0.3, 0.82, 0, C.kek); k.add(new THREE.ConeGeometry(0.52, 0.42, 4), C.cserep, { p: [-1.12, 0.91, 0.5], r: [0, PI / 4, 0] }); }
    if (lvl >= 3) { k.cyl(0.3, 0.32, 1.75, C.meszelt, 1.12, 0.05, -0.42, { seg: 18 }); k.cyl(0.325, 0.325, 0.12, C.kek, 1.12, 0.06, -0.42, { seg: 18 }); k.add(new THREE.ConeGeometry(0.42, 0.6, 18), C.cserep2, { p: [1.12, 2.1, -0.42] }); for (const y of [0.75, 1.35]) k.window(0.18, 0.24, 1.12, y, -0.115, 0, C.kek); }
    if (lvl >= 4) { k.box(0.8, 0.42, 0.5, C.meszelt, -0.1, 0.86, 0.32); k.window(0.3, 0.22, -0.1, 0.96, 0.58, 0, C.kek); k.roof(0.8, 0.5, 0.26, C.cserep, -0.1, 1.27, 0.32, { rows: 3, over: 0.06 }); k.box(0.9, 0.03, 0.26, C.fa2, -0.1, 0.84, 0.66); for (let i = 0; i < 6; i++) k.box(0.02, 0.16, 0.02, C.fa, -0.5 + i * 0.16, 0.87, 0.78); k.box(0.84, 0.025, 0.03, C.fa, -0.1, 1.02, 0.78); }
    if (lvl >= 5) { k.rod([1.12, 2.35, -0.42], [1.12, 2.85, -0.42], 0.014, '#d9a52c'); k.ball(0.06, '#f1c53a', 1.12, 2.45, -0.42); k.box(0.32, 0.17, 0.012, C.piros, 1.29, 2.64, -0.42); k.box(2.4, 0.05, 0.06, '#e8b730', 0, 1.33, 0); }
    return mesh(k.build());
  }
  // lámpák, virágládák, zászlók és aranyozott csúcs
  for (const s of [-1, 1]) { k.rod([s * x, 0, z], [s * x, 0.62, z], 0.018, C.sotet); k.box(0.1, 0.12, 0.1, '#ffdf9a', s * x, 0.62, z, { glow: true, vary: 0 }); k.box(0.14, 0.03, 0.14, C.sotet, s * x, 0.74, z); }
  if (lvl >= 3) for (const s of [-1, 1]) { k.rod([s * x, 0, -z], [s * x, h + 0.55, -z], 0.02, '#f3ede0'); k.box(0.3, 0.18, 0.012, s > 0 ? C.piros : C.kek, s * (x - 0.16), h + 0.34, -z); }
  if (lvl >= 4) for (const s of [-1, 1]) { k.box(0.3, 0.11, 0.13, '#b5aa98', s * (x - 0.28), 0, z + 0.03); flowers(k, s * (x - 0.28), 0.15, z + 0.03, 10, 0.26, ['#e23a4b', '#ffd23e', '#c33fa0']); }
  if (lvl >= 5) for (const s of [-1, 1]) { k.ball(0.055, '#f1c53a', s * x, h + 0.6, -z); k.add(new THREE.OctahedronGeometry(0.1), '#f1c53a', { p: [s * x, 0.86, z] }); }
  return mesh(k.build(), matMetal);
}

const sails = () => { const k = new Kit(); for (let i = 0; i < 4; i++) { const a = i * PI / 2, c = Math.cos(a), s = Math.sin(a); k.rod([0, 0, 0], [c * 1.15, s * 1.15, 0], 0.025, C.fa); for (let q = 0; q < 8; q++) { const r = 0.28 + q * 0.115; k.rod([c * r - s * 0.02, s * r + c * 0.02, 0], [c * r - s * 0.3, s * r + c * 0.3, 0.03], 0.01, C.fa2, { seg: 4 }); } k.box(0.86, 0.25, 0.012, '#efe6d2', 0, -0.125, 0); const g = k.parts.pop(); g.translate(0.69, 0.165, 0.012); g.rotateZ(a); k.parts.push(g); } k.ball(0.06, C.sotet); return mesh(k.build()); };
const rotor = () => { const k = new Kit(); for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; k.box(0.075, 0.26, 0.01, i % 2 ? '#eef1f2' : '#cfd6da', 0, 0.09, 0, { r: [0, 0.4, 0] }); const g = k.parts.pop(); g.rotateZ(a); k.parts.push(g); } k.ball(0.045, C.piros); k.add(new THREE.TorusGeometry(0.34, 0.008, 4, 28), '#8b9196'); return mesh(k.build()); };

const cache = {};
const FLAT = new Set([...ANIMALS, 'mehes', 'uveghaz', ...Object.keys(PIECES), ...Object.keys(KERT)]);
export function building(type, lvl = 1, w, d, waterMat) {
  if (!cache[type]) { reseed(type.length * 7919 + 13); const k = new Kit(); B[type](k); cache[type] = k.build(); }
  const g = mesh(cache[type], type === 'silo' || type === 'szelkut' || type === 'kupa' ? matMetal : matProp);
  if (type === 'malom') { const s = sails(); s.position.set(0, 1.53, 0.7); g.add(s); g.userData.anim = (t, dt, wind) => { s.rotation.z -= dt * (0.25 + wind * 0.9); }; }
  if (type === 'szelkut') { const s = rotor(); s.position.set(0, 1.75, 0.18); g.add(s); g.userData.anim = (t, dt, wind) => { s.rotation.z -= dt * (0.8 + wind * 3); }; }
  if (type === 'golya') { const s = stork(); s.position.set(0, 1.74, 0); s.scale.setScalar(1.1); g.add(s); g.userData.anim = (t, dt, w, season) => { s.visible = season !== 3; s.rotation.y = Math.sin(t * 0.13) * 1.5; s.userData.head.rotation.x = Math.max(0, Math.sin(t * 0.7)) * -0.9; }; }
  if (BASE[type]) dress(g, type, { treeGeo, farTree, vineGeo, grapeGeo }, waterMat);
  if (lvl > 1) {
    const [W, D, H] = SIZE[type] || [w, d, new THREE.Box3().setFromObject(g).max.y];
    if (!SIZE[type] && !FLAT.has(type)) { const y = 1 + 0.07 * (lvl - 1); for (const c of g.children) c.scale.y = y; }      // magasabb falak, nagyobb tárolók
    g.add(adorn(type, lvl, W, D, H));
  }
  return g;
}

export function stork(flying) {
  const g = new THREE.Group(), k = new Kit(), h = new Kit();
  k.ball(0.1, '#fbfaf5', 0, 0.2, 0, { s: [0.8, 0.8, 1.45] });
  if (flying) { k.box(0.42, 0.012, 0.13, '#fbfaf5', 0.24, 0.21, 0.02); k.box(0.42, 0.012, 0.13, '#fbfaf5', -0.24, 0.21, 0.02); k.box(0.2, 0.012, 0.16, '#23242a', 0.52, 0.21, -0.01); k.box(0.2, 0.012, 0.16, '#23242a', -0.52, 0.21, -0.01); k.rod([0.02, 0.18, -0.1], [0.02, 0.17, -0.36], 0.008, '#d8402c'); k.rod([-0.02, 0.18, -0.1], [-0.02, 0.17, -0.36], 0.008, '#d8402c'); }
  else { k.ball(0.075, '#23242a', 0, 0.2, -0.11, { s: [0.9, 0.6, 1.3] }); k.rod([0.03, 0, 0], [0.03, 0.16, 0], 0.008, '#d8402c'); k.rod([-0.03, 0, 0], [-0.03, 0.16, 0], 0.008, '#d8402c'); }
  h.rod([0, 0, 0], flying ? [0, 0.02, 0.18] : [0, 0.18, 0.05], 0.022, '#fbfaf5'); const [hy, hz] = flying ? [0.02, 0.19] : [0.19, 0.06];
  h.ball(0.035, '#fbfaf5', 0, hy, hz); h.rod([0, hy, hz + 0.02], [0, hy - 0.02, hz + 0.2], 0.011, '#d8402c', { r2: 0.003 });
  const head = mesh(h.build()); head.position.set(0, 0.24, 0.11);
  g.add(mesh(k.build()), head); g.userData.head = head;
  return g;
}

// --- gépek ----------------------------------------------------------------
function wheel(r, w, hub) {
  const k = new Kit(); k.cyl(r, r, w, C.gumi, 0, -w / 2, 0, { seg: 18 }); k.cyl(r * 0.58, r * 0.58, w + 0.012, hub, 0, -w / 2 - 0.006, 0, { seg: 12 });
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; k.box(r * 0.16, w * 0.96, r * 0.13, '#34353a', Math.cos(a) * r, -w * 0.48, Math.sin(a) * r, { r: [0, -a, 0], bev: 0.004 }); }
  const g = k.geo(); g.rotateZ(PI / 2);
  const m = new THREE.Mesh(g, matProp); m.castShadow = true; return m;
}
// a kis munkagépek vontatmánya; igaz, ha munka közben leereszkedik
function tow(s, type, W, hub) {
  s.rod([0, 0.14, 0.24], [0, 0.14, 0.02], 0.018, '#54565c');
  if (type === 'balazo') { s.box(0.46, 0.3, 0.46, '#4da35a', 0, 0.12, -0.2, { bev: 0.09 }); s.cyl(0.19, 0.19, 0.48, '#3b7a45', 0, 0.06, -0.22, { r: [0, 0, PI / 2], seg: 18 }); s.box(0.62, 0.05, 0.1, '#54565c', 0, 0.05, 0.06); for (let i = 0; i < 9; i++) s.rod([-0.28 + i * 0.07, 0.07, 0.08], [-0.28 + i * 0.07, 0.015, 0.12], 0.006, C.acel, { seg: 4 }); s.cyl(0.15, 0.15, 0.34, C.szalma, 0, 0.0, -0.54, { r: [0, 0, PI / 2], seg: 18 }); for (const x of [-0.28, 0.28]) W(0.12, 0.08, x, -0.74, hub); return false; }
  if (type === 'tragyaszoro') { s.box(0.46, 0.06, 0.62, '#54565c', 0, 0.16, -0.24); for (const x of [-1, 1]) s.box(0.03, 0.2, 0.62, '#c9772a', x * 0.22, 0.2, -0.24, { r: [0, 0, x * -0.12] }); s.box(0.46, 0.2, 0.03, '#c9772a', 0, 0.2, 0.06); s.blob(0.2, '#5b4030', 0, 0.34, -0.22, { det: 2, rough: 0.16, s: [0.95, 0.5, 1.35] }); for (const x of [-0.12, 0.12]) { s.cyl(0.1, 0.1, 0.025, C.acel, x, 0.1, -0.6, { seg: 14 }); for (let i = 0; i < 4; i++) s.box(0.17, 0.03, 0.015, '#54565c', x, 0.12, -0.6, { r: [0, i * PI / 4, 0] }); } for (const x of [-0.27, 0.27]) W(0.13, 0.09, x, -0.78, hub); return false; }
  s.cyl(0.17, 0.17, 0.34, '#f4f7f8', 0, 0.02, -0.06, { r: [0, 0, PI / 2], seg: 18 }); s.cyl(0.174, 0.174, 0.05, '#2f7fc4', 0, 0.165, -0.06, { r: [0, 0, PI / 2], seg: 18 }); s.cyl(0.05, 0.05, 0.04, C.kek, 0, 0.36, -0.06); s.box(0.95, 0.025, 0.03, '#54565c', 0, 0.2, -0.27); for (const x of [-1, 1]) s.rod([x * 0.1, 0.34, -0.25], [x * 0.46, 0.215, -0.27], 0.008, '#54565c'); for (let i = 0; i < 10; i++) { const x = -0.45 + i * 0.1; s.rod([x, 0.2, -0.27], [x, 0.13, -0.28], 0.006, C.kek, { seg: 4 }); s.cyl(0.012, 0.02, 0.02, '#f1b92f', x, 0.115, -0.28, { seg: 6 }); } return true;
}
export function vehicle(type, lvl = 1, P = {}) {      // P: az alkatrészek szintje; a nagyobb motor, kerék, tank mind látszik a gépen
  const up = k => (P[k] || 1) - 1, big = 1 + up('kerek') * 0.09, tool = 1 + up('eszkoz') * 0.08;
  const base = type !== 'kombajn' && type !== 'teher';      // a kisebb munkagépek is traktoralvázra épülnek
  const paint = { balazo: ['#3f8f4a', '#2b8f86', '#e8921c', '#2b4a9b', '#7a2f8a'], tragyaszoro: ['#e8921c', '#d3382b', '#2f8a4a', '#2b4a9b', '#7a2f8a'], permetezo: ['#2f7fc4', '#2b8f86', '#e8921c', '#d3382b', '#7a2f8a'] }[type]?.[lvl - 1] || (type === 'traktor' ? [C.piros, '#2f8a4a', '#e8921c', '#2b4a9b', '#7a2f8a'][lvl - 1] : ['#f4f0e6', '#7cc05a', '#f1b92f', '#4d9fc4', '#d3382b'][lvl - 1]), hub = lvl > 2 ? '#f6f1e6' : C.sarga;
  const g = new THREE.Group(), body = new THREE.Group(), k = new Kit(), wheels = []; g.add(body);
  const W = (r, w, x, z, hub) => { if (type !== 'teher') { r *= big; w *= 1 + up('kerek') * 0.12; x += Math.sign(x) * up('kerek') * 0.012; } const m = wheel(r, w, hub); m.position.set(x, r, z); g.add(m); wheels.push([m, r]); return m; };
  let parts = {};
  if (base) {
    k.box(0.22, 0.18, 0.44, paint, 0, 0.17, 0.2, { bev: 0.04 }); k.box(0.17, 0.1, 0.02, '#2a2b30', 0, 0.21, 0.425); k.box(0.12, 0.08, 0.5, '#3b3c42', 0, 0.1, 0.12);
    for (const s of [-1, 1]) { k.ball(0.022, '#fff2c4', s * 0.06, 0.32, 0.415, { glow: true, seg: 8, seg2: 6 }); k.box(0.12, 0.03, 0.3, paint, s * 0.2, 0.42, -0.14, { bev: 0.012 }); k.box(0.1, 0.12, 0.03, paint, s * 0.2, 0.31, 0.01); }
    k.box(0.3, 0.12, 0.28, paint, 0, 0.2, -0.14); k.box(0.12, 0.05, 0.12, '#2a2b30', 0, 0.32, -0.16); k.box(0.12, 0.12, 0.03, '#2a2b30', 0, 0.35, -0.23);
    for (const [x, z] of [[-0.14, 0.02], [0.14, 0.02], [-0.14, -0.27], [0.14, -0.27]]) k.rod([x, 0.3, z], [x * 0.94, 0.66, z * 0.92], 0.012, '#2a2b30');
    k.box(0.35, 0.035, 0.38, '#f3ede0', 0, 0.65, -0.12); k.rod([0.07, 0.34, 0.3], [0.07, 0.55 + up('motor') * 0.05, 0.3], 0.014 + up('motor') * 0.003, '#54565c'); k.rod([0, 0.34, 0.02], [0, 0.43, -0.04], 0.01, '#2a2b30');
    k.ball(0.06, '#e9b48a', 0, 0.52, -0.14); k.box(0.13, 0.13, 0.1, C.kek, 0, 0.36, -0.15); k.cyl(0.055, 0.06, 0.04, C.szalma, 0, 0.56, -0.14); k.cyl(0.1, 0.1, 0.012, C.szalma, 0, 0.555, -0.14);
    W(0.2, 0.12, 0.21, -0.14, hub); W(0.2, 0.12, -0.21, -0.14, hub); W(0.115, 0.08, 0.15, 0.32, hub); W(0.115, 0.08, -0.15, 0.32, hub);
    if (type !== 'traktor') { const t = new Kit(), im = tow(t, type, W, hub), m = mesh(t.build()); m.position.set(0, 0, -0.52); m.scale.x = 0.94 + tool * 0.06; body.add(m); if (im) parts.imp = m; } else {
    const s = new Kit(); s.rod([0, 0.14, 0.24], [0, 0.14, 0], 0.018, '#54565c'); s.box(0.86, 0.05, 0.06, C.kek, 0, 0.14, 0); s.box(0.8, 0.13, 0.15, C.kek, 0, 0.19, -0.05, { bev: 0.03 }); s.box(0.7, 0.02, 0.1, C.sarga, 0, 0.31, -0.05);
    for (let i = 0; i < 8; i++) { const x = -0.37 + i * 0.106; s.rod([x, 0.15, -0.05], [x, 0.02, -0.12], 0.008, '#8b9196'); s.cyl(0.055, 0.055, 0.012, C.acel, x, 0.05, -0.14, { r: [0, 0, PI / 2], seg: 12 }); }
    const imp = mesh(s.build()); imp.position.set(0, 0, -0.52); imp.scale.x = tool; body.add(imp); parts.imp = imp; }
  } else if (type === 'kombajn') {
    k.box(0.52, 0.34, 0.8, paint, 0, 0.2, -0.18, { bev: 0.05 }); k.box(0.54, 0.09, 0.82, C.kek, 0, 0.24, -0.18, { bev: 0.02 }); k.box(0.46, 0.06, 0.4, paint, 0, 0.54, -0.3, { bev: 0.02 }); k.box(0.38, 0.05, 0.32, C.sarga, 0, 0.57, -0.3);
    k.box(0.34, 0.28, 0.24, '#33506e', 0, 0.5, 0.2, { glow: true, vary: 0 }); k.box(0.38, 0.04, 0.3, C.kek, 0, 0.77, 0.19); for (const s of [-1, 1]) { k.box(0.025, 0.28, 0.025, paint, s * 0.17, 0.5, 0.315); k.ball(0.022, '#fff2c4', s * 0.15, 0.82, 0.32, { glow: true, seg: 8, seg2: 6 }); }
    k.box(0.4, 0.2, 0.34, '#3b3c42', 0, 0.12, 0.3, { r: [0.35, 0, 0] }); k.rod([0.28, 0.5, -0.1], [0.28, 0.62, -0.56], 0.035, C.kek); k.box(0.4, 0.2, 0.2, '#3b3c42', 0, 0.16, -0.62, { r: [0.5, 0, 0] }); k.rod([-0.18, 0.6, -0.5], [-0.18, 0.74, -0.52], 0.02, '#54565c');
    k.box(1.02 * tool, 0.05, 0.26, C.piros, 0, 0.045, 0.56, { r: [0.12, 0, 0] }); k.box(1.02 * tool, 0.18, 0.035, C.piros, 0, 0.07, 0.44); for (const s of [-1, 1]) k.box(0.035, 0.2, 0.32, C.piros, s * 0.51 * tool, 0.04, 0.58);
    W(0.2, 0.15, 0.27, 0.12, hub); W(0.2, 0.15, -0.27, 0.12, hub); W(0.12, 0.09, 0.23, -0.5, hub); W(0.12, 0.09, -0.23, -0.5, C.sarga);
    const r = new Kit(); r.cyl(0.018, 0.018, 0.96, C.sarga, 0, -0.48, 0); const gg = r.parts.pop(); gg.rotateZ(PI / 2); r.parts.push(gg);
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2, y = Math.sin(a) * 0.13, z = Math.cos(a) * 0.13; r.box(0.96, 0.02, 0.02, C.sarga, 0, y - 0.01, z); for (let q = 0; q < 9; q++) r.box(0.008, 0.06, 0.008, '#8b6d1c', -0.44 + q * 0.11, y - 0.06, z); for (const x of [-0.46, 0, 0.46]) r.rod([x, 0, 0], [x, y, z], 0.008, C.sarga, { seg: 4 }); }
    const reel = mesh(r.build()); reel.position.set(0, 0.24, 0.64); reel.scale.x = tool; body.add(reel); parts.reel = reel;
  } else {
    k.box(0.4, 0.3, 0.28, '#2a8f86', 0, 0.14, 0.32, { bev: 0.05 }); k.box(0.36, 0.14, 0.2, '#33506e', 0, 0.3, 0.34, { glow: true, vary: 0 }); k.box(0.4, 0.04, 0.26, '#f3ede0', 0, 0.44, 0.32); k.box(0.42, 0.07, 0.04, '#e8e4da', 0, 0.12, 0.47);
    k.box(0.44, 0.05, 0.62, C.fa, 0, 0.17, -0.14); for (const s of [-1, 1]) k.box(0.025, 0.13, 0.62, C.fa2, s * 0.21, 0.2, -0.14); k.box(0.44, 0.13, 0.025, C.fa2, 0, 0.2, -0.44);
    for (const s of [-1, 1]) k.ball(0.025, '#fff2c4', s * 0.13, 0.22, 0.465, { glow: true, seg: 8, seg2: 6 });
    const l = new Kit(); [[-0.1, 0.02, C.sarga], [0.1, 0.02, '#e9e2d2'], [-0.1, -0.24, C.piros], [0.1, -0.24, '#e2bf62']].forEach(([x, z, c]) => { l.box(0.18, 0.11, 0.22, C.fa2, x, 0.22, z - 0.04); l.blob(0.075, c, x, 0.33, z - 0.04, { det: 1, s: [1, 0.55, 1.2] }); });
    const load = mesh(l.build()); body.add(load); parts.load = load;
    for (const [x, z] of [[0.2, 0.3], [-0.2, 0.3], [0.2, -0.28], [-0.2, -0.28]]) W(0.095, 0.07, x, z, '#e8e4da');
  }
  if (type !== 'teher') {
    const T = base, t = up('tank'), e = up('motor'), a = up('alvaz'), f = up('fulke');
    if (t) for (const s of t > 1 ? [-1, 1] : [1]) k.cyl(0.035 + t * 0.012, 0.035 + t * 0.012, 0.16 + t * 0.035, '#c9ced2', s * (T ? 0.17 : 0.33), T ? 0.17 : 0.3, T ? 0.12 : -0.32, { r: [PI / 2, 0, 0], seg: 12 });
    if (e) { const [y, z] = T ? [0.35, 0.18] : [0.62, -0.42]; k.box(0.1 + e * 0.015, 0.03 + e * 0.018, 0.16 + e * 0.02, '#3b3c42', 0, y, z, { bev: 0.015 }); if (e > 2) for (const s of [-1, 1]) k.rod([s * 0.09, y, z], [s * 0.12, y + 0.22, z - 0.04], 0.016, C.acel); }
    if (a) { const z = T ? 0.47 : -0.76; k.box(0.26 + a * 0.03, 0.05 + a * 0.012, 0.045, a > 2 ? '#e8b730' : '#54565c', 0, 0.11, z); for (const s of [-1, 1]) k.box(0.03, 0.05, 0.4, '#54565c', s * 0.12, 0.09, T ? 0.24 : -0.5); }
    if (f) { const [y, z] = T ? [0.36, -0.12] : [0.55, 0.19]; if (T) { k.box(0.018, 0.28, 0.27, '#5b86a8', 0.145, y, z, { glow: true, vary: 0 }); k.box(0.018, 0.28, 0.27, '#5b86a8', -0.145, y, z, { glow: true, vary: 0 }); if (f > 1) k.box(0.26, 0.28, 0.018, '#5b86a8', 0, y, z - 0.15, { glow: true, vary: 0 }); } const Y = T ? 0.685 : 0.81; if (f > 2) k.box(0.3, 0.035, 0.05, '#fff2c4', 0, Y, z + 0.17, { glow: true, vary: 0 }); if (f > 3) k.box(0.2, 0.06, 0.2, '#f3ede0', 0, Y, z - 0.04, { bev: 0.02 }); }
  }
  if (lvl > 1 && type !== 'teher') { const [x, y, z] = base ? [0, 0.685, -0.12] : [0, 0.81, 0.19]; k.cyl(0.03, 0.035, 0.05, '#ff9a2e', x, y, z, { seg: 10, glow: true }); if (lvl > 2) for (const s of [-1, 1]) k.box(0.05, 0.03, 0.04, '#fff2c4', x + s * 0.11, y, z + 0.1, { glow: true, vary: 0 }); }
  body.add(mesh(k.build(), matMetal));
  g.userData = { wheels, body, ...parts };
  return g;
}

// --- állatok --------------------------------------------------------------
const L0 = [0, 0, 0], H0 = [0, 0, 0];
function beast(fn) {
  const k = new Kit();
  const part = (m, o = {}) => ({ ...o, x: { aLeg: o.leg || L0, aHead: o.head || H0 } });
  fn(k, part); return k.geo();
}
export const animalGeo = {
  tyuk: () => beast((k, p) => {
    const h = { head: [0.13, 0.05, 1] };
    k.ball(0.075, '#ffffff', 0, 0.12, 0, p(0, { s: [0.85, 0.85, 1.2], seg: 10, seg2: 7 })); k.add(new THREE.ConeGeometry(0.05, 0.1, 6), '#f2ece0', p(0, { p: [0, 0.17, -0.09], r: [-0.75, 0, 0] }));
    k.rod([0, 0.14, 0.05], [0, 0.21, 0.085], 0.03, '#ffffff', p(0, h)); k.ball(0.034, '#ffffff', 0, 0.225, 0.09, p(0, { ...h, seg: 8, seg2: 6 })); k.box(0.01, 0.03, 0.045, '#d9291f', 0, 0.25, 0.09, p(0, h)); k.add(new THREE.ConeGeometry(0.012, 0.035, 5), '#f0a52a', p(0, { ...h, p: [0, 0.22, 0.135], r: [PI / 2, 0, 0] })); k.box(0.012, 0.025, 0.012, '#d9291f', 0, 0.185, 0.118, p(0, h));
    for (const s of [-1, 1]) k.rod([s * 0.03, 0.06, 0], [s * 0.03, 0, 0.005], 0.007, '#f0a52a', p(0, { leg: [s > 0 ? 0 : PI, 0.07, 0.8] }));
  }),
  juh: () => beast((k, p) => {
    const h = { head: [0.3, 0.17, 1] }, w = '#ebe3cf', d = '#5b4634';
    k.blob(0.16, w, 0, 0.27, 0, p(0, { det: 2, rough: 0.12, s: [0.92, 0.9, 1.4] })); k.blob(0.09, w, 0, 0.33, 0.17, p(0, { ...h, det: 1, rough: 0.1 }));
    k.box(0.085, 0.09, 0.15, d, 0, 0.32, 0.27, p(0, { ...h, r: [0.35, 0, 0], bev: 0.03 }));
    for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) { const a = i * 1.15, y0 = 0.41 + i * 0.026; k.rod([s * (0.035 + i * 0.026 + Math.cos(a) * 0.018), y0, 0.2 + Math.sin(a) * 0.018], [s * (0.035 + (i + 1) * 0.026 + Math.cos(a + 1.15) * 0.018), y0 + 0.026, 0.2 + Math.sin(a + 1.15) * 0.018], 0.015 - i * 0.0015, '#8a7758', p(0, { ...h, seg: 5 })); }
      k.box(0.06, 0.02, 0.03, d, s * 0.075, 0.35, 0.23, p(0, h));
      for (const z of [0.12, -0.13]) k.box(0.045, 0.19, 0.045, d, s * 0.075, 0, z, p(0, { leg: [(s > 0) === (z > 0) ? 0 : PI, 0.2, 1], bev: 0.01 }));
    }
  }),
  tehen: () => beast((k, p) => {
    const h = { head: [0.5, 0.3, 1] }, a = '#b4552c', w = '#fbf6ea';
    k.ball(0.2, a, 0, 0.42, 0, p(0, { s: [0.88, 0.9, 1.75], seg: 14, seg2: 10 })); k.ball(0.14, w, 0.075, 0.45, -0.1, p(0, { s: [0.88, 0.9, 1] })); k.ball(0.13, w, -0.085, 0.42, 0.12, p(0, { s: [0.84, 0.95, 1] })); k.ball(0.15, w, 0, 0.335, 0, p(0, { s: [0.92, 0.85, 1.8] })); k.ball(0.055, '#eeb0a0', 0, 0.25, -0.17, p(0, { s: [1, 0.8, 1] }));
    k.rod([0, 0.46, 0.27], [0, 0.55, 0.42], 0.09, a, p(0, { ...h, seg: 9 })); k.box(0.14, 0.15, 0.2, w, 0, 0.5, 0.47, p(0, { ...h, r: [0.3, 0, 0], bev: 0.045 })); k.box(0.11, 0.08, 0.07, '#eeb0a0', 0, 0.475, 0.57, p(0, { ...h, r: [0.3, 0, 0], bev: 0.03 }));
    for (const s of [-1, 1]) {
      k.box(0.1, 0.025, 0.05, a, s * 0.11, 0.6, 0.4, p(0, { ...h, r: [0, 0, s * 0.25] })); k.rod([s * 0.05, 0.64, 0.41], [s * 0.1, 0.72, 0.43], 0.014, '#efe2c4', p(0, h)); k.ball(0.012, '#1d1a18', s * 0.07, 0.6, 0.51, p(0, { ...h, seg: 6, seg2: 4 }));
      for (const z of [0.2, -0.24]) { k.box(0.07, 0.28, 0.075, w, s * 0.1, 0.03, z, p(0, { leg: [(s > 0) === (z > 0) ? 0 : PI, 0.32, 1], bev: 0.02 })); k.box(0.075, 0.04, 0.08, '#3a2d26', s * 0.1, 0, z, p(0, { leg: [(s > 0) === (z > 0) ? 0 : PI, 0.32, 1] })); }
    }
    k.rod([0, 0.5, -0.34], [0, 0.25, -0.39], 0.012, a, p(0)); k.ball(0.028, w, 0, 0.23, -0.39, p(0));
  }),
  kecske: () => beast((k, p) => {
    const h = { head: [0.33, 0.17, 1] }, w = '#f3ede0', b = '#8a6a4c';
    k.ball(0.12, w, 0, 0.29, 0, p(0, { s: [0.8, 0.88, 1.6], seg: 12, seg2: 9 })); k.ball(0.1, b, 0, 0.31, -0.08, p(0, { s: [0.86, 0.86, 1.1] })); k.rod([0, 0.33, 0.14], [0, 0.43, 0.22], 0.052, w, p(0, { ...h, seg: 8 }));
    k.box(0.075, 0.08, 0.14, w, 0, 0.41, 0.27, p(0, { ...h, r: [0.4, 0, 0], bev: 0.028 })); k.add(new THREE.ConeGeometry(0.02, 0.09, 6), '#d9cfba', p(0, { ...h, p: [0, 0.345, 0.32], r: [PI, 0, 0] }));      // szakáll
    for (const s of [-1, 1]) {
      k.rod([s * 0.025, 0.48, 0.23], [s * 0.04, 0.57, 0.17], 0.013, '#6b5a48', p(0, { ...h, seg: 6 })); k.rod([s * 0.04, 0.57, 0.17], [s * 0.05, 0.6, 0.09], 0.01, '#6b5a48', p(0, { ...h, r2: 0.003, seg: 6 })); k.box(0.07, 0.018, 0.03, b, s * 0.068, 0.45, 0.22, p(0, { ...h, r: [0, 0, s * -0.3] })); k.ball(0.009, '#1d1a18', s * 0.036, 0.455, 0.3, p(0, { ...h, seg: 6, seg2: 4 }));
      for (const z of [0.12, -0.14]) k.box(0.038, 0.22, 0.04, z > 0 ? w : b, s * 0.06, 0, z, p(0, { leg: [(s > 0) === (z > 0) ? 0 : PI, 0.23, 1], bev: 0.01 }));
    }
    k.add(new THREE.ConeGeometry(0.024, 0.08, 6), b, p(0, { p: [0, 0.39, -0.2], r: [-0.5, 0, 0] }));
  }),
  diszno: () => beast((k, p) => {
    const h = { head: [0.24, 0.18, 1] }, a = '#eeb1a2', d = '#d98f82';
    k.ball(0.165, a, 0, 0.23, 0, p(0, { s: [0.88, 0.85, 1.5], seg: 16, seg2: 11 })); k.ball(0.105, a, 0, 0.255, 0.23, p(0, { ...h, s: [0.95, 0.95, 1], seg: 12, seg2: 9 })); k.cyl(0.045, 0.048, 0.06, d, 0, 0.235, 0.31, p(0, { ...h, r: [PI / 2, 0, 0], seg: 12 })); k.ball(0.09, '#c98d80', 0.05, 0.27, -0.1, p(0, { s: [0.95, 0.85, 1] }));
    for (const s of [-1, 1]) {
      k.box(0.06, 0.07, 0.014, d, s * 0.06, 0.32, 0.25, p(0, { ...h, r: [0.7, 0, s * -0.35], bev: 0.006 })); k.ball(0.011, '#241a18', s * 0.045, 0.285, 0.32, p(0, { ...h, seg: 6, seg2: 4 })); k.ball(0.009, '#a35f55', s * 0.016, 0.237, 0.372, p(0, { ...h, seg: 6, seg2: 4 }));
      for (const z of [0.13, -0.14]) k.box(0.055, 0.12, 0.06, a, s * 0.08, 0, z, p(0, { leg: [(s > 0) === (z > 0) ? 0 : PI, 0.13, 1], bev: 0.014 }));
    }
    for (let i = 0; i < 6; i++) { const f = q => [Math.cos(q * 1.4) * 0.022, 0.28 + Math.sin(q * 1.4) * 0.022, -0.24 - q * 0.011]; k.rod(f(i), f(i + 1), 0.008, d, p(0, { seg: 5 })); }
  }),
  lo: () => beast((k, p) => {
    const h = { head: [0.6, 0.27, 1] }, a = '#8a4f2a', d = '#2c211c', w = '#fbf6ea';
    k.ball(0.18, a, 0, 0.5, 0, p(0, { s: [0.82, 0.92, 1.75], seg: 16, seg2: 11 })); k.rod([0, 0.56, 0.24], [0, 0.82, 0.42], 0.085, a, p(0, { ...h, r2: 0.055, seg: 10 })); k.box(0.1, 0.11, 0.25, a, 0, 0.78, 0.49, p(0, { ...h, r: [0.55, 0, 0], bev: 0.035 })); k.box(0.035, 0.015, 0.2, w, 0, 0.865, 0.5, p(0, { ...h, r: [0.55, 0, 0] })); k.box(0.085, 0.075, 0.07, '#4a3026', 0, 0.735, 0.6, p(0, { ...h, r: [0.55, 0, 0], bev: 0.025 }));
    for (let i = 0; i < 8; i++) k.box(0.035, 0.12, 0.06, d, 0, 0.6 + i * 0.034, 0.19 + i * 0.027, p(0, { ...h, r: [-0.9, 0, 0], vary: 0.1 })); k.box(0.2, 0.05, 0.22, '#d3382b', 0, 0.645, -0.02, p(0, { bev: 0.02 })); k.box(0.14, 0.05, 0.17, '#5a3d28', 0, 0.68, -0.02, p(0, { bev: 0.02 }));      // sörény, nyereg
    for (const s of [-1, 1]) {
      k.add(new THREE.ConeGeometry(0.022, 0.08, 5), a, p(0, { ...h, p: [s * 0.035, 0.905, 0.42] })); k.ball(0.012, '#1d1a18', s * 0.05, 0.82, 0.48, p(0, { ...h, seg: 6, seg2: 4 }));
      for (const z of [0.21, -0.23]) { const l = { leg: [(s > 0) === (z > 0) ? 0 : PI, 0.42, 1] }; k.box(0.062, 0.4, 0.07, a, s * 0.085, 0.05, z, p(0, { ...l, bev: 0.02 })); k.box(0.066, 0.07, 0.074, w, s * 0.085, 0.045, z, p(0, l)); k.box(0.07, 0.05, 0.08, d, s * 0.085, 0, z, p(0, l)); }
    }
    k.rod([0, 0.58, -0.3], [0, 0.42, -0.4], 0.035, d, p(0)); k.rod([0, 0.44, -0.39], [0, 0.2, -0.41], 0.042, d, p(0, { r2: 0.015 }));
  }),
  kacsa: () => beast((k, p) => {          // tőkés réce: zöldfejű, barna hátú
    const h = { head: [0.2, 0.06, 1] }, a = '#b9a58a', y = '#f0952a';
    k.ball(0.085, a, 0, 0.125, 0, p(0, { s: [0.88, 0.8, 1.4], seg: 12, seg2: 9 })); k.ball(0.07, '#6f5238', 0, 0.13, 0.055, p(0, { s: [0.9, 0.85, 0.9], seg: 10, seg2: 8 })); k.add(new THREE.ConeGeometry(0.04, 0.09, 6), '#ffffff', p(0, { p: [0, 0.165, -0.12], r: [-0.95, 0, 0] })); k.rod([0, 0.15, 0.08], [0, 0.24, 0.1], 0.028, '#2f7a52', p(0, { ...h, r2: 0.024, seg: 8 })); k.cyl(0.03, 0.03, 0.012, '#ffffff', 0, 0.18, 0.088, p(0, { ...h, seg: 10 })); k.ball(0.042, '#2f7a52', 0, 0.258, 0.105, p(0, { ...h, seg: 10, seg2: 8 })); k.box(0.042, 0.014, 0.06, y, 0, 0.243, 0.155, p(0, { ...h, bev: 0.005 }));
    for (const s of [-1, 1]) { k.ball(0.008, '#1d1a18', s * 0.03, 0.27, 0.13, p(0, { ...h, seg: 6, seg2: 4 })); k.ball(0.058, '#cbbca4', s * 0.06, 0.135, -0.015, p(0, { s: [0.35, 0.7, 1.35], seg: 9, seg2: 7 })); k.box(0.012, 0.03, 0.05, '#2b5a9b', s * 0.082, 0.125, -0.05, p(0)); k.rod([s * 0.03, 0.07, 0], [s * 0.03, 0.01, 0.005], 0.008, y, p(0, { leg: [s > 0 ? 0 : PI, 0.08, 0.8] })); k.box(0.036, 0.01, 0.05, y, s * 0.03, 0, 0.015, p(0, { leg: [s > 0 ? 0 : PI, 0.08, 0.8] })); }
  }),
  liba: () => beast((k, p) => {
    const h = { head: [0.24, 0.08, 1] }, a = '#ffffff', y = '#f0862a';
    k.ball(0.11, a, 0, 0.19, 0, p(0, { s: [0.85, 0.85, 1.45], seg: 14, seg2: 10 })); k.add(new THREE.ConeGeometry(0.05, 0.12, 6), a, p(0, { p: [0, 0.23, -0.16], r: [-1, 0, 0] })); k.rod([0, 0.21, 0.1], [0, 0.4, 0.14], 0.038, a, p(0, { ...h, r2: 0.024, seg: 9 })); k.ball(0.042, a, 0, 0.42, 0.15, p(0, { ...h, seg: 10, seg2: 8 })); k.add(new THREE.ConeGeometry(0.02, 0.07, 7), y, p(0, { ...h, p: [0, 0.41, 0.21], r: [PI / 2, 0, 0] }));
    for (const s of [-1, 1]) { k.ball(0.008, '#1d1a18', s * 0.03, 0.435, 0.175, p(0, { ...h, seg: 6, seg2: 4 })); k.ball(0.075, '#eef0f0', s * 0.075, 0.2, -0.02, p(0, { s: [0.35, 0.72, 1.4], seg: 9, seg2: 7 })); k.rod([s * 0.04, 0.12, 0], [s * 0.04, 0.01, 0.005], 0.01, y, p(0, { leg: [s > 0 ? 0 : PI, 0.13, 0.8] })); k.box(0.05, 0.012, 0.065, y, s * 0.04, 0, 0.02, p(0, { leg: [s > 0 ? 0 : PI, 0.13, 0.8] })); }
  }),
  nyul: () => beast((k, p) => {            // angóranyúl: gombolyag két füllel
    const h = { head: [0.13, 0.07, 1] }, a = '#f1ebe6', w = '#ffffff';
    k.blob(0.09, a, 0, 0.095, -0.02, p(0, { det: 2, rough: 0.1, s: [0.95, 0.95, 1.25] })); k.blob(0.055, a, 0, 0.17, 0.08, p(0, { ...h, det: 1, rough: 0.08 })); k.ball(0.03, w, 0, 0.1, -0.13, p(0, { seg: 8, seg2: 6 })); k.ball(0.007, '#d9707c', 0, 0.165, 0.137, p(0, { ...h, seg: 6, seg2: 4 }));
    for (const s of [-1, 1]) { k.ball(0.021, a, s * 0.024, 0.262, 0.06, p(0, { ...h, s: [0.7, 2.6, 0.45], r: [-0.12, 0, s * -0.14], seg: 8, seg2: 7 })); k.ball(0.013, '#f3b3bd', s * 0.024, 0.262, 0.068, p(0, { ...h, s: [0.6, 2.4, 0.4], r: [-0.12, 0, s * -0.14], seg: 7, seg2: 6 })); k.ball(0.009, '#8a2a38', s * 0.034, 0.182, 0.122, p(0, { ...h, seg: 6, seg2: 4 })); k.box(0.03, 0.026, 0.07, w, s * 0.045, 0, -0.03, p(0, { leg: [0, 0.05, 0.7], bev: 0.01 })); k.box(0.022, 0.045, 0.026, w, s * 0.028, 0, 0.065, p(0, { leg: [PI, 0.05, 0.7], bev: 0.008 })); }
  }),
  alpaka: () => beast((k, p) => {
    const h = { head: [0.45, 0.16, 1] }, a = '#d9b48a', d = '#8a6242';
    k.blob(0.17, a, 0, 0.4, -0.02, p(0, { det: 2, rough: 0.12, s: [0.9, 0.9, 1.35] })); k.rod([0, 0.44, 0.15], [0, 0.74, 0.22], 0.085, a, p(0, { ...h, r2: 0.065, seg: 9 })); k.blob(0.085, a, 0, 0.62, 0.19, p(0, { ...h, det: 1, rough: 0.14, s: [1, 1.5, 1] })); k.blob(0.09, '#e6c9a3', 0, 0.84, 0.21, p(0, { ...h, det: 1, rough: 0.16 })); k.box(0.075, 0.075, 0.11, '#f1e0c8', 0, 0.74, 0.3, p(0, { ...h, r: [0.2, 0, 0], bev: 0.028 })); k.ball(0.014, '#4a372a', 0, 0.785, 0.355, p(0, { ...h, seg: 6, seg2: 5 }));
    for (const s of [-1, 1]) { k.ball(0.024, a, s * 0.055, 0.92, 0.19, p(0, { ...h, s: [0.6, 2, 0.5], r: [0, 0, s * -0.2], seg: 7, seg2: 6 })); k.ball(0.012, '#1d1a18', s * 0.045, 0.815, 0.285, p(0, { ...h, seg: 6, seg2: 4 })); for (const z of [0.12, -0.15]) { const l = { leg: [(s > 0) === (z > 0) ? 0 : PI, 0.32, 1] }; k.blob(0.065, a, s * 0.085, 0.26, z, p(0, { ...l, det: 1, rough: 0.12, s: [0.85, 1.3, 0.85] })); k.box(0.042, 0.2, 0.045, d, s * 0.085, 0, z, p(0, { ...l, bev: 0.01 })); } }
    k.blob(0.05, a, 0, 0.45, -0.25, p(0, { det: 1 })); k.box(0.19, 0.03, 0.19, '#d3382b', 0, 0.545, -0.03, p(0, { bev: 0.012 })); k.box(0.195, 0.032, 0.04, '#f1b92f', 0, 0.545, -0.03, p(0));
  }),
  bivaly: () => beast((k, p) => {
    const h = { head: [0.47, 0.3, 1] }, a = '#4a4345', d = '#2e2a2c';
    k.ball(0.22, a, 0, 0.42, 0, p(0, { s: [0.95, 0.92, 1.7], seg: 14, seg2: 10 })); k.ball(0.17, '#544c4e', 0, 0.5, 0.16, p(0, { s: [0.95, 0.85, 1.05], seg: 12, seg2: 9 })); k.rod([0, 0.46, 0.28], [0, 0.5, 0.43], 0.11, a, p(0, { ...h, seg: 9 })); k.box(0.16, 0.16, 0.22, a, 0, 0.42, 0.48, p(0, { ...h, r: [0.4, 0, 0], bev: 0.05 })); k.box(0.13, 0.08, 0.08, d, 0, 0.385, 0.585, p(0, { ...h, r: [0.4, 0, 0], bev: 0.03 }));
    for (const s of [-1, 1]) {
      k.rod([s * 0.06, 0.6, 0.42], [s * 0.21, 0.61, 0.36], 0.03, '#8d8578', p(0, { ...h, r2: 0.024, seg: 7 })); k.rod([s * 0.21, 0.61, 0.36], [s * 0.27, 0.69, 0.25], 0.024, '#7a7268', p(0, { ...h, r2: 0.008, seg: 7 })); k.box(0.11, 0.03, 0.055, d, s * 0.14, 0.52, 0.42, p(0, { ...h, r: [0, 0, s * -0.3] })); k.ball(0.013, '#0f0d0d', s * 0.08, 0.53, 0.53, p(0, { ...h, seg: 6, seg2: 4 }));
      for (const z of [0.2, -0.24]) { const l = { leg: [(s > 0) === (z > 0) ? 0 : PI, 0.3, 1] }; k.box(0.08, 0.27, 0.085, a, s * 0.11, 0.03, z, p(0, { ...l, bev: 0.02 })); k.box(0.085, 0.04, 0.09, '#1f1b1c', s * 0.11, 0, z, p(0, l)); }
    } k.rod([0, 0.5, -0.36], [0, 0.22, -0.41], 0.013, a, p(0)); k.ball(0.03, d, 0, 0.2, -0.41, p(0));
  }),
  roka: () => beast((k, p) => {
    const h = { head: [0.2, 0.12, 1] }, o = '#d9702a', w = '#fbf3e6', d = '#3a2a24';
    k.ball(0.085, o, 0, 0.17, 0, p(0, { s: [0.8, 0.85, 1.75], seg: 12, seg2: 8 })); k.ball(0.07, w, 0, 0.15, 0.06, p(0, { s: [0.75, 0.75, 1.1] })); k.ball(0.062, o, 0, 0.235, 0.17, p(0, { ...h, s: [1, 0.92, 1.1] })); k.add(new THREE.ConeGeometry(0.036, 0.1, 8), w, p(0, { ...h, p: [0, 0.22, 0.25], r: [PI / 2, 0, 0] })); k.ball(0.013, '#17120f', 0, 0.222, 0.3, p(0, { ...h, seg: 6, seg2: 4 }));
    for (const s of [-1, 1]) { k.add(new THREE.ConeGeometry(0.026, 0.065, 5), o, p(0, { ...h, p: [s * 0.036, 0.305, 0.155] })); k.ball(0.009, '#17120f', s * 0.028, 0.25, 0.222, p(0, { ...h, seg: 6, seg2: 4 })); for (const z of [0.1, -0.1]) k.rod([s * 0.042, 0.14, z], [s * 0.042, 0, z + 0.008], 0.014, d, p(0, { leg: [(s > 0) === (z > 0) ? 0 : PI, 0.15, 1] })); }
    k.rod([0, 0.18, -0.13], [0, 0.15, -0.27], 0.045, o, p(0, { r2: 0.03 })); k.ball(0.05, o, 0, 0.155, -0.25, p(0, { s: [0.95, 0.95, 1.5] })); k.ball(0.036, w, 0, 0.15, -0.335, p(0, { s: [0.9, 0.9, 1.4] }));
  }),
  puli: () => beast((k, p) => {                         // a gazda kutyája
    const h = { head: [0.17, 0.1, 1] }, b = '#1f1e22';
    k.blob(0.115, b, 0, 0.125, -0.01, p(0, { det: 2, rough: 0.12, s: [0.95, 0.9, 1.3] })); k.blob(0.085, b, 0, 0.2, 0.135, p(0, { ...h, det: 2, rough: 0.16 }));
    for (let i = 0; i < 34; i++) { const a = i / 34 * PI * 2, z = Math.sin(a) * 0.115 - 0.01, x = Math.cos(a) * 0.09; k.rod([x * 0.9, 0.15, z * 0.95], [x * 1.08, 0.012 + (i % 3) * 0.008, z * 1.08], 0.014, i % 3 ? b : '#2d2b31', p(0, { seg: 5, leg: [i * 0.8, 0.15, 0.16] })); }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.rod([s * 0.06, 0.24, 0.1 + i * 0.022], [s * 0.088, 0.13, 0.095 + i * 0.026], 0.013, i % 2 ? b : '#2d2b31', p(0, { ...h, seg: 5 }));
    k.ball(0.016, '#0d0d0f', 0, 0.2, 0.225, p(0, { ...h, seg: 6, seg2: 5 })); k.box(0.028, 0.008, 0.045, '#ef6a7a', 0, 0.155, 0.215, p(0, { ...h, r: [0.5, 0, 0] })); k.blob(0.045, '#2d2b31', 0, 0.225, -0.13, p(0, { det: 1 }));
    for (const s of [-1, 1]) k.ball(0.009, '#ffffff', s * 0.032, 0.228, 0.205, p(0, { ...h, seg: 6, seg2: 4 }));
  }),
};

// háziállatok, amik a gazdájukkal járnak
export const petGeo = {
  macska: () => beast((k, p) => {
    const h = { head: [0.17, 0.1, 1] }, a = '#e08a3c', d = '#b8652a', w = '#fff4e2';
    k.ball(0.07, a, 0, 0.135, 0, p(0, { s: [0.85, 0.9, 1.65], seg: 12, seg2: 9 })); for (const z of [-0.05, 0, 0.05]) k.box(0.1, 0.03, 0.014, d, 0, 0.175, z, p(0, { bev: 0.006 })); k.ball(0.06, a, 0, 0.215, 0.13, p(0, { ...h, seg: 12, seg2: 9 })); k.ball(0.028, w, 0, 0.198, 0.18, p(0, { ...h, s: [1.2, 0.8, 0.7], seg: 8, seg2: 6 })); k.ball(0.008, '#d9707c', 0, 0.212, 0.2, p(0, { ...h, seg: 6, seg2: 4 }));
    for (const s of [-1, 1]) { k.add(new THREE.ConeGeometry(0.022, 0.05, 4), a, p(0, { ...h, p: [s * 0.035, 0.275, 0.125] })); k.ball(0.0095, '#24361f', s * 0.024, 0.228, 0.182, p(0, { ...h, seg: 6, seg2: 4 })); for (const z of [0.075, -0.075]) k.box(0.028, 0.1, 0.03, z > 0 ? w : a, s * 0.036, 0, z, p(0, { leg: [(s > 0) === (z > 0) ? 0 : PI, 0.1, 1], bev: 0.008 })); }
    k.rod([0, 0.16, -0.1], [0, 0.27, -0.17], 0.016, a, p(0)); k.rod([0, 0.265, -0.168], [0.01, 0.33, -0.14], 0.016, d, p(0, { r2: 0.011 }));
  }),
  nyuszi: () => beast((k, p) => {
    const h = { head: [0.13, 0.07, 1] }, a = '#cfc4b4', w = '#ffffff';
    k.ball(0.072, a, 0, 0.085, -0.02, p(0, { s: [0.9, 0.98, 1.25], seg: 12, seg2: 9 })); k.ball(0.05, a, 0, 0.155, 0.075, p(0, { ...h, seg: 12, seg2: 9 })); k.ball(0.028, w, 0, 0.09, -0.115, p(0, { seg: 8, seg2: 6 })); k.ball(0.007, '#d9707c', 0, 0.152, 0.126, p(0, { ...h, seg: 6, seg2: 4 }));
    for (const s of [-1, 1]) { k.ball(0.02, a, s * 0.022, 0.245, 0.055, p(0, { ...h, s: [0.7, 2.6, 0.45], r: [-0.12, 0, s * -0.12], seg: 8, seg2: 7 })); k.ball(0.013, '#f3b3bd', s * 0.022, 0.245, 0.063, p(0, { ...h, s: [0.6, 2.5, 0.4], r: [-0.12, 0, s * -0.12], seg: 7, seg2: 6 })); k.ball(0.009, '#241a18', s * 0.032, 0.168, 0.112, p(0, { ...h, seg: 6, seg2: 4 })); k.box(0.028, 0.026, 0.07, a, s * 0.042, 0, -0.03, p(0, { leg: [0, 0.05, 0.7], bev: 0.01 })); k.box(0.022, 0.045, 0.026, w, s * 0.026, 0, 0.06, p(0, { leg: [PI, 0.05, 0.7], bev: 0.008 })); }
  }),
  kacsa: () => beast((k, p) => {
    const h = { head: [0.17, 0.06, 1] }, a = '#fdf6df', y = '#f0952a';
    k.ball(0.08, a, 0, 0.115, 0, p(0, { s: [0.88, 0.82, 1.35], seg: 12, seg2: 9 })); k.add(new THREE.ConeGeometry(0.04, 0.09, 6), a, p(0, { p: [0, 0.16, -0.115], r: [-0.95, 0, 0] })); k.rod([0, 0.13, 0.07], [0, 0.23, 0.09], 0.028, a, p(0, { ...h, r2: 0.022, seg: 8 })); k.ball(0.042, a, 0, 0.245, 0.095, p(0, { ...h, seg: 10, seg2: 8 })); k.box(0.042, 0.014, 0.06, y, 0, 0.23, 0.145, p(0, { ...h, bev: 0.005 })); k.cyl(0.031, 0.031, 0.014, '#3f7fc0', 0, 0.175, 0.081, p(0, { ...h, r: [0.2, 0, 0], seg: 10 }));
    for (const s of [-1, 1]) { k.ball(0.008, '#1d1a18', s * 0.03, 0.257, 0.12, p(0, { ...h, seg: 6, seg2: 4 })); k.ball(0.055, '#f1e6c6', s * 0.06, 0.125, -0.01, p(0, { s: [0.35, 0.7, 1.3], seg: 9, seg2: 7 })); k.rod([s * 0.03, 0.06, 0], [s * 0.03, 0.01, 0.005], 0.008, y, p(0, { leg: [s > 0 ? 0 : PI, 0.07, 0.8] })); k.box(0.036, 0.01, 0.05, y, s * 0.03, 0, 0.015, p(0, { leg: [s > 0 ? 0 : PI, 0.07, 0.8] })); }
  }),
  malac: () => beast((k, p) => {
    const h = { head: [0.13, 0.1, 1] }, a = '#f4b9ac', d = '#e2968a';
    k.ball(0.09, a, 0, 0.13, 0, p(0, { s: [0.88, 0.86, 1.35], seg: 14, seg2: 10 })); k.ball(0.07, a, 0, 0.16, 0.12, p(0, { ...h, seg: 12, seg2: 9 })); k.cyl(0.027, 0.029, 0.035, d, 0, 0.138, 0.185, p(0, { ...h, r: [PI / 2, 0, 0], seg: 10 })); k.cyl(0.063, 0.063, 0.016, '#d3382b', 0, 0.142, 0.072, p(0, { r: [PI / 2, 0, 0], seg: 14 }));
    for (const s of [-1, 1]) { k.box(0.04, 0.045, 0.012, d, s * 0.043, 0.2, 0.13, p(0, { ...h, r: [0.6, 0, s * -0.35], bev: 0.005 })); k.ball(0.0085, '#241a18', s * 0.03, 0.182, 0.178, p(0, { ...h, seg: 6, seg2: 4 })); for (const z of [0.065, -0.07]) k.box(0.034, 0.07, 0.036, a, s * 0.043, 0, z, p(0, { leg: [(s > 0) === (z > 0) ? 0 : PI, 0.08, 1], bev: 0.01 })); }
    k.rod([0, 0.17, -0.11], [0.02, 0.19, -0.14], 0.007, d, p(0)); k.rod([0.02, 0.19, -0.14], [0, 0.2, -0.155], 0.007, d, p(0));
  }),
  kiskutya: () => beast((k, p) => {
    const h = { head: [0.17, 0.08, 1] }, a = '#f0dcb8', d = '#8a5a34';
    k.ball(0.07, a, 0, 0.13, 0, p(0, { s: [0.9, 0.92, 1.45], seg: 12, seg2: 9 })); k.ball(0.055, d, 0.012, 0.15, -0.03, p(0, { s: [1.05, 0.9, 1], seg: 10, seg2: 7 })); k.ball(0.066, a, 0, 0.215, 0.105, p(0, { ...h, seg: 12, seg2: 9 })); k.ball(0.032, '#fff7ea', 0, 0.195, 0.162, p(0, { ...h, s: [1.05, 0.8, 1], seg: 9, seg2: 7 })); k.ball(0.012, '#1d1a18', 0, 0.208, 0.192, p(0, { ...h, seg: 7, seg2: 5 })); k.box(0.02, 0.006, 0.026, '#ef6a7a', 0, 0.17, 0.175, p(0, { ...h, r: [0.5, 0, 0] })); k.cyl(0.052, 0.052, 0.016, '#2b4a9b', 0, 0.165, 0.07, p(0, { r: [1.1, 0, 0], seg: 12 }));
    for (const s of [-1, 1]) { k.ball(0.028, d, s * 0.062, 0.215, 0.095, p(0, { ...h, s: [0.45, 1.45, 0.85], r: [0, 0, s * 0.25], seg: 8, seg2: 6 })); k.ball(0.0095, '#1d1a18', s * 0.026, 0.232, 0.16, p(0, { ...h, seg: 6, seg2: 4 })); for (const z of [0.065, -0.065]) k.box(0.032, 0.085, 0.034, z > 0 ? '#fff7ea' : a, s * 0.038, 0, z, p(0, { leg: [(s > 0) === (z > 0) ? 0 : PI, 0.09, 1], bev: 0.01 })); }
    k.rod([0, 0.16, -0.09], [0, 0.23, -0.14], 0.014, d, p(0, { r2: 0.008 }));
  }),
};

export function farmer(ruha = C.kek) {
  const g = new THREE.Group(), mk = fn => { const k = new Kit(); fn(k); return mesh(k.build()); };
  const body = mk(k => { k.box(0.2, 0.2, 0.13, ruha, 0, 0.24, 0, { bev: 0.04 }); k.box(0.21, 0.13, 0.135, '#f2ede2', 0, 0.38, 0, { bev: 0.04 }); for (const s of [-1, 1]) k.box(0.03, 0.15, 0.145, ruha, s * 0.055, 0.37, 0); });
  const head = mk(k => { k.ball(0.075, '#e9b48a', 0, 0.07, 0); k.box(0.075, 0.018, 0.02, '#6b4a2e', 0, 0.045, 0.068); for (const s of [-1, 1]) k.ball(0.009, '#2a211c', s * 0.027, 0.085, 0.068, { seg: 6, seg2: 4 }); k.ball(0.013, '#dc9f78', 0, 0.066, 0.077, { seg: 6, seg2: 4 }); k.cyl(0.07, 0.078, 0.07, C.szalma, 0, 0.115, 0); k.cyl(0.145, 0.15, 0.014, C.szalma, 0, 0.11, 0, { seg: 18 }); k.cyl(0.08, 0.08, 0.02, C.piros, 0, 0.122, 0); });
  head.position.y = 0.51;
  const limb = (x, y, fn) => { const m = mk(fn); m.position.set(x, y, 0); return m; };
  const arm = k => { k.box(0.055, 0.15, 0.06, '#f2ede2', 0, -0.15, 0, { bev: 0.02 }); k.ball(0.032, '#e9b48a', 0, -0.17, 0); };
  const leg = k => { k.box(0.075, 0.2, 0.08, ruha, 0, -0.2, 0, { bev: 0.02 }); k.box(0.08, 0.06, 0.12, '#5a3d28', 0, -0.25, 0.018, { bev: 0.02 }); };
  const la = limb(-0.13, 0.49, arm), ra = limb(0.13, 0.49, arm), ll = limb(-0.052, 0.25, leg), rl = limb(0.052, 0.25, leg);
  g.add(body, head, la, ra, ll, rl); g.userData = { body, head, la, ra, ll, rl };
  return g;
}

// a szomszédok: ugyanaz a csontváz, más ruha, haj és fejfedő
export function person(id, bust) {
  const g = new THREE.Group(), mk = fn => { const k = new Kit(); fn(k); return mesh(k.build()); }, skin = id === 'pista' ? '#dfa27c' : '#efbd96';
  const P = {
    juli: { arm: '#fbf6ea', leg: '#3a3f63', shoe: '#2f2a2c', body: k => { k.cyl(0.105, 0.185, 0.3, '#2f4f9a', 0, 0.05, 0, { seg: 18 }); k.box(0.2, 0.17, 0.14, '#fbf6ea', 0, 0.34, 0, { bev: 0.05 }); k.box(0.15, 0.24, 0.02, '#f6f1e6', 0, 0.09, 0.145, { r: [-0.24, 0, 0] }); k.box(0.21, 0.03, 0.145, '#d3382b', 0, 0.33, 0); for (let i = 0; i < 5; i++) k.ball(0.013, i % 2 ? '#d3382b' : '#f1b92f', -0.05 + i * 0.025, 0.12, 0.172, { seg: 6, seg2: 5 }); },
      head: k => { k.ball(0.085, '#d3382b', 0, 0.082, -0.014, { s: [1, 1.02, 1] }); k.ball(0.07, skin, 0, 0.07, 0.022); k.ball(0.028, '#d3382b', 0, -0.004, 0.045); for (let i = 0; i < 9; i++) { const a = i * 0.7 - 2.8; k.ball(0.009, '#fff7e4', Math.sin(a) * 0.083, 0.115 + (i % 3) * 0.018, -0.014 + Math.cos(a) * 0.055, { seg: 6, seg2: 4 }); } k.box(0.07, 0.014, 0.02, '#d9d4cc', 0, 0.112, 0.07); } },
    pista: { arm: '#c9b48a', leg: '#4a5a4c', shoe: '#3b2c22', body: k => { k.ball(0.125, '#4a5a4c', 0, 0.31, 0.012, { s: [1, 1, 0.82] }); k.box(0.2, 0.14, 0.13, '#4a5a4c', 0, 0.24, 0, { bev: 0.04 }); k.box(0.205, 0.1, 0.135, '#c9b48a', 0, 0.4, 0, { bev: 0.04 }); for (const s of [-1, 1]) k.box(0.028, 0.14, 0.15, '#3b4a3d', s * 0.055, 0.37, 0.002); k.box(0.012, 0.1, 0.012, C.acel, 0.07, 0.3, 0.105); },
      head: k => { k.ball(0.075, skin, 0, 0.07, 0); k.ball(0.017, '#d18a68', 0, 0.066, 0.078, { seg: 7, seg2: 5 }); for (const s of [-1, 1]) k.rod([0, 0.045, 0.078], [s * 0.045, 0.036, 0.066], 0.013, '#d8d4cc'); k.cyl(0.082, 0.08, 0.035, '#4a4038', 0, 0.108, -0.006, { seg: 16 }); k.box(0.1, 0.014, 0.06, '#3b332c', 0, 0.106, 0.085, { r: [0.15, 0, 0] }); } },
    erzsi: { arm: '#f7f9fb', leg: '#4b6fa5', shoe: '#e9e4da', body: k => { k.box(0.2, 0.32, 0.14, '#f7f9fb', 0, 0.16, 0, { bev: 0.035 }); k.box(0.08, 0.12, 0.012, '#54b0a0', 0, 0.36, 0.068); k.box(0.012, 0.28, 0.01, '#c9d3dc', 0, 0.17, 0.071); for (const s of [-1, 1]) { k.rod([s * 0.045, 0.47, 0.04], [s * 0.03, 0.36, 0.078], 0.007, '#33363c'); k.box(0.055, 0.05, 0.01, '#e6ebf0', s * 0.055, 0.21, 0.071); } k.ball(0.016, C.acel, 0.03, 0.345, 0.082, { seg: 8, seg2: 6 }); },
      head: k => { k.ball(0.082, '#6e4326', 0, 0.082, -0.016); k.ball(0.07, skin, 0, 0.068, 0.018); k.ball(0.042, '#6e4326', 0, 0.165, -0.035); k.box(0.12, 0.03, 0.03, '#6e4326', 0, 0.122, 0.056, { bev: 0.012 }); } },
    bence: { arm: '#f1b92f', leg: '#2b4a9b', shoe: '#d3382b', size: 0.76, body: k => { k.box(0.19, 0.12, 0.13, '#2b4a9b', 0, 0.23, 0, { bev: 0.04 }); for (let i = 0; i < 4; i++) k.box(0.2, 0.046, 0.135, i % 2 ? '#fbf6ea' : '#f1b92f', 0, 0.32 + i * 0.045, 0, { bev: 0.012 }); },
      head: k => { k.ball(0.08, skin, 0, 0.075, 0); k.ball(0.078, '#c98a3c', 0, 0.086, -0.016); k.ball(0.068, skin, 0, 0.07, 0.02); k.ball(0.085, '#d3382b', 0, 0.112, -0.006, { s: [1, 0.62, 1] }); k.box(0.1, 0.012, 0.08, '#d3382b', 0, 0.108, 0.1, { r: [0.12, 0, 0], bev: 0.005 }); for (const s of [-1, 1]) k.ball(0.007, '#d98f62', s * 0.038, 0.058, 0.08, { seg: 5, seg2: 4 }); } },
    vali: { arm: '#7a9a5a', leg: '#5a4a6a', shoe: '#3b2c22', body: k => { k.cyl(0.105, 0.18, 0.28, '#5f7f45', 0, 0.06, 0, { seg: 18 }); k.box(0.2, 0.17, 0.14, '#7a9a5a', 0, 0.34, 0, { bev: 0.05 }); k.box(0.14, 0.2, 0.02, '#f1d488', 0, 0.1, 0.14, { r: [-0.24, 0, 0] }); for (let i = 0; i < 7; i++) k.ball(0.014, '#c9803a', -0.06 + i * 0.02, 0.445 - Math.sin(i / 6 * PI) * 0.03, 0.068, { seg: 6, seg2: 5 }); },
      head: k => { k.ball(0.08, '#c9c2b8', 0, 0.082, -0.016); k.ball(0.07, skin, 0, 0.068, 0.018); k.ball(0.045, '#c9c2b8', 0, 0.075, -0.09); k.cyl(0.13, 0.14, 0.014, C.szalma, 0, 0.125, -0.004, { seg: 18 }); k.cyl(0.06, 0.075, 0.06, C.szalma, 0, 0.13, -0.004); k.cyl(0.076, 0.077, 0.018, '#c33fa0', 0, 0.137, -0.004); k.ball(0.022, '#ffd23e', 0.06, 0.15, 0.04, { seg: 8, seg2: 6 }); } },
    gabor: { arm: '#ffffff', leg: '#33363c', shoe: '#1f1b1c', body: k => { k.box(0.2, 0.3, 0.14, '#ffffff', 0, 0.18, 0, { bev: 0.04 }); k.ball(0.115, '#ffffff', 0, 0.29, 0.02, { s: [0.95, 0.9, 0.8] }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.ball(0.009, '#33363c', s * 0.03, 0.27 + i * 0.06, 0.112 - i * 0.014, { seg: 6, seg2: 5 }); k.box(0.17, 0.14, 0.012, '#d8dde3', 0, 0.14, 0.09); k.box(0.2, 0.035, 0.145, C.piros, 0, 0.47, 0, { bev: 0.012 }); },
      head: k => { k.ball(0.075, skin, 0, 0.07, 0); k.ball(0.074, '#5a3d28', 0, 0.082, -0.014); k.ball(0.068, skin, 0, 0.066, 0.018); k.rod([-0.035, 0.045, 0.078], [0.035, 0.045, 0.078], 0.011, '#5a3d28'); k.cyl(0.07, 0.07, 0.06, '#ffffff', 0, 0.115, 0, { seg: 16 }); k.ball(0.095, '#ffffff', 0, 0.2, 0, { s: [1, 0.62, 1] }); } },
    luca: { arm: '#f3c1cf', leg: '#efbd96', shoe: '#d3382b', size: 0.92, body: k => { k.cyl(0.1, 0.17, 0.22, '#e0607f', 0, 0.12, 0, { seg: 18 }); k.box(0.19, 0.18, 0.13, '#f3c1cf', 0, 0.32, 0, { bev: 0.05 }); k.box(0.13, 0.27, 0.018, '#ffffff', 0, 0.14, 0.125, { r: [-0.16, 0, 0] }); k.ball(0.02, '#d8203a', 0, 0.4, 0.08, { seg: 8, seg2: 6 }); },
      head: k => { k.ball(0.082, '#e8b04a', 0, 0.082, -0.014); k.ball(0.07, skin, 0, 0.068, 0.018); for (const s of [-1, 1]) { k.ball(0.045, '#e8b04a', s * 0.085, 0.1, -0.03); k.ball(0.02, '#e0607f', s * 0.075, 0.115, -0.015, { seg: 7, seg2: 5 }); } k.box(0.13, 0.03, 0.03, '#e8b04a', 0, 0.118, 0.054, { bev: 0.012 }); } },
    imre: { arm: '#a8372a', leg: '#4a4038', shoe: '#2b211b', body: k => { k.box(0.21, 0.32, 0.145, '#a8372a', 0, 0.17, 0, { bev: 0.04 }); for (let i = 0; i < 4; i++) k.box(0.213, 0.014, 0.148, '#2a2320', 0, 0.2 + i * 0.075, 0); for (const x of [-0.05, 0.05]) k.box(0.014, 0.3, 0.15, '#2a2320', x, 0.18, 0); k.box(0.215, 0.03, 0.15, '#5a3d28', 0, 0.17, 0); k.box(0.04, 0.035, 0.012, C.acel, 0, 0.168, 0.078); },
      head: k => { k.ball(0.075, skin, 0, 0.07, 0); k.blob(0.062, '#8f8a84', 0, 0.024, 0.035, { det: 1, rough: 0.12, s: [1.05, 0.9, 0.85] }); k.ball(0.016, '#d18a68', 0, 0.068, 0.08, { seg: 7, seg2: 5 }); k.box(0.055, 0.013, 0.02, '#8f8a84', 0, 0.047, 0.085); k.ball(0.079, '#3f5a3a', 0, 0.105, -0.006, { s: [1, 0.72, 1] }); k.cyl(0.08, 0.08, 0.025, '#2f452c', 0, 0.095, -0.004, { seg: 16 }); } },
  }[id];
  const body = mk(P.body), head = mk(k => { P.head(k); for (const s of [-1, 1]) k.ball(0.0095, '#2a211c', s * 0.027, 0.085, 0.083, { seg: 6, seg2: 4 }); k.box(0.03, 0.007, 0.012, '#b5583f', 0, 0.033, 0.083); }); head.position.y = 0.51;
  const limb = (x, y, fn) => { const m = mk(fn); m.position.set(x, y, 0); return m; }, arm = k => { k.box(0.055, 0.15, 0.06, P.arm, 0, -0.15, 0, { bev: 0.02 }); k.ball(0.032, skin, 0, -0.17, 0); }, leg = k => { k.box(0.07, 0.2, 0.075, P.leg, 0, -0.2, 0, { bev: 0.02 }); k.box(0.075, 0.06, 0.12, P.shoe, 0, -0.25, 0.018, { bev: 0.02 }); };
  const la = limb(-0.13, 0.49, arm), ra = limb(0.13, 0.49, arm); g.add(body, head, la, ra); la.rotation.z = -0.1; ra.rotation.z = 0.1; if (bust) return g; const ll = limb(-0.052, 0.25, leg), rl = limb(0.052, 0.25, leg); g.add(ll, rl); g.scale.setScalar(P.size || 1); g.userData = { body, head, la, ra, ll, rl }; return g;
}

// --- fák ------------------------------------------------------------------
const treeKit = fn => { const k = new Kit(); fn(k, (leaf, piv, o = {}) => ({ ...o, x: { aLeaf: leaf, aPiv: piv || [0, 0, 0] } })); return k.geo(); };
let rough = false;      // távoli fákhoz negyedannyi háromszög
const crown = (k, p, list) => { for (const [x, y, z, r] of list) k.blob(r, '#ffffff', x, y, z, p(1, [x, y - r * 0.5, z], { det: rough ? 1 : 2, rough: 0.3, grad: [y - r, y + r, 0.62, 1.18], vary: 0.06 })); };
export const treeGeo = {
  akac: () => treeKit((k, p) => {
    k.rod([0, -0.1, 0], [0.02, 0.62, 0], 0.055, '#7a5a40', p(0, null, { r2: 0.035 }));
    for (const [x, y, z] of [[0.24, 0.98, 0.08], [-0.24, 0.92, 0.1], [0.02, 1.2, -0.05], [0.05, 0.92, -0.26]]) k.rod([0.02, 0.55, 0], [x, y, z], 0.026, '#7a5a40', p(0, null, { r2: 0.01, seg: 5 }));
    crown(k, p, [[0, 1.12, 0, 0.31], [0.24, 0.93, 0.08, 0.24], [-0.24, 0.9, 0.1, 0.25], [0.05, 0.88, -0.25, 0.23], [0.02, 0.86, 0.24, 0.2]]);
  }),
  nyar: () => treeKit((k, p) => {
    k.rod([0, -0.1, 0], [0, 1.5, 0], 0.05, '#8d7a66', p(0, null, { r2: 0.015 }));
    for (let i = 0; i < 7; i++) { const a = i * 2.2, y = 0.45 + i * 0.16; k.rod([0, y, 0], [Math.cos(a) * 0.12, y + 0.24, Math.sin(a) * 0.12], 0.014, '#8d7a66', p(0, null, { seg: 4 })); }
    crown(k, p, [[0, 0.55, 0, 0.2], [0.04, 0.82, 0.02, 0.22], [-0.03, 1.1, 0, 0.2], [0.02, 1.36, 0, 0.17], [0, 1.6, 0, 0.12]]);
  }),
  gyumolcs: () => treeKit((k, p) => {
    k.rod([0, -0.1, 0], [0.03, 0.4, 0], 0.045, '#6b4d38', p(0, null, { r2: 0.035 }));
    for (const [x, y, z] of [[0.2, 0.68, 0.05], [-0.2, 0.66, 0.05], [0, 0.72, -0.18], [0.02, 0.8, 0.05]]) k.rod([0.03, 0.38, 0], [x, y, z], 0.022, '#6b4d38', p(0, null, { r2: 0.008, seg: 5 }));
    crown(k, p, [[0, 0.76, 0, 0.26], [0.2, 0.64, 0.06, 0.19], [-0.2, 0.64, 0.06, 0.2], [0, 0.66, -0.2, 0.18]]);
    for (let i = 0; i < 46; i++) { const a = rnd() * PI * 2, e = rnd() * 1.3 - 0.25, r = 0.31 + rnd() * 0.05, x = Math.cos(a) * Math.cos(e) * r * 1.12, z = Math.sin(a) * Math.cos(e) * r, y = 0.71 + Math.sin(e) * r * 0.95; k.ball(0.032, i % 4 ? '#ffe9f1' : '#ffc3d8', x, y, z, p(2, [x, y, z], rough ? { seg: 3, seg2: 2 } : { seg: 5, seg2: 4 })); }
  }),
  fenyo: () => treeKit((k, p) => {
    k.rod([0, -0.1, 0], [0, 0.35, 0], 0.05, '#6b4d38', p(0));
    for (let i = 0; i < 6; i++) { const t = i / 6; k.add(new THREE.ConeGeometry(0.36 * (1 - t * 0.78), 0.36, 11, 1), i % 2 ? '#35694a' : '#3e7650', p(0, null, { p: [0, 0.38 + i * 0.185, 0], r: [0, i, 0], grad: [0.2 + i * 0.185, 0.6 + i * 0.185, 0.75, 1.15] })); }
  }),
  bokor: () => treeKit((k, p) => { k.rod([0, -0.05, 0], [0, 0.15, 0], 0.03, '#6b4d38', p(0)); crown(k, p, [[0, 0.17, 0, 0.2], [0.16, 0.12, 0.05, 0.14], [-0.14, 0.12, 0.08, 0.15]]); }),
};

export const farTree = k => { rough = true; const g = treeGeo[k](); rough = false; return g; };

// szőlőtőke karóval és drótra kötött hajtásokkal; a sor iránya z
export const vineGeo = () => treeKit((k, p) => {
  k.rod([0, -0.05, -0.27], [0, 0.56, -0.27], 0.016, '#a9835a', p(0, null, { seg: 5 })); for (const y of [0.28, 0.48]) k.rod([0, y, -0.28], [0, y, 0.28], 0.004, '#8b9196', p(0, null, { seg: 3 }));
  k.rod([0, -0.05, 0], [0.015, 0.26, 0.01], 0.022, '#5d4330', p(0, null, { r2: 0.014, seg: 5 })); for (const s of [-1, 1]) k.rod([0.015, 0.25, 0.01], [0, 0.3, s * 0.2], 0.012, '#5d4330', p(0, null, { seg: 4 }));
  for (const [y, z, r] of [[0.34, -0.17, 0.12], [0.37, 0.02, 0.13], [0.33, 0.19, 0.12], [0.5, -0.09, 0.1], [0.5, 0.12, 0.1]]) k.blob(r, '#ffffff', (rnd() - 0.5) * 0.04, y, z, p(1, [0, y - r * 0.4, z], { det: 1, rough: 0.35, grad: [y - r, y + r, 0.62, 1.15], vary: 0.08, s: [0.75, 1, 1] }));
});
export const grapeGeo = () => { const k = new Kit(); for (const [x, z, y] of [[0.1, -0.15, 0.27], [-0.1, -0.02, 0.29], [0.1, 0.13, 0.26], [-0.09, 0.2, 0.28]]) for (let i = 0; i < 6; i++) k.ball(0.024, i % 3 ? '#5d2f7c' : '#7d4a9c', x + ((i % 3) - 1) * 0.02 * (i > 3 ? 0.4 : 1), y - (i / 2 | 0) * 0.028, z + (i % 2 ? 0.014 : -0.014), { seg: 5, seg2: 4, vary: 0.12 }); return k.geo(); };

// --- termények ------------------------------------------------------------
function blade(w, h, lean, ry, y0 = 0, x0 = 0, z0 = 0) {
  const g = new THREE.BufferGeometry(), c = Math.cos(ry), s = Math.sin(ry), pt = (u, v, l) => [x0 + u * c + l * s, y0 + v, z0 - u * s + l * c];
  const a = pt(-w / 2, 0, 0), b = pt(w / 2, 0, 0), d = pt(-w * 0.4, h * 0.6, lean * 0.4), e = pt(w * 0.4, h * 0.6, lean * 0.4), f = pt(0, h, lean);
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...e, ...a, ...e, ...d, ...d, ...e, ...f], 3));
  const n = [s * 0.4, 0.85, c * 0.4]; g.setAttribute('normal', new THREE.Float32BufferAttribute([].concat(...Array(9).fill(n)), 3));
  return g;
}
const cropKit = fn => {
  const k = new Kit();
  fn(k, (young, fruit = 0, piv, o = {}) => ({ vary: 0.08, ...o, x: { aYoung: lin(young), aFruit: fruit, aPiv: piv || [0, 0, 0] } }));
  return k.geo();
};
const YG = '#5fae3a';
export const CROP_GRID = { buza: 5, kukorica: 4, napraforgo: 3, krumpli: 3, tok: 2, paprika: 3, levendula: 3, lucerna: 4, ...FLORA_GRID };
export const cropGeo = { ...flora(cropKit, blade),
  buza: () => cropKit((k, p) => { for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, r = 0.035 + (i % 3) * 0.022, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 0.27 + (i % 3) * 0.03, l = 0.03; k.add(blade(0.016, h, l, a, 0, x, z), '#dcae46', p(YG)); const tx = x + Math.sin(a) * l, tz = z + Math.cos(a) * l; k.add(new THREE.OctahedronGeometry(1, 0), '#ecc25a', p('#8fc24e', 0, null, { p: [tx, h + 0.02, tz], s: [0.016, 0.05, 0.016], r: [0.2, a, 0.15] })); if (i % 2) k.add(blade(0.018, 0.17, 0.09, a + 2, 0, x, z), '#c79a3c', p('#4f9a35')); } }),
  kukorica: () => cropKit((k, p) => { k.rod([0, 0, 0], [0.01, 0.6, 0], 0.013, '#b4a04a', p('#5a9e3a', 0, null, { seg: 4, r2: 0.007 })); for (let i = 0; i < 7; i++) k.add(blade(0.042, 0.17, 0.15, i * 2.5, 0.08 + i * 0.065), '#a9a546', p('#4d9a38')); for (const [a, y] of [[0.4, 0.27], [3.4, 0.34]]) { const x = Math.cos(a) * 0.035, z = Math.sin(a) * 0.035; k.add(new THREE.CapsuleGeometry(0.021, 0.075, 2, 6), '#f7c52d', p(YG, 1, [x * 0.3, y - 0.04, z * 0.3], { p: [x, y, z], r: [Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35] })); } for (let i = 0; i < 4; i++) k.add(blade(0.012, 0.09, 0.05, i * 1.6, 0.58), '#c9a457', p('#c9c26a')); }),
  napraforgo: () => cropKit((k, p) => {
    const top = [0.03, 0.5, 0.03]; k.rod([0, 0, 0], top, 0.013, '#7c9440', p('#5a9e3a', 0, null, { seg: 5 })); for (let i = 0; i < 6; i++) k.add(blade(0.09, 0.09, 0.14, i * 2.3, 0.1 + i * 0.055), '#5f8a35', p('#4d9a38'));
    const f = p(YG, 1, top), q = new THREE.Euler(0.95, 0.55, 0, 'YXZ'), n = new THREE.Vector3(0, 1, 0).applyEuler(q);
    const put = (g, c, off, o = {}) => { g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(q)); k.add(g, c, { ...f, vary: 0.05, ...o, p: [top[0] + n.x * off, top[1] + n.y * off, top[2] + n.z * off] }); };
    const pet = new THREE.CylinderGeometry(0.115, 0.06, 0.012, 16, 1), pp = pet.attributes.position; for (let i = 0; i < pp.count; i++) { const a = Math.atan2(pp.getZ(i), pp.getX(i)), b = Math.round(a / (PI / 8)) % 2 ? 0.76 : 1.08; pp.setX(i, pp.getX(i) * b); pp.setZ(i, pp.getZ(i) * b); } pet.computeVertexNormals();
    put(pet, '#ffc21f', 0.012); put(new THREE.CylinderGeometry(0.05, 0.055, 0.026, 12), '#5a3518', 0.022); put(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 8), '#7d5226', 0.023);
  }),
  krumpli: () => cropKit((k, p) => { for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.02 + (i % 4) * 0.016; k.add(blade(0.085, 0.1 + (i % 3) * 0.035, 0.1, a, 0.02 + (i % 3) * 0.02, Math.sin(a) * r, Math.cos(a) * r), '#8f8d3e', p('#3f8a35')); } for (let i = 0; i < 4; i++) { const a = i * 1.7, x = Math.cos(a) * 0.06, z = Math.sin(a) * 0.06; k.ball(0.019, i % 2 ? '#f6f1ff' : '#d9c4ef', x, 0.19, z, p(YG, 1, [x, 0.17, z], { seg: 5, seg2: 4 })); } for (const [x, z] of [[0.11, 0.05], [-0.09, 0.09], [0.02, -0.12]]) k.ball(0.036, '#c59a62', x, 0.015, z, p(YG, 1, [x, 0, z], { seg: 7, seg2: 5, s: [1.25, 0.8, 1] })); }),
  tok: () => cropKit((k, p) => { for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 0.05 + (i % 4) * 0.045; k.add(blade(0.13, 0.08 + (i % 3) * 0.03, 0.12, a, 0.02, Math.sin(a) * r, Math.cos(a) * r), '#7c8a3a', p('#3f8f3a')); } for (const [x, z, r] of [[0.06, 0.08, 0.095], [-0.13, -0.05, 0.075]]) { for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; k.ball(r * 0.62, '#ee7a22', x + Math.cos(a) * r * 0.45, r * 0.72, z + Math.sin(a) * r * 0.45, p(YG, 1, [x, 0, z], { seg: 7, seg2: 6, s: [1, 1.12, 1] })); } k.rod([x, r * 1.2, z], [x + 0.015, r * 1.75, z], 0.012, '#5f7a34', p(YG, 1, [x, 0, z], { seg: 5 })); } }),
  paprika: () => cropKit((k, p) => { k.rod([0, 0, 0], [0, 0.12, 0], 0.012, '#6f8a3c', p('#5a9e3a', 0, null, { seg: 4 })); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 0.012 + (i % 4) * 0.014; k.add(blade(0.062, 0.11 + (i % 4) * 0.03, 0.08, a, 0.05 + (i % 4) * 0.018, Math.sin(a) * r, Math.cos(a) * r), '#3f8a32', p('#52a63c')); } for (let i = 0; i < 8; i++) { const a = i * 2.05, r = 0.095 + (i % 2) * 0.02, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 0.13 + (i % 3) * 0.04; k.add(new THREE.ConeGeometry(0.022, 0.09, 6), i % 5 === 4 ? '#f0a01e' : '#dd1f14', p(YG, 1, [x, y + 0.045, z], { p: [x, y, z], r: [PI + Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3] })); } }),
  lucerna: () => cropKit((k, p) => { for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.015 + (i % 4) * 0.016, h = 0.13 + (i % 4) * 0.03, x = Math.sin(a) * r, z = Math.cos(a) * r; k.add(blade(0.05, h, 0.05, a, 0, x, z), i % 2 ? '#4f9a45' : '#64ad4e', p('#6fb552')); if (i % 2) { const px = x + Math.sin(a) * 0.045, pz = z + Math.cos(a) * 0.045; k.add(new THREE.OctahedronGeometry(1, 0), i % 4 === 1 ? '#7d63c8' : '#9a84dd', p('#7d63c8', 1, [px, h, pz], { p: [px, h + 0.012, pz], s: [0.017, 0.026, 0.017] })); } } }),
  levendula: () => cropKit((k, p) => { for (let i = 0; i < 22; i++) { const a = i * 2.4, r = Math.sqrt(i / 22) * 0.1, l = 0.02 + r * 0.75, h = 0.16 + (i % 4) * 0.018, x = Math.sin(a) * r, z = Math.cos(a) * r; k.add(blade(0.012, h, l, a, 0, x, z), '#8c9f76', p('#86a878')); k.add(new THREE.OctahedronGeometry(1, 0), i % 3 ? '#8a5fd0' : '#a37be0', p('#93a884', 0, null, { p: [x + Math.sin(a) * l * 1.1, h + 0.025, z + Math.cos(a) * l * 1.1], s: [0.016, 0.052, 0.016], r: [Math.cos(a) * 0.3, 0, -Math.sin(a) * 0.3] })); } }),
};

export { matTree, matAnimal };
