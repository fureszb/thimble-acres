// Egy játékos egyedi figurája a választásaiból (looks.js). Ugyanaz a csontváz, mint a gazdáé, így ugyanúgy jár.
import * as THREE from 'three';
import { Kit, mesh } from './kit.js';
import { PARTS, SKINS, HAIRS, COLORS, unpack } from './looks.js';

const mk = fn => { const k = new Kit(); fn(k); return mesh(k.build()); }, small = { seg: 6, seg2: 4 }, BROWN = '#5a3d28', STRAW = '#e8c878', GOLD = '#f1b92f';
const bloom = (k, x, y, z, c, r = 0.014) => { for (let i = 0; i < 5; i++) { const a = i * 1.257; k.ball(r, c, x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3, z, small); } k.ball(r * 0.9, c === GOLD ? '#ffffff' : GOLD, x, y, z + r * 0.5, small); };

// ruhák: a törzs, az ujj és a nadrág vagy szoknya; a és b a két választott szín
function outfit(id, w, no, a, b, skin) {
  const chest = (k, c) => k.box(w + 0.01, 0.13, 0.135, c, 0, 0.38, 0, { bev: 0.04 }), waist = (k, c) => k.box(no ? w - 0.03 : w, 0.13, no ? 0.118 : 0.13, c, 0, 0.29, 0, { bev: 0.04 }), hips = (k, c) => k.box(w, 0.09, 0.13, c, 0, 0.235, 0, { bev: 0.04 });
  const skirt = (k, c, hem, y = 0.09, r = 0.17) => { k.cyl(no ? 0.088 : 0.098, r, 0.31 - y, c, 0, y, 0, { seg: 20 }); k.cyl(r + 0.002, r + 0.005, 0.022, hem, 0, y, 0, { seg: 20 }); }, belt = (k, c) => k.box(w + 0.006, 0.024, 0.138, c, 0, 0.298, 0);
  const long = c => ({ up: c, low: c }), collar = (k, c) => { for (const s of [-1, 1]) k.box(0.05, 0.02, 0.035, c, s * 0.03, 0.485, 0.058, { r: [0.5, 0, s * -0.35] }); };
  return {
    kertesz: () => ({ arm: long(b), leg: long(a), body: k => { chest(k, b); waist(k, a); hips(k, a); k.box(w * 0.62, 0.11, 0.02, a, 0, 0.36, 0.062); for (const s of [-1, 1]) { k.box(0.028, 0.14, 0.145, a, s * 0.055, 0.375, 0); k.ball(0.01, GOLD, s * 0.055, 0.45, 0.076, small); } k.box(0.06, 0.045, 0.01, b, 0, 0.385, 0.071); } }),
    ing: () => ({ arm: long(a), leg: long(b), body: k => { chest(k, a); waist(k, a); hips(k, b); for (const s of [-1, 1]) for (const x of [0.03, 0.072]) k.box(0.01, 0.16, 0.139, '#f2ede2', s * x, 0.325, 0); for (const y of [0.34, 0.385, 0.43]) k.box(w + 0.014, 0.01, 0.139, '#f2ede2', 0, y, 0); collar(k, a); belt(k, BROWN); k.box(0.028, 0.026, 0.012, GOLD, 0, 0.297, 0.07); } }),
    polo: () => ({ arm: { up: a, low: skin }, leg: { up: b, low: skin }, shoe: '#f2f2f0', body: k => { chest(k, a); waist(k, a); hips(k, b); k.box(w + 0.014, 0.035, 0.139, b, 0, 0.395, 0); } }),
    melleny: () => ({ arm: long('#f7f3ea'), leg: long(b), body: k => { chest(k, '#f7f3ea'); waist(k, '#f7f3ea'); hips(k, b); for (const s of [-1, 1]) k.box(w * 0.36, 0.19, 0.148, a, s * w * 0.34, 0.305, 0, { bev: 0.02 }); k.box(w * 0.9, 0.19, 0.02, a, 0, 0.305, -0.066); collar(k, '#f7f3ea'); for (const y of [0.34, 0.385, 0.43]) k.ball(0.007, BROWN, 0, y, 0.07, small); } }),
    ruha: () => ({ arm: { up: a, low: skin }, leg: { up: skin, low: skin }, body: k => { chest(k, a); waist(k, a); skirt(k, a, b); belt(k, b); collar(k, b); for (let i = 0; i < 14; i++) { const t = i * 2.4, y = 0.13 + (i % 3) * 0.045, r = 0.172 - (y - 0.09) * 0.37; k.ball(0.009, b, Math.sin(t) * r, y, Math.cos(t) * r, small); } } }),
    szoknya: () => ({ arm: long(b), leg: { up: skin, low: '#f7f3ea' }, body: k => { chest(k, b); waist(k, b); skirt(k, a, b, 0.12, 0.155); belt(k, BROWN); collar(k, b); for (const y of [0.35, 0.395, 0.44]) k.ball(0.007, a, 0, y, 0.071, small); } }),
    kabat: () => ({ arm: long(a), leg: long(b), shoe: '#3b2c22', body: k => { chest(k, a); waist(k, a); k.cyl(no ? 0.092 : 0.1, 0.135, 0.18, a, 0, 0.14, 0, { seg: 16 }); k.box(0.012, 0.3, 0.01, b, 0, 0.17, no ? 0.066 : 0.068, { r: [-0.12, 0, 0] }); k.add(new THREE.TorusGeometry(0.06, 0.022, 7, 16), b, { p: [0, 0.495, 0], r: [Math.PI / 2, 0, 0] }); for (const y of [0.34, 0.39, 0.44]) k.ball(0.01, GOLD, 0.03, y, 0.073, small); belt(k, b); } }),
    nepviselet: () => ({ arm: long('#fbf6ea'), cuff: a, leg: no ? { up: skin, low: '#fbf6ea' } : long(b), shoe: no ? '#d3382b' : '#2c2a30', boot: !no, body: k => { chest(k, '#fbf6ea'); waist(k, '#fbf6ea'); if (no) { skirt(k, b, '#fbf6ea', 0.09, 0.18); k.box(0.13, 0.17, 0.016, '#fbf6ea', 0, 0.115, 0.135, { r: [-0.3, 0, 0] }); for (let i = 0; i < 3; i++) bloom(k, -0.04 + i * 0.04, 0.145, 0.158, i % 2 ? GOLD : '#d3382b', 0.009); } else hips(k, b); for (const s of [-1, 1]) { k.box(w * 0.38, 0.18, 0.148, a, s * w * 0.33, 0.31, 0, { bev: 0.02 }); bloom(k, s * w * 0.33, 0.36, 0.076, '#d3382b', 0.01); bloom(k, s * w * 0.33, 0.42, 0.076, GOLD, 0.008); } k.box(w * 0.9, 0.18, 0.02, a, 0, 0.31, -0.066); } }),
  }[id]();
}

// a haj; kalap alatt a teteje kimarad, hogy ne bukkanjon át rajta
function hair(k, id, c, hat, no) {
  if (id === 'kopasz') return; k.ball(0.081, c, 0, 0.082, -0.014, { seg: 14, seg2: 10 }); const tie = '#d3382b', sides = (y, r, h) => { for (const s of [-1, 1]) k.ball(r, c, s * 0.063, y, -0.004, { s: [0.62, h, 1.05] }); }, fringe = () => { if (!hat) k.ball(0.076, c, 0, 0.12, 0.012, { s: [0.99, 0.44, 0.98], seg: 14 }); };
  ({
    rovid: () => { if (!hat) k.ball(0.074, c, 0.004, 0.128, 0.01, { r: [0, 0, -0.14], s: [1, 0.42, 0.98], seg: 14 }); if (no) sides(0.07, 0.03, 1.3); },
    gondor: () => { for (let i = 0; i < 26; i++) { const t = i * 2.4, y = 1 - i / 25 * 1.25, r = Math.sqrt(Math.max(0, 1 - y * y)), z = Math.cos(t) * r; if (z > 0.55 && y < 0.45 || hat && y > 0.35) continue; k.ball(0.03, c, Math.sin(t) * r * 0.08, 0.088 + y * 0.075, -0.014 + z * 0.078, { seg: 7, seg2: 5 }); } },
    felhosszu: () => { fringe(); sides(0.045, 0.042, 1.6); k.box(0.135, 0.12, 0.05, c, 0, -0.012, -0.058, { bev: 0.03 }); },
    hosszu: () => { fringe(); sides(0.03, 0.038, 2.1); k.box(0.14, 0.23, 0.045, c, 0, -0.125, -0.066, { bev: 0.03 }); },
    lofarok: () => { fringe(); k.ball(0.018, tie, 0, 0.105, -0.092, small); k.rod([0, 0.11, -0.095], [0, 0.04, -0.14], 0.026, c, { r2: 0.02, seg: 8 }); k.rod([0, 0.045, -0.138], [0, -0.07, -0.13], 0.012, c, { r2: 0.027, seg: 8 }); k.ball(0.026, c, 0, 0.04, -0.138, small); },
    copf: () => { fringe(); for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) k.ball(0.023 - i * 0.0015, c, s * (0.074 + i * 0.006), 0.045 - i * 0.031, 0.004 + i * 0.007, { seg: 7, seg2: 5 }); k.ball(0.015, tie, s * 0.1, -0.1, 0.036, small); k.ball(0.014, c, s * 0.102, -0.12, 0.038, small); } },
    konty: () => { fringe(); if (hat) k.ball(0.038, c, 0, 0.05, -0.098); else { k.ball(0.042, c, 0, 0.172, -0.035); k.cyl(0.03, 0.03, 0.012, tie, 0, 0.145, -0.032); } },
  })[id]();
}
const HATS = {
  szalma: (k, c) => { k.cyl(0.072, 0.086, 0.07, STRAW, 0, 0.118, -0.006, { seg: 16 }); k.cyl(0.145, 0.15, 0.014, STRAW, 0, 0.113, -0.004, { seg: 20 }); k.cyl(0.086, 0.088, 0.02, c, 0, 0.125, -0.006, { seg: 16 }); },
  sapka: (k, c) => { k.ball(0.088, c, 0, 0.114, -0.01, { s: [1, 0.66, 1], seg: 16 }); k.box(0.1, 0.012, 0.08, c, 0, 0.11, 0.1, { r: [0.12, 0, 0], bev: 0.005 }); k.ball(0.01, '#f2ede2', 0, 0.171, -0.01, small); },
  kendo: (k, c) => { k.ball(0.089, c, 0, 0.084, -0.02, { s: [1, 1.02, 1], seg: 16, seg2: 12 }); for (const s of [-1, 1]) k.ball(0.022, c, s * 0.018, -0.012, 0.05, { s: [1.2, 0.8, 0.8] }); for (let i = 0; i < 13; i++) { const a = i * 0.52 - 3.1, y = 0.036 + (i % 3) * 0.017, r = Math.sqrt(0.0081 - y * y); k.ball(0.008, '#fff7e4', Math.sin(a) * r, 0.084 + y, -0.02 + Math.cos(a) * r, small); } },
  kalap: (k, c) => { k.cyl(0.062, 0.086, 0.085, c, 0, 0.118, -0.006, { seg: 16 }); k.cyl(0.13, 0.13, 0.013, c, 0, 0.112, -0.002, { seg: 20, s: [0.95, 1, 1.18] }); for (const s of [-1, 1]) k.box(0.02, 0.022, 0.2, c, s * 0.121, 0.116, -0.002, { r: [0, 0, s * -0.5] }); k.cyl(0.087, 0.089, 0.018, '#3b2c22', 0, 0.125, -0.006, { seg: 16 }); },
  kotott: (k, c) => { k.ball(0.087, c, 0, 0.122, -0.012, { s: [1, 0.84, 1], seg: 16 }); k.cyl(0.089, 0.09, 0.028, '#f2ede2', 0, 0.105, -0.012, { seg: 18 }); k.blob(0.026, '#f2ede2', 0, 0.205, -0.012, { det: 1 }); },
  koszoru: (k, c) => { k.add(new THREE.TorusGeometry(0.083, 0.011, 6, 22), '#5a9a3a', { p: [0, 0.128, -0.012], r: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2; k.ball(i % 2 ? 0.017 : 0.021, [c, '#fff7e4', GOLD][i % 3], Math.sin(a) * 0.085, 0.133, -0.012 + Math.cos(a) * 0.085, { seg: 8, seg2: 6 }); } },
};
const EXTRAS = {
  sal: (k, c) => { k.add(new THREE.TorusGeometry(0.062, 0.025, 8, 18), c, { p: [0, 0.5, 0.002], r: [Math.PI / 2, 0, 0] }); k.box(0.042, 0.14, 0.02, c, 0.04, 0.35, 0.08, { r: [0.06, 0, 0.08] }); for (const x of [-0.014, 0, 0.014]) k.box(0.007, 0.018, 0.012, '#f2ede2', 0.045 + x, 0.334, 0.08); },
  hatizsak: (k, c, w) => { k.box(0.16, 0.19, 0.08, c, 0, 0.285, -0.112, { bev: 0.03 }); k.box(0.11, 0.08, 0.03, c, 0, 0.3, -0.165, { vary: 0.14 }); k.cyl(0.028, 0.028, 0.17, '#e6d9b8', 0, 0.315, -0.112, { r: [0, 0, Math.PI / 2] }); for (const s of [-1, 1]) k.box(0.022, 0.16, 0.152, BROWN, s * (w / 2 - 0.028), 0.36, -0.002); },
  csokor: (k, c) => { for (const s of [-1, 1]) k.add(new THREE.ConeGeometry(0.024, 0.045, 8), c, { p: [s * 0.024, 0.475, 0.08], r: [0, 0, s * Math.PI / 2] }); k.ball(0.011, c, 0, 0.475, 0.084, small); },
  taska: (k, c, w) => { k.rod([-w / 2 + 0.01, 0.5, 0.045], [w / 2 + 0.01, 0.27, 0.078], 0.009, BROWN); k.rod([-w / 2 + 0.01, 0.5, -0.045], [w / 2 + 0.01, 0.27, -0.078], 0.009, BROWN); k.rod([-w / 2 + 0.01, 0.507, 0.05], [-w / 2 + 0.01, 0.507, -0.05], 0.009, BROWN); k.box(0.05, 0.1, 0.14, c, w / 2 + 0.035, 0.17, 0, { bev: 0.015 }); k.box(0.056, 0.045, 0.146, BROWN, w / 2 + 0.035, 0.232, 0, { bev: 0.012 }); k.ball(0.01, GOLD, w / 2 + 0.064, 0.236, 0, small); },
  virag: (k, c) => { k.rod([0.055, 0.4, 0.078], [0.055, 0.45, 0.082], 0.004, '#5a9a3a'); bloom(k, 0.055, 0.45, 0.085, c, 0.014); },
};

export function figure(v) {
  const o = unpack(v), id = k => PARTS[k][o[k]], no = id('test') === 'no', w = no ? 0.176 : 0.2, skin = SKINS[o.bor], hc = HAIRS[o.hajszin], hat = id('fej'), O = outfit(id('ruha'), w, no, COLORS[o.szin1], COLORS[o.szin2], skin), beard = id('szakall'), eyes = id('szem'), dark = '#2a211c', brow = id('haj') === 'kopasz' && o.hajszin === 5 ? '#8f8a82' : hc;
  const g = new THREE.Group(), body = mk(k => { O.body(k); k.cyl(0.03, 0.034, 0.04, skin, 0, 0.485, 0); EXTRAS[id('extra')]?.(k, COLORS[o.extraszin], w); });
  const head = mk(k => {
    k.ball(0.077, skin, 0, 0.078, -0.01, { seg: 16, seg2: 12 }); hair(k, id('haj'), hc, hat !== 'nincs' && hat !== 'koszoru', no); k.ball(0.07, skin, 0, 0.068, 0.018, { seg: 16, seg2: 12 }); k.ball(0.012, skin, 0, 0.064, 0.09, { ...small, vary: 0.15 });
    for (const s of [-1, 1]) { k.ball(0.0098, dark, s * 0.027, 0.083, 0.08, { seg: 8, seg2: 6 }); k.ball(0.0032, '#ffffff', s * 0.027 + 0.003, 0.087, 0.0885, small); k.box(0.022, 0.005, 0.008, brow, s * 0.028, 0.099, 0.077, { r: [0, s * 0.3, s * -0.03] }); k.ball(0.014, skin, s * 0.072, 0.07, 0.004, small); if (no) { k.box(0.02, 0.0035, 0.008, dark, s * 0.029, 0.091, 0.082, { r: [0, 0, s * 0.3] }); k.ball(0.011, '#e88f7c', s * 0.041, 0.058, 0.07, { s: [1, 0.7, 0.5], ...small }); } }
    for (const s of [-1, 1]) k.rod([0, 0.033, 0.0805], [s * 0.017, 0.0385, 0.0765], no ? 0.0045 : 0.0034, no ? '#c2473f' : '#b5583f');
    if (beard === 'bajusz' || beard === 'teli') for (const s of [-1, 1]) k.rod([0, 0.052, 0.087], [s * 0.034, 0.044, 0.074], 0.0095, hc, { r2: 0.005 });
    if (beard === 'kecske') k.ball(0.02, hc, 0, 0.012, 0.067, { s: [0.9, 1.3, 0.7] }); if (beard === 'teli') { k.ball(0.05, hc, 0, 0.014, 0.036, { s: [1.1, 0.72, 0.82] }); for (const s of [-1, 1]) k.box(0.014, 0.055, 0.03, hc, s * 0.066, 0.022, 0.018, { bev: 0.006 }); }
    HATS[hat]?.(k, COLORS[o.fejszin]);
    if (eyes !== 'nincs') { for (const s of [-1, 1]) { if (eyes === 'szemuveg') k.add(new THREE.TorusGeometry(0.0185, 0.0032, 6, 18), dark, { p: [s * 0.0275, 0.082, 0.093] }); else k.cyl(0.0205, 0.0205, 0.006, '#1c1f2a', s * 0.0275, 0.079, 0.093, { r: [Math.PI / 2, 0, 0], seg: 16 }); k.rod([s * 0.047, 0.084, 0.09], [s * 0.074, 0.084, 0.01], 0.003, dark); } k.rod([-0.01, 0.084, 0.094], [0.01, 0.084, 0.094], 0.003, dark); }
  }); head.position.y = 0.51;
  const limb = (x, y, fn) => { const m = mk(fn); m.position.set(x, y, 0); return m; }, aw = no ? 0.046 : 0.055, lw = no ? 0.066 : 0.075, shoe = O.shoe || BROWN;
  const arm = k => { k.box(aw, 0.085, 0.058, O.arm.up, 0, -0.085, 0, { bev: 0.02 }); k.box(aw - (O.arm.low === skin ? 0.008 : 0), 0.085, O.arm.low === skin ? 0.046 : 0.057, O.arm.low, 0, -0.15, 0, { bev: 0.02 }); if (O.cuff) k.box(aw + 0.006, 0.018, 0.063, O.cuff, 0, -0.146, 0); k.ball(no ? 0.028 : 0.032, skin, 0, -0.17, 0); };
  const leg = k => { const bare = O.leg.low !== O.leg.up; k.box(lw, 0.11, 0.08, O.leg.up, 0, -0.11, 0, { bev: 0.02 }); k.box(lw - (bare ? 0.016 : 0), 0.12, bare ? 0.06 : 0.078, O.leg.low, 0, -0.21, 0, { bev: 0.02 }); if (O.boot) k.box(lw + 0.006, 0.1, 0.086, shoe, 0, -0.235, 0, { bev: 0.02 }); k.box(lw + 0.004, 0.055, 0.12, shoe, 0, -0.25, 0.018, { bev: 0.02 }); };
  const x = w / 2 + 0.028, la = limb(-x, 0.49, arm), ra = limb(x, 0.49, arm), ll = limb(-0.05, 0.25, leg), rl = limb(0.05, 0.25, leg); la.rotation.z = -0.1; ra.rotation.z = 0.1;
  g.add(body, head, la, ra, ll, rl); g.userData = { body, head, la, ra, ll, rl }; return g;
}
export const drop = g => g.traverse(o => o.geometry?.dispose());
