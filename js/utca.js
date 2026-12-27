// A falusi utca portái: ki hol lakik, mije van, a zsebpénz és a kis kert. A szimuláció része, ezért csak az állapottól és a paramétereitől függhet.
// Az állapot a team.utca: tag azonosítója → porta. Aki elköltözött (h: -1), annak a háza és minden dísze megmarad, amíg új helyet választ.
import { WEATHER } from './data.js';
import { UTCA, smooth } from './map.js';

export const BLOCK = 8, BLOCKS = 5, PORTAK = BLOCK * BLOCKS;      // egy utcaszakaszon két sorban 4-4 porta; legfeljebb ennyi szakasz
// a ház és a kert változatai, zsebpénzben; az első mindig ingyen jár
export const STILUS = { fal: [0, 400, 400, 600, 600, 900], teto: [0, 700, 700, 1200, 2000], kerites: [0, 500, 900, 1600], virag: [0, 300, 450, 600, 900] };
export const DISZ = { pad: 350, torpe: 500, madarhaz: 600, lampas: 900, szelforgo: 1200, kut: 2200, hinta: 3500, szokokut: 6000 };
// kiskert: ennyi nap alatt érik (öntözve), a palánta ára, a termésért járó zsebpénz
export const VETEMENY = { hagyma: { nap: 6, ar: 10, ad: 45 }, napraforgo: { nap: 8, ar: 15, ad: 70 }, paradicsom: { nap: 9, ar: 20, ad: 90 }, eper: { nap: 12, ar: 30, ad: 140 }, tok: { nap: 15, ar: 40, ad: 190 } }, AGYAS = 4;
// zsebpénz a közös munkáért, a credit() fajtái és mennyiségei szerint; a simogatás korlátlan, ezért nem fizet
export const ZSEB = { arat: 1.5, vet: 1, hajt: 2, elad: 1 / 200, rendel: 60, locsol: 8, etet: 15, tojas: 10, favag: 15, kofejt: 20, ultet: 10, metsz: 30, horgasz: 15, halaszat: 60, epit: 40, szint: 80, javit: 40, szerviz: 30, fejleszt: 80, segit: 50 }, KEZDO = 500, SEGITO = 10;

// a telek saját koordinátái: u balról jobbra, v a kaputól befelé; HAZ: a ház közepe és mérete, AGYAK: a kiskert ágyásai, KERITES: a kerítés távolsága a középtől
export const HAZ = { u: -0.95, v: 4.55, w: 2.3, d: 1.4 }, AGYAK = [[1.6, 3.25], [2.45, 3.25], [1.6, 4.7], [2.45, 4.7]], KAPU = 0.55, KERITES = UTCA.w / 2 - 0.2, HAZIG = HAZ.v - 0.9;
export const osveny = v => HAZ.u * smooth(0.25, 1, v / HAZIG);      // a kaputól az ajtóig vezető gyalogút közepe
// egy dísz helye [u, v, r]: egész számok, a hosszak RACS-od részei, r: negyedfordulatok; MERET: szélesség és mélység; HELYEK: az ajándék ezeken a helyeken áll meg először, a régi farmok díszei is itt voltak
export const RACS = 20, MERET = { pad: [0.72, 0.36], torpe: [0.2, 0.2], madarhaz: [0.3, 0.3], lampas: [0.28, 0.28], szelforgo: [0.56, 0.2], kut: [0.74, 0.72], hinta: [0.92, 0.56], szokokut: [1.16, 1.16] }, HELYEK = [[-44, 19], [44, 19], [-44, 47], [27, 40]];

const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), int = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
export const ujPorta = h => ({ h, fal: 0, teto: 0, kerites: 0, virag: 0, van: [], disz: {}, kert: Array(AGYAS).fill(null), penz: KEZDO });
// hány szakasz látszik: ahol lakik valaki, és mindig marad szabad hely, amíg az utca nőhet
export function szakaszok(utca) { const l = Object.values(utca).filter(p => p.h >= 0); let n = Math.max(1, ...l.map(p => Math.floor(p.h / BLOCK) + 1)); while (n < BLOCKS && l.length >= n * BLOCK) n++; return n; }
export const erett = a => !!a && a.g >= 1;
const SZEL = 0.15, meret = (k, r) => r % 2 ? [MERET[k][1], MERET[k][0]] : MERET[k];      // SZEL: ennyi hely marad a kerítésnél
const terulet = (k, [u, v, r]) => { const [w, d] = meret(k, r); return [u / RACS - w / 2, u / RACS + w / 2, v / RACS - d / 2, v / RACS + d / 2]; }, fedi = (a, b) => a[0] < b[1] && b[0] < a[1] && a[2] < b[3] && b[2] < a[3];
const FOGLALT = [[HAZ.u - HAZ.w / 2 - 0.15, HAZ.u + HAZ.w / 2 + 0.15, HAZIG, HAZ.v + HAZ.d / 2 + 0.15], [-KAPU - 0.08, KAPU + 0.08, 0, 1], ...AGYAK.map(([u, v]) => [u - 0.35, u + 0.35, v - 0.64, v + 0.64])];      // ház, a kapu előtere, ágyások
// meddig mehet a dísz közepe a kerítésen belül: [legnagyobb |u|, legkisebb v, legnagyobb v]
export const hatar = (k, r) => { const [w, d] = meret(k, r), v = (0.2 + SZEL + d / 2) * RACS; return [Math.floor((KERITES - SZEL - w / 2) * RACS + 1e-6), Math.ceil(v - 1e-6), Math.floor(UTCA.sor * RACS - v + 1e-6)]; };
// elfér-e ott a dísz: a kerítésen belül, a házon, az ágyásokon, a kapun és a gyalogúton kívül, más díszt nem takarva
export function elfer(disz, k, hely) {
  if (!hely.slice(0, 3).every(Number.isInteger) || !int(hely[2], 4)) return false; const [u, v, r] = hely, [m, v0, v1] = hatar(k, r), q = terulet(k, hely), [a, b, c, d] = q; if (Math.abs(u) > m || v < v0 || v > v1) return false;
  return !(c < HAZIG && osveny(d) - 0.4 < b && a < osveny(c) + 0.4) && !FOGLALT.some(f => fedi(q, f)) && !Object.keys(disz).some(m => m !== k && fedi(q, terulet(m, disz[m])));
}
export function szabadHely(disz, k) { for (const [u, v] of HELYEK) if (elfer(disz, k, [u, v, 0])) return [u, v, 0]; for (let v = 8; v < 114; v += 3) for (let u = -57; u < 58; u += 3) if (elfer(disz, k, [u, v, 0])) return [u, v, 0]; return null; }
// korábban négy rögzített hely volt, helyenként egy dísszel: mindegyik ott marad, ahol állt
export function regiDiszek(utca) { for (const p of Object.values(utca)) if (Array.isArray(p?.disz)) p.disz = Object.fromEntries(HELYEK.flatMap((h, i) => own(DISZ, p.disz[i]) ? [[p.disz[i], [...h, 0]]] : [])); }

export const utcaresz = {
  porta(who) { const p = this.team.utca[who]; return p && p.h >= 0 ? p : null; },      // csak akinek most is van helye
  portas(h) { for (const id in this.team.utca) if (this.team.utca[id].h === h) return +id; return 0; },
  portaert(p, ar) { if (p.penz < ar) return false; p.penz = Math.round((p.penz - ar) * 100) / 100; return true; },
  portapenz(who, n) { const p = this.team.utca[who]; if (p) p.penz = Math.min(1e7, Math.round((p.penz + n) * 100) / 100); },
  foglal(who, h) {
    const U = this.team.utca; if (!int(h, szakaszok(U) * BLOCK) || this.portas(h) || this.porta(who)) return false;
    if (U[who]) U[who].h = h; else U[who] = ujPorta(h); this.emit('porta', who); return true;
  },
  felszabadit(id) { const p = this.porta(id); if (!p) return false; p.h = -1; this.emit('porta', id); return true; },
  // amit egyszer megvett, azt később ingyen visszateheti
  stilus(who, mi, n) {
    const p = this.porta(who); if (!p || !own(STILUS, mi) || !int(n, STILUS[mi].length) || p[mi] === n) return false; const k = mi + n;
    if (n && !p.van.includes(k)) { if (!this.portaert(p, STILUS[mi][n])) return false; p.van.push(k); } p[mi] = n; return true;
  },
  // minden díszből egy lehet: máshová téve átkerül; u: null, ha leszedi
  diszit(who, k, u, v, r) {
    const p = this.porta(who), hely = [u, v, r]; if (!p || !own(DISZ, k)) return false; if (u === null) return !!p.disz[k] && delete p.disz[k];
    if (!elfer(p.disz, k, hely) || String(p.disz[k]) === String(hely)) return false; if (!p.van.includes(k)) { if (!this.portaert(p, DISZ[k])) return false; p.van.push(k); } p.disz[k] = hely; return true;
  },
  // ajándék: egy dísz, ami a másiknak még nincs meg; az ajándékozó zsebpénzéből
  ajandek(who, id, k) {
    const p = this.porta(who), q = this.porta(id); if (!p || !q || p === q || !own(DISZ, k) || q.van.includes(k) || !this.portaert(p, DISZ[k])) return false;
    q.van.push(k); const hely = szabadHely(q.disz, k); if (hely) q.disz[k] = hely; return true;
  },
  ultetes(who, n, k) { const p = this.porta(who); if (!p || !int(n, AGYAS) || p.kert[n] || !own(VETEMENY, k) || !this.portaert(p, VETEMENY[k].ar)) return false; p.kert[n] = { k, g: 0, w: 0 }; return true; },
  szedes(who, n) { const p = this.porta(who); if (!p || !int(n, AGYAS) || !erett(p.kert[n])) return false; const ad = VETEMENY[p.kert[n].k].ad; p.kert[n] = null; this.portapenz(who, ad); return ad; },
  // bárki megöntözheti; aki a másét öntözi, kap érte egy kis zsebpénzt
  kertontoz(who, id) {
    const p = this.porta(id); if (!p) return false; const l = p.kert.filter(a => a && !a.w && !erett(a)); for (const a of l) a.w = 1;
    if (l.length && +id !== who) this.portapenz(who, l.length * SEGITO); return l.length;
  },
  // egy nap a kertekben: öntözve kétszer olyan gyorsan nő, az eső is öntöz, télen pihen
  kertnap() {
    const eso = WEATHER[this.weather].rain > 0; for (const id in this.team.utca) for (const a of this.team.utca[id].kert) if (a) { if (this.season !== 3) a.g = Math.min(1, Math.round((a.g + (a.w || eso ? 1 : 0.5) / VETEMENY[a.k].nap) * 1e4) / 1e4); a.w = 0; }
  },
};

// idegen forrásból jövő utca: csak ismert értékek, egy helyen egy porta
export function tisztaUtca(v) {
  const r = {}, helyek = new Set(); if (!v || typeof v !== 'object' || Array.isArray(v)) return r;
  for (const id of Object.keys(v)) {
    const q = v[id]; if (!/^\d{1,7}$/.test(id) || !q || typeof q !== 'object') continue; const p = ujPorta(-1), lista = (l, n, fn) => Array.from({ length: n }, (_, i) => fn(Array.isArray(l) ? l[i] : null));
    if (int(q.h, PORTAK) && !helyek.has(q.h)) { p.h = q.h; helyek.add(q.h); } for (const k in STILUS) if (int(q[k], STILUS[k].length)) p[k] = q[k];
    if (Array.isArray(q.van)) p.van = [...new Set(q.van)].filter(k => own(DISZ, k) || Object.keys(STILUS).some(m => STILUS[m].some((_, n) => n && k === m + n)));
    for (const k in DISZ) { const hely = q.disz?.[k]; if (Array.isArray(hely) && elfer(p.disz, k, hely)) p.disz[k] = hely.slice(0, 3); } p.kert = lista(q.kert, AGYAS, a => a && own(VETEMENY, a.k) ? { k: a.k, g: Number.isFinite(a.g) ? Math.min(1, Math.max(0, a.g)) : 0, w: a.w ? 1 : 0 } : null);
    p.penz = Number.isFinite(q.penz) ? Math.min(1e7, Math.max(0, q.penz)) : 0; r[id] = p;
  }
  return r;
}
