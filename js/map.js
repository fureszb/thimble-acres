// A makett alakja: domborzat, patak, út, udvar. Tiszta matematika, Three.js nélkül,
// így a szimuláció Node alatt is futtatható.

export const N = 28;            // csempék egy oldalon
export const HALF = N / 2;
export const ROWS = 55;         // sorok: az első N sor a tanya, alatta a megvásárolható déli földek
export const SOUTH = ROWS - HALF;      // a makett déli széle
export const BI = -14, BE = N + 14, BJ = -14, BASE = N * ROWS;      // a keleti, nyugati és északi földekkel együtt: BI..BE oszlop, BJ..ROWS sor
export const CELLS = BASE + 28 * ROWS + (BE - BI) * -BJ;
export const WATER_Y = -0.2;

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function hash(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
export function noise(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash(ix, iy), hash(ix + 1, iy), u), lerp(hash(ix, iy + 1), hash(ix + 1, iy + 1), u), v);
}

// --- tájak ---------------------------------------------------------------
// tint: a fű színe, fa: jellemző fafajok; hill: dombok magassága, wet: a patak szélessége, pond: a tó mérete, trees: erdősültség; a többi a gazdálkodásra hat
export const LAND = {
  patak: { tint: [1, 1, 1],          fa: null, hill: 1,    wet: 1,    pond: 1,    trees: 1,   evap: 1,    soil: 0,   field: 1,    fox: 1,   honey: 1,    bites: 0, risk: 1 },
  homok: { tint: [1.3, 1.04, 0.72],   fa: ['akac', 'fenyo', 'akac'], hill: 0.35, wet: 0.72, pond: 0.72, trees: 0.6, evap: 1.25, soil: -8,  field: 0.65, fox: 1,   honey: 1,    bites: 0, risk: 0.85 },
  domb:  { tint: [0.86, 0.98, 0.98],  fa: ['fenyo', 'fenyo', 'akac'], hill: 1.5,  wet: 0.9,  pond: 0.85, trees: 1.2, evap: 1,    soil: 10,  field: 1.25, fox: 1,   honey: 1.1,  bites: 0, risk: 1 },
  arter: { tint: [0.84, 1.08, 0.84],  fa: ['nyar', 'nyar', 'gyumolcs'], hill: 0.45, wet: 1.35, pond: 1.4,  trees: 0.8, evap: 0.75, soil: 5,   field: 1,    fox: 1,   honey: 1,    bites: 2, risk: 1.3 },
  erdo:  { tint: [0.76, 0.9, 0.78],   fa: ['akac', 'fenyo', 'gyumolcs'], hill: 0.9,  wet: 0.85, pond: 0.8,  trees: 2.6, evap: 0.9,  soil: 0,   field: 0.85, fox: 1.6, honey: 1.35, bites: 0, risk: 0.9 },
};
// patakmedrek: a dombos sarok a folyásirány jobb oldalán van; [tó közepe x, z, sugár]
const BEDS = [
  { ctrl: [[-1.4, -17], [-2.5, -14.4], [-4.2, -10.6], [-7.4, -7.8], [-10.0, -4.4], [-10.3, -0.6], [-14.4, 2.4], [-17, 3.6]], pond: [-9.6, -1.5, 2.15] },
  { ctrl: [[-6, -17], [-6.4, -14.4], [-7.6, -11.4], [-9.4, -8.6], [-10.8, -5.6], [-10.9, -2.2], [-14.4, 0.4], [-17, 1]], pond: [-10.4, -3.4, 2.2] },
  { ctrl: [[1.5, -17], [0.8, -14.4], [-0.6, -11.6], [-3.6, -9.6], [-7.2, -8.8], [-10.8, -7.2], [-14.4, -6.2], [-17, -6]], pond: [-3.6, -9.4, 2.0] },
  { ctrl: [[17, -6.6], [14.4, -6.8], [11.6, -7.6], [9.2, -8.8], [6.4, -9.6], [4.2, -11.6], [3.4, -14.4], [3, -17]], pond: [8.4, -8.8, 2.1] },
];
// kezdő elrendezések: érő búzatábla, üres tábla, tyúkudvar, siló, bála, virágoskert
export const START = [
  { ripe: [14, 18, 6, 4], bare: [7, 18, 5, 5], tyuk: [7, 12], silo: [22, 12], bala: [21, 13], viragos: [14, 11] },
  { ripe: [7, 18, 5, 4], bare: [14, 18, 5, 6], tyuk: [17, 8], silo: [22, 12], bala: [21, 13], viragos: [10, 12] },
  { ripe: [14, 19, 7, 3], bare: [5, 19, 7, 4], tyuk: [7, 12], silo: [16, 9], bala: [18, 10], viragos: [14, 12] },
  { ripe: [8, 18, 4, 5], bare: [15, 17, 6, 4], tyuk: [22, 9], silo: [8, 13], bala: [10, 14], viragos: [10, 11] },
];
export const map = { seed: 0, land: 'patak', bed: 0, start: START[0], ne: 1, se: 1, nw: 1, sw: 0, south: 1, off: 0 };
const mix = (a, b) => { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x165667b1, 0xc2b2ae35); h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return (h ^ h >>> 15) >>> 0; };
export { mix };

// --- patak ---------------------------------------------------------------
export const STREAM = [];

export function streamInfo(x, z) {
  let best = 1e9, side = 1, idx = 0;
  for (let i = 0; i < STREAM.length - 1; i++) {
    const [ax, az] = STREAM[i], [bx, bz] = STREAM[i + 1];
    const dx = bx - ax, dz = bz - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) { best = d; idx = i; side = dx * (z - az) - dz * (x - ax) > 0 ? 1 : -1; }
  }
  return { d: best, side, idx };
}
export const POND = { x: -9.6, z: -1.5, r: 2.15 };
export const LAKE = { x: 0, z: 29, r: 2.4 };      // tó a déli földeken
let wide = 0.78;

// a patak folytatása az oldalsó és az északi földeken; a régi területen semmit sem változtat
const ARMS = [];
const out = (x, z) => Math.max(-HALF - x, x - HALF, -HALF - z);
function arm(k) {                        // k: a patak eleje (0) vagy vége (1); oldalt a két birtokhely közötti sávban, északon a két telek határán fut ki
  const s = STREAM, [x, z] = k ? s.at(-1) : s[0], [px, pz] = k ? s.at(-2) : s[1], l = Math.hypot(x - px, z - pz), west = Math.abs(x) >= HALF, e = west ? [Math.sign(x) * 29, 1] : [0, -29], t0 = [(x - px) / l * 9, (z - pz) / l * 9], t1 = west ? [Math.sign(x) * 9, 0] : [0, -9], p = [];
  for (let n = 0; n <= 12; n++) { const t = n / 12, a = t * t, b = a * t; p.push([0, 1].map(c => (2 * b - 3 * a + 1) * [x, z][c] + (b - 2 * a + t) * t0[c] + (3 * a - 2 * b) * e[c] + (b - a) * t1[c])); } return k ? p : p.reverse();
}
function outerStream(x, z, o) {
  const a = streamInfo(x, z); let d = a.d, side = a.side;
  for (const p of ARMS) for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], dx = p[i + 1][0] - ax, dz = p[i + 1][1] - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1), q = Math.hypot(x - ax - dx * t, z - az - dz * t); if (q <= d) { d = q; side = dx * (z - az) - dz * (x - ax) > 0 ? 1 : -1; } }
  return { d: lerp(a.d, d, smooth(0, 3, o)), side };
}
export const sideOf = (x, z) => { const o = out(x, z); return o > 0 ? outerStream(x, z, o).side : streamInfo(x, z).side; };      // a patak melyik partján

// negatív: vízben vagyunk
export function waterField(x, z) {
  const o = out(x, z), s = o > 0 ? outerStream(x, z, o) : streamInfo(x, z);
  const wob = (noise(x * 0.9 + 7, z * 0.9) - 0.5) * 0.5;
  const pond = Math.hypot((x - POND.x) * 0.92, z - POND.z) - POND.r + wob;
  const lake = z > HALF ? Math.hypot(x - LAKE.x, (z - LAKE.z) * 1.15) - LAKE.r + (noise(x * 0.8 + 3, z * 0.8) - 0.5) * 0.9 : 99;
  const w = Math.min(s.d - wide + wob * 0.6, pond, lake); if (o <= 0) return { w, d: s.d, side: s.side };
  return { w: Math.max(w, 1.9 - Math.abs((Math.abs(x) > HALF && z > -HALF ? Math.abs(x) : -z) - 21.5)), raw: w, d: s.d, side: s.side };      // földgát: gyalog és géppel is át lehet kelni rajta
}

export function height(x, z) {
  const f = waterField(x, z);
  let h = 0;
  if (f.side > 0) {                       // északnyugati domb a patakon túl
    const n = noise(x * 0.22 + 3, z * 0.22 + 9);
    h += smooth(0.9, 8.5, f.d) * (1.7 + n * 1.5) * map.nw + smooth(0.9, 3, f.d) * noise(x * 0.8, z * 0.8) * 0.18;
  }
  const ne = Math.hypot(x - 15, z + 15), se = Math.hypot(x - 15.5, z - 15.5);
  h += smooth(8, 0.5, ne) * 2.1 * map.ne + smooth(5.2, 0.5, se) * 1.15 * map.se; if (map.sw) h += smooth(5, 0.5, Math.hypot(x + 15.5, z - 15.8)) * map.sw;
  const o = out(x, z), far = o > 0 ? smooth(0.5, 4, o) * smooth(0.6, 2.4, f.raw) : 0; if (o > 0) h *= 1 - smooth(0, 4.5, o);      // a régi szélső dombok kifelé ellaposodnak
  if (z > HALF || far) { const a = map.off * 0.37; h += Math.max(smooth(HALF + 0.5, HALF + 4, z), far) * (smooth(0.76, 0.98, noise(x * 0.2 + a, z * 0.2 + 40)) * 1.9 * map.south + noise(x * 0.35 + a, z * 0.35) * 0.05); }
  return lerp(h, -0.72, smooth(0.42, -0.75, f.w));
}

// --- csempék -------------------------------------------------------------
export const tileX = i => i - HALF + 0.5;
export const toTile = x => Math.floor(x + HALF);
export const inMap = (i, j) => i >= BI && j >= BJ && i < BE && j < ROWS;
// a régi tanya és a déli földek csempéinek sorszáma változatlan, ezért a régi mentések útjai is a helyükön maradnak; utánuk jön a két oldal, végül az észak
export const idx = (i, j) => j < 0 ? BASE + 28 * ROWS + (j - BJ) * (BE - BI) + i - BI : i < 0 ? BASE + j * 28 + i - BI : i >= N ? BASE + j * 28 + i - BI - N : j * N + i;
export function tileOf(k) { if (k < BASE) return [k % N, k / N | 0]; k -= BASE; if (k < 28 * ROWS) { const a = k % 28; return [a < -BI ? a + BI : a + BI + N, k / 28 | 0]; } k -= 28 * ROWS; return [k % (BE - BI) + BI, (k / (BE - BI) | 0) + BJ]; }

export const ROAD_J = 15;                 // az út sora (z = 1..2)
export const ROAD_END = 13;
export const PARK_J = 14;                 // gépek parkolója
export const PARK_I = 16;

export const BRIDGE = { x: 0, z: 0, a: 0, len: 2.5, wid: 0.62 };      // gyaloghíd a dombra
function setBridge(k) { const [ax, az] = STREAM[k], [bx, bz] = STREAM[k + 1]; Object.assign(BRIDGE, { x: ax, z: az, a: Math.atan2(bz - az, bx - ax) }); }
// a két hídfő magassága és távolsága a víztől
export function bridgeEnds() { return [-1, 1].map(s => { const d = s * (BRIDGE.len / 2 + 0.1), x = BRIDGE.x - Math.sin(BRIDGE.a) * d, z = BRIDGE.z + Math.cos(BRIDGE.a) * d; return { x, z, h: height(x, z), w: waterField(x, z).w }; }); }
export function bridgeHeight(x, z) {
  const dx = x - BRIDGE.x, dz = z - BRIDGE.z, c = Math.cos(BRIDGE.a), s = Math.sin(BRIDGE.a);
  const along = -dx * s + dz * c, across = dx * c + dz * s;
  if (Math.abs(along) > BRIDGE.len / 2 + 0.15 || Math.abs(across) > BRIDGE.wid / 2 + 0.05) return null;
  const t = along / (BRIDGE.len / 2);
  return 0.12 + 0.24 * (1 - t * t);
}

// alap csempetípusok: null = szabad és sík
export function baseGrid(all = true) {
  const g = new Array(all ? CELLS : BASE).fill(null);
  for (let k = 0; k < g.length; k++) {
    const [i, j] = tileOf(k);
    let lo = 9, hi = -9;
    for (let a = 0; a <= 2; a++) for (let b = 0; b <= 2; b++) {
      const h = height(i - HALF + a / 2, j - HALF + b / 2);
      lo = Math.min(lo, h); hi = Math.max(hi, h);
    }
    if (lo < -0.03) g[k] = 'viz';
    else if (hi > 0.06) g[k] = 'domb';
  }
  for (let i = ROAD_END; i < N; i++) g[idx(i, ROAD_J)] = 'ut';
  for (let j = PARK_J; j <= ROAD_J + 1; j++) for (let i = ROAD_END; i < PARK_I; i++) g[idx(i, j)] = 'ut';
  for (let i = PARK_I; i < PARK_I + 5; i++) g[idx(i, PARK_J)] = 'ut';
  return g;
}
// --- egy tanya térképe: ugyanabból a számból mindig ugyanaz a táj lesz; a 0 az eredeti makett ------
function shape(seed, land, turn) {
  const r = n => mix(seed + turn * 7919, n) / 2 ** 32, T = LAND[land], o = seed === 0; map.seed = seed; map.land = land; map.off = o ? 0 : 3 + mix(seed, 1) % 900; map.start = START[o ? 0 : mix(seed, 4) % START.length];
  map.bed = o ? 0 : mix(seed, 2) % BEDS.length; const B = BEDS[map.bed], c = B.ctrl.map(([x, z], i) => o || i < 2 || i > 5 ? [x, z] : [x + (r(10 + i) - 0.5) * 1.3, z + (r(20 + i) - 0.5) * 1.1]); wide = 0.78 * T.wet;
  STREAM.length = 0;
  for (let k = 1; k < c.length - 2; k++) {
    const [p0, p1, p2, p3] = [c[k - 1], c[k], c[k + 1], c[k + 2]];
    for (let s = 0; s < 10; s++) { const t = s / 10, t2 = t * t, t3 = t2 * t; STREAM.push([0, 1].map(a => 0.5 * ((2 * p1[a]) + (-p0[a] + p2[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t3))); }
  }
  STREAM.push(c[c.length - 2]); ARMS.length = 0; ARMS.push(arm(0), arm(1));
  const R = B.pond[2] * T.pond, in_ = o ? 0 : Math.max(0, R - B.pond[2]); Object.assign(POND, { x: B.pond[0] + (o ? 0 : (r(30) - 0.5) * 0.7) - in_ * (map.bed === 2 ? 0 : map.bed === 3 ? -0.6 : 0.9), z: B.pond[1] + (o ? 0 : (r(31) - 0.5) * 0.7) - in_ * 0.7, r: R });
  Object.assign(LAKE, { x: (r(50) - 0.5) * 16, z: 26 + r(51) * 8, r: 2.4 * T.pond }); map.south = 0.5 + T.hill * 0.5;
  Object.assign(map, o ? { nw: 1, ne: 1, se: 1, sw: 0 } : { nw: T.hill * (0.75 + r(40) * 0.5), ne: T.hill * (map.bed === 3 ? 0.35 : 0.35 + r(41) * 1.1), se: T.hill * (0.1 + r(42) * 1.2), sw: r(43) < 0.5 ? 0 : T.hill * (0.4 + r(44) * 0.9) });
  if (o) return setBridge(19), true;
  let best = null; for (let k = 6; k < 44; k++) { setBridge(k); const e = bridgeEnds(); if (Math.hypot(BRIDGE.x + 10, BRIDGE.z + 11) < 2.6 || e.some(q => q.w < 0.28 || Math.abs(q.x) > 12.4 || Math.abs(q.z) > 12.4 || q.h > 0.75) || waterField(BRIDGE.x, BRIDGE.z).w < -1.1) continue; const s = Math.abs(e[0].h - e[1].h) * 6 + Math.hypot(BRIDGE.x, BRIDGE.z) * 0.2; if (!best || s < best.s) best = { s, k }; }
  if (!best) return false; setBridge(best.k); return true;
}
// a kezdő tanya helyének síknak és száraznak kell lennie, és maradjon elég hely építkezni
const KEEP = [[11, 11, 14, 14], [16, 12, 21, 14], [11, 14, 13, 16], [13, 14, 28, 17]];
function good() {
  const g = baseGrid(false); const box = (p, w = 1, d = w) => [p[0], p[1], p[0] + (p[2] || w), p[1] + (p[3] || d)], S = map.start;
  for (const [a, b, c, d] of [...KEEP, box(S.ripe), box(S.bare), box(S.tyuk, 3), box(S.silo, 2), box(S.bala), box(S.viragos)]) for (let j = b; j < d; j++) for (let i = a; i < c; i++) if (['viz', 'domb'].includes(g[idx(i, j)])) return false;
  for (const [x, z] of [[13.8, -3.2], [13.8, 6.5], [-13.8, 8.6]]) { const h = height(x, z); if (h < -0.05 || h > 0.5) return false; }      // a makett szélének síknak kell maradnia: ettől lesz ugyanabból a kódból ma is ugyanaz a térkép
  return g.slice(0, N * N).filter(c => c === null).length > 430;
}
export const lands = Object.keys(LAND), landOf = seed => seed ? lands[mix(seed, 3) % lands.length] : 'patak';
export function setMap(seed = 0, land) { seed = Math.abs(seed | 0); if (!LAND[land]) land = landOf(seed); for (let t = 0; t < 90; t++) if (shape(seed, land, t) && (!seed || good())) return map; return shape(0, land, 0), map; }

export function roadMask(x, z) {
  const seg = (ax, az, bx, bz, r) => {
    const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    return Math.hypot(x - ax - dx * t, z - az - dz * t) - r;
  };
  const wob = (noise(x * 1.7, z * 1.7) - 0.5) * 0.22;
  return Math.min(seg(1, 1.5, 15, 1.5, 0.5), seg(0.4, 1.5, 1.2, 1.5, 1.35), seg(2.6, 0.55, 6.6, 0.55, 0.5)) + wob;
}

// --- déli földek: hat telek, két oszlopban ------------------------------------
// majd nyugat (6-9), kelet (10-13) és észak (14-17); az oldalsók sorai a birtokhelyekhez igazodnak
export const OUTER = 6, STRIP = [[0, 18], [18, 12], [30, 12], [42, 13]];
export const PLOTS = [...Array.from({ length: OUTER }, (_, p) => ({ i: p % 2 * 14, j: N + (p >> 1) * 9, w: 14, d: 9 })), ...[BI, N].flatMap(i => STRIP.map(([j, d]) => ({ i, j, w: 14, d }))), ...[0, 1, 2, 3].map(k => ({ i: BI + k * 14, j: BJ, w: 14, d: -BJ }))];
export const plotOf = (i, j) => j < 0 ? 14 + Math.floor((i - BI) / 14) : i < 0 || i >= N ? (i < 0 ? 6 : 10) + (j < 18 ? 0 : j < 30 ? 1 : j < 42 ? 2 : 3) : j < N ? -1 : Math.floor((j - N) / 9) * 2 + (i >= 14 ? 1 : 0);
// mely telkek érintkeznek; HOME: amelyek a tanyával
const touch = (a, b) => { const x = Math.min(a.i + a.w, b.i + b.w) - Math.max(a.i, b.i), y = Math.min(a.j + a.d, b.j + b.d) - Math.max(a.j, b.j); return (x === 0 && y > 0) || (y === 0 && x > 0); };
export const NEXT = PLOTS.map(a => PLOTS.flatMap((b, q) => touch(a, b) ? [q] : [])), HOME = PLOTS.map(a => touch(a, { i: 0, j: 0, w: N, d: N }));
// a képen lévő tanya megvett külső földjei
const owned = new Set();
export function setLand(list) { owned.clear(); for (const p of list) if (p >= OUTER) owned.add(p); measure(); }
// van-e ott látható föld (birtokrész nélkül); m: ennyivel a szélén belül
const seen = (x, z) => (Math.abs(x) <= HALF && z >= -HALF && z <= SOUTH) || (Math.abs(x) <= 28 && z >= -28 && z <= SOUTH && owned.has(plotOf(Math.min(BE - 1, toTile(x)), Math.min(ROWS - 1, toTile(z)))));
export const shown = (x, z, m = 0) => m ? seen(x - m, z) && seen(x + m, z) && seen(x, z - m) && seen(x, z + m) : seen(x, z);

// --- nagy birtokrészek a tanya két oldalán: szőlőhegy, erdő, tó -----------------
// Az építési rácson kívül, a szélükkel a tanyához illeszkednek. SIDES: a lehetséges helyek bal felső csempéje, a megszokottak elöl.
export const WING = { w: 10, d: 12 }, SIDES = [[N, 0], [-WING.w, 18], [N, 18], [-WING.w, 0], [N, 30], [-WING.w, 30], [N, 42], [-WING.w, 42]];
// ha a hely melletti oldalsó föld is a gazdáé, a hely annak a külső szélére kerül
export const strip = (i, j) => (i < 0 ? 6 : 10) + STRIP.findIndex(s => s[0] === j), farSide = i => i < 0 ? BI - WING.w : BE;
export const isSide = (i, j) => SIDES.some(([a, b]) => (a === i || farSide(a) === i) && b === j);
// u: a tanya szélétől kifelé, v: dél felé. HUT: a ház helye és mérete, JETTY: a stég u és v határai
export const LAKE_AT = [5.7, 5.9], LAKE_R = [3.9, 4.4], JETTY = [1.6, 3.72, 4.95, 5.65], HUT = { szolo: [0.95, 8.3, 2, 2.4], erdo: [2.2, 4.8, 2.2, 2], to: [1, 5.3, 1.2, 1.8] };
export const terrace = (u, z) => smooth(0.13, 0.96, u / WING.w + (noise(z * 0.25, 4) - 0.5) * 0.14) * 5.4;
export const wingEdge = b => b.i < 0 ? b.i + WING.w - HALF : b.i - HALF, wingX = (b, u) => b.i < 0 ? wingEdge(b) - u : wingEdge(b) + u;      // a tanyával érintkező oldala; u távolságra tőle
export const wingU = (b, x) => b.i < 0 ? wingEdge(b) - x : x - wingEdge(b), wingV = (b, z) => z + HALF - b.j;
export function wingHeight(b, x, z) {
  const u = wingU(b, x), v = wingV(b, z), side = height(wingEdge(b), z) * (1 - smooth(0, 4, u));      // a tanya széle magasságából simul ki
  if (b.type === 'szolo') { const t = terrace(u, z), f = t - Math.floor(t); return side + (Math.floor(t) + smooth(0.6, 1, f)) / 2 + noise(x * 0.9, z * 0.9) * 0.05 * smooth(0, 1, u); }
  if (b.type === 'erdo') return side + smooth(0.3, 3.2, u) * noise(x * 0.3 + 5, z * 0.3) * 1.25;
  const r = Math.hypot((u - LAKE_AT[0]) / LAKE_R[0], (v - LAKE_AT[1]) / LAKE_R[1]) + (noise(x * 0.8, z * 0.8) - 0.5) * 0.16;
  return side + lerp(smooth(0.95, 1.25, r) * noise(x * 0.5, z * 0.5) * 0.25 * smooth(0, 2, u), -0.95, smooth(1, 0.6, r));
}
export const wings = [], edge = { x0: -HALF, x1: HALF, z0: -HALF, z1: SOUTH };   // a képen lévő tanya birtokrészei; edge: meddig mehet a kamera
export function setWings(list) { wings.splice(0, wings.length, ...list); measure(); }
function measure() { const l = [...wings, ...[...owned].map(p => PLOTS[p])]; edge.x0 = Math.min(-HALF, ...l.map(b => b.i - HALF), street.x0); edge.x1 = Math.max(HALF, ...l.map(b => b.i + b.w - HALF), street.x1); edge.z0 = Math.min(0, ...l.map(b => b.j)) - HALF; edge.z1 = SOUTH + (street.n ? UTCA.d : 0); }
// --- falusi utca a déli szél alatt: nem része a tanya földjének, csak a közös farmon van ------
// d: teljes mélység; be: eddig simul ki a tanya szélének magassága; két portasor között az út; átjáró: a szakasz közepén végig szabad sáv
export const UTCA = { d: 19, be: 3, ut: [9, 12], w: 6.5, sor: 6, atjaro: 1 }, street = { n: 0, x0: 0, x1: 0 };
const eltol = b => (b % 2 ? (b + 1) / 2 : -b / 2) * N;      // a szakaszok felváltva keletre és nyugatra nőnek
export function setStreet(n) { Object.assign(street, { n, x0: n ? eltol((n - 1) - (n - 1) % 2) - HALF : 0, x1: n ? eltol(n > 1 ? n - 1 - n % 2 : 0) + HALF : 0 }); measure(); }
export const inStreet = (x, z) => z > SOUTH && z <= SOUTH + UTCA.d && x >= street.x0 && x <= street.x1 && street.n > 0;
export function streetHeight(x, z) { const l = owned.has(9) ? -28 : -HALF, r = owned.has(13) ? 28 : HALF, q = clamp(x, l, r); return height(q, SOUTH) * (1 - smooth(0, 3, Math.abs(x - q))) * (1 - smooth(0, UTCA.be, z - SOUTH)); }
// egy porta közepe és iránya; s: 1, ha a kapuja délre, -1, ha északra néz. A telek saját koordinátái: u balról jobbra a kapuból nézve, v a kaputól befelé
export function portaAt(h) { const k = h % 8, s = k < 4 ? 1 : -1, x = eltol(h >> 3) + [-10.75, -4.25, 4.25, 10.75][k & 3]; return { x, z: SOUTH + (s > 0 ? UTCA.ut[0] - 3 : UTCA.ut[1] + 3), s, kapu: SOUTH + UTCA.ut[s > 0 ? 0 : 1] }; }
export const portaXZ = (h, u, v) => { const p = portaAt(h); return [p.x + u * p.s, p.kapu - v * p.s]; };
export function portaUV(x, z) { for (let h = 0; h < street.n * 8; h++) { const p = portaAt(h); if (Math.abs(x - p.x) <= UTCA.w / 2 && Math.abs(z - p.z) <= UTCA.sor / 2) return { h, u: (x - p.x) * p.s, v: (p.kapu - z) * p.s }; } return null; }

// melyik birtokrészen áll; k: ennyivel a tanya szélén belülről is
export const wingAt = (x, z, k = 0) => Math.abs(x) <= HALF - k ? undefined : wings.find(b => { const u = wingU(b, x), v = wingV(b, z); return u > -k - 1e-9 && u <= WING.w && v >= 0 && v <= WING.d; });
// talajszint bárhol; null: a makett szélén túl
export function ground(x, z) { if (shown(x, z)) return height(x, z); if (inStreet(x, z)) return streetHeight(x, z); const b = wingAt(x, z); return b ? wingHeight(b, x, z) : null; }
// ahová a láb lép
setMap(0);
export const footing = (x, z) => bridgeHeight(x, z) ?? Math.max(-0.12, ground(x, z) ?? 0);
