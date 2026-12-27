// QR-kód helyben, külső szolgáltatás nélkül: bájt mód, közepes hibajavítás, 1-6. változat (legfeljebb 106 bájt).
const VER = [[16, 10, 1], [28, 16, 1], [44, 26, 1], [64, 18, 2], [86, 24, 2], [108, 16, 4]];      // adatbájt, hibajavító bájt blokkonként, blokkok
const EXP = new Uint8Array(512), LOG = new Uint8Array(256); for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x = x << 1 ^ (x & 128 ? 0x11d : 0); }
const mul = (a, b) => a && b ? EXP[LOG[a] + LOG[b]] : 0;
function ec(data, n) { let g = [1]; for (let i = 0; i < n; i++) { const q = [...g, 0]; for (let j = 0; j < g.length; j++) q[j + 1] ^= mul(g[j], EXP[i]); g = q; } const r = [...data, ...Array(n).fill(0)]; for (let i = 0; i < data.length; i++) { const c = r[i]; if (c) for (let j = 0; j <= n; j++) r[i + j] ^= mul(g[j], c); } return r.slice(data.length); }
const MASK = [(r, c) => (r + c) % 2, r => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2, (r, c) => r * c % 2 + r * c % 3, (r, c) => (r * c % 2 + r * c % 3) % 2, (r, c) => ((r + c) % 2 + r * c % 3) % 2];

function codewords(bytes, v) {
  const [size, n, blocks] = VER[v], bits = [0, 1, 0, 0], put = (x, l) => { for (let i = l - 1; i >= 0; i--) bits.push(x >> i & 1); }; put(bytes.length, 8); for (const b of bytes) put(b, 8);
  for (let i = 0; i < 4 && bits.length < size * 8; i++) bits.push(0); while (bits.length % 8) bits.push(0); const d = []; for (let i = 0; i < bits.length; i += 8) d.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let i = 0; d.length < size; i++) d.push(i % 2 ? 17 : 236);
  const l = size / blocks, D = Array.from({ length: blocks }, (_, i) => d.slice(i * l, i * l + l)), E = D.map(b => ec(b, n)), out = []; for (let i = 0; i < l; i++) for (const b of D) out.push(b[i]); for (let i = 0; i < n; i++) for (const b of E) out.push(b[i]); return out;
}
function draw(words, v, mask) {
  const S = 21 + v * 4, m = Array.from({ length: S }, () => Array(S).fill(null)), set = (r, c, x) => { if (r >= 0 && c >= 0 && r < S && c < S) m[r][c] = x ? 1 : 0; };
  for (const [r, c] of [[0, 0], [0, S - 7], [S - 7, 0]]) for (let a = -1; a < 8; a++) for (let b = -1; b < 8; b++) set(r + a, c + b, a >= 0 && a < 7 && b >= 0 && b < 7 && (a % 6 === 0 || b % 6 === 0 || (a > 1 && a < 5 && b > 1 && b < 5)));
  if (v) for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) set(S - 7 + a, S - 7 + b, Math.max(Math.abs(a), Math.abs(b)) !== 1); for (let i = 8; i < S - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  let f = mask << 10; for (let i = 14; i > 9; i--) if (f >> i & 1) f ^= 0x537 << i - 10; f = (mask << 10 | f) ^ 0x5412;      // a formátum: közepes szint (00) és a maszk száma
  for (let i = 0; i < 15; i++) { const b = f >> i & 1; set(i < 6 ? i : i < 8 ? i + 1 : S - 15 + i, 8, b); set(8, i < 8 ? S - 1 - i : i === 8 ? 7 : 14 - i, b); } set(S - 8, 8, 1);
  let k = 0, up = true; for (let c = S - 1; c > 0; c -= 2) { if (c === 6) c--; for (let i = 0; i < S; i++) for (const q of [c, c - 1]) { const r = up ? S - 1 - i : i; if (m[r][q] !== null) continue; const b = k < words.length * 8 ? words[k >> 3] >> 7 - k % 8 & 1 : 0; k++; m[r][q] = b ^ (MASK[mask](r, q) === 0 ? 1 : 0); } up = !up; } return m;
}
function penalty(m) {
  const S = m.length; let p = 0, dark = 0; for (const g of [m, m[0].map((_, c) => m.map(r => r[c]))]) for (const r of g) { let n = 1; for (let i = 1; i <= S; i++) if (r[i] === r[i - 1]) n++; else { if (n > 4) p += n - 2; n = 1; } const s = r.join(''); for (const t of ['10111010000', '00001011101']) for (let i = s.indexOf(t); i >= 0; i = s.indexOf(t, i + 1)) p += 40; }
  for (let r = 0; r < S; r++) for (let c = 0; c < S; c++) { dark += m[r][c]; if (r && c && m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) p += 3; } return p + Math.floor(Math.abs(dark / S / S - 0.5) * 20) * 10;
}
// sorok tömbje, 1: sötét
export function qr(text) { const bytes = new TextEncoder().encode(text), v = VER.findIndex(q => bytes.length + 2 <= q[0]); if (v < 0) throw new Error('túl hosszú'); const w = codewords(bytes, v); return MASK.map((_, i) => draw(w, v, i)).map(m => [penalty(m), m]).sort((a, b) => a[0] - b[0])[0][1]; }
export function qrSvg(text) { const m = qr(text), S = m.length + 8; return `<svg class="qr" viewBox="0 0 ${S} ${S}" shape-rendering="crispEdges" aria-hidden="true"><path fill="#fff" d="M0 0h${S}v${S}H0z"/><path fill="#000" d="${m.flatMap((r, i) => r.map((x, j) => x ? `M${j + 4} ${i + 4}h1v1h-1z` : '')).join('')}"/></svg>`; }
