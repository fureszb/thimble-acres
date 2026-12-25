// Többjátékos mód a képernyőn: a címlap két módja, közös farm létrehozása és csatlakozás, a társak panelje.
import { L, ft } from './i18n.js';
import { Net } from './net.js';
import { RULES } from './rules.js';
import { HOST } from './commands.js';
import { CROPS, GOODS, BUILDINGS, FIXED, MACHINES, PIECES } from './data.js';
import { cleanName } from './share.js';
import { update } from './pwa.js';

const $ = id => document.getElementById(id), KEY = 'tenyernyi-tanya-kozos', esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const load = () => { let o; try { o = JSON.parse(localStorage.getItem(KEY)); } catch {} return { nick: '', ...o, farms: o?.farms && typeof o.farms === 'object' ? o.farms : {} }; }, keep = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {} };
export const tidy = v => String(v).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6), invited = () => location.hash.startsWith('#f=') ? tidy(location.hash.slice(3)) : '';

const HOUSES = { ...BUILDINGS, ...FIXED };
export class Lobby {
  constructor(g) {
    this.g = g; this.mode = null; $('egy').onclick = () => { this.mode = 'egy'; g.title(); $(g.hasSave ? 'folytat' : 'ujjatek').focus(); }; $('vissza').onclick = () => { this.mode = null; g.nap = null; g.title(); $('egy').focus(); };
    $('tobb').onclick = () => this.open(); $('tarsak').onclick = () => g.ui.open(g.ui.panel?.k === 'tarsak' ? null : 'tarsak');
    document.addEventListener('visibilitychange', () => { const n = g.net; if (!n) return; n.away(document.hidden); if (!document.hidden && !n.live && !n.over) { n.tries = 0; n.connect(); } });
  }
  title() { const one = !!(this.g.visit || this.g.nap || this.mode === 'egy'); $('modok').hidden = one; $('egysor').hidden = !one; $('vissza').hidden = !one || this.g.visit; }

  open(code = '', error = '') {      // jelszót csak akkor kér, ha a név védett
    const ask = ['jelszo', 'rossz'].includes(error);
    const d = $('ablak'), K = L.ui.kozos, o = load(), mine = Object.entries(o.farms).filter(([c]) => tidy(c) === c).sort((a, b) => (b[1].last || 0) - (a[1].last || 0)).slice(0, 8); let done = false;
    d.innerHTML = `<div class="fej"><h2>${L.ui.multi}</h2></div><div class="test gorgo"><p>${K.intro}</p><p class="baj-t" id="khiba" role="alert" ${error ? '' : 'hidden'}>${K.errors[error] || ''}</p><label for="becenev">${K.nick}<input id="becenev" maxlength="16" autocomplete="nickname" value="${esc(o.nick)}" placeholder="${K.nickHint}"></label>
      ${ask ? `<label for="jelszo">${K.password}<input id="jelszo" type="password" maxlength="64" autocomplete="current-password"></label>` : ''}${mine.length ? `<h3>${K.mine}</h3>${mine.map(([c, f]) => `<button class="szomszed kfarm" data-kod="${c}"><b>${esc(f.name || L.ui.title)}</b><small>${c}${f.host ? `, ${K.youHost}` : ''}</small></button>`).join('')}` : ''}
      <h3>${K.join}</h3><div class="ket"><input id="farmkod" aria-label="${K.code}" placeholder="${K.code}" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(code)}"><button class="gomb ${mine.length && !code ? 'm' : ''}" id="belep">${K.enter}</button></div>
      <div class="ket ragad"><button class="gomb m" id="nem">${L.ui.cancel}</button><button class="gomb ${code ? 'm' : ''}" id="ujfarm">${K.create}</button></div></div>`;
    const say = k => { $('khiba').hidden = false; $('khiba').textContent = K.errors[k]; }, nick = () => { const n = cleanName($('becenev').value).slice(0, 16); if (!n) { say('nev'); $('becenev').focus(); return null; } keep({ ...load(), nick: n }); return n; };
    const go = c => { const nev = nick(); if (!nev) return; if (c.length !== 6) { say('kod'); $('farmkod').focus(); return; } done = true; d.close(); this.connect({ nev, kod: c, jegy: load().farms[c]?.ticket, ...(ask && $('jelszo').value ? { jelszo: $('jelszo').value } : {}) }); };
    $('belep').onclick = () => go(tidy($('farmkod').value)); $('farmkod').onkeydown = e => { if (e.key === 'Enter') $('belep').click(); }; if (ask) $('jelszo').onkeydown = $('farmkod').onkeydown; for (const b of d.querySelectorAll('.kfarm')) b.onclick = () => go(b.dataset.kod);
    $('nem').onclick = () => d.close(); $('ujfarm').onclick = () => { const nev = nick(); if (!nev) return; d.close(); this.g.ui.newGame((uj, jelszo) => this.connect({ nev, uj, jelszo }), { secret: true }); };
    d.onclose = null; d.showModal(); d.querySelector('.gorgo').scrollTop = 0; (ask ? $('jelszo') : o.nick ? code ? $('belep') : $('farmkod') : $('becenev')).focus({ preventScroll: true });
  }
  connect(hello) {
    const g = this.g, d = $('ablak'), K = L.ui.kozos; d.innerHTML = `<div class="fej"><h2>${L.ui.multi}</h2></div><div class="test"><p>${K.connecting}</p><button class="gomb m" id="nem">${L.ui.cancel}</button></div>`;
    const net = new Net(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/kozos`, {
      enter: (sim, fleet, first) => { if (first) { d.onclose = null; d.close(); } g.enter(net, sim, fleet, first); },
      people: () => this.bar(), speed: (v, who) => { g.speedIs(v); if (who && who !== net.me) g.ui.toast({ text: K.speedBy(net.nameOf(who), L.ui.speeds[{ 0: 'all', 1: 'x1', 2: 'x2', 4: 'x4' }[v]]), kind: 'hir' }); },
      did: (who, name, a, q) => { if (q && who !== net.me) g.ui.toast({ text: `${net.nameOf(who)}: ${this.said(q)}`, kind: 'hir' }); if (name === 'nev') this.remember(); },
      state: live => { if (live) { this.remember(); history.replaceState(null, '', `#f=${net.code}`); if (net.dropped) g.ui.toast({ text: K.back, kind: 'jo' }); net.dropped = false; if (document.hidden) net.away(true); } else { net.dropped = true; g.ui.toast({ text: K.lost, kind: 'baj' }); } this.bar(); },
      secret: ok => g.ui.toast({ text: ok ? K.passwordSet : K.passwordBad, kind: ok ? 'jo' : 'baj' }),
      error: k => {
        d.onclose = null; if (d.open) d.close(); const c = net.code || hello.kod || '';
        if (net.sim && !['jelszo', 'rossz'].includes(k)) { if (k === 'regi') { location.hash = `f=${c}`; location.reload(); return; } return g.ui.ask(L.ui.multi, K.errors[k] || K.errors.szerver, L.ui.done, () => g.goHome(), '', null, true); }
        if (k === 'regi') { history.replaceState(null, '', c ? `#f=${c}` : location.pathname); update(); } this.open(c, K.errors[k] ? k : 'szerver');
      },
    });
    d.onclose = () => { if (!d.open) net.close(); };      // az előző ablak bezárása késve is megérkezhet
    $('nem').onclick = () => d.close(); d.showModal(); net.join({ r: RULES, ...hello });
  }
  secret() {
    const d = $('ablak'), K = L.ui.kozos; d.innerHTML = `<div class="fej"><h2>${K.password}</h2></div><form class="test" id="jform"><p>${K.passwordWhy}</p><input type="text" autocomplete="username" value="${esc(load().nick)}" hidden><label for="ujjelszo">${K.passwordNew}<input id="ujjelszo" type="password" minlength="6" maxlength="64" required autocomplete="new-password"></label><div class="ket"><button type="button" class="gomb m" id="nem">${L.ui.cancel}</button><button class="gomb">${K.save}</button></div></form>`;
    $('nem').onclick = () => d.close(); $('jform').onsubmit = e => { e.preventDefault(); this.g.net.send({ t: 'jelszo', v: $('ujjelszo').value }); d.close(); }; d.onclose = null; d.showModal(); $('ujjelszo').focus();
  }
  remember() { const n = this.g.net, o = load(); if (!n?.code) return; o.farms[n.code] = { ticket: n.ticket, name: n.sim.name, host: n.host, last: Date.now() }; for (const [c] of Object.entries(o.farms).sort((a, b) => (b[1].last || 0) - (a[1].last || 0)).slice(20)) delete o.farms[c]; keep(o); }
  link() { return `${location.origin}${location.pathname}#f=${this.g.net.code}`; }
  bar() { const n = this.g.net, b = $('tarsak'); b.hidden = !n; if (!n) return; const K = L.ui.kozos, on = n.people.filter(p => p.on).length; b.classList.toggle('szakadt', !n.live); b.textContent = n.live ? K.online(on) : K.waiting; if (this.g.ui.panel?.k === 'tarsak') this.g.ui.refresh(); }
  // mit csinált valaki: a napló egy sora
  said([k, x, v]) { const K = L.ui.kozos, T = { vet: CROPS, arat: CROPS, elad: GOODS, epit: BUILDINGS, gepvesz: MACHINES, fejleszt: MACHINES, vezet: MACHINES, darabvesz: PIECES, vesz: GOODS, szint: HOUSES, siet: HOUSES, allatvesz: HOUSES, allatelad: HOUSES }[k], f = K.did[k]; const name = k === 'segit' ? L.folk[x]?.name : T && Object.hasOwn(T, x) ? T[x].name : ''; return typeof f === 'function' ? f(name || '', k === 'elad' ? ft(v) : v) : f || ''; }
  allowed(name) { const n = this.g.net, K = L.ui.kozos; if (!n.live) this.g.ui.toast({ text: K.waiting, kind: 'baj' }); else if (HOST.has(name) && !n.host) this.g.ui.toast({ text: K.hostOnly, kind: 'baj' }); else return true; return false; }
  panel() {
    const n = this.g.net, K = L.ui.kozos; if (!n) return null;
    return { t: K.title, h: `<div class="farmkod"><small>${K.code}</small><b>${n.code}</b></div><button class="gomb" id="khiv" data-a="khiv">${K.invite}</button><p class="halk">${K.inviteText}</p><h3>${K.people}</h3><div class="tagok">${n.people.map(p => `<div class="${p.on ? 'itt' : ''}"><b>${esc(p.name)}</b><small>${[p.id === n.me && K.you, p.host && K.host, !p.on && K.offline].filter(Boolean).join(', ')}</small></div>`).join('')}</div>
      <h3>${K.log}</h3>${n.log.length ? `<div class="naplo">${[...n.log].reverse().slice(0, 20).map(([who, , ...q]) => `<p><b>${esc(who)}</b> ${esc(this.said(q))}</p>`).join('')}</div>` : `<p class="halk">${K.logEmpty}</p>`}<h3>${K.elsewhere}</h3><p class="halk">${n.safe ? K.safeText : K.unsafeText}</p><button class="gomb m" id="jelszogomb" data-a="jelszo">${n.safe ? K.passwordChange : K.passwordNew}</button><p class="halk">${K.rules}</p><button class="gomb m" id="kilep" data-a="kilep">${K.leave}</button>` };
  }
}
