// Első lépések: rövid, kézen fogva vezető bevezető. Mindig egy feladat látszik, és a célpontját egy lüktető kör jelöli.
import { L } from './i18n.js';
import { HALF } from './map.js';

const $ = id => document.getElementById(id), at = o => [o.i - HALF + o.w / 2, 0.2, o.j - HALF + o.d / 2];
const bare = s => s.fields.find(f => ['ures', 'tarlo'].includes(f.stage) && !f.job), ripe = s => s.fields.find(f => f.stage === 'erett' && !f.job);
// mark: képernyőelem vagy a pálya egy pontja; done: mikor kész; when: addig vár, amíg ez igaz nem lesz
const STEPS = [
  { id: 'nez', done: (g, d) => { const r = g.rig.goal; d.a ??= [r.yaw, r.x, r.z, r.dist]; return Math.abs(r.yaw - d.a[0]) > 0.35 || Math.hypot(r.x - d.a[1], r.z - d.a[2]) > 3 || Math.abs(r.dist - d.a[3]) > 4; } },
  { id: 'tabla', mark: g => { const f = bare(g.sim); return f && at(f); }, done: g => g.sim.stats.sown > 0 || g.sim.fields.some(f => f.job === 'sow') || (g.ui.panel?.k === 'tabla' && ['ures', 'tarlo'].includes(g.ui.panel.o.stage)) },
  { id: 'vet', mark: g => document.querySelector('#panel [data-a="vet"]:not(:disabled)') || (bare(g.sim) && at(bare(g.sim))), done: g => g.sim.stats.sown > 0 || g.sim.fields.some(f => f.job === 'sow') },
  { id: 'gyors', mark: () => $('s-2'), done: g => g.speed > 1 || !!ripe(g.sim) },
  { id: 'arat', when: g => !!ripe(g.sim), mark: g => document.querySelector('#panel [data-a="arat"]:not(:disabled)') || (ripe(g.sim) && at(ripe(g.sim))), done: g => g.sim.stats.harvests > 0 || g.sim.fields.some(f => f.job === 'harvest') },
  { id: 'elad', when: g => (g.sim.stock.buza || 0) > 5, mark: g => document.querySelector('#panel [data-a="elad"][data-v^="buza"]:not(:disabled)') || $('e-piac'), done: g => g.sim.stats.sales > 0 },
  { id: 'cel', mark: () => $('cel'), done: (g, d) => g.ui.panel?.k === 'naplo' || (d.t = (d.t || 0) + 0.25) > 14 },
];

export class Guide {
  constructor(game) { this.g = game; this.i = -1; $('sugo').onclick = e => { if (e.target.closest('[data-g]')) this.stop(); }; }
  start(i = 0) { this.i = i; this.data = {}; this.html = ''; this.wait = 0; this.show(); }
  pause() { this.i = -1; $('sugo').hidden = $('mutato').hidden = true; }
  stop() { this.pause(); this.g.setOpt('lepes', 99); }
  get step() { return STEPS[this.i]; }
  // ha a célpont a képernyő szélén vagy a kezelőfelület alatt lenne, a kamera középre viszi
  look(m) { const p = this.g.project(...m), G = this.g.rig.goal, b = this.g.ui.panel && innerWidth < 820 ? 0.38 : 0.62; if (!p || p[0] < innerWidth * 0.15 || p[0] > innerWidth * 0.75 || p[1] < innerHeight * 0.24 || p[1] > innerHeight * b) { G.x = m[0]; G.z = m[2] + (b < 0.5 ? G.dist * 0.22 : 0); this.g.rig.stiff = 3; } }
  show() { const s = this.step, U = L.ui; if (!s) return; const T = matchMedia('(pointer:coarse)').matches && U.stepsTouch[s.id] || U.steps[s.id], ready = !s.when || s.when(this.g), h = `<small>${U.stepOf(this.i + 1, STEPS.length)}</small><p>${ready ? T : U.stepWait}</p><button data-g="ki">${U.stepSkip}</button>`; if (h !== this.html) { $('sugo').innerHTML = this.html = h; $('sugo').hidden = false; } }
  tick(dt) {
    const s = this.step, g = this.g; if (!s) return; const hide = $('ablak').open || g.photo.on || g.rig.mode === 'film' || !g.playing; $('sugo').hidden = hide; if (hide) { $('mutato').hidden = true; return; }
    if ((this.wait -= dt) <= 0) { this.wait = 0.25; this.show(); if (s.done(g, this.data)) { g.sound.play('goal'); if (++this.i >= STEPS.length) return this.stop(); this.data = {}; g.setOpt('lepes', this.i); this.show(); } }
    const n = this.step, m = n && (!n.when || n.when(g)) && n.mark?.(g), e = $('mutato'); let p = null, r = [30, 30]; if (m instanceof Element) { const b = m.getBoundingClientRect(); if (b.width) { p = [b.x + b.width / 2, b.y + b.height / 2]; r = [b.width / 2 + 6, b.height / 2 + 6]; } } else if (m) { if (!this.data.seen) { this.data.seen = 1; this.look(m); } p = g.project(...m); }
    e.hidden = !p; if (p) { e.style.transform = `translate(${p[0]}px,${p[1]}px)`; e.style.setProperty('--w', `${r[0]}px`); e.style.setProperty('--h', `${r[1]}px`); e.className = m instanceof Element ? 'szogletes' : ''; } $('sugo').classList.toggle('fent', !!g.ui.panel);
  }
}
