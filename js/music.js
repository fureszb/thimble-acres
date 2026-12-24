// Évszakonként más zene: négyütemes, visszatérő dallamok, amelyek közben apró változatok születnek. Itt csak a kotta készül, a hangszerek az audio.js-ben vannak.
// akkordok a hangnem fokaiban; lead: a dallam hangszere, bass: a kíséreté; q: egy nyolcad hossza másodpercben
export const SEASON_MUSIC = [
  { key: 293.66, scale: [0, 2, 4, 5, 7, 9, 11], chords: [[0, 2, 4], [3, 5, 7], [4, 6, 8], [0, 2, 4]], lead: 'citera', bass: 'citera', extra: 'furulya', q: 0.25, dense: 0.72, up: 0 },      // tavasz: élénk
  { key: 246.94, scale: [0, 2, 4, 5, 7, 9, 10], chords: [[0, 2, 4], [6, 8, 10], [3, 5, 7], [0, 2, 4]], lead: 'furulya', bass: 'harmonika', extra: 'citera', q: 0.31, dense: 0.55, up: 0 },   // nyár: ráérős
  { key: 220, scale: [0, 2, 3, 5, 7, 9, 10], chords: [[0, 2, 4], [3, 5, 7], [6, 8, 10], [0, 2, 4]], lead: 'harmonika', bass: 'cselló', extra: 'citera', q: 0.29, dense: 0.6, up: 0 },         // ősz: borongós
  { key: 261.63, scale: [0, 2, 4, 6, 7, 9, 11], chords: [[0, 2, 4], [1, 3, 5], [5, 7, 9], [0, 2, 4]], lead: 'csengő', bass: 'cselló', extra: 'csengő', q: 0.36, dense: 0.42, up: 7 },         // tél: zenedoboz
];
export const freq = (M, deg) => { const n = M.scale.length, o = Math.floor(deg / n); return M.key * 2 ** (o + M.scale[((deg % n) + n) % n] / 12); };
const seeded = s => () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; };

// egy négyütemes szakasz hangjai: { t, f, g, d, on } (kezdet nyolcadokban, hangmagasság, hangerő, hossz, hangszer)
export function phrase(season, n) {
  const M = SEASON_MUSIC[season], part = [0, 0, 1, 0][n % 4], r = seeded(77 + season * 131 + part * 17 + Math.floor(n / 8) * 7), v = seeded(5 + n * 97 + season), out = [], put = (t, deg, g, d, on) => out.push({ t, f: freq(M, deg), g, d, on });
  let at = 4 + part * 2; const rhythm = Array.from({ length: 8 }, (_, i) => i === 0 || r() < M.dense), quiet = n % 4 === 3 && n % 8 === 7;      // nyolc szakaszonként lélegzik egyet a zene
  for (let bar = 0; bar < 4; bar++) {
    const C = M.chords[bar], b = bar * 8; put(b, C[0] - 7, 0.05, 7, M.bass); if (M.bass === 'harmonika') for (const c of C.slice(1)) put(b, c, 0.016, 6.5, M.bass); else { put(b + 4, C[2] - 7, 0.03, 3.5, M.bass); if (season === 0) { put(b + 2, C[1], 0.02, 2, 'citera'); put(b + 6, C[1], 0.02, 2, 'citera'); } }
    if (quiet && bar > 1) continue;
    for (let i = 0; i < 8; i++) {
      if (!rhythm[i] && !(bar === 3 && i === 0)) { r(); r(); continue; }
      const strong = i % 4 === 0; at += [-2, -1, -1, 0, 1, 1, 2][Math.floor(r() * 7)]; at = Math.max(1, Math.min(10, at)); if (strong) at = C.map(c => [c, c + 7]).flat().reduce((a, c) => Math.abs(c - at) < Math.abs(a - at) ? c : a, 99); if (bar === 3 && i >= 4) continue; if (bar === 3 && i === 0) at = C[0] + (at > 4 ? 7 : 0);
      const deco = v() < 0.12; put(b + i, at + M.up, strong ? 0.05 : 0.036, bar === 3 ? 5 : strong ? 1.8 : 1, M.lead); if (deco) put(b + i + 0.5, at + M.up + 1, 0.02, 0.5, M.lead);
    }
    if (part === 1 && v() < 0.7) put(b + 6, C[1] + 7, 0.018, 2, M.extra);
  }
  return { len: 32 * M.q, q: M.q, notes: out };
}
