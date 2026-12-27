// Többjátékos mód a képernyőn: a címlap két módja, közös farm létrehozása és csatlakozás, a társak panelje.
import { L, ft } from './i18n.js';
import { Net } from './net.js';
import { RULES } from './rules.js';
import { HOST } from './commands.js';
import { CROPS, GOODS, BUILDINGS, FIXED, MACHINES, WEEKLY, SEASON_DAYS } from './data.js';
import { cleanName, isDay } from './share.js';
import { blocked, allow, subscribe, current } from './notify.js';
import { ico } from './ui.js';
import { update } from './pwa.js';
import { look } from './peers.js';
import { cleanLook, basic } from './looks.js';
import { wardrobe } from './wardrobe.js';

const $ = id => document.getElementById(id), KEY = 'tenyernyi-tanya-kozos', esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const load = () => { let o; try { o = JSON.parse(localStorage.getItem(KEY)); } catch {} return { nick: '', ...o, farms: o?.farms && typeof o.farms === 'object' ? o.farms : {} }; }, keep = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch {} };
export const tidyKod = v => String(v).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8), tidy = v => String(v).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6), kept = c => load().farms[c]?.ticket, invited = () => location.hash.startsWith('#f=') ? tidy(location.hash.slice(3)) : '';

const HOUSES = { ...BUILDINGS, ...FIXED };
const names = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { name: Array.isArray(v) ? v[0] : v }])), JOBS = () => names(L.ui.jobs);
export class Lobby {
  constructor(g) {
    this.g = g; this.mode = null; $('egy').onclick = () => { this.mode = 'egy'; g.title(); $(g.hasSave ? 'folytat' : 'ujjatek').focus(); }; $('vissza').onclick = () => { this.mode = null; g.nap = null; g.title(); $('egy').focus(); };
    $('tobb').onclick = () => this.open();
    document.addEventListener('visibilitychange', () => { const n = g.net; if (!n) return; n.away(document.hidden); if (!document.hidden && !n.live && !n.over) { n.tries = 0; n.connect(); } });
  }
  title() { const one = !!(this.g.visit || this.g.nap || this.mode === 'egy'); $('modok').hidden = one; $('egysor').hidden = !one; $('vissza').hidden = !one || this.g.visit; }

  open(code = '', error = '') {      // jelszót csak akkor kér, ha a név védett
    const ask = ['jelszo', 'rossz'].includes(error);
    const d = $('ablak'), K = L.ui.kozos, o = load(), mine = Object.entries(o.farms).filter(([c]) => tidy(c) === c).sort((a, b) => (b[1].last || 0) - (a[1].last || 0)).slice(0, 8); let done = false;
    d.innerHTML = `<div class="fej"><h2>${L.ui.multi}</h2></div><div class="test gorgo"><p>${K.intro}</p><p class="baj-t" id="khiba" role="alert" ${error ? '' : 'hidden'}>${K.errors[error] || ''}</p><label for="becenev">${K.nick}<input id="becenev" maxlength="16" autocomplete="nickname" value="${esc(o.nick)}" placeholder="${K.nickHint}"></label>
      <button class="gomb m" id="figura">${ico('seta')}${K.fig}</button>
      ${ask ? `<label for="jelszo">${K.password}<input id="jelszo" type="password" maxlength="64" autocomplete="current-password"></label>` : ''}${mine.length ? `<h3>${K.mine}</h3>${mine.map(([c, f]) => `<button class="szomszed kfarm" data-kod="${c}"><b>${esc(f.name || L.ui.title)}</b><small>${c}${f.host ? `, ${K.youHost}` : ''}</small></button>`).join('')}` : ''}
      <h3>${K.join}</h3><div class="ket"><input id="farmkod" aria-label="${K.code}" placeholder="${K.code}" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(code)}"><button class="gomb ${mine.length && !code ? 'm' : ''}" id="belep">${K.enter}</button></div>
      <button class="gomb m" id="kodom">${L.ui.porta.kodBe}</button>
      <div class="ket ragad"><button class="gomb m" id="nem">${L.ui.cancel}</button><button class="gomb ${code ? 'm' : ''}" id="ujfarm">${K.create}</button></div></div>`;
    const say = k => { $('khiba').hidden = false; $('khiba').textContent = K.errors[k]; }, nick = () => { const n = cleanName($('becenev').value).slice(0, 16); if (!n) { say('nev'); $('becenev').focus(); return null; } keep({ ...load(), nick: n }); return n; };
    const go = c => { const nev = nick(); if (!nev) return; if (c.length !== 6) { say('kod'); $('farmkod').focus(); return; } done = true; d.close(); const f = load().farms[c]; this.connect({ nev: f?.nev && nev === o.nick ? f.nev : nev, kod: c, jegy: load().farms[c]?.ticket, ...(ask && $('jelszo').value ? { jelszo: $('jelszo').value } : {}) }); };
    $('figura').onclick = () => { keep({ ...load(), nick: cleanName($('becenev').value).slice(0, 16) }); const c = tidy($('farmkod').value); wardrobe(cleanLook(load().fig) || basic(1), v => keep({ ...load(), fig: v }), () => this.open(c, error)); };
    $('belep').onclick = () => go(tidy($('farmkod').value)); $('farmkod').onkeydown = e => { if (e.key === 'Enter') $('belep').click(); }; if (ask) $('jelszo').onkeydown = $('farmkod').onkeydown; for (const b of d.querySelectorAll('.kfarm')) b.onclick = () => go(b.dataset.kod);
    $('kodom').onclick = () => { d.close(); this.device(); }; $('nem').onclick = () => d.close(); $('ujfarm').onclick = () => { const nev = nick(); if (!nev) return; d.close(); this.g.ui.newGame((uj, jelszo) => this.connect({ nev, uj, jelszo }), { secret: true }); };
    d.onclose = null; d.showModal(); d.querySelector('.gorgo').scrollTop = 0; (ask ? $('jelszo') : o.nick ? code ? $('belep') : $('farmkod') : $('becenev')).focus({ preventScroll: true });
  }
  // folytatás másik eszközről hozott kóddal: jelszó nélkül ugyanaz a játékos; linkből is csak koppintásra lép be
  device(code = '', error = '') {
    const d = $('ablak'), U = L.ui.porta, say = t => { $('khiba').hidden = false; $('khiba').textContent = t; };
    d.innerHTML = `<div class="fej"><h2>${U.masEszkoz}</h2></div><div class="test gorgo"><p class="baj-t" id="khiba" role="alert" hidden></p><label for="eszkozkod">${U.kod}<input id="eszkozkod" maxlength="11" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(tidyKod(code))}"></label><p class="halk">${U.kodBeText}</p><div class="ket ragad"><button class="gomb m" id="nem">${L.ui.cancel}</button><button class="gomb" id="igen">${U.kodBeGomb}</button></div></div>`;
    if (error) say(L.ui.kozos.errors[error]); $('nem').onclick = () => d.close(); $('igen').onclick = () => { const eszkoz = tidyKod($('eszkozkod').value); if (eszkoz.length !== 8) { say(U.kodRossz); return $('eszkozkod').focus(); } d.close(); this.connect({ eszkoz }); };
    $('eszkozkod').onkeydown = e => { if (e.key === 'Enter') $('igen').click(); }; d.onclose = null; d.showModal(); $(code ? 'igen' : 'eszkozkod').focus();
  }
  connect(hello) {
    const g = this.g, d = $('ablak'), K = L.ui.kozos; d.innerHTML = `<div class="fej"><h2>${L.ui.multi}</h2></div><div class="test"><p>${K.connecting}</p><button class="gomb m" id="nem">${L.ui.cancel}</button></div>`;
    const net = new Net(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/kozos`, {
      enter: (sim, fleet, first) => { this.falu = null; if (first) { d.onclose = null; d.close(); } g.enter(net, sim, fleet, first); },
      people: () => { this.dress(); this.bar(); }, speed: (v, who) => { g.speedIs(v); if (who && who !== net.me) g.ui.toast({ text: K.speedBy(net.nameOf(who), L.ui.speeds[{ 0: 'all', 1: 'x1', 2: 'x2', 4: 'x4' }[v]]), kind: 'hir' }); },
      did: (who, name, a, q) => { if (q && who !== net.me) g.ui.toast({ text: who ? `${net.nameOf(who)}: ${this.said(q)}` : this.said(q), kind: who ? 'hir' : 'jo' }); if (name === 'nev') this.remember(); }, other: m => this.got(m),
      state: live => { if (live) { if (hello.eszkoz) { const o = load(); o.nick ||= net.nev; o.farms[net.code] = { ...o.farms[net.code], nev: net.nev }; keep(o); } this.remember(); history.replaceState(null, '', `#f=${net.code}`); if (net.dropped) g.ui.toast({ text: K.back, kind: 'jo' }); net.dropped = false; if (document.hidden) net.away(true); } else { net.dropped = true; g.ui.toast({ text: K.lost, kind: 'baj' }); } this.bar(); },
      secret: ok => g.ui.toast({ text: ok ? K.passwordSet : K.passwordBad, kind: ok ? 'jo' : 'baj' }),
      error: async k => {
        if (k === 'szerver' && !net.sim) { k = await this.probe(net); if (!d.open) return; }
        d.onclose = null; if (d.open) d.close(); const c = net.code || hello.kod || '';
        if (net.sim && !['jelszo', 'rossz'].includes(k)) { if (k === 'regi') { location.hash = `f=${c}`; location.reload(); return; } return g.ui.ask(L.ui.multi, K.errors[k] || K.errors.szerver, L.ui.done, () => g.goHome(), '', null, true); }
        if (k === 'regi') { history.replaceState(null, '', hello.eszkoz ? `#b=${hello.eszkoz}` : c ? `#f=${c}` : location.pathname); update(); } if (hello.eszkoz) this.device('', K.errors[k] ? k : 'szerver'); else this.open(c, K.errors[k] ? k : 'szerver');
      },
    });
    d.onclose = () => { if (!d.open) net.close(); };      // az előző ablak bezárása késve is megérkezhet
    $('nem').onclick = () => d.close(); d.showModal(); net.fresh = !!hello.kod && !hello.jegy; net.join({ r: RULES, ...hello, ...(cleanLook(load().fig) ? { fig: load().fig } : {}) });
  }
  // nem sikerült belépni: az internet, a szerver vagy csak az élő kapcsolat hiányzik? A szerver naplójába is bekerül, személyes adat nélkül.
  async probe(net) { try { const r = await fetch(`kozos?gond=${net.why || 0}`, { cache: 'no-store', signal: AbortSignal.timeout?.(8000) }); return r.ok && (await r.json()).rules ? 'halo' : 'szerver'; } catch { return 'net'; } }
  // a saját figura: a szerver jegyzi meg, és mindenkinek kiküldi
  dress() { const g = this.g, n = g.net, s = g.sim; if (!n?.sim || n.sim !== s || !s.mine || !n.mine || !g.life) return; const { fig } = look(n.me, n.mine.fig); if (fig.join() !== s.mine.fig.join()) { s.mine.fig = fig; g.life.dress(fig); } }
  figure() { const n = this.g.net; wardrobe(look(n.me, n.mine?.fig).fig, v => { if (!this.allowed('figura')) return; keep({ ...load(), fig: v }); n.extra({ t: 'fig', v }); }, null, this.g.sim.team.p[n.me]); }
  secret(why = L.ui.kozos.passwordWhy) {
    const d = $('ablak'), K = L.ui.kozos; d.innerHTML = `<div class="fej"><h2>${K.password}</h2></div><form class="test" id="jform"><p>${why}</p><input type="text" autocomplete="username" value="${esc(this.g.net.nev || load().nick)}" hidden><label for="ujjelszo">${K.passwordNew}<input id="ujjelszo" type="password" minlength="6" maxlength="64" required autocomplete="new-password"></label><div class="ket"><button type="button" class="gomb m" id="nem">${L.ui.cancel}</button><button class="gomb">${K.save}</button></div></form>`;
    $('nem').onclick = () => d.close(); $('jform').onsubmit = e => { e.preventDefault(); this.g.net.send({ t: 'jelszo', v: $('ujjelszo').value }); d.close(); }; d.onclose = null; d.showModal(); $('ujjelszo').focus();
  }
  remember() { const n = this.g.net, o = load(); if (!n?.code) return; o.farms[n.code] = { ...o.farms[n.code], ticket: n.ticket, name: n.sim.name, host: n.host, last: Date.now() }; for (const [c] of Object.entries(o.farms).sort((a, b) => (b[1].last || 0) - (a[1].last || 0)).slice(20)) delete o.farms[c]; keep(o); }
  link() { return `${location.origin}${location.pathname}#f=${this.g.net.code}`; }
  bar() { const u = this.g.ui; if (!u) return; u.online(); if (['menu', 'naplo'].includes(u.panel?.k)) u.refresh(); }
  // visszatérés vendégségből: ha ez az eszköz már tagja a farmnak, kérdés nélkül belép
  resume(code) { const jegy = kept(code), nev = load().farms[code]?.nev || load().nick; if (jegy && nev) this.connect({ nev, kod: code, jegy }); else this.open(code); }
  // mit csinált valaki: a napló egy sora
  said([k, x, v]) { const K = L.ui.kozos, T = { vet: CROPS, arat: CROPS, elad: GOODS, epit: BUILDINGS, gepvesz: MACHINES, fejleszt: MACHINES, vezet: MACHINES, darabvesz: BUILDINGS, vesz: GOODS, szint: HOUSES, siet: HOUSES, allatvesz: HOUSES, allatelad: HOUSES, felfogad: JOBS(), munka: JOBS(), butor: names(L.ui.team.furn), kedvenc: names(L.ui.team.pets), mesterseg: names(L.ui.team.trades), verseny: names(L.ui.team.races) }[k], f = K.did[k]; const name = k === 'segit' ? L.folk[x]?.name : T && Object.hasOwn(T, x) ? T[x].name : ''; return typeof f === 'function' ? f(name || '', k === 'elad' ? ft(v) : k.startsWith('piac') && Object.hasOwn(GOODS, x) ? L.qty(v, x) : v) : f || ''; }
  allowed(name) { const n = this.g.net, K = L.ui.kozos; if (!n.live) this.g.ui.toast({ text: K.waiting, kind: 'baj' }); else if (HOST.has(name) && !n.host) this.g.ui.toast({ text: K.hostOnly, kind: 'baj' }); else return true; return false; }
  // Beállítások, Játékosok: ki van itt, meghívás, hívás, a saját figura és jelszó
  players() {
    const n = this.g.net, K = L.ui.kozos, gone = n.people.filter(p => p.id !== n.me && (!p.on || p.el)), can = gone.filter(p => p.ert);
    return `${can.length > 1 ? `<button class="gomb" id="hivmind" data-a="hiv" data-v="0">${ico('csengo')}${K.hivAll}</button>` : ''}<div class="tagok">${n.people.map(p => `<div class="${p.on && !p.el ? 'itt' : ''}"><b>${esc(p.name)}</b><small>${[p.id === n.me && K.you, p.host && K.host, (!p.on || p.el) && K.offline, gone.includes(p) && !p.ert && K.hivNo].filter(Boolean).join(', ')}</small>${!can.includes(p) ? '' : `<button class="gomb m" id="hiv-${p.id}" data-a="hiv" data-v="${p.id}">${ico('csengo')}${K.hiv}</button>`}</div>`).join('')}</div>${gone.length ? `<p class="halk">${K.hivInfo}</p>` : ''}
      <h3>${K.invite}</h3><div class="farmkod"><small>${K.code}</small><b>${n.code}</b></div><button class="gomb" id="khiv" data-a="khiv">${K.invite}</button><p class="halk">${K.inviteText}</p>
      <h3>${K.you[0].toUpperCase() + K.you.slice(1)}</h3><button class="gomb m" id="figura2" data-a="figura">${ico('seta')}${K.fig}</button><p class="halk">${n.safe ? K.safeText : K.unsafeText}</p><button class="gomb m" id="jelszogomb" data-a="jelszo">${n.safe ? K.passwordChange : K.passwordNew}</button>${n.host && n.people.some(p => !p.host) ? `<h3>${L.ui.porta.kodKinek}</h3><label for="kodtag">${L.ui.porta.kodTag}<select id="kodtag" data-a="p_kodtag"><option value="">${L.ui.porta.kodSenki}</option>${n.people.filter(p => !p.host).map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label>` : ''}`;
  }
  events() { const n = this.g.net, K = L.ui.kozos; return n.log.length ? `<div class="naplo">${[...n.log].reverse().slice(0, 40).map(([who, , ...q]) => `<p>${who ? `<b>${esc(who)}</b> ` : ''}${esc(this.said(q))}</p>`).join('')}</div>` : `<p class="halk">${K.logEmpty}</p>`; }

  // válasz egy nem parancs jellegű kérésre
  got(m) {
    const g = this.g, n = g.net, K = L.ui.kozos, say = (text, kind) => g.ui.toast({ text, kind }), d = $('ablak'); if (!n) return; if (m.t === 'jel') return g.together.got(m); if (m.t === 'posta' || m.t === 'eszkoz') { g.portam.got(m); return g.ui.refresh(); }
    if (m.t === 'falu') { const { hiba, t, ...v } = m; if (v.rang) this.falu = { ...v, at: Date.now() }; if (hiba) say(K.faluErr[hiba] || K.faluErr.szerver, 'baj'); else if (this.sent) this.form = null; this.sent = false; }
    else if (m.t === 'ert') { if (m.kulcs) { this.key?.(m.kulcs); this.key = null; } else if (m.hiba) say(K.ertFail, 'baj'); else { if (m.be && !n.ert) say(K.ertDone, 'jo'); n.ert = m.be; } }
    else if (m.t === 'hiv') { const who = m.id ? n.nameOf(m.id) || L.ui.team.gone : K.hivMany(m.n); say(m.hiba || m.r === 'hiba' ? K.hivFail : !m.id && m.r === 'var' ? K.hivWait : (m.r === 'ok' ? K.hivOk : m.r === 'nincs' ? K.hivNincs : K.hivVar)(who), m.r === 'ok' ? 'jo' : 'hir'); }
    else if (m.t === 'mentesek') { if (m.l) this.saves?.(m.l); else say(K.mentFail, 'baj'); }
    else if (m.t === 'vissza') { d.onclose = null; if (d.open) d.close(); say(K.mentDone(m.ki), 'jo'); }
    g.ui.refresh();
  }
  // --- értesítések ---
  notices() {
    const n = this.g.net, K = L.ui.kozos, on = n.ert, why = on ? null : blocked(), sw = (k, t) => `<button class="kapcs" id="ert-${k}" role="switch" aria-checked="${!!on[k]}" data-a="ertk" data-v="${k}">${t}</button>`;
    return `<p class="halk">${K.ertText}</p>${why ? `<p>${K[why]}</p>` : on ? `${sw('be', K.ertBe)}${sw('posta', K.ertPosta)}${sw('farm', K.ertFarm)}<button class="gomb m" id="ertki" data-a="ertki">${K.ertOff}</button>` : `<button class="gomb" id="ertbe" data-a="ertbe">${K.ertOn}</button>`}`;
  }
  // belépéskor magától felajánlja; a böngésző csak koppintásra kérdezhet, ezért előbb a játék kérdez. Aki most nem kéri, attól három nap múlva újra megkérdezi, aki kikapcsolta, attól soha
  offerNotices(then) {
    const g = this.g, n = g.net, K = L.ui.kozos, why = blocked(), last = load().farms[n.code]?.ert; if (n.ert || (why && why !== 'ertIos') || last === 'ki' || Date.now() - (last || 0) < 3 * 864e5) return then();
    const d = $('ablak'), app = why === 'ertIos'; let next = then; g.ui.ask(K.ertAsk, app ? K.ertIos : K.ertAskText, app ? L.ui.app.title : K.ertYes, () => { if (app) { this.noticed(Date.now()); next = () => $('letolt').click(); } else this.notify({ be: true, farm: true, posta: true }); }, K.ertLater, () => this.noticed(Date.now()));
    d.onclose = () => { if (!d.open) next(); };
  }
  noticed(v) { const o = load(), c = this.g.net?.code; if (!o.farms[c]) return; o.farms[c].ert = v; keep(o); }
  async notify(k) {                        // k: mit kérek; null: semmit
    const n = this.g.net, K = L.ui.kozos; if (!k) { this.noticed('ki'); return n.extra({ t: 'ert', s: null }); }
    try {
      if (!n.ert && !await allow()) { this.g.ui.refresh(); return this.g.ui.toast({ text: K[blocked()] || K.ertFail, kind: 'baj' }); }
      const s = n.ert && await current() || await subscribe(await new Promise((ok, no) => { this.key = ok; n.extra({ t: 'ert' }); setTimeout(no, 8000, new Error('nincs válasz')); })); n.extra({ t: 'ert', s, k, l: L.code });
    } catch (e) { console.warn('értesítés', e); this.g.ui.toast({ text: K.ertFail, kind: 'baj' }); }
  }
  // --- korábbi mentések ---
  when({ id, nap, penz }) { const K = L.ui.kozos; return [isDay(id) ? L.ui.calendar(id) : K.mentBefore, K.mentRow(Math.floor(nap / (SEASON_DAYS * 4)) + 1, L.seasons[Math.floor(nap / SEASON_DAYS) % 4], nap % SEASON_DAYS + 1, ft(penz))]; }
  backups() {
    const g = this.g, n = g.net, K = L.ui.kozos, d = $('ablak'), draw = h => { d.innerHTML = `<div class="fej"><h2>${K.mentTitle}</h2></div><div class="test gorgo"><p>${K.mentText}</p>${h}<div class="ket ragad" style="grid-template-columns:1fr"><button class="gomb m" id="nem">${L.ui.cancel}</button></div></div>`; $('nem').onclick = () => d.close(); };
    draw(`<p class="halk">${K.faluLoad}</p>`); d.onclose = () => { this.saves = null; if (!d.open && g.sim.over) g.broke(); }; if (!d.open) d.showModal();
    this.saves = l => { if (!d.open) return; draw(l.length ? l.map(q => { const [a, b] = this.when(q); return `<button class="szomszed kfarm" data-id="${q.id}"><b>${a}</b><small>${b}</small></button>`; }).join('') : `<p>${K.mentNone}</p>`); for (const b of d.querySelectorAll('[data-id]')) b.onclick = () => { const q = l.find(o => o.id === b.dataset.id); d.onclose = null; d.close(); g.ui.ask(K.mentQ, K.mentAsk(this.when(q).join(', ')), K.mentYes, () => n.extra({ t: 'mentesek', v: q.id }), L.ui.cancel, () => g.sim.over && g.broke()); }; };
    n.extra({ t: 'mentesek' });
  }
  // --- a többi farm: rangsor, piac, látogatás ---
  offer() { const s = this.g.sim, have = Object.keys(GOODS).filter(k => (s.stock[k] || 0) >= 1), f = this.form ||= { k: '' }; if (!have.includes(f.k)) { f.k = have[0] || ''; f.q = f.ar = null; } const most = Math.min(500, Math.floor(s.stock[f.k] || 0)), base = f.k && GOODS[f.k].price; f.q = Math.max(1, Math.min(most, Math.round(f.q || Math.min(most, 20)) || 1)); const low = Math.floor(base * f.q * 0.5), high = Math.ceil(base * f.q * 2); f.ar = Math.max(low, Math.min(high, Math.round(f.ar || base * f.q) || low)); return { have, f, low, high }; }
  farms() {
    const n = this.g.net, K = L.ui.kozos, s = this.g.sim; if (!n) return { t: K.falu, h: `<p>${K.faluText}</p><p class="halk">${K.faluSolo}</p>` }; const v = this.falu;
    if (n.live && Date.now() - Math.max(v?.at || 0, this.askedFalu || 0) > 15000) { this.askedFalu = Date.now(); n.extra({ t: 'falu' }); } if (!v) return { t: K.falu, h: `<p class="halk">${K.faluLoad}</p>` };
    const name = q => esc(q || L.ui.noName), row = q => `<li class="${q.mi ? 'en' : ''}"><b>${q.hely}. ${name(q.nev)}</b><span>${K.rangPts(q.pont)}</span>${q.mi ? '' : `<button class="gomb m" id="lat-${q.pub}" data-a="latogat" data-v="${q.pub}">${K.visit}</button>`}</li>`;
    const mine = v.piac.filter(o => o.mi), others = v.piac.filter(o => !o.mi), item = (o, b) => `<div class="aru piaci">${this.g.ui.img(o.k)}<div><b>${L.qty(o.q, o.k)}</b><small>${o.mi ? ft(o.ar) : name(o.nev)}</small></div>${b}</div>`; let sell = '';
    if (v.nyilvanos && mine.length < 4) { const { have, f, low, high } = this.offer(); sell = `<h3>${K.piacNew}</h3>${have.length ? `<label for="piacaru">${K.piacGood}<select id="piacaru" data-a="piacaru">${have.map(k => `<option value="${k}" ${k === f.k ? 'selected' : ''}>${GOODS[k].name}, ${L.amount(Math.floor(s.stock[k]), k)}</option>`).join('')}</select></label><div class="ket"><label for="piacmenny">${K.piacQty}<input id="piacmenny" data-a="piacmenny" inputmode="numeric" value="${f.q}"></label><label for="piacar">${K.piacPrice}<input id="piacar" data-a="piacar" inputmode="numeric" value="${f.ar}"></label></div><p class="halk">${K.piacHint(ft(low), ft(high))}</p><button class="gomb" id="piacad" data-a="piacad">${K.piacSend}</button>` : `<p class="halk">${K.piacEmpty}</p>`}`; }
    return { t: K.falu, h: `<p>${K.faluText}</p><button class="kapcs" id="nyilvanos" role="switch" aria-checked="${v.nyilvanos}" data-a="nyilvanos" ${n.host ? '' : 'disabled'}>${K.faluOpen}</button><p class="halk">${K.faluOpenText}${n.host ? '' : ` ${K.faluHost}`}</p>
      <h3>${K.rang}</h3>${v.rang.length ? `<ol class="rang farmok">${v.rang.map(row).join('')}</ol>` : `<p>${K.rangNone}</p>`}<p class="halk">${K.rangText(WEEKLY.map(ft).join(', '))}</p>${v.elozo.length ? `<h3>${K.rangLast}</h3><ol class="rang">${v.elozo.map((q, i) => `<li><b>${name(q.name)}</b><span>${K.rangPts(q.score)}</span></li>`).join('')}</ol>` : ''}
      <h3>${K.piac}</h3><p class="halk">${K.piacText}</p>${others.length ? others.map(o => item(o, `<button class="gomb" id="pv-${o.id}" data-a="piacvesz" data-v="${o.id}" ${v.nyilvanos && s.money >= o.ar ? '' : 'disabled'}>${K.piacBuy(ft(o.ar))}</button>`)).join('') : `<p>${K.piacNone}</p>`}${mine.length ? `<h3>${K.piacMine}</h3>${mine.map(o => item(o, `<button class="gomb m" id="pb-${o.id}" data-a="piacvissza" data-v="${o.id}">${K.piacBack}</button>`)).join('')}` : ''}${sell}` };
  }
  do(a, v) {
    const n = this.g.net, x = (op, o) => n.extra({ t: 'falu', op, ...o }), blur = () => document.activeElement?.blur?.(), int = () => parseInt(String(v).replace(/\D/g, ''), 10) || 0;
    ({
      hiv: () => n.extra({ t: 'hiv', id: +v }), ertbe: () => this.notify({ be: true, farm: true, posta: true }), ertki: () => this.notify(null), ertk: () => this.notify({ ...n.ert, [v]: !n.ert[v] }), mentesek: () => this.backups(), nyilvanos: () => x('nyilvanos', { v: !this.falu.nyilvanos }), latogat: () => this.g.visitFarm(v),
      piacaru: () => { blur(); this.form = { k: v }; }, piacmenny: () => { blur(); this.form = { k: this.form.k, q: int() }; }, piacar: () => { blur(); this.form.ar = int(); }, piacad: () => { const { f } = this.offer(); this.sent = true; x('felad', { k: f.k, q: f.q, ar: f.ar }); }, piacvesz: () => x('vesz', { id: v }), piacvissza: () => x('vissza', { id: v }),
    })[a]();
  }
}
