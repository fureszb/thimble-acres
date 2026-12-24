// Fotó mód: a kezelőfelület eltűnik, a kép pedig fényképezőgépként állítható és PNG-be menthető.
import { L } from './i18n.js';

const $ = id => document.getElementById(id);
export const TONES = { termeszetes: [1.1, 0], meleg: [1.2, 0.55], regi: [0.45, 1], fekete: [0, 0.08] };      // telítettség, melegség

export class Photo {
  constructor(game) { this.g = game; this.on = false; $('foto').oninput = e => this.input(e.target); $('foto').onclick = e => { const b = e.target.closest('[data-f]'); if (b) this.act(b.dataset.f, b.dataset.v); }; }
  open() {
    const g = this.g; if (this.on || g.rig.intro) return; if (g.life.driving) g.getOff(); g.setTool(null); g.ui.open(null); if (g.rig.mode !== 'szabad') g.rig.setMode('szabad');
    this.back = { speed: g.speed, tod: g.world.todMode, goal: { ...g.rig.goal } }; this.on = true; g.rig.free = true; this.v = { fov: Math.round(g.rig.goal.fov), blur: g.opt.dof ? 35 : 0, tod: Math.round(g.world.tod * 100), y: 0, tone: 'termeszetes' };
    g.setSpeed(0); document.body.classList.add('foto'); $('foto').hidden = false; if (!g.q.dof) { this.dof = true; g.post.setDof(true); } this.draw(); this.apply();
  }
  close() {
    if (!this.on) return; const g = this.g; this.on = false; g.rig.free = false; $('foto').hidden = true; document.body.classList.remove('foto'); Object.assign(g.rig.goal, this.back.goal); g.world.todMode = this.back.tod; if (this.dof) { this.dof = false; g.post.setDof(false); }
    const u = g.post.u; [u.uSat.value, u.uWarm.value] = TONES.termeszetes; g.setSpeed(this.back.speed);
  }
  draw() {
    const U = L.ui, v = this.v, row = (k, name, a, b) => `<label for="f-${k}"><span>${name}</span><input id="f-${k}" data-k="${k}" type="range" min="${a}" max="${b}" value="${v[k]}"></label>`;
    $('foto').innerHTML = `<div class="csuszkak">${row('fov', U.photoFov, 14, 70)}${row('blur', U.photoBlur, 0, 100)}${row('tod', U.photoTime, 0, 99)}${row('y', U.photoHeight, 0, 40)}</div><div class="tonusok" role="radiogroup" aria-label="${U.photoTone}">${Object.keys(TONES).map(k => `<button role="radio" aria-checked="${v.tone === k}" data-f="tonus" data-v="${k}">${U.tones[k]}</button>`).join('')}</div><div class="ket"><button class="gomb m" data-f="ki">${U.close}</button><button class="gomb" id="kattint" data-f="kep">${U.photoTake}</button></div>`;
  }
  input(e) { if (!e.dataset.k) return; this.v[e.dataset.k] = +e.value; this.apply(e.dataset.k); }
  apply(k) {
    const g = this.g, v = this.v, u = g.post.u; g.world.todMode = v.tod / 100; if (k === 'tod') g.world.tod = v.tod / 100; [u.uSat.value, u.uWarm.value] = TONES[v.tone];
    if (k === 'fov') { const G = g.rig.goal, a = Math.tan(G.fov * Math.PI / 360); G.dist = G.dist * a / Math.tan(v.fov * Math.PI / 360); G.fov = v.fov; g.rig.stiff = 12; } if (k === 'y') { g.rig.goal.y = v.y / 10; g.rig.stiff = 12; }      // a látószög változásakor a téma mérete marad
  }
  get aper() { return this.v.blur * 0.03; }
  act(f, val) { this.g.sound.play('click'); if (f === 'ki') this.close(); else if (f === 'tonus') { this.v.tone = val; this.draw(); this.apply(); } else this.take(); }
  // a képernyőnél részletesebb képet készít, egyetlen feladaton belül, hogy a rajz ne tűnjön el
  shot() {
    const g = this.g, q = { mp: g.q.mp, pr: g.q.pr, msaa: g.q.msaa }; Object.assign(g.q, { mp: 8, pr: Math.min(4, Math.sqrt(8e6 / (innerWidth * innerHeight))), msaa: 4 }); g.resize(3); g.r.shadowMap.needsUpdate = true; g.post.render(g.scene, g.cam);
    const c = document.createElement('canvas'), s = g.r.domElement; c.width = s.width; c.height = s.height; const x = c.getContext('2d'); x.drawImage(s, 0, 0); Object.assign(g.q, q); g.resize(); g.post.render(g.scene, g.cam);
    const h = c.height, px = Math.max(18, h * 0.026); x.font = `${px}px "Paytone One", Georgia, serif`; x.textAlign = 'right'; x.shadowColor = '#0008'; x.shadowBlur = px * 0.4; x.fillStyle = '#fff'; x.fillText(g.sim.name || L.ui.title, c.width - px, h - px); return c;
  }
  async take() {
    const g = this.g; g.sound.play('kattan'); $('vaku').classList.remove('villan'); void $('vaku').offsetWidth; $('vaku').classList.add('villan'); const blob = await new Promise(r => this.shot().toBlob(r, 'image/png')); this.last = blob;
    const name = `${L.ui.title.toLowerCase().normalize('NFD').replace(/[^a-z]+/g, '-')}-${g.sim.year}-${g.sim.day % 48 + 1}.png`, file = new File([blob], name, { type: 'image/png' });
    if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); g.ui.toast({ text: L.ui.photoSaved, kind: 'jo' });
  }
}
