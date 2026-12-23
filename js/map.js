// A makett alakja: domborzat, patak, út, udvar. Tiszta matematika, Three.js nélkül,
// így a szimuláció Node alatt is futtatható.

export const N = 28;            // csempék egy oldalon
export const HALF = N / 2;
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

// --- patak ---------------------------------------------------------------
const CTRL = [[-1.4, -17], [-2.5, -14.4], [-4.2, -10.6], [-7.4, -7.8], [-10.0, -4.4], [-10.3, -0.6], [-14.4, 2.4], [-17, 3.6]];
export const STREAM = [];
for (let k = 1; k < CTRL.length - 2; k++) {
  const [p0, p1, p2, p3] = [CTRL[k - 1], CTRL[k], CTRL[k + 1], CTRL[k + 2]];
  for (let s = 0; s < 10; s++) {
    const t = s / 10, t2 = t * t, t3 = t2 * t;
    STREAM.push([0, 1].map(a => 0.5 * ((2 * p1[a]) + (-p0[a] + p2[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t2 + (-p0[a] + 3 * p1[a] - 3 * p2[a] + p3[a]) * t3)));
  }
}
STREAM.push(CTRL[CTRL.length - 2]);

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

// negatív: vízben vagyunk
export function waterField(x, z) {
  const s = streamInfo(x, z);
  const wob = (noise(x * 0.9 + 7, z * 0.9) - 0.5) * 0.5;
  const pond = Math.hypot((x - POND.x) * 0.92, z - POND.z) - POND.r + wob;
  return { w: Math.min(s.d - 0.78 + wob * 0.6, pond), d: s.d, side: s.side };
}

export function height(x, z) {
  const f = waterField(x, z);
  let h = 0;
  if (f.side > 0) {                       // északnyugati domb a patakon túl
    const n = noise(x * 0.22 + 3, z * 0.22 + 9);
    h += smooth(0.9, 8.5, f.d) * (1.7 + n * 1.5) + smooth(0.9, 3, f.d) * noise(x * 0.8, z * 0.8) * 0.18;
  }
  const ne = Math.hypot(x - 15, z + 15), se = Math.hypot(x - 15.5, z - 15.5);
  h += smooth(8, 0.5, ne) * 2.1 + smooth(5.2, 0.5, se) * 1.15;
  return lerp(h, -0.72, smooth(0.42, -0.75, f.w));
}

// --- csempék -------------------------------------------------------------
export const tileX = i => i - HALF + 0.5;
export const toTile = x => Math.floor(x + HALF);
export const inMap = (i, j) => i >= 0 && j >= 0 && i < N && j < N;
export const idx = (i, j) => j * N + i;

export const ROAD_J = 15;                 // az út sora (z = 1..2)
export const ROAD_END = 13;
export const PARK_J = 14;                 // gépek parkolója
export const PARK_I = 16;

export const BRIDGE = (() => {            // gyaloghíd a dombra
  const k = 19, [ax, az] = STREAM[k], [bx, bz] = STREAM[k + 1];
  return { x: ax, z: az, a: Math.atan2(bz - az, bx - ax), len: 2.5, wid: 0.62 };
})();
export function bridgeHeight(x, z) {
  const dx = x - BRIDGE.x, dz = z - BRIDGE.z, c = Math.cos(BRIDGE.a), s = Math.sin(BRIDGE.a);
  const along = -dx * s + dz * c, across = dx * c + dz * s;
  if (Math.abs(along) > BRIDGE.len / 2 + 0.15 || Math.abs(across) > BRIDGE.wid / 2 + 0.05) return null;
  const t = along / (BRIDGE.len / 2);
  return 0.12 + 0.24 * (1 - t * t);
}

// alap csempetípusok: null = szabad és sík
export function baseGrid() {
  const g = new Array(N * N).fill(null);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let lo = 9, hi = -9;
    for (let a = 0; a <= 2; a++) for (let b = 0; b <= 2; b++) {
      const h = height(i - HALF + a / 2, j - HALF + b / 2);
      lo = Math.min(lo, h); hi = Math.max(hi, h);
    }
    if (lo < -0.03) g[idx(i, j)] = 'viz';
    else if (hi > 0.06) g[idx(i, j)] = 'domb';
  }
  for (let i = ROAD_END; i < N; i++) g[idx(i, ROAD_J)] = 'ut';
  for (let j = PARK_J; j <= ROAD_J + 1; j++) for (let i = ROAD_END; i < PARK_I; i++) g[idx(i, j)] = 'ut';
  for (let i = PARK_I; i < PARK_I + 5; i++) g[idx(i, PARK_J)] = 'ut';
  return g;
}
export function roadMask(x, z) {
  const seg = (ax, az, bx, bz, r) => {
    const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    return Math.hypot(x - ax - dx * t, z - az - dz * t) - r;
  };
  const wob = (noise(x * 1.7, z * 1.7) - 0.5) * 0.22;
  return Math.min(seg(1, 1.5, 15, 1.5, 0.5), seg(0.4, 1.5, 1.2, 1.5, 1.35), seg(2.6, 0.55, 6.6, 0.55, 0.5)) + wob;
}

// --- a tanya mellé illeszthető makettdarabok -------------------------------
// bz: itt vezet át a pallóhíd, side: melyik oldalon van
export const PLOT = {
  szolo: { x0: 16.3, x1: 26.7, z0: -13.8, z1: -0.9, side: 1, bz: -3.2 },
  erdo:  { x0: 16.3, x1: 26.7, z0: 3.4, z1: 13.8, side: 1, bz: 6.5 },
  to:    { x0: -26.7, x1: -16.3, z0: 4.2, z1: 13.8, side: -1, bz: 8.6 },
};
export const owned = new Set();           // a már a helyükön lévő darabok
export const edge = { x0: -HALF, x1: HALF };   // meddig mehet a kamera
export function own(ids) { owned.clear(); for (const id of ids) owned.add(id); edge.x0 = owned.has('to') ? PLOT.to.x0 : -HALF; edge.x1 = owned.has('szolo') || owned.has('erdo') ? PLOT.erdo.x1 : HALF; }
export const terrace = (x, z) => smooth(0.13, 0.96, (x - PLOT.szolo.x0) / (PLOT.szolo.x1 - PLOT.szolo.x0) + (noise(z * 0.25, 4) - 0.5) * 0.14) * 5.4;
export function plotHeight(id, x, z) {
  const p = PLOT[id];
  if (id === 'szolo') {                   // teraszos domb
    const t = terrace(x, z), f = t - Math.floor(t);
    return (Math.floor(t) + smooth(0.6, 1, f)) / 2 + noise(x * 0.9, z * 0.9) * 0.05;
  }
  if (id === 'erdo') return smooth(0.3, 3.2, x - p.x0) * noise(x * 0.3 + 5, z * 0.3) * 1.25;
  const r = Math.hypot((x + 22) / 3.9, (z - 9.2) / 3.75) + (noise(x * 0.8, z * 0.8) - 0.5) * 0.16;
  return lerp(0.02 + smooth(0.95, 1.25, r) * noise(x * 0.5, z * 0.5) * 0.25 * smooth(0, 2, p.x1 - x), -0.95, smooth(1, 0.6, r));
}
export const plotAt = (x, z) => { for (const id of owned) { const p = PLOT[id]; if (x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1) return id; } return null; };
export const plank = (x, z) => { for (const id of owned) { const p = PLOT[id], a = p.side > 0 ? HALF - 0.25 : p.x1 - 0.15, b = p.side > 0 ? p.x0 + 0.15 : -HALF + 0.25; if (Math.abs(z - p.bz) < 0.5 && x > a && x < b) return 0.1; } return null; };
// talajszint bárhol; null: a makett szélén túl
export function ground(x, z) { if (Math.abs(x) <= HALF && Math.abs(z) <= HALF) return plank(x, z) ?? height(x, z); const id = plotAt(x, z); return plank(x, z) ?? (id ? plotHeight(id, x, z) : null); }
// ahová a láb lép
export const footing = (x, z) => bridgeHeight(x, z) ?? Math.max(-0.12, ground(x, z) ?? 0);
