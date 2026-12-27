// A Bank ablak: bevételek és kiadások tételenként, a napi költségek a kapcsolóikkal, hitel és biztosítás.
import { BUILDINGS, CROPS, LOAN, DAY_SEC, SEASON_DAYS } from './data.js';
import { L, ft } from './i18n.js';
import { ico } from './ui.js';

const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), sum = o => Object.values(o).reduce((a, b) => a + b, 0), jel = n => (n < 0 ? '−' : n ? '+' : '') + ft(Math.abs(n));
const FULEK = { mozgas: 'lista', napi: 'csengo', hitel: 'bank' };

export class Penz {
  constructor(ui) { this.ui = ui; this.lap = 'mozgas'; this.ido = 'ma'; }
  get s() { return this.ui.sim; }
  panel() { return { t: L.ui.bank, h: this.ui.tabs('pl', 'penzlap', FULEK, L.ui.penz.lapok, this.lap) + this[this.lap]() }; }
  do(a, v) {
    if (a === 'penzlap') { this.lap = v; document.getElementById('ptest').scrollTop = 0; } else if (a === 'penzido') this.ido = v;
    else if (a === 'penzhaz') { const b = this.s.buildings.find(q => q.id === +v); if (b) this.ui.g.select(b); }
    else if (a === 'penzviz') { const f = this.s.fields.find(q => q.id === +v); if (f) this.ui.g.cmd('pumpa', [f.id, !f.pumpOn], () => this.ui.refresh()); }
  }
  // az évszakokról csak tételenkénti egyenleg van, a napokról külön a be és a ki
  oldal() {
    const s = this.s, k = s.konyv; if (this.ido === 'ma') return k.ma; if (this.ido === 'teg') return k.teg || { be: {}, ki: {} };
    const o = { be: {}, ki: {} }; for (const [c, n] of Object.entries((this.ido === 'evszak' ? s.ledger : s.lastLedger) || {})) if (n) o[n > 0 ? 'be' : 'ki'][c] = Math.abs(n); return o;
  }
  mozgas() {
    const P = L.ui.penz, { be, ki } = this.oldal(), a = sum(be), b = sum(ki), mx = Math.max(1, ...Object.values(be), ...Object.values(ki)), v = this.ui.g.speed;
    const sorok = (o, c) => Object.entries(o).sort((x, y) => y[1] - x[1]).map(([k, n]) => `<div class="tetel ${c}"><b>${esc(L.ledger[k] ?? k)}</b><b>${c ? '−' : '+'}${ft(n)}</b><i style="width:${Math.max(2, n / mx * 100)}%"></i>${c && P.mire[k] ? `<small>${P.mire[k]}</small>` : ''}</div>`).join('') || `<p class="halk">${L.ui.noMoves}</p>`;
    return `<div class="fulek idok" role="tablist">${Object.entries(P.idok).map(([k, n]) => `<button role="tab" id="pi-${k}" data-a="penzido" data-v="${k}" aria-selected="${this.ido === k}">${n}</button>`).join('')}</div>
      <div class="egyenleg"><div><small>${P.be}</small><b>${jel(a)}</b></div><div class="ki"><small>${P.ki}</small><b>${jel(-b)}</b></div><div><small>${P.marad}</small><b class="${a < b ? 'baj-t' : 'jo-t'}">${jel(a - b)}</b></div></div>
      <p class="halk">${v ? P.mikor(Math.round(DAY_SEC / v)) : P.all}</p><h3>${P.ki}</h3><div class="tetelek">${sorok(ki, 'ki')}</div><h3>${P.be}</h3><div class="tetelek">${sorok(be, '')}</div>${this.napok()}`;
  }
  napok() {
    const l = this.s.konyv.napok, P = L.ui.penz; if (l.length < 2) return ''; const mx = Math.max(1, ...l.map(q => Math.abs(q[1] - q[2])));
    return `<h3>${P.napok}</h3><div class="napok" role="img" aria-label="${l.map(([d, b, k]) => `${d % SEASON_DAYS + 1}: ${jel(b - k)}`).join(', ')}">${l.map(([d, b, k]) => { const n = b - k, h = Math.abs(n) / mx * 100; return `<div title="${jel(n)}"><span><i style="height:${n > 0 ? h : 0}%"></i></span><span class="ki"><i style="height:${n < 0 ? h : 0}%"></i></span><small>${d % SEASON_DAYS + 1}</small></div>`; }).join('')}</div>`;
  }
  napi() {
    const s = this.s, U = L.ui, P = U.penz, c = s.costs(), sor = (k, n, t = '', gomb = '') => `<div class="tetel ki"><b>${P.sor[k]}</b><b>${ft(n)}</b>${t ? `<small>${t}</small>` : ''}${gomb}</div>`, ugras = (k, v, t) => `<button class="gomb m" id="pu-${k}" data-a="lap" data-v="${v}">${t}</button>`;
    const hazak = k => { const by = {}; for (const b of c[k].l) (by[b.type] ||= []).push(b); return Object.values(by).map(l => [l, sum(l.map(q => q.n))]).sort((a, b) => b[1] - a[1]).map(([l, n]) => `<button class="hazsor" id="ph-${l[0].id}" data-a="penzhaz" data-v="${l[0].id}"><span>${BUILDINGS[l[0].type].name}${l.length > 1 ? ` (${l.length})` : ''}</span><b>${ft(n)}</b></button>`).join(''); };
    const l = [
      ['ber', () => sor('ber', c.ber.n, s.hands.some(h => h.job === 'intezo') ? P.intezo : '', ugras('ber', 'munkasok', U.hands))],
      ['eteto', () => sor('eteto', c.eteto.n, c.eteto.n ? P.vett(c.eteto.q) : P.eleg(c.eteto.q, c.eteto.nap)), () => c.eteto.q],
      ...['allat', 'uzem', 'epulet'].map(k => [k, () => sor(k, c[k].n, k === 'uzem' ? P.uzem : '', hazak(k))]),
      ['gep', () => sor('gep', c.gep.n, P.gep, ugras('gep', 'gep', U.machines))], ['tanya', () => sor('tanya', c.tanya.n, P.tanya)], ['kamat', () => sor('kamat', c.kamat.n, '', this.torleszt())],
    ].filter(([k, , van]) => van ? van() : c[k].n).sort((a, b) => c[b[0]].n - c[a[0]].n);
    return `<div class="egyenleg egy"><div class="ki"><small>${P.naponta}</small><b>${ft(s.dailyCost())}</b></div></div><p class="halk">${P.ezenfelul}</p><div class="tetelek">${l.map(q => q[1]()).join('')}</div>
      <h3>${P.sor.viz}: ${P.akar(ft(c.viz.n))}</h3><p class="halk">${c.viz.l.length ? P.viz : P.nincsViz}</p>${c.viz.l.map(f => `<button class="kapcs" id="pv-${f.id}" role="switch" aria-checked="${!!f.on}" data-a="penzviz" data-v="${f.id}"><span>${P.tabla(f.crop ? CROPS[f.crop].name : P.ures, f.w, f.d)}<small>${ft(f.n)}</small></span></button>`).join('')}
      <h3>${P.sor.bizt}</h3>${this.biztos()}`;
  }
  biztos() { const s = this.s, U = L.ui; return `<button class="kapcs" id="biztos" role="switch" aria-checked="${s.insured}" data-a="biztos"><span>${U.insurance(ft(s.premium()))}</span></button><p class="halk">${U.insuranceHint}</p>`; }
  torleszt() { const s = this.s; return `<button class="gomb m" id="torleszt" data-a="torleszt" ${!s.loan || s.money <= 0 ? 'disabled' : ''}>${L.ui.repay(ft(Math.min(LOAN.step, s.loan, Math.max(0, s.money))))}</button>`; }
  hitel() {
    const s = this.s, U = L.ui;
    return `<div class="adat" style="border:0;padding:0"><span>${U.loan}</span><b>${ft(s.loan)} / ${ft(LOAN.max)}</b></div><div class="adat"><span>${U.interest}</span><b>${ft(s.loan * LOAN.daily)}</b></div><div class="ket"><button class="gomb m" id="felvesz" data-a="felvesz" ${s.loan >= LOAN.max ? 'disabled' : ''}>${U.borrow(ft(LOAN.step))}</button>${this.torleszt()}</div>${this.biztos()}<div class="adat"><span>${U.difficulty}</span><b>${U.diff[s.diff][0]}</b></div>`;
  }
}
