// Évszakos zene: minden hang a hangnemben marad, a szakaszok visszatérnek, és minden évszak más.
import { phrase, SEASON_MUSIC } from '../js/music.js';

let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('  HIBA:', m); } };
for (let s = 0; s < 4; s++) {
  const M = SEASON_MUSIC[s]; let n = 0;
  for (let k = 0; k < 40; k++) {
    const p = phrase(s, k); n += p.notes.length; ok(Math.abs(p.len - 32 * M.q) < 1e-9, 'hossz');
    for (const q of p.notes) { const semi = 12 * Math.log2(q.f / M.key), pc = ((Math.round(semi) % 12) + 12) % 12; ok(Math.abs(semi - Math.round(semi)) < 1e-6 && M.scale.includes(pc), `${s}. évszak: hamis hang (${semi})`); ok(q.f > 60 && q.f < 2400 && q.g > 0 && q.g < 0.1 && q.t >= 0 && q.t < 32.6 && q.d > 0, `${s}. évszak: ${JSON.stringify(q)}`); }
  }
  ok(n / 40 > 15 && n / 40 < 60, `${s}. évszak: ${n / 40} hang szakaszonként`); ok(JSON.stringify(phrase(s, 3)) === JSON.stringify(phrase(s, 3)), 'nem ismételhető'); const lead = k => phrase(s, k).notes.filter(q => q.t < 16 && Number.isInteger(q.t)).map(q => q.f.toFixed(1)).join(); ok(lead(0) === lead(4) || lead(0).split(',').filter(f => lead(4).includes(f)).length > 8, `${s}. évszak: nem tér vissza a dallam`);
}
ok(new Set([0, 1, 2, 3].map(s => JSON.stringify(phrase(s, 0)))).size === 4 && new Set(SEASON_MUSIC.map(m => m.lead)).size === 4, 'két évszak zenéje egyforma');
console.log(bad ? `${bad} hiba` : 'Az évszakok zenéje rendben.'); process.exit(bad ? 1 : 0);
