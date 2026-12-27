// A helyben készített QR-kód visszafejtése külön megírt olvasóval: formátum, hibajavító kód, adat
import assert from 'node:assert/strict';
import { qr, qrSvg } from '../js/qr.js';

const FORMAT = ['101010000010010', '101000100100101', '101111001111100', '101101101001011', '100010111111001', '100000011001110', '100111110010111', '100101010100000'];      // a szabvány táblázata, közepes szint
const BLOCKS = { 21: [1, 26, 16], 25: [1, 44, 28], 29: [1, 70, 44], 33: [2, 50, 32], 37: [2, 67, 43], 41: [4, 43, 27] };      // blokkok, egy blokk teljes és adathossza
const mul = (a, b) => { let r = 0; for (; b; b >>= 1, a = a << 1 ^ (a & 128 ? 0x11d : 0)) if (b & 1) r ^= a; return r; };
function read(m) {
  const S = m.length, at = (r, c) => m[r][c]; assert.ok(m.every(r => r.length === S && r.every(x => x === 0 || x === 1)));
  for (const [r, c] of [[0, 0], [0, S - 7], [S - 7, 0]]) { assert.equal(m.slice(r, r + 7).map(q => q.slice(c, c + 7).join('')).join('/'), '1111111/1000001/1011101/1011101/1011101/1000001/1111111'); }
  let a = ''; for (const [r, c] of [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]]) a += at(r, c); let b = ''; for (let i = 0; i < 7; i++) b += at(S - 1 - i, 8); for (let i = 0; i < 8; i++) b += at(8, S - 8 + i); assert.equal(a, b, 'a két formátumsáv egyezik'); const mask = FORMAT.indexOf(a); assert.ok(mask >= 0, a); assert.equal(at(S - 8, 8), 1);
  const flip = [(i, j) => (i + j) % 2 === 0, i => i % 2 === 0, (i, j) => j % 3 === 0, (i, j) => (i + j) % 3 === 0, (i, j) => (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0, (i, j) => (i * j) % 2 + (i * j) % 3 === 0, (i, j) => ((i * j) % 2 + (i * j) % 3) % 2 === 0, (i, j) => ((i + j) % 2 + (i * j) % 3) % 2 === 0][mask];
  const fix = (r, c) => (r < 9 && c < 9) || (r < 9 && c >= S - 8) || (r >= S - 8 && c < 9) || r === 6 || c === 6 || (S > 21 && Math.abs(r - (S - 7)) < 3 && Math.abs(c - (S - 7)) < 3), bits = []; let dir = -1;
  for (let c = S - 1; c > 0; c -= 2) { if (c === 6) c = 5; for (let r = dir < 0 ? S - 1 : 0; r >= 0 && r < S; r += dir) for (const q of [c, c - 1]) if (!fix(r, q)) bits.push(at(r, q) ^ (flip(r, q) ? 1 : 0)); dir = -dir; }
  const words = []; for (let i = 0; i + 8 <= bits.length; i += 8) words.push(parseInt(bits.slice(i, i + 8).join(''), 2)); const [n, all, data] = BLOCKS[S]; assert.equal(words.length, n * all); const out = [];
  for (let k = 0; k < n; k++) { const w = Array.from({ length: all }, (_, i) => words[i * n + k]); for (let e = 0, x = 1; e < all - data; e++, x = mul(x, 2)) assert.equal(w.reduce((s, q) => mul(s, x) ^ q, 0), 0, 'hibajavító kód'); out.push(...w.slice(0, data)); }
  const s = out.map(q => q.toString(2).padStart(8, '0')).join(''); assert.equal(s.slice(0, 4), '0100'); const len = parseInt(s.slice(4, 12), 2); return new TextDecoder().decode(Uint8Array.from({ length: len }, (_, i) => parseInt(s.slice(12 + i * 8, 20 + i * 8), 2)));
}
const seen = new Set(); for (let n = 1; n <= 106; n++) { const t = Array.from({ length: n }, (_, i) => 'https://tanya.example/#b=ABCD2345xyz'[(i * 7 + n) % 36]).join(''), m = qr(t); seen.add(m.length); assert.equal(read(m), t); } assert.equal(seen.size, 6, 'minden változat sorra került');
for (const t of ['https://tanya.cortexopsystems.com/#b=ABCD2345', 'http://localhost:8130/#b=ZZZZ9999', 'árvíztűrő']) assert.equal(read(qr(t)), t); assert.throws(() => qr('x'.repeat(107))); assert.match(qrSvg('a'), /^<svg/); console.log('A QR-kód rendben.');
