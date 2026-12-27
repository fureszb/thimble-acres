// Ami a játékosokat összeköti a képernyőn: jelzések és rámutatás, közös feladatok, mesterségek, kedvencek és a versenyek.
import * as THREE from 'three';
import { L, ft } from './i18n.js';
import { TRADES, TRADE_AT, PERK, PETS, RACES, tradeLevel } from './team.js';
import { N, tileX, footing, clamp } from './map.js';
import { Kit, mesh, matProp } from './kit.js';
import { ico } from './ui.js';

const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const SIGN = { integet: '👋', tanc: '💃', sziv: '❤️', aratok: '🌾', fa: '🪵', ko: '🪨', gyere: '🙋', segits: '🆘', koszi: '🙏', szunet: '⏳' };
const TAB = { celok: 'cel', rendel: 'rendel', feladat: 'lista', szomszed: 'beszed', mester: 'csavar', verseny: 'kupa', kedvenc: 'mancs', esemeny: 'zaszlo' }, RACE_ICO = { keve: 'sarlo', traktor: 'gep', horgasz: 'hal' }, M = new THREE.Matrix4();
const sheafGeo = () => { const k = new Kit(); for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.03 + (i % 3) * 0.022; k.rod([Math.cos(a) * r * 1.5, 0, Math.sin(a) * r * 1.5], [Math.cos(a) * r * 2, 0.34, Math.sin(a) * r * 2], 0.018, i % 2 ? '#e3b13f' : '#cf9a2b', { seg: 5 }); k.ball(0.028, '#f0c65a', Math.cos(a) * r * 2.1, 0.37, Math.sin(a) * r * 2.1, { s: [1, 1.9, 1], seg: 6, seg2: 5 }); } k.cyl(0.075, 0.075, 0.03, '#d3382b', 0, 0.15, 0, { seg: 12 }); return k.geo(); };
const gate = () => { const k = new Kit(); for (const s of [-1, 1]) { k.cyl(0.05, 0.06, 1.5, '#f6f1e6', s * 0.95, 0, 0, { seg: 10 }); for (let i = 0; i < 3; i++) k.cyl(0.062, 0.062, 0.16, '#d3382b', s * 0.95, 0.2 + i * 0.45, 0, { seg: 10 }); } for (let i = 0; i < 10; i++) k.box(0.2, 0.26, 0.03, i % 2 ? '#22347a' : '#fbf6ea', -0.9 + i * 0.2, 1.24, 0, { vary: 0 }); return mesh(k.build()); };
const arrow = () => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.62, 5), new THREE.MeshBasicMaterial({ color: '#ffb31a' })); m.rotation.x = Math.PI; return m; };

export class Together {
  constructor(g) { this.g = g; this.tab = 'celok'; this.bub = new Map(); this.pings = []; this.sent = 0; $('jelzes').onclick = () => g.ui.open(g.ui.panel?.k === 'jelzes' ? null : 'jelzes'); $('online').onclick = () => { const p = g.ui.panel; p?.k === 'menu' && p.o === 'jatekosok' ? g.ui.open(null) : g.ui.open('menu', 'jatekosok'); }; $('verseny').onclick = e => { const b = e.target.closest('[data-v]'); if (b) { g.sound.play('click'); this.do(b.dataset.v, b.dataset.k); } }; }
  get me() { return this.g.net ? this.g.net.me : 1; }
  get on() { return !this.g.visit && !this.g.sim.daily; }
  // csak olvasásra: a lapot nem hozza létre, mert azt csak a szimuláció teheti
  get mine() { return this.g.sim.team.p[this.me] || { tr: null, trd: 0, xp: {}, t: 0, w: 0, v: 0, pets: [], pet: null }; }
  name(id) { const n = this.g.net; return n ? n.nameOf(id) || L.ui.team.gone : L.ui.fairYou; }

  // az új jelenethez: a versenyek tárgyai és a szimuláció hírei
  build(scene) {
    const g = this.g, s = g.sim, T = () => L.ui.team; for (const q of this.bub.values()) q.e.remove(); this.bub.clear(); for (const p of this.pings) p.e.remove(); this.pings = []; this.tried = new Map(); this.html = ''; this.shut = 0;
    this.sheaves = new THREE.InstancedMesh(sheafGeo(), matProp, RACES.keve.n); this.sheaves.count = 0; this.sheaves.castShadow = true; this.sheaves.frustumCulled = false; this.gates = []; this.arrow = arrow(); this.arrow.visible = false; scene.add(this.sheaves, this.arrow); this.scene = scene; this.key = '';
    s.on('task', t => { g.sound.play('vasar'); for (const k of ['erme', 'sziv']) g.fx.burst(k, g.life.f.x, 0.9, g.life.f.z, 16, 1.4); if (g.net?.mute) g.ui.toast({ text: L.msg.taskDone(L.task[t.k](t.n, t.c), ft(t.pay)), kind: 'jo' }); this.bar(); })
      .on('tasks', () => this.bar()).on('team', () => g.ui.refresh())
      .on('trade', ({ who, k, n }) => { if (who === this.me) g.sound.play('goal'); g.ui.toast({ text: T().tradeUp(this.name(who), T().trades[k][0], n), kind: who === this.me ? 'jo' : 'hir' }); })
      .on('sheaf', ({ who, c }) => { const x = tileX(c % N), z = tileX(Math.floor(c / N)); g.fx.burst('szal', x, footing(x, z) + 0.3, z, 8, 0.8); if (who === this.me) { g.sound.play('tojas'); g.ui.float('+1', x, 0.7, z); } })
      .on('gate', ({ who }) => { if (who === this.me) { g.sound.play('goal'); g.fx.burst('erme', g.life.f.x, 0.8, g.life.f.z, 14, 1.2); } })
      .on('race', () => this.raced());
  }
  raced() {
    const g = this.g, R = g.sim.team.race, was = this.st; this.st = R?.st; if (!R) return; if (R.st !== was) this.shut = 0;
    if (R.st === 'gyul' && was !== 'gyul') g.sound.play('vasar'); if (R.st === 'megy' && was !== 'megy') { g.sound.play('rooster'); if (this.me in R.l && !g.home.on && !g.photo.on && g.rig.mode !== 'seta') g.camera('seta'); if (this.me in R.l) g.ui.open(null); }
    if (R.st === 'vege' && was !== 'vege') g.sound.play(R.l[this.me] > 0 ? 'vasar' : 'goal'); g.ui.refresh();
  }

  // --- a fejléc gombjai ---------------------------------------------------------
  bar() {
    const g = this.g, T = L.ui.team, j = $('jelzes'); j.hidden = !g.net; if (this.barJ !== T.sign) j.innerHTML = `${ico('jelzes')}<span>${this.barJ = T.sign}</span>`;
  }

  // --- jelzések -------------------------------------------------------------------
  signs() { const T = L.ui.team; return { t: T.sign, h: `<div class="jelek">${Object.keys(SIGN).map(k => `<button class="kartya" id="jel-${k}" data-a="e_jel" data-v="${k}"><i>${SIGN[k]}</i><b>${T.signs[k]}</b></button>`).join('')}</div><button class="gomb" id="mutat" data-a="e_mutat">${ico('cel')}${T.point}</button><button class="gomb m" id="hivok" data-a="beall" data-v="jatekosok">${ico('csengo')}${L.ui.kozos.hivOpen}</button>` }; }
  send(k, p) { const g = this.g, n = g.net; if (!n || !g.lobby.allowed('jel')) return; const t = Date.now(); if (t - this.sent < 950) return; this.sent = t; this.signed = true; n.send({ t: 'jel', k, ...(p ? { p } : {}) }); }
  got({ ki, k, p }) {
    const g = this.g, T = L.ui.team, me = ki === this.me, name = this.name(ki); if (!ki) return; const s = { k, t: 0 }; if (me) g.life.sign = s; else { const q = g.peers?.all.get(ki); if (q) q.sign = s; }
    if (k === 'ide' && p) { this.pings = this.pings.filter(q => q.ki !== ki || q.e.remove()); const e = document.createElement('i'); e.className = 'ide'; e.innerHTML = `<b>${esc(name)}</b>`; $('nevek').append(e); this.pings.push({ ki, e, x: p[0], z: p[1], t: 9 }); g.fx.burst('erme', p[0], footing(p[0], p[1]) + 0.2, p[1], 10, 1); }
    this.bub.get(ki)?.e.remove(); const e = document.createElement('em'), text = k === 'ide' ? T.here : ['integet', 'tanc', 'sziv'].includes(k) ? '' : T.signs[k]; e.className = 'buborek'; e.textContent = `${SIGN[k] || '👉'} ${text}`.trim(); $('nevek').append(e); this.bub.set(ki, { e, t: 5 });
    if (!me) { g.sound.play('beszel'); if (k === 'ide') g.ui.toast({ text: T.pointed(name), kind: 'hir' }); else g.ui.toast({ text: `${name}: ${text || T.signs[k]} ${SIGN[k]}`, kind: 'hir' }); }
  }
  where(id) { const g = this.g; if (id === this.me) { const f = g.life.f; return g.home.on ? null : [f.x, f.y + (g.life.driving ? 1.2 : g.life.horse ? 1.3 : 0.8), f.z]; } const q = g.peers?.all.get(id); return q && q.how !== 2 ? [q.x, q.y + 0.06, q.z] : null; }

  // --- panel ------------------------------------------------------------------------
  // a napló: minden, ami a tennivalókról és a történtekről szól, egy helyen
  panel() {
    const g = this.g, T = L.ui.team, s = g.sim, l = Object.fromEntries(Object.entries(TAB).filter(([k]) => k === 'esemeny' ? g.net : !s.daily || ['celok', 'rendel', 'szomszed'].includes(k))); if (!l[this.tab]) this.tab = 'celok';
    const n = { celok: s.goalsNow().filter(q => !s.done.includes(q.id)).length, rendel: g.ui.ready, feladat: s.team.day.filter(t => !t.done).length };
    const q = { celok: () => g.ui.goalsTab(), rendel: () => g.ui.ordersTab(), szomszed: () => g.ui.folkTab(), feladat: () => ({ h: this.tasks(s, T) }), mester: () => ({ h: this.trades(s, T) }), verseny: () => ({ h: this.races(s, T) }), kedvenc: () => ({ h: this.pets(s, T) }), esemeny: () => ({ h: g.lobby.events() }) }[this.tab]();
    return { ...q, t: L.ui.journal, h: g.ui.tabs('ef', 'e_tab', l, T.tabs, this.tab, n) + q.h };
  }
  task(t, T) {
    const val = v => t.k === 'elad' ? ft(v) : L.num(Math.floor(v)), by = Object.entries(t.by).sort((a, b) => b[1] - a[1]);
    return `<div class="feladat ${t.done ? 'megvan' : ''}"><div>${ico(t.done ? 'pipa' : 'cel')}<b>${L.task[t.k](t.n, t.c)}</b></div><i class="csik"><u style="width:${(t.q / t.n * 100).toFixed(1)}%"></u></i><div class="adat"><span>${t.done ? T.done : `${val(t.q)} / ${val(t.n)}`}</span><b>${T.pays(ft(t.pay))}</b></div>${this.g.net ? `<p class="kik">${by.length ? by.map(([id, v]) => `<span class="${+id === this.me ? 'en' : ''}">${esc(this.name(+id))} <b>${val(v)}</b></span>`).join('') : T.nobody}</p>` : ''}</div>`;
  }
  tasks(s, T) { const t = s.team; return s.daily ? `<p>${T.off}</p>` : !t.day.length ? `<p class="halk">${T.none}</p>` : `<h3>${T.day}</h3>${t.day.map(q => this.task(q, T)).join('')}<p class="halk">${this.g.net ? T.dayText : T.daySolo}</p>${t.weeks.length ? `<h3>${T.week}</h3>${t.weeks.map(q => this.task(q, T)).join('')}<p class="halk">${T.weekText}</p>` : ''}`; }
  trades(s, T) {
    const p = this.mine, pc = { gepesz: PERK.fix, allat: PERK.mood, keresk: PERK.sell, noveny: PERK.crop, erdesz: PERK.care, halasz: PERK.fish, mester: PERK.build };
    return `<p>${T.tradeText}</p>${Object.keys(TRADES).map(k => { const xp = p.xp[k] || 0, n = tradeLevel(xp), top = n >= TRADE_AT.length, a = TRADE_AT[n - 1], b = TRADE_AT[n], [name, how, perk] = T.trades[k], own = p.tr === k; return `<div class="gepsor mester ${own ? 'sajat' : ''}"><div class="adat"><span>${name}</span><b>${xp || own ? T.tradeLevel(n) : ''}</b></div><small>${how}</small><small><b>${T.tradeLevel(n)}:</b> ${perk(Math.round(pc[k] * n * 100))}</small>${xp || own ? `<i class="csik"><u style="width:${top ? 100 : ((xp - a) / (b - a) * 100).toFixed(1)}%"></u></i><small>${top ? T.tradeTop : T.tradeNext(Math.ceil(b - xp))}</small>` : ''}${own ? `<b class="enyem">${ico('pipa')}${T.tradeMine}</b>` : `<button class="gomb ${p.tr ? 'm' : ''}" id="me-${k}" data-a="e_mester" data-v="${k}" ${s.team.nap ? '' : 'disabled'}>${T.tradePick}</button>`}</div>`; }).join('')}`;
  }
  races(s, T) {
    const R = s.team.race, live = R && R.st !== 'vege'; return `<p>${this.g.net ? T.raceText : ''}</p>${Object.keys(RACES).map(k => { const [name, how] = T.races[k], B = s.team.best[k], here = live && R.k === k, can = !live || (here && R.st === 'gyul' && !(this.me in R.l)); return `<div class="gepsor"><div class="adat"><span>${ico(RACE_ICO[k])}${name}</span></div><small>${how}</small><small>${B ? `${T.raceBest}: <b>${T.bestScore[k](B.v)}</b>, ${esc(this.name(B.who))}` : T.raceNone}</small><button class="gomb" id="ve-${k}" data-a="e_verseny" data-v="${k}" ${can ? '' : 'disabled'}>${here ? this.me in R.l ? T.raceIn : T.raceJoin : T.raceStart}</button></div>`; }).join('')}${live ? `<p class="halk">${T.raceBusy}</p>` : ''}${this.g.net ? this.wins(s, T) : ''}<button class="gomb m" id="farmokba" data-a="lap" data-v="farmok">${ico('farmok')}${L.ui.kozos.rang}</button>`;
  }
  wins(s, T) { const l = Object.entries(s.team.p).filter(([, p]) => p.v > 0).sort((a, b) => b[1].v - a[1].v).slice(0, 8); return l.length ? `<h3>${T.raceEnd}</h3><ol class="rang">${l.map(([id, p]) => `<li class="${+id === this.me ? 'en' : ''}"><b>${esc(this.name(+id))}</b><span>${T.winsOf(p.v)}</span></li>`).join('')}</ol>` : ''; }
  pets(s, T) {
    const p = this.mine, g = this.g; g.home.pictures(); const horses = s.buildings.some(b => b.type === 'lo' && !b.left && b.n);
    return `<p>${T.petText}</p><div class="racs">${Object.keys(PETS).map(k => { const has = p.pets.includes(k), out = p.pet === k; return `<button class="kartya" id="ke-${k}" data-a="e_kedvenc" data-v="${out ? '' : k}" ${has || s.money >= PETS[k] ? '' : 'disabled'}>${g.ui.img('k_' + k)}<b>${T.pets[k]}</b><span class="ar">${out ? T.petHome : has ? T.petCall : T.petBuy(ft(PETS[k]))}</span></button>`; }).join('')}</div><h3>${T.horse}</h3><p>${horses ? T.horseText : T.horseNone}</p>`;
  }
  do(a, v) {
    const g = this.g, c = (n, args, fn) => g.cmd(n, args, r => { if (r) fn?.(r); g.ui.refresh(); }), snd = k => () => g.sound.play(k);
    ({
      tab: () => { this.tab = v; $('ptest').scrollTop = 0; }, jel: () => { this.send(v); g.ui.open(null); }, mutat: () => g.setTool({ kind: 'mutat' }), mester: () => c('mesterseg', [v], snd('goal')), kedvenc: () => c('kedvenc', [v || null], snd('tojas')),
      verseny: () => c('verseny', [v], () => g.ui.open(null)), rajt: () => c('rajt', []), ki: () => c('versenyki', []), zar: () => { this.shut = 1; this.html = null; },
    })[a]?.();
  }
  show(tab) { this.tab = tab; this.g.ui.open('naplo'); }

  // --- képkockánként -------------------------------------------------------------------
  update(dt, show) {
    const g = this.g, s = g.sim, R = s.team.race, f = g.life.f, me = this.me; this.t = (this.t || 0) + dt; document.body.classList.toggle('versenyez', !!R && !this.shut); this.hud(R);
    for (const [id, q] of this.bub) { const at = this.where(id), p = show && at && g.project(...at); if ((q.t -= dt) < 0) { q.e.remove(); this.bub.delete(id); continue; } q.e.style.display = p ? '' : 'none'; if (p) q.e.style.transform = `translate(calc(${p[0].toFixed(1)}px - 50%),${(p[1] - (id === me ? 8 : 26)).toFixed(1)}px)`; }
    this.pings = this.pings.filter(q => { if ((q.t -= dt) < 0) { q.e.remove(); return false; } this.pin(q.e, show && !g.home.on && [q.x, footing(q.x, q.z) + 0.1, q.z]); return true; });
    // a pálya tárgyai: kévék és kapuk
    const on = R?.st === 'megy' ? R : null, key = on ? `${on.k}${on.spots.join()}` : ''; if (key !== this.key) { this.key = key; this.sheaves.count = 0; for (const q of this.gates) { this.scene.remove(q); q.traverse(o => o.geometry?.dispose()); } this.gates = []; if (on?.k === 'keve') { on.spots.forEach((c, i) => { const x = tileX(c % N), z = tileX(Math.floor(c / N)); this.sheaves.setMatrixAt(i, M.makeRotationY(c).setPosition(x, footing(x, z), z)); }); this.sheaves.count = on.spots.length; this.sheaves.instanceMatrix.needsUpdate = true; } else if (on?.k === 'traktor') on.spots.forEach((c, i) => { const q = gate(), x = tileX(c % N), z = tileX(Math.floor(c / N)), b = on.spots[Math.max(0, i - 1)], n = on.spots[Math.min(on.spots.length - 1, i + 1)]; q.position.set(x, footing(x, z), z); q.rotation.y = Math.atan2(n % N - b % N, Math.floor(n / N) - Math.floor(b / N)); this.scene.add(q); this.gates.push(q); }); }
    let goal = null; if (on && me in on.l) {
      if (on.k === 'traktor') { const c = on.spots[on.l[me]]; this.gates.forEach((q, i) => { q.visible = i >= on.l[me]; }); if (c !== undefined) goal = [tileX(c % N), 0, tileX(Math.floor(c / N))]; if (goal) this.arrow.position.set(goal[0], 2.15 + Math.sin(this.t * 5) * 0.14, goal[2]); }
      else if (on.k === 'keve') { let d = 1e9; for (const c of on.spots) { const x = tileX(c % N), z = tileX(Math.floor(c / N)), q = Math.hypot(x - f.x, z - f.z); if (q < d) { d = q; goal = [x, 0.5, z]; } if (q < 0.62 && g.life.walking && !g.life.driving && !g.life.horse && !(this.t - this.tried.get(c) < 1.5)) { this.tried.set(c, this.t); g.cmd('keve', [c]); } } }
    }
    this.arrow.visible = !!goal && on.k === 'traktor'; $('irany').hidden = !goal || !show || g.home.on || !!g.ui.panel; if (!$('irany').hidden) this.pin($('irany'), goal, true);
  }
  // egy pont a képernyőn; ha nem látszik, a szélén mutatja, merre van
  pin(e, at, hide) {
    if (!at) { e.style.display = 'none'; return; } const g = this.g, v = (this.v ||= new THREE.Vector3()).set(...at).applyMatrix4(g.cam.matrixWorldInverse), back = v.z > -0.1, w = g.vw, h = g.vh; if (back) v.z = -0.1; v.applyMatrix4(g.cam.projectionMatrix); let x = v.x, y = v.y; if (back && Math.abs(y) < 1) y = -2;
    const out = back || Math.abs(x) > 0.94 || Math.abs(y) > 0.9; if (hide && !out) { e.style.display = 'none'; return; } if (out) { const k = Math.max(Math.abs(x) / 0.86, Math.abs(y) / 0.6); x /= k; y /= k; } e.style.display = ''; e.classList.toggle('szelen', out); e.style.setProperty('--fok', `${Math.atan2(x * w, y * h)}rad`); e.style.transform = `translate(${((x + 1) / 2 * w).toFixed(1)}px,${((1 - y) / 2 * h).toFixed(1)}px)`;
  }
  hud(R) {
    const e = $('verseny'), g = this.g, T = L.ui.team; let h = ''; if (R && !this.shut && this.on && g.playing && !g.photo.on && g.rig.mode !== 'film' && !(g.home.on && R.st !== 'gyul') && !(g.ui.panel && g.vw <= 820)) {
      const me = this.me, inn = me in R.l, b = (v, t, m, k = '') => `<button class="gomb ${m ? 'm' : ''}" data-v="${v}" data-k="${k}">${t}</button>`, left = Math.max(0, Math.ceil(R.t)), order = g.sim.raceOrder(), row = id => `<span class="${id === me ? 'en' : ''}">${esc(this.name(id))} <b>${T.score[R.k](R.l[id])}</b></span>`;
      const head = t => `<div class="vfej">${ico(RACE_ICO[R.k])}<b>${T.races[R.k][0]}</b><strong>${t}</strong></div>`;
      if (R.st === 'gyul') h = `${head(T.raceSoon(left))}${g.net ? `<p>${order.map(id => `<span class="${id === me ? 'en' : ''}">${esc(this.name(id))}</span>`).join('')}</p>` : ''}<div class="ket">${inn ? b('rajt', T.raceGo) + b('ki', T.raceLeave, 1) : b('verseny', T.raceJoin, 0, R.k) + b('zar', L.ui.app.later, 1)}</div>`;
      else if (R.st === 'megy') h = `${head(T.raceLeft(left))}<p>${order.slice(0, 4).map(row).join('')}</p>${!g.speed ? `<small>${T.racePaused}</small>` : inn && !R.l[me] ? `<small>${T.raceTips[R.k]}</small>` : ''}`;
      else { const w = order[0], ok = R.l[w] > 0; h = `${head(R.rec ? T.raceRec : T.raceEnd)}${ok && g.net && order.length > 1 ? `<h3>${T.raceWin(esc(this.name(w)))}</h3>` : ''}${ok ? `<ol class="rang">${order.slice(0, 5).map(id => `<li class="${id === me ? 'en' : ''}"><b>${esc(this.name(id))}</b><span>${T.score[R.k](R.l[id])}${R.end[id] ? `, ${T.bestScore.traktor(R.end[id])}` : ''}</span></li>`).join('')}</ol>` : `<p>${T.raceZero}</p>`}${R.pay ? `<small>${T.racePay(ft(R.pay))}</small>` : ''}<div class="ket">${b('verseny', T.raceStart, 0, R.k)}${b('zar', L.ui.done, 1)}</div>`; }
    }
    if (h !== this.html) { this.html = h; e.hidden = !h; e.innerHTML = h; }
  }
}
