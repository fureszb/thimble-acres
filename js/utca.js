// A falusi utca portái: ki hol lakik, mije van, a zsebpénz és a kis kert. A szimuláció része, ezért csak az állapottól és a paramétereitől függhet.
// Az állapot a team.utca: tag azonosítója → porta. Aki elköltözött (h: -1), annak a háza és minden dísze megmarad, amíg új helyet választ.
import { WEATHER } from './data.js';

export const BLOCK = 8, BLOCKS = 5, PORTAK = BLOCK * BLOCKS;      // egy utcaszakaszon két sorban 4-4 porta; legfeljebb ennyi szakasz
// a ház és a kert változatai, zsebpénzben; az első mindig ingyen jár
export const STILUS = { fal: [0, 400, 400, 600, 600, 900], teto: [0, 700, 700, 1200, 2000], kerites: [0, 500, 900, 1600], virag: [0, 300, 450, 600, 900] };
export const DISZ = { pad: 350, torpe: 500, madarhaz: 600, lampas: 900, szelforgo: 1200, kut: 2200, hinta: 3500, szokokut: 6000 }, HELYEK = 4;
// kiskert: ennyi nap alatt érik (öntözve), a palánta ára, a termésért járó zsebpénz
export const VETEMENY = { hagyma: { nap: 6, ar: 10, ad: 45 }, napraforgo: { nap: 8, ar: 15, ad: 70 }, paradicsom: { nap: 9, ar: 20, ad: 90 }, eper: { nap: 12, ar: 30, ad: 140 }, tok: { nap: 15, ar: 40, ad: 190 } }, AGYAS = 4;
// zsebpénz a közös munkáért, a credit() fajtái és mennyiségei szerint; a simogatás korlátlan, ezért nem fizet
export const ZSEB = { arat: 1.5, vet: 1, hajt: 2, elad: 1 / 200, rendel: 60, locsol: 8, etet: 15, tojas: 10, favag: 15, kofejt: 20, ultet: 10, metsz: 30, horgasz: 15, halaszat: 60, epit: 40, szint: 80, javit: 40, szerviz: 30, fejleszt: 80, segit: 50 }, KEZDO = 500, SEGITO = 10;

const own = (o, k) => typeof k === 'string' && Object.hasOwn(o, k), int = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
export const ujPorta = h => ({ h, fal: 0, teto: 0, kerites: 0, virag: 0, van: [], disz: Array(HELYEK).fill(null), kert: Array(AGYAS).fill(null), penz: KEZDO });
// hány szakasz látszik: ahol lakik valaki, és mindig marad szabad hely, amíg az utca nőhet
export function szakaszok(utca) { const l = Object.values(utca).filter(p => p.h >= 0); let n = Math.max(1, ...l.map(p => Math.floor(p.h / BLOCK) + 1)); while (n < BLOCKS && l.length >= n * BLOCK) n++; return n; }
export const erett = a => !!a && a.g >= 1;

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
  // minden díszből egy lehet: másik helyre téve átkerül
  diszit(who, hely, k) {
    const p = this.porta(who); if (!p || !int(hely, HELYEK) || (k !== null && !own(DISZ, k)) || p.disz[hely] === k) return false;
    if (k && !p.van.includes(k)) { if (!this.portaert(p, DISZ[k])) return false; p.van.push(k); }
    if (k) { const volt = p.disz.indexOf(k); if (volt >= 0) p.disz[volt] = null; } p.disz[hely] = k; return true;
  },
  // ajándék: egy dísz, ami a másiknak még nincs meg; az ajándékozó zsebpénzéből
  ajandek(who, id, k) {
    const p = this.porta(who), q = this.porta(id); if (!p || !q || p === q || !own(DISZ, k) || q.van.includes(k) || !this.portaert(p, DISZ[k])) return false;
    q.van.push(k); const hely = q.disz.indexOf(null); if (hely >= 0) q.disz[hely] = k; return true;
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
    p.disz = lista(q.disz, HELYEK, k => own(DISZ, k) ? k : null).map((k, i, l) => l.indexOf(k) === i ? k : null); p.kert = lista(q.kert, AGYAS, a => a && own(VETEMENY, a.k) ? { k: a.k, g: Number.isFinite(a.g) ? Math.min(1, Math.max(0, a.g)) : 0, w: a.w ? 1 : 0 } : null);
    p.penz = Number.isFinite(q.penz) ? Math.min(1e7, Math.max(0, q.penz)) : 0; r[id] = p;
  }
  return r;
}
