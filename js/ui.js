// Kezelőfelület. A panelek szerkezete csak változáskor épül újra, az élő értékek helyben frissülnek.
import { CROPS, GOODS, BUILDINGS, MACHINES, FIXED, NATURE, MATERIAL, LEVEL, LANDS, PARTS, UPGRADE, DAY_SEC, SEASON_DAYS, COST, LOAN, GOALS, BREAK, PIECES, CHAPTERS, FOLK, FRIEND, FAIR, WORK, FEST, BULK, SERVICE } from './data.js';
import { drawMap } from './minimap.js';
import { cleanName, dailyOpt, isDay, blocks } from './share.js';
import { PLOTS, OUTER, HALF, portaAt } from './map.js';
import { L, LANGS, ft, setLang } from './i18n.js';
import { MODES } from './camera.js';
import { HOST } from './commands.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const ICON = {
  szant: '<path d="M3 20h18M5 20c0-5 3-8 7-8s7 3 7 8M9 20c0-3 1-5 3-5s3 2 3 5M12 9V3M12 5c2-2 4-2 5-1-1 2-3 3-5 2M12 6C10 4 8 4 7 5c1 2 3 3 5 2"/>',
  epit: '<path d="M3 11 12 4l9 7M5 10v10h14V10M10 20v-6h4v6"/>', porta: '<path d="M2.500 11 12 3l9.500 8M5 9v11h14V9M9.500 20v-6h5v6M16 6V3.500h2.500V8"/>', gep: '<circle cx="7" cy="16" r="4.5"/><circle cx="18" cy="18" r="2.5"/><path d="M11.500 16H15M4 11V5h7l2 6h6v4M8 5v6"/>',
  naplo: '<path d="M12 6.500C10 4.800 7 4.500 3.500 5v13.500c3.500-.5 6.500-.2 8.500 1.500 2-1.700 5-2 8.500-1.500V5C17 4.500 14 4.800 12 6.500zM12 6.500V20M6.500 9c1.200 0 2.200.2 3 .6M6.500 12.500c1.200 0 2.200.2 3 .6"/><path d="M15 5v7l1.700-1.500 1.700 1.500V4.800" fill="var(--pap)" stroke="var(--pap)"/>',
  piac: '<path d="M4 9h16l-1.500 11h-13zM4 9l2-5h12l2 5M9 13v3M15 13v3"/>', rendel: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/>', bank: '<circle cx="12" cy="12" r="9"/><path d="M9 8v8M9 12l5-4M10.500 11 14 16M16 9v7M14.500 11.500h3"/>',
  bont: '<path d="M4 20 14 10M12 4l8 8-3 3-8-8zM9 7 7 5"/>', szabad: '<path d="M12 3v18M3 12h18M12 3 9 6M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
  film: '<path d="M3 8h18v12H3zM3 8l2-4h16l-2 4M8 4 6 8M13 4l-2 4M18 4l-2 4"/>', seta: '<circle cx="13" cy="4.500" r="2"/><path d="M9 21l3-6-2-3 1-4 4 2 3 1M12 15l3 2 1 4M11 8 7 10v3"/>',
  hang: '<path d="M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>', nema: '<path d="M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6"/>', menu: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10M4 12h4M12 12h8"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/><circle cx="10" cy="12" r="2"/>',
  pipa: '<path d="M4 12.500 10 18 20 6"/>', zar: '<path d="M6 6l12 12M18 6 6 18"/>', sarlo: '<path d="M5 21l5-7M10 14c-1-2 0-3 2-3 5 0 7-3 6-8 4 6 2 13-5 13-1 0-2-1-3-2z"/>', csepp: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>', mag: '<path d="M12 21v-9M12 12c0-5 3-7 8-7 0 5-3 7-8 7zM12 15c0-4-3-6-7-6 0 4 3 6 7 6z"/>', tele: '<path d="M4 20V9l8-5 8 5v11zM8 13h8M8 17h8"/>',
  epul: '<path d="M4 20 13 11M10 5.500l3-2.500 8 7-2.500 3zM10 5.500l4 4"/>', csavar: '<path d="M14.500 6.500a4 4 0 0 1 5-3.500l-2.500 3 1 2 2.300.3 1.500-1.800a4 4 0 0 1-6 3.700L8 18a2.300 2.300 0 0 1-3.300-3.300l8-7.700"/>',
  sziv: '<path d="M12 20C5 15 3 11.500 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500c0 3-2 6.500-9 11.500z"/>', beszed: '<path d="M4 5h16v11h-8l-5 4v-4H4zM8.500 10.500v.1M12 10.500v.1M15.500 10.500v.1"/>', roka: '<path d="M4 4l4 4h8l4-4v8l-8 8-8-8zM9 12v.1M15 12v.1M11 16.500h2"/>', zaszlo: '<path d="M5 21V4M5 5c4-3 7 3 14 0v9c-7 3-10-3-14 0"/>', jeg: '<path d="M7 14a4 4 0 0 1 0-8 5 5 0 0 1 9.500 1A3.500 3.500 0 0 1 17 14z"/><circle cx="8" cy="18.500" r="1.200"/><circle cx="12.500" cy="20.500" r="1.200"/><circle cx="16.500" cy="17.800" r="1.200"/>',
  unnep: '<path d="M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-4 0-6-1-5-3 1-1.500 4 0 5 3 1-3 4-4.500 5-3 1 2-1 3-5 3"/>', munkas: '<path d="M3 9h18M7 9c0-4 2-5 5-5s5 1 5 5M8 9v3a4 4 0 0 0 8 0V9M4 21c1-4 4-5 8-5s7 1 8 5"/>', farmok: '<path d="M2 13l5-4 5 4M4 12v8h6v-8M12 9l5-4 5 4M14 8v12h6V8"/>', csengo: '<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/>',
  szunet: '<path d="M8 5v14M16 5v14"/>', level: '<path d="M20 4C9 4 4 9 4 15c0 3 2 5 5 5 7 0 11-6 11-16zM4 21c3-6 7-9 11-11"/>', mozgat: '<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>', fejl: '<path d="M12 20V6M6 12l6-6 6 6M5 21h14"/>', elado: '<path d="M7 21V3M7 5h13v8H7M10 9h7"/>', balta: '<path d="M5 21 15 8M12 4c3-1 6 1 8 5-2 1-5 1-7-1z"/>',
  lista: '<path d="M6 4h12v17H6zM9 2.500h6v3H9zM8.500 10l1.500 1.500 2.500-3M8.500 16l1.500 1.500 2.500-3M14.500 10.500h1.500M14.500 16.500h1.500"/>', kupa: '<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H3.500c0 3 1 5 4 5M17 6h3.500c0 3-1 5-4 5M12 15v4M8 20.500h8"/>', mancs: '<path d="M12 12c-3 0-5.500 3-5.500 5.500 0 3 3.500 2 5.500 2s5.500 1 5.500-2C17.500 15 15 12 12 12z"/><circle cx="5.500" cy="11" r="1.700"/><circle cx="9.500" cy="6.500" r="1.700"/><circle cx="14.500" cy="6.500" r="1.700"/><circle cx="18.500" cy="11" r="1.700"/>', lakat: '<path d="M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v2"/>',
  jelzes: '<path d="M8 13V5.500a1.500 1.500 0 0 1 3 0V11V4a1.500 1.500 0 0 1 3 0v7V5.500a1.500 1.500 0 0 1 3 0V15c0 4-2 6.500-5.500 6.500-3 0-4.500-1.500-6-4.500L4 13.500c-.6-1.700 1.500-2.500 2.500-1z"/>', forgat: '<path d="M19 12a7 7 0 1 1-2-5M17 3v4h-4"/>', szek: '<path d="M7 3v18M7 13h10v8M7 5h2v8"/>', haz: '<path d="M3 11 12 4l9 7M5 10v10h14V10M10 20v-6h4v6"/>',
  foto: '<path d="M4 8h4l1.500-3h5L16 8h4v11H4z"/><circle cx="12" cy="13" r="3.500"/>',
  ollo: '<circle cx="6" cy="18" r="2.500"/><circle cx="18" cy="18" r="2.500"/><path d="M7.500 16 17 4M16.500 16 7 4"/>', hal: '<path d="M3 12c4-6 10-6 14 0-4 6-10 6-14 0zM17 12l4-4v8zM7.500 11v.1"/>',
  cel: '<path d="M6 21V4M6 5h12l-3 4 3 4H6"/>', all: '<path d="M8 5v14M16 5v14"/>', x1: '<path d="M8 5l10 7-10 7z"/>', x2: '<path d="M4 6l8 6-8 6zM12 6l8 6-8 6z"/>', x4: '<path d="M3 7l5 5-5 5zM9 7l5 5-5 5zM15 7l5 5-5 5z"/>',
  napos: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600 7 7M17 17l1.400 1.400M5.600 18.400 7 17M17 7l1.400-1.400"/>', hoseg: '<circle cx="12" cy="9" r="4"/><path d="M12 1.500V3M4.500 9H6M18 9h1.500M6.700 3.700l1 1M17.300 3.700l-1 1M4 17c2-2 3 2 5 0s3 2 5 0 3 2 6 0M4 21c2-2 3 2 5 0s3 2 5 0 3 2 6 0"/>',
  felhos: '<path d="M7 18a4 4 0 0 1 0-8 5.500 5.500 0 0 1 10.500 1.500A3.300 3.300 0 0 1 17 18z"/>', eso: '<path d="M7 14a4 4 0 0 1 0-8 5.500 5.500 0 0 1 10.500 1.500A3.300 3.300 0 0 1 17 14zM8 17l-1 4M13 17l-1 4M18 17l-1 4"/>', vihar: '<path d="M7 13a4 4 0 0 1 0-8 5.500 5.500 0 0 1 10.500 1.500A3.300 3.300 0 0 1 17 13M13 11l-3 5h4l-3 6"/>', ho: '<path d="M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500 12 7l2.500-2.500M9.500 19.500 12 17l2.500 2.500"/>',
};
// a gépek alkatrészei: nagy, kétszínű rajzok, az f osztályú alakzat a kitöltött
const PART = {
  motor: '<path class="f" d="M7 9h8l2 3h2v5h-2l-2 2.5H9L7 17H5v-6h2z"/><path d="M11 9V5.5M8 5.500h6M2.500 11v6M5 14H2.500M19 12.500h2.500v4H19"/>',
  kerek: `<circle class="f" cx="12" cy="12" r="9.500"/><circle class="l" cx="12" cy="12" r="4.500"/><path d="M12 11.900v.2"/>${Array.from({ length: 10 }, (_, i) => `<path d="M11.200 2.700l1.600 2.300" transform="rotate(${i * 36} 12 12)"/>`).join('')}`,
  eke: `${[3, 9, 15].map(x => `<path class="f" d="M${x} 7h3.500v4c0 4-1.500 6-4.500 7 1-2 1-4 1-6z"/>`).join('')}<path d="M2 7h17l3-3M2 21h20"/>`,
  vagoasztal: '<path class="f" d="M3 14h18v3H3z"/><path d="M3 17l1.500 3L6 17l1.500 3L9 17l1.500 3 1.500-3 1.500 3 1.500-3 1.500 3 1.500-3 1.500 3 1.500-3M12 3v10M7.700 5.500l8.600 5M16.300 5.500l-8.600 5"/><circle cx="12" cy="8" r="5"/>',
  tank: '<path class="f" d="M5 7h9l4 4v10H5z"/><path d="M7 7V3.500h5V7M16 9l3.500-3.500"/><path class="l" d="M11.500 11c1.900 2.100 2.700 3.300 2.700 4.500a2.700 2.700 0 0 1-5.400 0c0-1.200.8-2.400 2.700-4.500z"/>',
  alvaz: '<path d="M6 6h12M6 18h12M9.500 3v18M14.500 3v18M9.500 10h5M9.500 14h5"/><path class="f" d="M2.500 3H6v6H2.500zM18 3h3.500v6H18zM2.500 15H6v6H2.500zM18 15h3.500v6H18z"/>',
  fulke: '<path class="f" d="M4 21v-9l3-8h11v17z"/><path class="l" d="M7 12l2-5h6v5z"/><path d="M5 4h15M12 15.500h3"/>',
};
// a külön munkagépek eszköze
PART.fuvoka = '<path class="f" d="M3 8h18v4H3z"/><path d="M12 8V3M6 12v2.500M12 12v2.500M18 12v2.500M5 18l-1 3M8 18l1 3M11 18l-1 3M14 18l1 3M17 18l-1 3M20 18l1 3"/>'; PART.balafogo = '<circle class="f" cx="13" cy="12" r="8.500"/><path d="M13 12a2 2 0 1 1 2 2 4 4 0 1 1 1.500-6M2 21h20M4 17l-2 2M4 7v10"/>'; PART.szoro = '<path class="f" d="M3 6h18l-3 8H6z"/><circle class="l" cx="12" cy="17" r="3"/><path d="M4 20l-1.500 1.500M8 21l-.5 1.500M16 21l.5 1.500M20 20l1.500 1.500"/>';
const TOOL_OF = { traktor: 'eke', kombajn: 'vagoasztal', balazo: 'balafogo', tragyaszoro: 'szoro', permetezo: 'fuvoka' };
const partIco = (k, type) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${PART[k !== 'eszkoz' ? k : TOOL_OF[type]]}</svg>`;
export const ico = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

const TOOLS = ['szant', 'epit', 'gep', 'piac', 'naplo', 'bank', 'bont'], SPEEDS = { all: 0, x1: 1, x2: 2, x4: 4 };
// melyik épület mit nyer egy szinttel
const gain = b => { const B = BUILDINGS[b.type] || {}; if (B.grow) return L.ui.roomGain(B.storage * B.grow); return L.ui.levelGain[B.storage ? 'tarol' : B.proc ? 'uzem' : B.animal ? 'udvar' : B.fruit ? 'kert' : b.type]; };
// az Építés ablak fülei: melyik épület hová való
const BUILD_TABS = { allat: 'mancs', kert: 'level', uzem: 'csavar', birtok: 'mag', szolg: 'epit', disz: 'unnep' }, tabOf = (k, B) => B.deco || B.gift ? 'disz' : B.animal ? 'allat' : B.fruit ? 'kert' : B.proc ? 'uzem' : PIECES[k] || B.bee || ['uveghaz', 'banya'].includes(k) ? 'birtok' : 'szolg';
const SETTINGS = { jatekosok: 'seta', ertes: 'csengo', farm: 'epit', hang: 'hang', nyelv: 'beszed', ment: 'lista', sugo: 'cel' };
const meter = (id, name) => `<div class="meter">${name}<i><u id="m-${id}"></u></i><span id="t-${id}"></span></div>`;

export class UI {
  constructor(game) {
    this.g = game; this.sim = game.sim; this.panel = null; this.btab = 'allat'; this.floats = [];
    $('fotoz').innerHTML = ico('foto'); $('menu').innerHTML = ico('menu'); $('pzar').innerHTML = ico('zar'); this.sound();
    $('eszk').onclick = e => { const b = e.target.closest('button'); if (b) game.tap(b.dataset.tool); };
    $('kamerak').onclick = e => { const b = e.target.closest('button'); if (b) game.camera(b.dataset.mode); };
    $('seb').onclick = e => { const b = e.target.closest('button'); if (b) game.setSpeed(+b.dataset.speed); };
    $('menu').onclick = () => this.open(this.panel?.k === 'menu' ? null : 'menu'); $('pzar').onclick = () => this.open(null); $('hang').onclick = () => { game.toggleSound(); this.sound(); };
    this.online();
    $('aratmind').onclick = () => this.act('aratmind');
    $('ptest').onclick = e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { game.sound.play('click'); this.act(b.dataset.a, b.dataset.v); } };
    // lenyomott gombnál nem rajzoljuk újra a panelt, különben elveszne a kattintás
    $('ptest').onpointerdown = () => { this.press = true; }; for (const k of ['pointerup', 'pointercancel']) addEventListener(k, () => { if (this.press) setTimeout(() => { this.press = false; }, 0); });
    $('ptest').onchange = e => { const t = e.target; if (t.dataset.a) this.act(t.dataset.a, t.value); };
    this.show = new Set(); this.sim.on('toast', t => { if (!game.net?.mute) this.toast(t); }).on('orders', () => this.badge()).on('money', () => this.moneyDirty = true);
    this.labels();
  }
  // minden állandó felirat; nyelvváltáskor újra lefut
  labels() {
    const g = this.g, U = L.ui;
    $('eszk').innerHTML = TOOLS.map(k => `<button id="e-${k}" data-tool="${k}">${ico(k)}${U.tools[k]}${k === 'naplo' ? '<em hidden></em>' : ''}</button>`).join('');
    $('kamerak').innerHTML = MODES.map(k => { const n = U.modes[k], t = U.cameraOf(n); return `<button id="k-${k}" data-mode="${k}" title="${t}" aria-label="${t}">${ico(k)}<span>${n}</span></button>`; }).join('');
    $('seb').innerHTML = Object.entries(SPEEDS).map(([k, v]) => `<button id="s-${v}" data-speed="${v}" title="${U.speeds[k]}" aria-label="${U.speeds[k]}">${ico(k)}</button>`).join('');
    this.badge(); g.lobby.bar(); g.together.bar(); this.mode(g.rig.mode); this.speed(g.speed); this.tools(null); this.online();
    $('penz').textContent = ft(this.shown ?? this.sim.money); this.hk = null; this.lt = 0; for (const m of this.mk?.values() || []) m.e.remove(); this.mk = null;
  }
  relabel() {
    const p = this.panel, id = document.activeElement?.id; if (this.g.tool) this.g.setTool(null); $('uzenetek').innerHTML = ''; this.labels();
    if (p) { document.activeElement?.blur?.(); this.open(p.k, p.o); $(id)?.focus({ preventScroll: true }); }
  }
  get thumbs() { return this.g.thumbs || {}; }
  img(id, alt = '') { return `<img src="${this.thumbs[id] || 'data:image/gif;base64,R0lGODlhAQABAAAAACw='}" alt="${alt}" draggable="false">`; }
  sound() { $('hang').innerHTML = ico(this.g.sound.on ? 'hang' : 'nema'); }
  mode(m) { for (const k of MODES) $('k-' + k).setAttribute('aria-pressed', k === m); }
  speed(v) { for (const k of [0, 1, 2, 4]) $('s-' + k).setAttribute('aria-pressed', k === v); }
  get ready() { return this.sim.orders.filter(o => (this.sim.stock[o.good] || 0) >= o.qty).length; }      // ennyi megrendelés szállítható le most
  badge() { const n = this.ready, e = $('e-naplo').querySelector('em'); e.hidden = !n; e.textContent = n; }
  online() { this.g.portam.bar(); const n = this.g.net, on = n ? n.people.filter(p => p.on).length : 0, e = $('online'); e.hidden = !n; if (!n) return; e.className = n.live ? '' : 'szakadt'; e.innerHTML = `<i></i>${n.live ? on : '–'}`; e.title = n.live ? L.ui.kozos.online(on) : L.ui.kozos.waiting; e.setAttribute('aria-label', e.title); }
  tools(active) { for (const k of TOOLS) $('e-' + k).setAttribute('aria-pressed', active === k); }

  toast({ text, kind }) {
    const box = $('uzenetek'); if ([...box.children].some(c => c.textContent === text)) return;
    const d = document.createElement('div'); d.className = kind; d.textContent = text; box.append(d); while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => d.remove(), kind === 'baj' ? 5200 : 3800); if (kind === 'baj') this.g.sound.play('bad');
  }

  // --- fejléc -------------------------------------------------------------
  tick(dt) {
    const s = this.sim; $('napsav').firstChild.style.width = `${(s.dayOfSeason - 1 + s.time) / SEASON_DAYS * 100}%`;
    if (this.shown === undefined) this.shown = s.money; const d = s.money - this.shown; if (Math.abs(d) > 0.5) { this.shown += Math.abs(d) < 30 ? d : d * Math.min(1, dt * 7); $('penz').textContent = ft(this.shown); $('penz').className = s.money < 0 ? 'minusz' : ''; } else if (!$('penz').dataset.ok) { $('penz').textContent = ft(s.money); $('penz').dataset.ok = 1; }
    this.lt = (this.lt || 0) - dt; if (this.lt > 0) return; this.lt = 0.25;
    const key = `${s.day}${s.weather}`; if (key !== this.hk) { this.hk = key; $('datum').textContent = L.ui.date(s.year, s.seasonName, s.dayOfSeason); $('ido').innerHTML = [s.weather, ...s.forecast].map((w, i) => `<span title="${L.weather[w]}">${ico(w)}${i ? '+' + i : L.weather[w]}</span>`).join(''); this.badge(); }
    this.refresh(); this.machine();
    const ripe = this.ripe(), e = $('aratmind'); e.hidden = ripe < 2 || !this.g.playing || this.g.visit || !!this.g.tool || !!this.panel || !['szabad', 'gep'].includes(this.g.rig.mode); if (!e.hidden) { const t = L.ui.harvestAll(ripe); if (e.dataset.t !== t) { e.dataset.t = t; e.innerHTML = ico('sarlo') + t; } }
  }
  moneyPop(n) { const e = $('valtozas'); e.textContent = `${n > 0 ? '+' : '−'}${ft(Math.abs(n))}`; e.style.color = n > 0 ? '#bfe8b0' : '#ffc3b8'; e.style.opacity = 1; clearTimeout(this.vt); this.vt = setTimeout(() => e.style.opacity = 0, 1800); }

  ripe() { return this.sim.fields.filter(f => f.stage === 'erett' && !this.sim.taken(f)).length; }
  p_portam(lap) { return this.g.portam.sajat(lap); }
  p_porta(id) { return this.g.portam.masok(id); }
  // --- panelek ------------------------------------------------------------
  open(k, o) {
    this.press = false;     this.panel = k ? { k, o } : null; this.html = null; $('panel').hidden = !k; this.g.onPanel(this.panel);
    this.tools(k && ['epit', 'gep', 'piac', 'naplo', 'bank'].includes(k) ? k : this.g.tool?.kind === 'field' ? 'szant' : this.g.tool?.kind === 'bont' ? 'bont' : null);
    if (k) { this.refresh(); $('ptest').scrollTop = 0; }
  }
  refresh() {
    if (!this.panel) return; const { k, o } = this.panel, r = this['p_' + k](o); if (!r) return this.open(null);
    if ($('pcim').textContent !== r.t) $('pcim').textContent = r.t;
    if (r.h !== this.html && !this.press && !$('ptest').contains(document.activeElement?.closest?.('textarea,select,input'))) { this.html = r.h; const y = $('ptest').scrollTop, f = document.activeElement?.id; $('ptest').innerHTML = r.h; $('ptest').scrollTop = y; if (f && $('ptest').querySelector('#' + CSS.escape(f))) $(f).focus({ preventScroll: true }); }
    for (const id in r.m || {}) { const [v, bad] = r.m[id], e = $('m-' + id); if (e) { e.style.width = `${v}%`; e.className = bad ? 'rossz' : ''; $('t-' + id).textContent = `${Math.round(v)}%`; } }
    for (const id in r.x || {}) { const e = $(id); if (e && e.textContent !== r.x[id]) e.textContent = r.x[id]; }
  }

  p_tabla(f) {
    const s = this.sim, U = L.ui; if (!s.fields.includes(f)) return null; const c = CROPS[f.crop], n = f.w * f.d, m = { viz: [f.moist, f.moist < 25], fold: [f.soil, f.soil < 50] }, x = {}, busy = s.taken(f), chore = SERVICE[f.job] ? `<p class="halk">${U.chores[f.job]}, ${this.jobPct(f)}%</p>` : f.straw && !s.machines.some(q => q.type === 'balazo') ? `<p class="halk">${U.strawLeft}</p>` : ''; let h = '';
    if (['ures', 'tarlo'].includes(f.stage) && !busy) {
      h += `${chore}<p class="halk">${f.stage === 'tarlo' ? U.stubble : U.empty} ${U.pickCrop}</p>${meter('fold', U.soil)}${meter('viz', U.moisture)}${f.soil < 50 ? `<p class="baj-t">${U.lowSoil}</p>` : ''}${this.dungBtn(f)}<div class="racs">` + Object.entries(CROPS).sort((a, b) => s.canSow(f, b[0]) - s.canSow(f, a[0])).map(([k, q]) => {
        const can = s.canSow(f, k), rot = s.rotation(f, k); return `<button class="kartya" id="v-${k}" data-a="vet" data-v="${k}" ${can ? '' : 'disabled'}>${this.img(k)}<b>${q.name}</b><span class="ar">${can ? ft(s.sowCost(f, k)) : U.sowIn(q.sow.map(i => L.seasons[i]))}</span><small>${U.cropLine(q.days, Math.round(n * q.yield * s.soilK(f) * rot), k)}</small>${!can ? '' : rot < 1 ? `<small class="baj-t">${U.same(Math.round((1 - rot) * 100))}</small>` : f.last ? `<small class="jo-t">${U.change}</small>` : ''}${can && !s.makesIt(k) ? `<small class="baj-t">${U.tooLate}</small>` : ''}<small>${q.note}</small></button>`;
      }).join('') + '</div>';
    } else {
      const st = U.stages[f.stage === 'aratas' && f.full ? 'tele' : f.stage];
      h += `<div class="aru" style="grid-template-columns:72px minmax(0,1fr)">${this.img(f.crop).replace('<img', '<img style="width:72px;height:60px"')}<div><b>${c.name}</b><small>${st}</small><small id="varhato"></small></div></div>${meter('no', U.growth)}${meter('viz', U.moisture)}${meter('eg', U.health)}${meter('fold', U.soil)}`;
      m.no = [f.growth * 100]; m.eg = [f.health, f.health < 50]; x.varhato = f.stage === 'aratas' ? U.soFar(f.reaped || 0, f.crop) : U.expected(s.expected(f), f.crop, s.beeBonus(f) > 1);
      if (f.stage === 'erett') h += `<button class="gomb" id="arat" data-a="arat">${ico('sarlo')}${U.startHarvest}</button>${this.ripe() > 1 ? `<button class="gomb m" id="aratmind2" data-a="aratmind">${ico('sarlo')}${U.harvestAll(this.ripe())}</button>` : ''}`;
      h += chore; if (s.canEarly(f)) h += `<button class="gomb m" id="felerve" data-a="felerve">${ico('sarlo')}${U.earlyHarvest(Math.round(s.expected(f, true) / 5) * 5, f.crop)}</button>`;
      if (f.stage === 'no' && !busy) h += this.dungBtn(f);
      if (f.stage === 'no' && !c.hardy && s.season === 2) h += `<p class="halk">${U.frost}</p>`;
      h += `<button class="kapcs" id="auto" role="switch" aria-checked="${f.auto}" data-a="auto">${U.autoHarvest}</button>`;
    }
    h += f.irrig ? `<button class="kapcs" id="pumpa" role="switch" aria-checked="${f.pumpOn}" data-a="pumpa"><span>${U.irrigation(ft(s.pumpCost(f)))}</span></button>` : `<button class="gomb m" id="ontoz" data-a="ontoz">${ico('csepp')}${U.installIrrig(ft(n * COST.irrigTile))}</button>`;
    if (f.job) h += `<button class="gomb ${f.hold ? '' : 'm'}" id="allj" data-a="allj" data-v="${f.id}">${ico(f.hold ? 'x1' : 'all')}${f.hold ? U.workOn : f.job === 'sow' ? U.stopSow : f.job === 'harvest' ? U.stopHarvest : U.stopWork}</button>${f.hold ? `<p class="halk">${U.onHold}</p>` : ''}`;
    if (!f.busy && !busy) h += this.moveBtn(f);
    if (!f.busy) h += `<button class="gomb m" id="szunt" data-a="szunt">${U.removeField}</button>`;
    return { t: U.fieldTitle(f.w, f.d), h, m, x };
  }
  jobPct(f) { let n = 0; for (let t = 0; t < f.w * f.d; t++) n += this.sim.todo(f, t) ? 0 : 1; return Math.round(n / (f.w * f.d) * 100); }
  dungBtn(f) { const U = L.ui, p = this.sim.dungPlan(f); return `<button class="gomb m" id="tragya" data-a="tragya" ${f.soil >= 97 || p.cost > this.sim.money ? 'disabled' : ''}>${p.cost ? U.dung(ft(p.cost)) : U.dungOwn}</button><p class="halk">${U.dungHint(this.sim.dung)}</p>`; }
  moveBtn(o) { const c = this.sim.moveCost(o), U = L.ui; return `<button class="gomb m" id="mozgat" data-a="mozgat">${ico('mozgat')}${c ? U.movePaid(ft(c)) : U.move}</button>`; }
  mats(mat) { const s = this.sim; return Object.keys(mat).length ? `<span class="anyag">${Object.entries(mat).map(([k, q]) => `<span class="${(s.stock[k] || 0) < q ? 'baj-t' : ''}">${this.img(k, GOODS[k].name)}${L.amount(q, k)}</span>`).join('')}</span>` : ''; }
  stockLine() { const s = this.sim, U = L.ui; return `<div class="adat"><span>${U.stockOf}</span><span class="anyag">${MATERIAL.map(k => `<span>${this.img(k, GOODS[k].name)}${L.amount(s.stock[k] || 0, k)}</span>`).join('')}</span></div><p class="halk">${U.builders(Math.max(0, s.crew - s.sites.length), s.crew)}</p>`; }
  // hátralévő idő napban és a mostani sebességgel percben
  left(n) { const t = Math.max(0, Math.ceil(n * DAY_SEC / (this.g.speed || 1))); return L.ui.timeLeft(Math.max(0.1, n), `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`); }
  // építkezés és szintlépés: közös rész minden épületnél
  works(b, m, x) {
    const s = this.sim, U = L.ui, n = b.left || b.up; if (n) { m.ep = [(1 - n / s.siteDays(b)) * 100]; x.hatra = this.left(n); return `${b.up ? `<p>${U.raising((b.lvl || 1) + 1)}</p>` : ''}<p class="halk" id="hatra"></p>${meter('ep', U.progress)}<button class="gomb" id="siet" data-a="siet" ${s.money < s.hurryCost(b) ? 'disabled' : ''}>${U.hurry(ft(s.hurryCost(b)))}</button>`; }
    if (!s.canLevel(b)) return ''; const q = s.nextLevel(b), l = b.lvl || 1, g = gain(b); if (!q) return `<p class="halk">${U.topLevel}</p>`;
    return `<div class="szint"><h3>${U.level(l)} <span aria-hidden="true">${'★'.repeat(l)}${'☆'.repeat(LEVEL.max - l)}</span></h3><p>${g}</p>${this.mats(q.mat)}<small>${U.buildDays(q.days)}</small>${q.house ? `<p class="baj-t">${L.msg.houseFirst(q.lvl)}</p>` : ''}<button class="gomb" id="szint" data-a="szint" ${q.house || s.money < q.cost || s.lacks(q.mat).length || s.sites.length >= s.crew ? 'disabled' : ''}>${ico('fejl')}${U.upgrade(q.lvl, ft(q.cost))}</button>${s.sites.length >= s.crew ? `<p class="baj-t">${L.msg.noCrew(s.crew)}</p>` : ''}</div>`;
  }
  // egy fa vagy szikla
  p_termeszet(b) {
    const s = this.sim, U = L.ui, Q = NATURE[b.type], B = BUILDINGS[b.type]; if (!s.buildings.includes(b)) return null; const x = {}; let h = `<div class="kartya" style="border:0;padding:0">${this.img('b_' + b.type).replace('<img', '<img style="height:110px"')}<p>${B.info}</p></div>`;
    if (b.left) { x.hatra = U.sapling(Math.max(0.1, b.left)); h += '<p class="halk" id="hatra"></p>'; } else h += `<p>${U.gives(L.qty(Math.round(Q.n * (b.type === 'fa' && s.season === 3 ? 1.5 : 1)), Q.good))}</p>`;
    return { t: B.name, x, h: `${h}<button class="gomb" id="irtas" data-a="irtas" ${s.money < Q.cost ? 'disabled' : ''}>${ico('balta')}${(b.type === 'fa' ? U.cutTree : U.breakRock)(ft(Q.cost))}</button>${this.moveBtn(b)}<p class="halk">${U.byHand}</p>` };
  }
  // déli telkek
  p_telek(p) {
    const s = this.sim, U = L.ui, own = s.lands.includes(p), w = s.wild(p), n = t => w.filter(b => b.type === t).length, c = s.landCost(p), all = w.reduce((a, b) => a + NATURE[b.type].cost, 0);
    if (!own) return { t: U.landShop, h: `<div class="kartya" style="border:0;padding:0">${this.img('b_fold').replace('<img', '<img style="height:110px"')}<p>${U.landInfo(PLOTS[p].w, PLOTS[p].d)}</p></div>${p < OUTER ? `<p>${U.landWild(n('fa'), n('szikla'))}</p>` : ''}<p class="halk">${U.landTax(ft(LANDS.tax * s.k.cost))}</p>${s.canLand(p) ? `<button class="gomb" id="fold" data-a="fold" data-v="${p}" ${s.money < c ? 'disabled' : ''}>${ico('elado')}${U.landBuy(ft(c))}</button>` : `<p class="baj-t">${s.wingAt(p) ? U.landTaken(BUILDINGS[s.wingAt(p).type].name) : U.landFar}</p>`}<button class="gomb m" id="foldek" data-a="foldek">${U.landMap}</button>` };
    return { t: U.landOwned, h: `<p>${w.length ? U.landWild(n('fa'), n('szikla')) : U.landClean}</p>${w.length ? `<button class="gomb" id="irt" data-a="irt" data-v="${p}" ${s.money < 900 ? 'disabled' : ''}>${ico('balta')}${U.landClear(ft(all))}</button><p class="halk">${U.byHand}</p>` : ''}` };
  }
  p_epulet(b) {
    const s = this.sim, U = L.ui; if (!s.buildings.includes(b)) return null; const B = BUILDINGS[b.type], m = {}, x = {};
    if (b.fixed) return { t: FIXED[b.type].name, m, x, h: `<p>${FIXED[b.type].info}</p>${b.type === 'haz' ? `<button class="gomb" id="bemegy" data-a="bemegy">${ico('haz')}${U.team.enter}</button>${this.handsBtn()}` : ''}${this.works(b, m, x)}${b.type === 'gepszin' ? `<button class="gomb m" id="ujgep" data-a="lap" data-v="gep">${U.openMachines}</button>` : ''}` };
    let h = `<div class="kartya" style="border:0;padding:0">${this.img('b_' + b.type).replace('<img', '<img style="height:130px"')}<p>${B.info}</p></div>`;
    if (b.left) return { t: B.name, h: h + `${this.works(b, m, x)}${this.moveBtn(b)}<button class="gomb m" id="bont" data-a="bont">${U.cancelBuild(ft(s.salvage(b)))}</button>`, m, x };
    if (B.animal) {
      const k = s.herdK(b), buy = s.herdPrice(b, true), full = b.n >= s.room(b); m.kedv = [b.mood, b.mood < 40];
      h += `<div class="adat"><span>${U.animals}</span><b>${b.n} / ${s.room(b)}</b></div>${meter('kedv', U.mood)}<p>${B.ride ? U.rideOut(ft(s.rideOf(b)), s.feedOf(b)) : U.herdOut(Object.entries(B.out).map(([g, q]) => L.qty(Math.round(q * k * 10) / 10, g)).join(', '), s.feedOf(b))}</p><button class="gomb" id="etet" data-a="etet" ${b.fed ? 'disabled' : ''}>${ico('sziv')}${b.fed ? U.fedToday : U.handFeed}</button><div class="ket"><button class="gomb m" id="allatvesz" data-a="allatvesz" ${full || s.money < buy ? 'disabled' : ''}>${U.buyAnimal(ft(buy))}</button><button class="gomb m" id="allatelad" data-a="allatelad" ${b.n > 2 ? '' : 'disabled'}>${U.sellAnimal(ft(s.herdPrice(b)))}</button></div><p class="halk">${full ? U.herdFull : s.season === 3 ? U.moodCold : U.moodHint}</p>`;
    }
    if (B.storage) { h += `<p>${U.storeHere(s.roomIn(b))}</p>${this.store(true)}`; Object.assign(m, this.storeMeter()); }
    if (b.p) h += this.piece(b, m);
    if (B.out && !B.animal && !B.when) h += `<p>${U.outDay(Object.entries(B.out).map(([g, q]) => L.qty(Math.round(q * s.fruitK(b) * 10) / 10, g)).join(', '))}</p>`;
    if (B.guests) h += `<p>${U.guestDay(ft(s.guestPay(b)))}</p>`; if (B.dung) h += `<p>${U.dungDay(B.dung, s.dungCap)}</p>${this.g.visit ? '' : `<p class="halk">${U.dungHint(s.dung)}</p>`}`;
    if (B.shop) h += `<button class="kapcs" id="uzem" role="switch" aria-checked="${!b.off}" data-a="uzem">${U.shopOpen}</button><p class="halk">${b.sold ? U.shopSold(ft(b.sold)) : U.shopNone}</p>`;
    if (B.when) h += `${Object.entries(B.when).map(([g, i]) => `<p>${U.fruitDay(L.qty(Math.round(B.out[g] * (1 + ((b.lvl || 1) - 1) * LEVEL.fruit) * 10) / 10, g), L.seasons[i])}</p>`).join('')}<p class="halk">${Object.values(B.when).includes(s.season) ? U.fruitNow : U.fruitLater}</p>`;
    if (B.proc) { const r = s.recipe(b), keys = Object.keys(B.proc); if (keys.length > 1) h += `<h3>${U.product}</h3><div class="valaszt" role="radiogroup" aria-label="${U.product}">${keys.map(k => this.radio('rec-' + k, 'recept', k, k === r.good, GOODS[k].name, this.recipe(B.proc[k], k))).join('')}</div>`; else h += `<p>${this.recipe(r, r.good)}</p>`; h += `<button class="kapcs" id="uzem" role="switch" aria-checked="${!b.off}" data-a="uzem">${U.running}</button>${b.idle && !b.off ? `<p class="baj-t">${U.idle}</p>` : ''}`; }
    h += this.works(b, m, x);
    if (B.upkeep) h += `<div class="adat"><span>${U.upkeep}</span><b>${ft(s.upkeepOf(b) * s.k.cost)}</b></div>`;
    h += `${this.moveBtn(b)}<button class="gomb m" id="bont" data-a="bont">${B.gift ? U.giftBack : U.demolish(ft(s.salvage(b)))}</button>`; return { t: B.name, h, m, x };
  }
  radio(id, a, v, on, name, note) { return `<button role="radio" id="${id}" data-a="${a}" data-v="${v}" aria-checked="${on}"><b>${name}</b><small>${note}</small></button>`; }
  recipe(r, k) { return L.ui.recipe(Object.entries(r.in).map(([g, q]) => L.qty(q, g)).join(' + '), L.qty(r.out, k)); }
  // hol tart a raktár: állapotjel, százalék, és kérésre a teljes lista
  storeMood() { const s = this.sim, p = s.used / s.capacity * 100, i = p < 50 ? 0 : p < 75 ? 1 : p < 90 ? 2 : p < 99 ? 3 : 4; return { p: Math.round(p), i, face: ['😄', '🙂', '😟', '😰', '😵'][i] }; }
  storeMeter() { const { p } = this.storeMood(); return { rak: [Math.min(100, p), p > 89] }; }
  store(list) {
    const s = this.sim, U = L.ui, q = this.storeMood(), l = Object.keys(s.stock).filter(k => GOODS[k] && s.stock[k] > 0.05).sort((a, b) => s.stock[b] * (BULK[b] || 1) - s.stock[a] * (BULK[a] || 1));
    return `<div class="raktar"><i aria-hidden="true">${q.face}</i><p><b>${U.fill(q.p)}</b> ${U.fillWords[q.i]}</p></div>${meter('rak', U.granary)}<p class="halk">${U.storage(s.used, s.capacity)}</p>${list ? `<h3>${U.storeList}</h3>${l.length ? `<ul class="keszlet">${l.map(k => `<li>${this.img(k)}<b>${GOODS[k].name}</b><span>${L.amount(Math.round(s.stock[k] * 10) / 10, k)}</span></li>`).join('')}</ul>` : `<p>${U.storeEmpty}</p>`}<p class="halk">${U.storeAll}</p>` : ''}`;
  }
  // szőlőhegy, erdő, halastó: a saját állapota és teendői
  piece(b, m) {
    const s = this.sim, id = b.type, P = PIECES[id], p = b.p, U = L.ui; let h = '';
    if (id === 'szolo') {
      const pick = s.season === 2 && s.dayOfSeason > P.from && s.dayOfSeason <= P.to, c = s.careCost(); m.all = [p.health, p.health < 60];
      h += meter('all', U.vines) + `<p class="halk">${pick ? U.picking : s.season === 3 ? U.vinesRest : p.care ? U.pruned : s.season < 2 ? U.pruneHint : U.unpruned}</p>`; if (!p.care && s.season < 2) h += `<button class="gomb" id="metsz" data-a="metsz" ${s.money < c ? 'disabled' : ''}>${ico('ollo')}${U.prune(ft(c))}</button>`;
      if (p.must) h += `<p>${U.must(p.must)}</p>`; h += `<button class="kapcs" id="borkap" role="switch" aria-checked="${p.wine}" data-a="borkap">${U.makeWine}</button>`;
    } else if (id === 'erdo') { m.all = [p.health, p.health < 40]; h += `${meter('all', U.forest)}<h3>${U.logging}</h3><div class="valaszt" role="radiogroup" aria-label="${U.logging}">${U.forestModes.map(([n, t], i) => this.radio('em-' + i, 'erdomod', i, p.mode === i, n, t)).join('')}</div>`; }
    else { const max = s.fishMax(b); m.all = [p.fish / max * 100]; h += `${meter('all', U.fish)}<p class="halk">${p.fish || s.season !== 3 ? U.fishHint : U.noFish} ${U.fishMax(max)}</p>` + (p.fish ? `<button class="gomb" id="halasz" data-a="halasz" ${p.fish < 20 ? 'disabled' : ''}>${ico('hal')}${U.catchFish(p.fish)}</button>` : `<button class="gomb" id="telepit" data-a="telepit" ${s.season === 3 || s.money < P.fry ? 'disabled' : ''}>${U.stockFish(ft(P.fry))}</button>`); }
    return h;
  }
  // napló: Nagyapa levele és a fejezet céljai
  p_naplo() { return this.g.together.panel(); }
  goalsTab() {
    const s = this.sim, U = L.ui, c = s.chapter, S = L.story[c - 1], l = s.goalsNow();
    return { m: { tort: [s.done.length / GOALS.length * 100] }, h: `<div class="level"><h3>${c > CHAPTERS ? S.title : U.chapter(c, S.title)}</h3><p>${S.text}</p><p class="alairas">${U.sign}</p></div>${c > CHAPTERS ? `<p>${U.freePlay}</p>` : `<ul class="celok">${l.map(g => { const ok = s.done.includes(g.id); return `<li class="${ok ? 'megvan' : ''}">${ico(ok ? 'pipa' : 'cel')}<b>${g.text}</b><small>${g.hint} ${U.reward(ft(g.reward))}</small></li>`; }).join('')}</ul>`}${meter('tort', U.storyDone)}${s.fair ? `<button class="gomb" id="vasarba" data-a="lap" data-v="vasar">${ico('zaszlo')}${U.openFair}</button>` : ''}${s.fest ? `<button class="gomb" id="unnepbe" data-a="lap" data-v="unnep">${ico('unnep')}${U.festOpen(U.festNames[s.fest.id])}</button>` : ''}<div class="ket">${this.handsBtn()}${s.fest ? '' : `<button class="gomb m" id="unnepek" data-a="lap" data-v="unnep">${ico('unnep')}${U.fest}</button>`}</div>` };
  }
  folkTab() {
    const s = this.sim, U = L.ui; return { h: `<p class="halk">${U.folkNone.split('. ').at(-1)}</p>${Object.keys(s.folk).length ? Object.keys(FOLK).filter(k => s.folk[k]).map(k => { const q = s.folk[k], a = s.ask(k); return `<button class="szomszed" id="sz-${k}" data-a="szomszed" data-v="${k}">${this.img('f_' + k)}<b>${L.folk[k].name}</b>${this.hearts(k)}<small>${!a ? U.folkDone : q.on ? `${this.need(a)}, ${L.num(Math.floor(s.askDone(k)))} / ${a.n}` : U.folkIdle}</small></button>`; }).join('') : `<p class="halk">${U.folkNone}</p>`}` };
  }
  handsBtn() { const s = this.sim, U = L.ui; return `<button class="gomb m" id="munkasok" data-a="lap" data-v="munkasok">${ico('munkas')}${U.hands} (${s.hands.length} / ${s.maxHands})</button>`; }
  // napszámosok: ki mit csinál, felvétel
  p_munkasok() {
    const s = this.sim, U = L.ui, full = s.hands.length >= s.maxHands, now = h => s.money < 0 ? U.handsBroke : U.jobs[h.job][1];
    return { t: U.hands, h: `<p>${U.handsText}</p>${s.hands.map(h => `<div class="gepsor munkas"><div class="adat"><span>${ico('munkas')}${L.hands[h.who]}</span><b>${U.handDay(ft(s.wage(h.job)))}</b></div><small>${now(h)}</small><div class="ket"><label for="mu-${h.id}"><span class="rejtett">${U.handSwitch}</span><select id="mu-${h.id}" data-a="munka-${h.id}">${Object.entries(U.jobs).map(([k, [n]]) => `<option value="${k}" ${k === h.job ? 'selected' : ''}>${n}</option>`).join('')}</select></label><button class="gomb m" id="ki-${h.id}" data-a="kirug" data-v="${h.id}">${U.handFire}</button></div></div>`).join('')}<p class="halk">${U.handsHave(s.hands.length, s.maxHands)}. ${full && s.maxHands < WORK.max.at(-1) ? U.handsFull : ''}</p><div class="valaszt">${Object.entries(U.jobs).map(([k, [n, t]]) => `<button id="fel-${k}" data-a="felfogad" data-v="${k}" ${full || s.money < WORK.hire ? 'disabled' : ''}><b>${n}: ${U.handHire(ft(WORK.hire))}</b><small>${t} ${U.handDay(ft(s.wage(k)))}.</small></button>`).join('')}</div>` };
  }
  // ünnepek: a mostani és a következők
  p_unnep() {
    const s = this.sim, U = L.ui, q = s.fest, F = q && FEST[q.id], money = id => id === 'karacsony', val = (id, n) => money(id) ? ft(n) : n, img = id => this.img('b_' + FEST[id].gift, BUILDINGS[FEST[id].gift].name), prize = id => U.festPrize(BUILDINGS[FEST[id].gift].name, ft(FEST[id].reward));
    const next = Object.keys(FEST).filter(id => id !== q?.id).sort((a, b) => { const d = id => (FEST[id].season * SEASON_DAYS + FEST[id].from - 1 - s.day % (SEASON_DAYS * 4) + SEASON_DAYS * 4) % (SEASON_DAYS * 4); return d(a) - d(b); });
    return { t: q ? U.festNames[q.id] : U.fest, m: q ? { unn: [Math.min(100, q.n / F.need * 100)] } : {}, x: q ? { unnsz: `${val(q.id, Math.min(q.n, F.need))} / ${val(q.id, F.need)}` } : {}, h: `${q ? `<div class="arc">${img(q.id)}<div><p>${U.festText[q.id](val(q.id, F.need))}</p><small>${U.festLeft(q.left)}</small></div></div>${F.goods ? `<p class="anyag">${F.goods.map(k => this.img(k, GOODS[k].name)).join('')}</p>` : ''}<div class="adat"><span>${q.done ? U.festDone : prize(q.id)}</span><b id="unnsz"></b></div>${meter('unn', U.progress)}<h3>${U.fest}</h3>` : ''}${next.map(id => `<div class="szomszed">${img(id)}<b>${U.festNames[id]}</b><small>${U.festSoon(L.seasons[FEST[id].season], FEST[id].from)}. ${prize(id)}</small></div>`).join('')}` };
  }
  p_jelzes() { return this.g.net ? this.g.together.signs() : null; }
  p_farmok() { return this.g.lobby.farms(); }
  // mi az új, és mit könnyű nem észrevenni
  news() {
    const d = $('ablak'), U = L.ui, g = this.g, show = (k, id) => () => { this.open(k); if (id) $(id)?.scrollIntoView({ block: 'center' }); }, tab = k => () => g.together.show(k), build = (k, id) => () => { this.btab = k; show('epit', id)(); }, go = { tasks: ['lista', tab('feladat')], signs: ['jelzes', g.net && show('jelzes')], home: ['haz', () => g.home.open()], race: ['kupa', tab('verseny')], trade: ['csavar', tab('mester')], pets: ['mancs', tab('kedvenc')], estate: ['mag', build('birtok')], orchards: ['level', build('kert')], shops: ['csavar', build('uzem')], animals: ['sziv', build('allat')], machines: ['gep', show('gep', 'vm-balazo')], hands: ['munkas', show('munkasok')], call: ['csengo', g.net && (() => this.open('menu', 'jatekosok'))], fest: ['unnep', show('unnep')], farms: ['farmok', show('farmok')], notify: ['csengo', g.net && (() => this.open('menu', 'ertes'))], quarry: ['balta', build('birtok', 'b-banya')], parts: ['csavar', show('gep')], land: ['elado', () => g.showLand()], move: ['mozgat', show('epit')] };
    d.innerHTML = `<div class="fej"><h2>${U.news}</h2></div><div class="test gorgo"><p>${U.newsText}</p><div class="hirek">${Object.entries(U.newsList).map(([k, [t, p]]) => `<div>${ico(go[k][0])}<div><b>${t}</b><small>${p}</small></div>${go[k][1] ? `<button class="gomb m" data-h="${k}">${U.newsGo}</button>` : ''}</div>`).join('')}</div><div class="ket ragad" style="grid-template-columns:1fr"><button class="gomb" id="igen">${U.gotIt}</button></div></div>`;
    $('igen').onclick = () => d.close(); for (const b of d.querySelectorAll('[data-h]')) b.onclick = () => { d.close(); if (g.rig.mode !== 'szabad') g.camera('szabad'); go[b.dataset.h][1](); }; d.onclose = null; d.showModal(); d.querySelector('.gorgo').scrollTop = 0;
  }
  hearts(id) { const n = this.sim.folk[id]?.n || 0, max = FOLK[id].asks.length; return `<span class="szivek" role="img" aria-label="${L.ui.hearts(n, max)}">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'tele' : ''}">${ico('sziv')}</i>`).join('')}</span>`; }
  need(a) { return a.act ? L.deeds[a.act](a.n) : L.qty(a.n, a.good); }
  p_szomszed(id) {
    const s = this.sim, U = L.ui, F = L.folk[id], q = s.folk[id]; if (!q) return null; const a = s.ask(id), n = q.n, d = s.askDone(id), ok = a && q.on && d >= a.n;
    let h = `<div class="arc">${this.img('f_' + id)}<div><small>${F.role}</small>${this.hearts(id)}</div></div><p class="idezet">${!a ? F.last : q.on ? F.asks[n] || L.folkAgain[a.good ? 'good' : 'act'] : U.folkIdle}</p>`;
    if (a && q.on) h += `<div class="adat"><span>${this.need(a)}</span><b id="szamlal"></b></div>${meter('ker', U.progress)}<button class="gomb" id="segit" data-a="segit" data-v="${id}" ${ok ? '' : 'disabled'}>${ico('sziv')}${a.good ? U.giveIt : U.tellIt}, ${ft(s.askPay(id))}</button>`;
    if (a?.good && q.on && !ok) h += `<p class="halk">${U.setAside}</p>`;
    return { t: F.name, h: h + `<p class="${n >= FRIEND ? 'jo-t' : 'halk'}">${n >= FRIEND ? U.perkOn(F.perk) : U.perkAt(FRIEND, F.perk)}</p>`, m: a && q.on ? { ker: [d / a.n * 100] } : {}, x: a && q.on ? { szamlal: `${L.num(Math.floor(d * 10) / 10)} / ${a.n}` } : {} };
  }
  p_vasar() {
    const s = this.sim, U = L.ui, f = s.fair; if (!f) return null;
    if (f.rank) return { t: U.fairTitle, h: `<h3>${U.fairRank(f.rank)}</h3><ol class="rang">${f.table.map(q => `<li class="${q.who < 0 ? 'en' : ''}"><b>${q.who < 0 ? U.fairYou : L.rivals[q.who]}</b><span>${U.fairPts(q.p)}</span></li>`).join('')}</ol><p class="halk">${U.fairInfo(Math.max(1, f.left))}</p>` };
    const have = Object.keys(GOODS).filter(k => (s.stock[k] || 0) >= s.showNeeds(k)).sort((a, b) => (FAIR.points[b] || 14) - (FAIR.points[a] || 14)); for (const k of this.show) if (!have.includes(k)) this.show.delete(k);
    return { t: U.fairTitle, h: `<p>${U.fairInfo(Math.max(1, f.left))}</p><p class="halk">${U.fairPick} ${U.fairPrize}</p>${have.length ? `<div class="racs">${have.map(k => `<button class="kartya pipas" id="n-${k}" role="checkbox" aria-checked="${this.show.has(k)}" data-a="nevez" data-v="${k}" ${!this.show.has(k) && this.show.size >= 3 ? 'disabled' : ''}>${this.img(k)}<b>${GOODS[k].name}</b><small>${L.amount(s.showNeeds(k), k)}, ${U.fairPts(FAIR.points[k] || 14)}</small></button>`).join('')}</div><button class="gomb ragad" id="nevezes" data-a="nevezes" ${this.show.size ? '' : 'disabled'}>${ico('zaszlo')}${U.fairEnter(this.show.size)}</button>` : `<p>${U.fairNothing}</p>`}` };
  }
  state(m) { return L.ui.machineStates[m.fix ? (m.broken ? 'javit' : m.up ? 'fejleszt' : 'szerviz') : m.broken ? 'rossz' : m.waiting ? 'var' : m.refill > 0 ? 'tankol' : m.state]; }
  // kis kártya a vezetett, a követett vagy a megérintett gépről: munka közben is látszik az állapota
  machine() {
    const g = this.g, s = this.sim, U = L.ui, e = $('gepkartya'), drv = g.life?.driving, m = drv || (g.rig.mode === 'gep' ? g.target : s.machines.find(q => q.id === this.card)); e.hidden = !m || !g.playing || !!this.panel; if (e.hidden) return;
    const f = m.field || (drv && m.on) || null, name = this.mname(m), stop = m.field && !drv && !g.visit, key = [m.id, !!stop, !!drv, name, g.visit ? 1 : 0].join();
    if (e.dataset.k !== key || !e.firstChild) {      // csak a gép vagy a gombok változásakor épül újra, hogy érintés közben ne cserélődjön ki
      e.dataset.k = key; e.innerHTML = `<div class="gkfej"><span class="gkarc"></span><p><b>${name}</b><small></small></p>${drv ? '' : `<button id="gkzar" aria-label="${U.close}">${ico('zar')}</button>`}</div>${meter('gka', U.condition)}${meter('gku', U.fuel)}${g.visit ? '' : `<div class="ket">${stop ? `<button class="gomb m" id="gkall">${ico('all')}${U.stopWork}</button>` : ''}<button class="gomb m" id="gktobb">${U.details}</button></div>`}`;
      const on = (id, fn) => { if ($(id)) $(id).onclick = fn; }; on('gkzar', () => { this.card = null; if (g.rig.mode === 'gep') g.camera('szabad'); this.machine(); }); on('gkall', () => { const q = s.machines.find(o => o.id === m.id)?.field; if (q) g.cmd('allj', [q.id, true], () => g.sound.play('click')); }); on('gktobb', () => this.open('gep', m.id));
    }
    const pc = f?.job ? this.jobPct(f) : 0, t = (drv ? U.youDrive : this.state(m)) + (pc ? `, ${pc}%` : ''), [arc, why] = this.feel(m), set = (q, v) => { if (q.textContent !== v) q.textContent = v; };
    set(e.querySelector('.gkarc'), arc); e.querySelector('.gkarc').title = why; set(e.querySelector('small'), t);
    for (const [id, v, bad] of [['gka', 100 - m.wear, m.wear > 60], ['gku', Math.max(0, m.tank) / s.tankOf(m) * 100, m.tank < s.tankOf(m) * 0.15]]) { const q = $('m-' + id); q.style.width = `${v}%`; q.className = bad ? 'rossz' : ''; set($('t-' + id), `${Math.round(v)}%`); }
  }
  // hogy érzi magát egy gép
  feel(m) { const F = L.ui.feel; return m.fix ? (m.up ? ['😎', F.up] : ['🩹', F.fix]) : m.broken ? ['🤕', F.broken] : m.refill > 0 || m.tank < this.sim.tankOf(m) * 0.12 ? ['⛽', F.fuel] : m.waiting ? ['🙄', F.wait] : m.wear > 75 ? ['🥵', F.worn] : m.wear > 45 ? ['😓', F.tired] : m.state === 'all' ? ['😴', F.rest] : ['😄', F.good]; }
  // évszakváltáskor nagy kártya: mit érdemes és mit nem lehet most csinálni
  season(k) {
    const e = $('evszak'), [t, sub, l] = L.ui.seasonCard[k]; if (document.body.classList.contains('foto')) return; const R = Math.random, P = [['🌸', '🌷', '🌱', '🦋'], ['☀️', '🌻', '🐝', '✨'], ['🍂', '🍁', '🎃', '🌾'], ['❄️', '❄️', '⛄', '❅']][k];
    const fall = Array.from({ length: innerWidth < 820 ? 26 : 46 }, (_, i) => `<i style="left:${(i * 61.8) % 100}%;font-size:${18 + R() * 30 | 0}px;animation-duration:${(3.5 + R() * 4).toFixed(1)}s;animation-delay:${(R() * 2.6).toFixed(1)}s;--x:${(R() * 24 - 12).toFixed(0)}vw">${P[i % 4]}</i>`).join('');
    this.g.sound.play('evszak'); e.className = 'ev' + k; e.innerHTML = `<span class="eso" aria-hidden="true">${fall}</span><b class="sugar" aria-hidden="true"></b><div><h2 aria-label="${t}">${[...t].map((c, i) => `<span aria-hidden="true" style="animation-delay:${(0.15 + i * 0.09).toFixed(2)}s">${c}</span>`).join('')}</h2><p>${sub}</p><ul>${l.map(q => `<li>${q}</li>`).join('')}</ul></div>`; e.hidden = false; e.onclick = () => { e.hidden = true; };
    clearTimeout(this.et); this.et = setTimeout(() => { e.hidden = true; }, k === 3 ? 10000 : 7500);
  }
  letter(n) { const S = L.story[n - 1], U = L.ui; this.ask(S.title, `${S.text}</p><p class="alairas">${U.sign}`, U.gotIt, () => this.g.read(n), '', null, true); }
  p_epit() {
    const s = this.sim, ch = s.chapter, U = L.ui, tab = this.btab, card = ([k, B]) => { const free = s.gifts[k] > 0, full = s.full(k), lock = !free && (B.ch || 0) > ch, c = s.buildCost(k), n = s.buildings.filter(b => b.type === k).length; return `<button class="kartya" id="b-${k}" data-a="epit" data-v="${k}" ${s.money < c || lock || full || (B.gift && !free) ? 'disabled' : ''}>${this.img('b_' + k)}<b>${B.name}${n && !B.deco ? ` <i class="darab">${n}</i>` : ''}</b><span class="ar">${full ? U.haveOne : free ? U.giftHave(s.gifts[k]) : B.gift ? U.giftNone : lock ? U.fromChapter(B.ch) : ft(c)}</span>${lock || full || free || B.gift ? '' : this.mats(s.matOf(B))}<small>${B.info}</small>${B.days && !free ? `<small>${U.buildDays(B.days)}</small>` : ''}</button>`; };
    const E = Object.entries(BUILDINGS).filter(([k, B]) => !B.wild && tabOf(k, B) === tab), grid = l => `<div class="racs">${l.join('')}</div>`, road = `<button class="kartya" id="b-ut" data-a="ut">${this.img('b_ut')}<b>${U.road}</b><span class="ar">${U.perTile(ft(COST.roadTile))}</span><small>${U.roadInfo}</small></button>`;
    const costs = PLOTS.flatMap((_, p) => s.canLand(p) ? [s.landCost(p)] : []), land = `<button class="kartya" id="b-fold" data-a="foldek" ${costs.length ? '' : 'disabled'}>${this.img('b_fold')}<b>${U.landShop}</b><span class="ar">${costs.length ? U.landFrom(ft(Math.min(...costs))) : s.lands.length < PLOTS.length ? U.landNone : U.landAll}</span><small>${U.landText}</small></button>`;
    return { t: U.build, h: `${this.tabs('epf', 'btab', BUILD_TABS, U.buildTabs, tab)}${this.stockLine()}${grid([...(tab === 'szolg' ? [road] : tab === 'birtok' ? [land] : []), ...E.filter(e => !e[1].gift).map(card)])}${tab === 'disz' ? `<h3>${U.gifts}</h3>${grid(E.filter(e => e[1].gift).map(card))}` : ''}<p class="halk">${U.matHint}</p><button class="gomb m" id="mozgatas" data-a="mozgatas">${ico('mozgat')}${U.move}</button>` };
  }
  tabs(id, a, icons, names, on, count = {}) { return `<div class="fulek racsos" role="tablist">${Object.keys(icons).map(k => `<button role="tab" id="${id}-${k}" data-a="${a}" data-v="${k}" aria-selected="${on === k}">${ico(icons[k])}${names[k]}${count[k] ? `<em>${count[k]}</em>` : ''}</button>`).join('')}</div>`; }
  // egyforma gépek sorszáma: a vásárlás sorrendje fajtánként
  mno(m) { return this.sim.machines.filter(q => q.type === m.type).indexOf(m) + 1; }
  mname(m) { return L.ui.machineNo(MACHINES[m.type].name, this.mno(m)); }
  // o nélkül a gépek képei, o-val egyetlen gép lapja
  p_gep(o) {
    const s = this.sim, U = L.ui, m = o && s.machines.find(q => q.id === o); if (o && !m) return null;
    if (!m) return { t: U.machines, h: `<p class="halk">${U.machinePick}</p><div class="racs gepek">${s.machines.map(q => `<button class="kartya ${q.broken && !q.fix ? 'bajos' : ''}" id="g-${q.id}" data-a="geplap" data-v="${q.id}">${this.img('m_' + q.type)}<i class="hangulat" aria-hidden="true">${this.feel(q)[0]}</i><b>${this.mname(q)}</b><small>${this.state(q)}</small></button>`).join('')}</div><h3>${U.newMachines}</h3><div class="racs">${Object.entries(MACHINES).map(([k, M]) => { const n = s.machines.filter(q => q.type === k).length, full = n >= M.max; return `<button class="kartya" id="vm-${k}" data-a="gepvesz" data-v="${k}" ${full || s.money < M.cost ? 'disabled' : ''}>${this.img('m_' + k)}<b>${M.name}</b><span class="ar">${full ? U.noRoom : ft(M.cost)}</span><small>${M.info}</small><small>${U.owned(n, M.max)}</small></button>`; }).join('')}</div><p class="halk">${U.wearHint}</p>` };
    const i = m.id, M = MACHINES[m.type], x = m.fix ? { gf: this.left(m.fix) } : {}, [face, why] = this.feel(m), stop = m.field && (m.field.job === 'sow' ? U.stopSow : m.field.job === 'harvest' ? U.stopHarvest : U.stopWork);
    const act = m.fix ? '<p class="halk" id="gf"></p>' : m.broken ? `<div class="ket"><button class="gomb m" id="jav" data-a="javit" data-v="${i}">${U.repair(BREAK.days, ft(s.repairCost(m)))}</button><button class="gomb" id="gyors" data-a="gyors" data-v="${i}">${U.repairFast(1, ft(s.repairCost(m, true)))}</button></div>` : m.wear > 12 ? `<button class="gomb m" id="szerv" data-a="szerviz" data-v="${i}" ${m.state === 'all' && s.money >= s.serviceCost(m) ? '' : 'disabled'}>${U.service(ft(s.serviceCost(m)))}</button>` : '';
    const parts = Object.keys(PARTS).map(k => { const l = m.parts[k], c = s.upgradeCost(m, k), cap = l >= s.partCap; return `<button id="al-${k}" data-a="fejleszt" data-v="${i}:${k}" title="${L.partInfo[k]}" ${c && !m.broken && !m.fix && m.state === 'all' && !cap && s.money >= c ? '' : 'disabled'}>${partIco(k, m.type)}<b>${L.partName(k, m.type)}</b><i class="potty" role="img" aria-label="${U.level(l)}">${Array.from({ length: UPGRADE.top }, (_, q) => `<u class="${q < l ? 'tele' : m.up === k && q === l ? 'most' : ''}"></u>`).join('')}</i><em>${!c ? U.partTop : cap ? U.partShed(l) : U.partUp(ft(c), s.upgradeDays(m, k))}</em></button>`; }).join('');
    return { t: this.mname(m), x, m: { gal: [100 - m.wear, m.wear > 60], guz: [Math.max(0, m.tank) / s.tankOf(m) * 100, m.tank < s.tankOf(m) * 0.15] }, h: `<div class="gepkep">${this.img('m_' + m.type)}<p><i aria-hidden="true">${face}</i><b class="${m.broken && !m.fix ? 'baj-t' : ''}">${this.state(m)}</b><small>${why}</small></p></div><p class="halk">${M.info}</p>${meter('gal', U.condition)}${meter('guz', U.fuel)}${m.field ? `<button class="gomb m" id="alljg" data-a="allj" data-v="${m.field.id}">${ico('all')}${stop}</button>` : ''}${act}<h3>${U.partsOf}</h3><div class="alkatreszek">${parts}</div><p class="halk">${U.partHint} ${U.partCap(s.partCap)}</p><details class="alkinfo"><summary>${U.partWhat}</summary>${Object.keys(PARTS).map(k => `<p>${partIco(k, m.type)}<span><b>${L.partName(k, m.type)}</b>${L.partInfo[k]}</span></p>`).join('')}</details><div class="ket"><button class="gomb m" id="kovet" data-a="kovet" data-v="${i}">${ico('gep')}${U.followIt}</button><button class="gomb m" id="mindgep" data-a="lap" data-v="gep">${U.allMachines}</button></div>` };
  }
  p_piac() {
    const s = this.sim, U = L.ui, keys = Object.keys(GOODS).sort((a, b) => (s.stock[b] || 0) * s.price(b) - (s.stock[a] || 0) * s.price(a)), have = keys.filter(k => (s.stock[k] || 0) > 0), rest = keys.filter(k => !have.includes(k));
    const line = k => { const h = s.prices[k].hist, lo = Math.min(...h) * 0.98, hi = Math.max(...h) * 1.02, up = h[h.length - 1] >= h[Math.max(0, h.length - 4)]; return `<svg class="gorbe" viewBox="0 0 78 34" preserveAspectRatio="none" role="img" aria-label="${U.spark(h.length, up)}"><polyline points="${h.map((v, i) => `${(i / (h.length - 1) * 78).toFixed(1)},${(34 - (v - lo) / (hi - lo) * 34).toFixed(1)}`).join(' ')}" fill="none" stroke="${up ? '#3049a6' : '#d0331f'}" stroke-width="2.500" stroke-linejoin="round"/></svg>`; };
    const row = (k, sell) => { const G = GOODS[k], q = s.stock[k] || 0, half = Math.max(1, Math.floor(q / 2)), p = s.price(k), d = Math.round((p / G.price - 1) * 100), gl = Math.round((1 - s.glut(k)) * 100); return `<div class="aru">${this.img(k)}<div><b>${G.name}${sell ? `, ${L.amount(q, k)}` : ''}</b><small>${L.per(p, k)}, ${d > 4 ? U.dearer(d) : d < -4 ? U.cheaper(-d) : U.average}${gl > 7 ? `<span class="baj-t">${U.glut(gl)}</span>` : ''}</small></div>${line(k)}${sell ? `<div class="ket"><button class="gomb m" id="f-${k}" data-a="elad" data-v="${k}:${half}">${U.sellHalf(ft(s.quote(k, half).total))}</button><button class="gomb" id="o-${k}" data-a="elad" data-v="${k}:${q}">${U.sellAll(ft(s.quote(k, q).total))}</button></div>` : ''}</div>`; };
    return { t: U.market, h: `${s.fair ? `<button class="gomb" id="vasarba" data-a="lap" data-v="vasar">${ico('zaszlo')}${U.openFair}</button>` : ''}${this.store()}${have.length ? have.map(k => row(k, true)).join('') : `<p>${U.nothing}</p>`}<h3>${U.materials}</h3><div class="ket">${MATERIAL.flatMap(k => [10, 40].map(q => `<button class="gomb m" id="bv-${k}-${q}" data-a="vesz" data-v="${k}:${q}" ${s.money < s.buyPrice(k, q) || s.capacity - s.used < 1 ? 'disabled' : ''}>${this.img(k, GOODS[k].name)}${U.buyMat(q, k, ft(s.buyPrice(k, q)))}</button>`)).join('')}</div><h3>${U.otherPrices}</h3>${rest.map(k => row(k)).join('')}`, m: this.storeMeter() };
  }
  ordersTab() {
    const s = this.sim, U = L.ui; return { h: (s.orders.length ? s.orders.map(o => { const q = s.stock[o.good] || 0, ok = q >= o.qty; return `<div class="aru" style="grid-template-columns:46px minmax(0,1fr) auto">${this.img(o.good)}<div><b>${L.qty(o.qty, o.good)}</b><small>${esc(U.daysLeft(L.customers[o.who], o.left))}</small><small>${U.inStock(q, o.good)}</small></div><b>${ft(s.orderPay(o))}</b><div class="ket" style="grid-template-columns:1fr"><button class="gomb ${ok ? '' : 'm'}" id="r-${o.id}" data-a="teljesit" data-v="${o.id}" ${ok ? '' : 'disabled'}>${ok ? U.deliver : U.missing(o.qty - q, o.good)}</button></div></div>`; }).join('') : `<p>${U.noOrders}</p>`) + `<div class="adat"><span>${U.reputation}</span><b>${L.num(s.reputation)} / 5</b></div><p class="halk">${U.repHint}</p>` };
  }
  p_bank() {
    const s = this.sim, U = L.ui, e = Object.entries(s.ledger).sort((a, b) => b[1] - a[1]), mx = Math.max(1, ...e.map(x => Math.abs(x[1]))), sum = e.reduce((a, x) => a + x[1], 0);
    return { t: U.bank, h: `<div class="adat" style="border:0;padding:0"><span>${U.loan}</span><b>${ft(s.loan)} / ${ft(LOAN.max)}</b></div><div class="adat"><span>${U.interest}</span><b>${ft(s.loan * LOAN.daily)}</b></div><div class="adat"><span>${U.fixedCost}</span><b>${ft(s.dailyCost())}</b></div><p class="halk">${U.fixedCostHint}</p><button class="kapcs" id="biztos" role="switch" aria-checked="${s.insured}" data-a="biztos"><span>${U.insurance(ft(s.premium()))}</span></button><p class="halk">${U.insuranceHint}</p><div class="adat"><span>${U.difficulty}</span><b>${U.diff[s.diff][0]}</b></div><div class="ket"><button class="gomb m" id="felvesz" data-a="felvesz" ${s.loan >= LOAN.max ? 'disabled' : ''}>${U.borrow(ft(LOAN.step))}</button><button class="gomb" id="torleszt" data-a="torleszt" ${!s.loan || s.money <= 0 ? 'disabled' : ''}>${U.repay(ft(Math.min(LOAN.step, s.loan, Math.max(0, s.money))))}</button></div><h3>${U.thisSeason((sum >= 0 ? '+' : '−') + ft(Math.abs(sum)))}</h3><div class="oszlop">${e.map(([k, v]) => `<div class="${v < 0 ? 'ki' : ''}">${L.ledger[k] ?? esc(k)}<i style="width:${Math.max(3, Math.abs(v) / mx * 100)}%"></i><b>${v > 0 ? '+' : '−'}${ft(Math.abs(v))}</b></div>`).join('') || '<p class="halk">${U.noMoves}</p>'}</div>` };
  }
  // beállítások: a főlapon csak a témák, mindegyik a saját lapján
  p_menu(o) {
    const g = this.g, s = this.sim, net = g.net, visit = g.visit, U = L.ui, K = U.kozos, opt = { ...g.opt, nyelv: L.code, hangok: g.sound.on }, sw = (id, n) => `<button class="kapcs" id="o-${id}" role="switch" aria-checked="${!!opt[id]}" data-a="opt" data-v="${id}">${n}</button>`, sel = (id, n, l) => `<label for="o-${id}">${n}<select id="o-${id}" data-a="sel-${id}">${Object.entries(l).map(([v, t]) => `<option value="${v}" ${opt[id] === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
    const has = { jatekosok: !!net, ertes: !!net, farm: !visit, hang: true, nyelv: true, ment: !visit && (!net || net.host) && !s.daily, sugo: true };
    if (!o || !has[o]) return { t: U.settings, h: `<div class="menulista">${Object.keys(SETTINGS).filter(k => has[k]).map(k => `<button id="me-${k}" data-a="beall" data-v="${k}">${ico(SETTINGS[k])}<b>${U.set[k][0]}</b><small>${k === 'jatekosok' ? (net.live ? K.online(net.people.filter(p => p.on).length) : K.waiting) : k === 'nyelv' ? L.label : k === 'farm' && s.name ? esc(s.name) : U.set[k][1]}</small></button>`).join('')}</div>${net ? `<button class="gomb m" id="kilep" data-a="kilep">${K.leave}</button>` : ''}` };
    const back = `<button class="vissza" id="visszabe" data-a="beall" data-v="">${ico('x1')}${U.setBack}</button>`, h = {
      jatekosok: () => g.lobby.players(), ertes: () => g.lobby.notices(),
      farm: () => `<label for="tanyanev2">${U.farmName}<input id="tanyanev2" data-a="nev" maxlength="24" autocomplete="off" value="${esc(s.name || '')}" placeholder="${U.title}" ${net && !net.host ? 'disabled' : ''}></label><div class="adat"><span>${U.landscape}</span><b>${U.lands[s.map[1]][0]}${s.map[0] ? `, ${s.map[0]}` : ''}</b></div><div class="adat"><span>${U.difficulty}</span><b>${U.diff[s.diff][0]}</b></div>${net ? `<div class="farmkod"><small>${K.code}</small><b>${net.code}</b></div><p class="halk">${K.rules}</p>` : s.daily ? `<button class="gomb m" id="feladom" data-a="feladom">${U.ownFarm}</button>` : `<p>${U.shareText}</p><button class="gomb" id="meghiv" data-a="meghiv">${U.shareFarm}</button>`}${s.daily ? '' : `<button class="gomb m" id="farmokba" data-a="lap" data-v="farmok">${ico('farmok')}${K.falu}</button>`}`,
      hang: () => `${sw('hangok', U.soundOn)}${sw('zene', U.music)}${sw('dof', U.dof)}${sw('vagas', U.cuts)}${sel('napszak', U.daytime, U.daytimes)}${sel('grafika', U.graphics, U.levels)}<p class="halk">${U.grassNote}</p>`,
      nyelv: () => sel('nyelv', U.language, Object.fromEntries(Object.values(LANGS).map(l => [l.code, l.label]))),
      ment: () => net ? `<p class="halk">${K.mentText}</p><button class="gomb" id="mentesek" data-a="mentesek">${K.mentShow}</button>` : `<p>${U.savingText}</p><label for="kod">${U.code}<textarea id="kod" rows="3" spellcheck="false" placeholder="${U.codeHint}"></textarea></label><div class="ket"><button class="gomb m" id="kodki" data-a="kodki">${U.codeCopy}</button><button class="gomb m" id="kodbe" data-a="kodbe">${U.codeLoad}</button></div><button class="gomb m" id="ujra" data-a="ujra">${U.restart}</button>`,
      sugo: () => `<h3>${U.controls}</h3><p>${U.controlsMouse}</p><p>${U.controlsKeys}</p>${visit ? '' : `<button class="gomb m" id="lepesek" data-a="lepesek">${U.stepsAgain}</button><button class="gomb m" id="hirek" data-a="hirek">${U.news}</button>`}`,
    }[o](); return { t: U.set[o][0], h: back + h };
  }

  act(a, v) {
    const g = this.g, s = this.sim, o = this.panel?.o, U = L.ui, c = (n, args, fn) => g.cmd(n, args, r => { if (r) fn?.(r); this.badge(); this.refresh(); }), snd = k => () => g.sound.play(k), m = +v;
    if (g.net && HOST.has(a) && !g.lobby.allowed(a)) return; if (a.startsWith('e_')) { g.together.do(a.slice(2), v); this.refresh(); return; } if (a.startsWith('p_')) { g.portam.do(a.slice(2), v); this.badge(); this.refresh(); return; } if (a === 'bemegy') return g.home.open();
    if (['hiv', 'ertbe', 'ertki', 'ertk', 'mentesek', 'nyilvanos', 'latogat', 'piacaru', 'piacmenny', 'piacar', 'piacad', 'piacvesz', 'piacvissza'].includes(a)) { if (g.net?.live) g.lobby.do(a, v); this.refresh(); return; } if (a.startsWith('munka-')) { document.activeElement?.blur?.(); c('munka', [+a.slice(6), v], snd('click')); return; }
    ({
      allj: () => { const f = s.fields.find(q => q.id === +v); if (f) c('allj', [f.id, !f.hold], snd('click')); }, vet: () => c('vet', [o.id, v], () => this.toast({ text: U.sowStart(CROPS[v].name), kind: 'jo' })), arat: () => c('arat', [o.id]), auto: () => c('auto', [o.id, !o.auto]), pumpa: () => c('pumpa', [o.id, !o.pumpOn]), ontoz: () => c('ontoz', [o.id]),
      szunt: () => this.ask(U.removeFieldQ, U.removeFieldText, U.removeFieldYes, () => c('szunt', [o.id])),
      ut: () => g.setTool({ kind: 'ut' }), javit: () => c('javit', [m], snd('build')), gyors: () => c('javit', [m, true], snd('build')), szerviz: () => c('szerviz', [m], snd('build')),
      bont: () => BUILDINGS[o.type].gift ? c('bont', [o.id], () => this.open(null)) : this.ask(U.demolishQ(BUILDINGS[o.type].name), o.left ? U.cancelBuildText(ft(s.salvage(o))) : U.demolishText(ft(s.salvage(o))), U.demolishYes, () => c('bont', [o.id], () => { if (this.panel?.o === o) this.open(null); })),
      epit: () => g.setTool({ kind: 'build', type: v }), kovet: () => g.follow(s.machines.find(q => q.id === m)), geplap: () => this.open('gep', m), btab: () => { this.btab = v; $('ptest').scrollTop = 0; }, beall: () => this.open('menu', v || undefined), gepvesz: () => c('gepvesz', [v], snd('build')), lap: () => this.open(v),
      elad: () => { const [k, q] = v.split(':'); c('elad', [k, +q]); }, teljesit: () => c('teljesit', [+v]), felvesz: () => c('felvesz', []), torleszt: () => c('torleszt', []), opt: () => { if (v === 'hangok') { g.toggleSound(); this.sound(); } else g.setOpt(v, !g.opt[v]); }, 'sel-nyelv': () => setLang(v), 'sel-napszak': () => g.setOpt('napszak', v), 'sel-grafika': () => g.setOpt('grafika', v),
      kodki: () => { const c = g.saveCode(); $('kod').value = c; $('kod').select(); navigator.clipboard?.writeText(c).then(() => this.toast({ text: U.codeCopied, kind: 'jo' }), () => this.toast({ text: U.codeSelected, kind: 'hir' })); },
      nev: () => c('nev', [v], () => g.save()), khiv: () => this.copy(g.lobby.link(), U.linkCopied, true), kilep: () => g.goHome(), jelszo: () => g.lobby.secret(), figura: () => g.lobby.figure(), meghiv: async () => { const u = await g.shareLink(); this.copy(u, U.linkCopied, true); }, lepesek: () => { this.open(null); g.guide.start(0, !!g.net); }, feladom: () => { g.save(); g.leaveDaily(); },
      kodbe: () => g.loadCode($('kod').value), ujra: () => g.restart(), szomszed: () => this.open('szomszed', v), segit: () => { const pay = s.askPay(v); c('segit', [v], () => this.toast({ text: U.thanks(L.folk[v].name, ft(pay)), kind: 'jo' })); }, nevez: () => { this.show.has(v) ? this.show.delete(v) : this.show.add(v); }, nevezes: () => c('nevezes', [[...this.show]], r => { this.show.clear(); g.sound.play(r <= 3 ? 'vasar' : 'bad'); }),
      recept: () => c('recept', [o.id, v]), uzem: () => c('uzem', [o.id, !!o.off]), fejleszt: () => { const [i, k] = v.split(':'); c('fejleszt', [+i, k], snd('build')); }, szint: () => c('szint', [o.id], snd('build')), siet: () => c('siet', [o.id], snd('coin')), etet: () => c('etet', [o.id], () => g.sound.play(o.type)), allatvesz: () => c('allatvesz', [o.id], snd('coin')), allatelad: () => c('allatelad', [o.id], snd('coin')),
      vesz: () => { const [k, q] = v.split(':'); c('vesz', [k, +q], snd('coin')); }, fold: () => c('fold', [+v], snd('goal')), irt: () => c('irt', [+v], snd('build')), irtas: () => c('fa', [o.id], () => { g.sound.play('build'); this.open(null); }), foldek: () => g.showLand(), mozgat: () => g.setTool({ kind: 'mozgat', o }), mozgatas: () => g.setTool({ kind: 'mozgat' }), metsz: () => c('metsz', [o.id], snd('build')), borkap: () => c('borkap', [o.id, !o.p.wine]), erdomod: () => c('erdomod', [o.id, +v]), telepit: () => c('telepit', [o.id], snd('coin')), halasz: () => c('halasz', [o.id], snd('goal')),
      aratmind: () => c('aratmind', [], n => { g.sound.play('ripe'); this.toast({ text: U.harvestAllDone(n), kind: 'jo' }); }), felfogad: () => c('felfogad', [v], snd('coin')), kirug: () => { const h = s.hands.find(q => q.id === +v); if (h) this.ask(U.handFireQ(L.hands[h.who]), U.handFireText(ft(WORK.hire)), U.handFire, () => c('kirug', [h.id])); }, hirek: () => this.news(),
      tragya: () => c('tragya', [o.id], snd('build')), felerve: () => c('arat', [o.id, true], snd('ripe')), biztos: () => c('biztos', [!s.insured]),
    })[a]?.();
    this.badge(); this.refresh();
  }
  ask(t, p, yes, fn, no = L.ui.cancel, noFn, must) {            // must: Esc-pel sem kerülhető meg, és a folytatás kapja a fókuszt
    const d = $('ablak'); d.innerHTML = `<div class="fej"><h2>${t}</h2></div><div class="test"><p>${p}</p><div class="ket" ${no ? '' : 'style="grid-template-columns:1fr"'}>${no ? `<button class="gomb m" id="nem">${no}</button>` : ''}<button class="gomb" id="igen">${yes}</button></div></div>`;
    let done = false; $('igen').onclick = () => { done = true; d.close(); fn(); }; if (no) $('nem').onclick = () => { done = true; d.close(); noFn?.(); };
    d.onclose = () => { if (must && !done && !d.open) d.showModal(); }; d.showModal(); if (must) $('igen').focus();
  }

  // új játék: nehézség, táj és térkép választása
  newGame(go, { warn, must, secret } = {}) {
    const d = $('ablak'), U = L.ui, roll = () => 1 + Math.floor(Math.random() * 99999); let diff = 'kozepes', land = '', seed = roll(), done = false;
    d.innerHTML = `<div class="fej"><h2>${U.newGame}</h2></div><div class="test gorgo">${warn ? `<p class="baj-t">${U.newGameText}</p>` : ''}<div class="terkep"><canvas id="kisterkep" width="168" height="168" role="img" aria-label="${U.mapPicture}"></canvas><div><h3 id="tajnev"></h3><p class="halk" id="tajleiras"></p><button class="gomb m" id="masik">${U.otherMap}</button></div></div>
      <label for="taj">${U.landscape}<select id="taj"><option value="">${U.anyLand}</option>${Object.entries(U.lands).map(([k, [n]]) => `<option value="${k}">${n}</option>`).join('')}</select></label><div class="ket"><label for="tanyanev">${U.farmName}<input id="tanyanev" maxlength="24" autocomplete="off" placeholder="${U.title}"></label><label for="kodszam">${U.mapCode}<input id="kodszam" inputmode="numeric" maxlength="5"></label></div>
      ${secret ? `<label for="ujjelszo">${U.kozos.password}<input id="ujjelszo" type="password" minlength="6" maxlength="64" autocomplete="new-password"></label><p class="halk" id="jsugo" role="alert">${U.kozos.passwordWhy}</p>` : ''}<h3>${U.difficulty}</h3><div class="valaszt" role="radiogroup" aria-label="${U.difficulty}">${Object.entries(U.diff).map(([k, [n, t]]) => `<button role="radio" id="d-${k}" data-d="${k}" aria-checked="${k === diff}"><b>${n}</b><small>${t}</small></button>`).join('')}</div><div class="ket ragad" ${must ? 'style="grid-template-columns:1fr"' : ''}>${must ? '' : `<button class="gomb m" id="nem">${U.cancel}</button>`}<button class="gomb" id="indul">${U.begin}</button></div></div>`;
    const show = () => { const [q, l] = drawMap($('kisterkep'), seed, land || undefined); seed = q; $('tajnev').textContent = U.lands[l][0]; $('tajleiras').textContent = U.lands[l][1]; if (document.activeElement !== $('kodszam')) $('kodszam').value = seed; }; show();
    $('masik').onclick = () => { this.g.sound.play('click'); seed = roll(); show(); }; $('taj').onchange = e => { land = e.target.value; show(); }; $('kodszam').oninput = e => { const n = parseInt(e.target.value.replace(/\D/g, ''), 10); if (n > 0) { seed = n; show(); } };
    d.querySelector('.valaszt').onclick = e => { const b = e.target.closest('button'); if (!b) return; diff = b.dataset.d; for (const q of d.querySelectorAll('[data-d]')) q.setAttribute('aria-checked', q === b); this.g.sound.play('click'); };
    $('indul').onclick = () => { const pass = secret && $('ujjelszo').value; if (secret && pass.length < 6) { $('jsugo').textContent = U.kozos.errors.rovid; $('jsugo').className = 'baj-t'; $('ujjelszo').focus(); return; } done = true; const name = cleanName($('tanyanev').value); d.close(); go({ diff, map: seed, land: land || undefined, name }, pass); }; if (!must) $('nem').onclick = () => { done = true; d.close(); };
    d.onclose = () => { if (must && !done && !d.open) d.showModal(); }; d.showModal(); d.querySelector('.gorgo').scrollTop = 0; $('indul').focus({ preventScroll: true });
  }
  // napi kihívás: indítás és eredmény
  daily(day) {
    const d = $('ablak'), U = L.ui, best = this.g.dailyBest(), o = dailyOpt(day), days = Object.keys(best).filter(isDay).sort().reverse().slice(0, 5);
    d.innerHTML = `<div class="fej"><h2>${U.daily}</h2></div><div class="test"><div class="terkep"><canvas id="kisterkep" width="168" height="168" role="img" aria-label="${U.mapPicture}"></canvas><div><h3>${U.calendar(day)}</h3><p class="halk" id="tajnev"></p></div></div><p>${U.dailyText}</p>${days.length ? `<h3>${U.dailyBest}</h3><ol class="rang napok">${days.map(k => `<li class="${k === day ? 'en' : ''}"><b>${U.calendar(k)}</b><span>${ft(+best[k] || 0)}</span></li>`).join('')}</ol>` : ''}<div class="ket"><button class="gomb m" id="nem">${U.cancel}</button><button class="gomb" id="indul">${U.begin}</button></div></div>`;
    const [, l] = drawMap($('kisterkep'), o.map); $('tajnev').textContent = U.lands[l][0]; $('nem').onclick = () => d.close(); $('indul').onclick = () => { d.close(); this.g.startDaily(day); }; d.onclose = null; d.showModal(); $('indul').focus();
  }
  dailyEnd(s, old) {
    const d = $('ablak'), U = L.ui, url = `${location.origin}${location.pathname}?nap=${s.daily}`, text = `${U.title}, ${U.daily.toLowerCase()}, ${U.calendar(s.daily)}\n${blocks(s.seasons)} ${s.result < 0 ? '−' : ''}${ft(Math.abs(s.result))}\n${url}`; let done = false;
    d.innerHTML = `<div class="fej"><h2>${U.dailyOver}</h2></div><div class="test"><p class="eredmeny">${s.result < 0 ? '−' : ''}${ft(Math.abs(s.result))}</p><p class="halk">${old === undefined ? U.dailyFirst : s.result > old ? U.dailyRecord(ft(old)) : U.dailyOld(ft(old))}</p><div class="evszakok">${s.seasons.map((v, i) => `<div class="${v < 0 ? 'ki' : ''}"><small>${L.seasons[i]}</small><b>${v < 0 ? '−' : '+'}${ft(Math.abs(v))}</b></div>`).join('')}</div><button class="gomb" id="oszt">${U.shareResult}</button><div class="ket"><button class="gomb m" id="megint">${U.again}</button><button class="gomb m" id="sajat">${U.ownFarm}</button></div></div>`;
    $('oszt').onclick = () => this.copy(text, U.resultCopied, true); $('megint').onclick = () => { done = true; d.close(); this.g.startDaily(s.daily); }; $('sajat').onclick = () => { done = true; d.close(); this.g.leaveDaily(); }; d.onclose = () => { if (!done && !d.open) d.showModal(); }; d.showModal(); $('oszt').focus();
  }
  async copy(text, ok, share) {            // telefonon a rendszer megosztója, gépen a vágólap
    if (share && matchMedia('(pointer:coarse)').matches && navigator.share) try { await navigator.share({ text }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
    try { await navigator.clipboard.writeText(text); this.toast({ text: ok, kind: 'jo' }); return true; } catch { this.toast({ text: L.ui.copyFail, kind: 'hir' }); return false; }
  }
  visitBar() { const s = this.sim, U = L.ui; $('vendeg').querySelector('span').textContent = U.visiting(s.name || U.noName); $('haza').textContent = U.goHome; }

  // --- pálya fölötti jelölők -----------------------------------------------
  float(text, x, y, z) { const e = document.createElement('span'); e.textContent = text; $('jelek').append(e); this.floats.push({ e, x, y, z, t: 0 }); }
  marks(proj, dt) {
    if (this.g.visit) return; const s = this.sim, want = new Map(), at = o => [o.i - HALF + o.w / 2, o.j - HALF + o.d / 2]; this.mk ||= new Map();
    if (this.g.rig.mode !== 'film') for (const f of s.fields) if (f.crop && f.stage !== 'tarlo') want.set(f.tiles, { kind: f.health >= 85 ? '😄' : f.health >= 65 ? '🙂' : f.health >= 45 ? '😐' : f.health >= 25 ? '😟' : '😵', y: 0.55, at: at(f), title: `${L.ui.health}: ${Math.round(f.health)}%`, go: () => this.g.select(f) });
    if (this.g.rig.mode !== 'film') for (const m of s.machines) { const [kind, t] = this.feel(m); want.set(m.parts, { kind, y: 1.05, at: [m.x, m.z], title: `${this.mname(m)}: ${t}`, go: () => { this.g.sound.play('click'); this.card = m.id; this.machine(); } }); }
    { const p = this.g.rig.mode !== 'film' && !['porta', 'disz'].includes(this.g.tool?.kind) && this.g.portam.en, o = p && portaAt(p.h); if (p) want.set('porta', { kind: 'porta', y: 2.1, at: [o.x, o.z], go: () => this.g.portam.megnyit() }); }
    if (this.g.rig.mode === 'szabad' || this.g.rig.mode === 'gep') {
      for (const f of s.fields) { const kind = f.hold ? 'szunet' : f.full ? 'tele' : f.stage === 'erett' ? 'sarlo' : f.stage === 'no' && f.moist < 14 && s.season !== 3 ? 'csepp' : ['ures', 'tarlo'].includes(f.stage) && !s.taken(f) && s.season !== 3 ? 'mag' : null; if (kind) want.set(f, { kind, y: 0.75, at: at(f), go: () => this.g.select(f) }); }
      for (const b of s.sites) want.set(b, { kind: b.up ? 'fejl' : 'epul', y: 1.5, at: at(b), go: () => this.g.select(b), p: (1 - (b.left || b.up) / s.siteDays(b)) * 100 });
      for (const [p, P] of PLOTS.entries()) if (p < OUTER && s.chapter > 1 && s.canLand(p) && !s.daily) want.set(P, { kind: 'elado', y: 1, at: at(P), go: () => this.g.selectLand(p) });
      const Q = this.storeMood(); let store = s.buildings.find(b => BUILDINGS[b.type]?.storage && !b.left); for (const b of s.buildings) {
        if (b.left) continue; const B = BUILDINGS[b.type], p = b.p; if (b === store) want.set(b, { kind: `${Q.face} ${Q.p}%`, y: b.type === 'silo' ? 2 : 1.7, at: at(b), title: `${L.ui.granary}: ${L.ui.fill(Q.p)}`, wide: true, go: () => this.g.select(b) });
        const kind = !p || b.up ? null : b.type === 'szolo' && !p.care && s.season < 2 ? 'ollo' : b.type === 'to' && p.fish >= s.fishMax(b) * 0.9 ? 'hal' : b.type === 'to' && !p.fish && s.season < 2 ? 'mag' : null; if (kind) want.set(b, { kind, y: b.type === 'szolo' ? 2.9 : 1.6, at: at(b), go: () => this.g.select(b) });
      }
      const F = this.g.life.folk; if (F.guest && !F.guest.away) want.set(F.guest, { kind: 'beszed', y: 0.85, at: [F.guest.x, F.guest.z], go: () => this.g.interact({ kind: 'beszel', id: F.guest.id }) }); if (F.fox && !F.fox.flee) want.set(F.fox, { kind: 'roka', y: 0.5, at: [F.fox.x, F.fox.z], go: () => this.g.interact({ kind: 'uz' }) });
      if (s.fest && !s.fest.done) want.set(s.fest, { kind: 'unnep', y: 1.6, at: [-2.6, 0.5], go: () => this.open('unnep') });
      if (s.fair && !s.fair.rank) want.set(s.fair, { kind: 'zaszlo', y: 1.75, at: [-1.5, -2], go: () => this.open('vasar') });
      for (const m of s.machines) if (m.broken && !m.fix) want.set(m, { kind: 'csavar', y: 0.8, at: [m.x, m.z], go: () => this.open('gep', m.id) });
    }
    for (const [o, q] of want) {
      let m = this.mk.get(o); if (!m || m.kind !== q.kind) { m?.e.remove(); const e = document.createElement('button'); e.innerHTML = q.title ? q.kind : ico(q.kind); e.className = q.wide ? 'telitett' : q.title ? 'arcocska' : { csepp: 'baj', tele: 'baj', csavar: 'baj', roka: 'baj', mag: 'ures', epul: 'epul', fejl: 'epul', elado: 'ures' }[q.kind] || ''; e.tabIndex = -1; e.title = q.title || L.ui.marks[q.kind]; e.onclick = q.go; $('jelek').append(e); this.mk.set(o, m = { e, kind: q.kind }); }
      if (q.title && m.e.title !== q.title) m.e.title = q.title;
      if (q.p !== undefined && Math.round(q.p) !== m.p) { m.p = Math.round(q.p); m.e.style.setProperty('--p', `${m.p}%`); }
      const p = proj(q.at[0], q.y, q.at[1]); m.e.style.display = p ? '' : 'none'; if (p) m.e.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`;
    }
    for (const [o, m] of this.mk) if (!want.has(o)) { m.e.remove(); this.mk.delete(o); }
    this.floats = this.floats.filter(q => { q.t += dt; if (q.t > 1.9) { q.e.remove(); return false; } const p = proj(q.x, q.y + q.t * 0.5, q.z); q.e.style.opacity = p ? Math.min(1, (1.9 - q.t) * 2) : 0; if (p) q.e.style.transform = `translate(calc(${p[0]}px - 50%),${p[1]}px)`; return true; });
  }
}
