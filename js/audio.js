// Minden hang helyben, kódból készül: környezeti zajok, gépek, visszajelzések és évszakonként más zene (a kottát a music.js írja).
import { phrase, SEASON_MUSIC, freq } from './music.js';
import { ANIMALS } from './data.js';

export class Sound {
  constructor() { this.on = true; this.music = true; this.vol = 0.7; this.k = 1; this.queue = []; }
  start() {
    if (this.c) { this.c.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.c = new A(); this.out = c.createGain(); this.out.gain.value = this.on ? this.vol : 0;
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; this.out.connect(lim).connect(c.destination);
    const len = c.sampleRate * 2, b = this.noiseBuf = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; l = (l + 0.04 * w) / 1.04; d[i] = w * 0.35 + l * 3; }
    this.wind = this.noise('bandpass', 420, 0.6); this.rain = this.noise('highpass', 1500, 0.4); this.brook = this.noise('bandpass', 1050, 0.9); this.brook2 = this.noise('bandpass', 2300, 2.2); this.thresh = this.noise('bandpass', 1700, 0.7);
    this.mus = c.createGain(); this.mus.connect(this.out);
    // motor: két fűrészfog szűrőn át
    const m = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 240; m.gain.value = 0; for (const h of [46, 69.5]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = h; o.connect(f); o.start(); } f.connect(m).connect(this.out); this.motor = m;
    // visszhang a zenéhez
    const dl = c.createDelay(1), fb = c.createGain(), lp = c.createBiquadFilter(); dl.delayTime.value = 0.37; fb.gain.value = 0.34; lp.frequency.value = 1800; dl.connect(lp).connect(fb).connect(dl); lp.connect(this.mus); this.echo = dl;
    this.next = c.currentTime + 1.2; this.part = 0; this.herdAt = c.currentTime + 6; this.birdAt = c.currentTime + 2;
  }
  noise(type, freq, q) { const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noiseBuf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(this.out); s.start(); return { f, g }; }
  pause(v) { if (!this.c) return; if (v) this.c.suspend(); else this.c.resume(); }   // háttérben teljes csend
  setOn(v) { this.on = v; if (this.c) this.out.gain.setTargetAtTime(v ? this.vol : 0, this.c.currentTime, 0.05); }
  tone(f, t, d, g, type = 'sine', to) { if (!this.c || !this.on) return; const c = this.c, o = c.createOscillator(), v = c.createGain(), s = c.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d); v.gain.setValueAtTime(0.0001, s); v.gain.exponentialRampToValueAtTime(g * this.k, s + 0.008); v.gain.exponentialRampToValueAtTime(0.0001, s + d); o.connect(v).connect(this.out); o.start(s); o.stop(s + d + 0.05); return v; }
  hiss(t, d, g, freq, type = 'bandpass') { if (!this.c || !this.on) return; const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain(), a = c.currentTime + t; s.buffer = this.noiseBuf; f.type = type; f.frequency.value = freq; v.gain.setValueAtTime(g * this.k, a); v.gain.exponentialRampToValueAtTime(0.0001, a + d); s.connect(f).connect(v).connect(this.out); s.start(a, Math.random()); s.stop(a + d); }
  play(n, k = 1) {                         // k: halkítás a távolabbi hangokhoz
    this.k = k; this.make(n); this.k = 1;
  }
  step(on) { const [f, g, d] = { ho: [900, 0.09, 0.16], fa: [420, 0.16, 0.07], ut: [1500, 0.05, 0.07], fu: [2600, 0.03, 0.1] }[on]; this.hiss(0, d, g * (0.8 + Math.random() * 0.4), f * (0.9 + Math.random() * 0.2)); if (on === 'fa') this.tone(170, 0, 0.07, 0.07, 'triangle', 90); if (on === 'ho') this.hiss(0.05, 0.1, 0.05, 1900); }
  make(n) {
    switch (n) {
      case 'click': this.tone(520, 0, 0.06, 0.08, 'triangle', 380); break;
      case 'coin': this.tone(988, 0, 0.12, 0.09, 'triangle'); this.tone(1319, 0.08, 0.35, 0.09, 'triangle'); break;
      case 'build': this.tone(160, 0, 0.16, 0.3, 'triangle', 80); this.hiss(0, 0.12, 0.25, 900); this.tone(240, 0.11, 0.14, 0.2, 'triangle', 120); break;
      case 'broken': this.hiss(0, 0.5, 0.5, 500); for (let i = 0; i < 4; i++) this.tone(120 - i * 14, i * 0.13, 0.1, 0.16, 'square', 60); break;
      case 'hammer': this.tone(900, 0, 0.05, 0.05, 'triangle', 500); this.hiss(0, 0.05, 0.1, 1800); break;
      case 'goal': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.11, 0.5, 0.08, 'triangle')); break;
      case 'kattan': this.hiss(0, 0.03, 0.4, 2600, 'highpass'); this.hiss(0.09, 0.05, 0.3, 1800); break;
      case 'aratas': { if (!this.c || !this.on) break; const M = SEASON_MUSIC[this.season || 0], t = this.c.currentTime; [0, 2, 4, 7, 9, 11].forEach((d, i) => this.pluck(freq(M, d + (M.key < 250 ? 7 : 0)), t + i * 0.09, 0.07)); this.bell(freq(M, 14), t + 0.56, 0.05); this.hiss(0, 0.9, 0.12, 3800, 'highpass'); break; }
      case 'evszak': [0, 4, 7, 12, 16, 19, 24].forEach((d, i) => this.tone(262 * 2 ** (d / 12), i * 0.1, 0.9 - i * 0.05, 0.07, 'triangle')); [0, 7, 12].forEach(d => this.tone(262 * 2 ** (d / 12), 0.8, 1.6, 0.06, 'triangle')); this.hiss(0, 1.6, 0.14, 2600, 'highpass'); break;
      case 'szarnyak': for (let i = 0; i < 9; i++) this.hiss(i * 0.055, 0.045, 0.14 * (1 - i / 11), 900 + i * 60); for (let i = 0; i < 4; i++) this.tone(3000 + Math.random() * 900, 0.1 + i * 0.11, 0.06, 0.02, 'sine', 3600); break;
      case 'tojas': this.tone(700, 0, 0.07, 0.09, 'sine', 980); this.tone(980, 0.07, 0.09, 0.07, 'sine', 760); break;
      case 'locsol': this.hiss(0, 0.7, 0.16, 3200, 'highpass'); this.hiss(0.05, 0.5, 0.1, 1500); break;
      case 'csobban': this.hiss(0, 0.22, 0.28, 1100); this.tone(420, 0.02, 0.14, 0.1, 'sine', 130); this.tone(620, 0.13, 0.1, 0.05, 'sine', 240); break;
      case 'roka': for (let i = 0; i < 2; i++) this.tone(760, i * 0.24, 0.17, 0.09, 'sawtooth', 430); break;
      case 'beszel': [[310, 390], [370, 300], [330, 430]].forEach(([a, b], i) => this.tone(a, i * 0.13, 0.12, 0.09, 'triangle', b)); break;
      case 'vasar': [392, 523, 659, 523, 784].forEach((f, i) => { this.tone(f, i * 0.14, 0.24, 0.07, 'square'); this.tone(f * 1.5, i * 0.14, 0.22, 0.035, 'triangle'); }); break;
      case 'motor': this.tone(60, 0, 0.7, 0.2, 'sawtooth', 110); this.hiss(0, 0.35, 0.14, 300); break;
      case 'jeg': this.tone(2400 + Math.random() * 1600, 0, 0.03, 0.02, 'triangle', 1200); this.hiss(0, 0.04, 0.05, 4200); break;
      case 'letter': this.hiss(0, 0.18, 0.18, 2600); [659, 880].forEach((f, i) => this.tone(f, 0.12 + i * 0.14, 0.5, 0.06, 'triangle')); break;
      case 'bad': this.tone(220, 0, 0.18, 0.12, 'triangle', 165); break;
      case 'ripe': this.tone(784, 0, 0.3, 0.06); this.tone(1175, 0.1, 0.4, 0.05); break;
      case 'thunder': this.hiss(0.05, 2.6, 1.6, 120, 'lowpass'); this.hiss(0.0, 0.3, 0.5, 700); break;
      case 'rooster': [[620, 0.12, 700], [760, 0.12, 820], [900, 0.6, 520]].reduce((t, [f, d, to]) => (this.tone(f, t, d, 0.035, 'sawtooth', to), t + d + 0.03), 0); break;
      case 'tyuk': for (let i = 0; i < 3; i++) this.tone(520 + i * 40, i * 0.13, 0.08, 0.05, 'square', 330); break;
      case 'juh': { const v = this.tone(330, 0, 0.7, 0.07, 'sawtooth', 270); if (v) { const l = this.c.createOscillator(), g = this.c.createGain(); l.frequency.value = 13; g.gain.value = 0.04; l.connect(g).connect(v.gain); l.start(); l.stop(this.c.currentTime + 0.7); } break; }
      case 'tehen': this.tone(145, 0, 1.2, 0.16, 'sawtooth', 98); break;
      case 'kecske': { const v = this.tone(470, 0, 0.5, 0.06, 'sawtooth', 390); if (v) { const l = this.c.createOscillator(), g = this.c.createGain(); l.frequency.value = 17; g.gain.value = 0.035; l.connect(g).connect(v.gain); l.start(); l.stop(this.c.currentTime + 0.5); } break; }
      case 'diszno': for (const t of [0, 0.22, 0.4]) { this.tone(120, t, 0.13, 0.12, 'sawtooth', 85); this.hiss(t, 0.1, 0.07, 500); } break;
      case 'lo': [[900, 0.16, 1250], [1250, 0.3, 900], [900, 0.45, 520]].reduce((t, [f, d, to]) => (this.tone(f, t, d, 0.04, 'sawtooth', to), t + d), 0); break;
      case 'kacsa': for (let i = 0; i < 3; i++) { this.tone(400 - i * 25, i * 0.17, 0.12, 0.06, 'sawtooth', 300); this.hiss(i * 0.17, 0.08, 0.05, 1200); } break;
      case 'liba': for (let i = 0; i < 2; i++) this.tone(330, i * 0.26, 0.2, 0.08, 'sawtooth', 520); break;
      case 'nyul': for (let i = 0; i < 3; i++) this.hiss(i * 0.09, 0.05, 0.08, 1500); this.tone(900, 0.28, 0.07, 0.02, 'sine', 1200); break;
      case 'alpaka': this.tone(300, 0, 0.75, 0.05, 'triangle', 235); this.tone(604, 0.05, 0.6, 0.014, 'sine', 470); break;
      case 'bivaly': this.tone(112, 0, 1.3, 0.17, 'sawtooth', 74); this.hiss(1.2, 0.3, 0.09, 420); break;
      case 'puli': this.tone(430, 0, 0.09, 0.16, 'square', 210); this.tone(430, 0.2, 0.1, 0.14, 'square', 200); break;
    }
  }
  // hangszerek: f hangmagasság, t kezdés, g hangerő, d hossz
  voice(type, f, t, g, at, d, cut) { const c = this.c, o = c.createOscillator(), e = c.createGain(); o.type = type; o.frequency.value = f; e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(g, t + at); e.gain.setValueAtTime(g, t + Math.max(at, d - 0.12)); e.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.1); if (cut) { const l = c.createBiquadFilter(); l.frequency.value = cut; o.connect(l).connect(e); } else o.connect(e); e.connect(this.mus); if (type !== 'sawtooth') e.connect(this.echo); o.start(t); o.stop(t + d + 0.15); return o; }
  pluck(f, t, g) { const c = this.c; for (const [m, v, d] of [[1, 1, 1.6], [2, 0.4, 0.9], [3.01, 0.16, 0.5]]) { const o = c.createOscillator(), e = c.createGain(); o.type = 'triangle'; o.frequency.value = f * m; e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g * v, t + 0.006); e.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(e); e.connect(this.mus); e.connect(this.echo); o.start(t); o.stop(t + d + 0.05); } }
  bell(f, t, g) { const c = this.c; for (const [m, v, d] of [[1, 1, 2.4], [2.76, 0.35, 1.1], [5.4, 0.12, 0.5]]) { const o = c.createOscillator(), e = c.createGain(); o.frequency.value = f * m; e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g * v, t + 0.004); e.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(e); e.connect(this.mus); e.connect(this.echo); o.start(t); o.stop(t + d + 0.05); } }
  note({ f, g, on }, t, d) {
    if (on === 'citera') this.pluck(f, t, g * 0.8); else if (on === 'csengő') this.bell(f, t, g * 0.6); else if (on === 'cselló') { this.voice('sawtooth', f, t, g * 0.7, 0.22, d, 520); this.voice('sawtooth', f * 1.004, t, g * 0.5, 0.25, d, 480); }
    else if (on === 'harmonika') { this.voice('square', f, t, g * 0.32, 0.07, d, 1300); this.voice('square', f * 1.006, t, g * 0.28, 0.08, d, 1300); }
    else { const o = this.voice('sine', f * 2, t, g * 0.75, 0.05, d), c = this.c, l = c.createOscillator(), k = c.createGain(); this.voice('triangle', f * 4, t, g * 0.08, 0.05, d); l.frequency.value = 5.2; k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(f * 0.014, t + Math.min(0.5, d)); l.connect(k).connect(o.frequency); l.start(t); l.stop(t + d + 0.15); }
  }
  update(s) {                              // s: { wind, rain, engine, thresh, water, night: 0..1, season, herd: épületek, close: közelség }
    if (!this.c || this.c.state !== 'running') return; const t = this.c.currentTime, set = (p, v) => p.setTargetAtTime(v, t, 0.4);
    set(this.wind.g.gain, 0.02 + s.wind * 0.035); this.wind.f.frequency.setTargetAtTime(330 + Math.sin(t * 0.4) * 90 + s.wind * 80, t, 0.5); set(this.rain.g.gain, s.rain * 0.12); set(this.motor.gain, s.engine * 0.11); set(this.thresh.g.gain, s.thresh * (0.05 + 0.02 * Math.sin(t * 9))); set(this.brook.g.gain, s.water * (0.05 + 0.015 * Math.sin(t * 2.1))); set(this.brook2.g.gain, s.water * Math.max(0, 0.02 + 0.03 * Math.sin(t * 3.7) * Math.sin(t * 1.3))); this.season = s.season;
    if (t > this.birdAt) { this.birdAt = t + 1.5 + Math.random() * 6; if (s.rain < 0.2) this.nature(s); }
    if (t > this.herdAt) { this.herdAt = t + 9 + Math.random() * 14; const l = (s.herd || []).filter(b => !b.left && ANIMALS.includes(b.type)); if (l.length && s.close > 0.1 && s.night < 0.5) this.play(l[Math.floor(Math.random() * l.length)].type, 0.45 * s.close); }
    set(this.mus.gain, this.music ? 1 - s.night * 0.35 : 0); if (!this.music) { this.queue.length = 0; this.next = t + 0.5; return; }
    if (this.next < t - 1) this.next = t + 0.2;
    if (this.queue.length < 4 && this.next < t + 1.2) { const p = phrase(s.season, this.part++); for (const n of p.notes) this.queue.push({ n, t: this.next + n.t * p.q, d: n.d * p.q }); this.queue.sort((a, b) => a.t - b.t); this.next += p.len; }
    while (this.queue.length && this.queue[0].t < t + 0.35) { const q = this.queue.shift(); if (q.t > t - 0.05) this.note(q.n, Math.max(t, q.t), q.d); }      // a hangok csak közvetlenül megszólalás előtt készülnek
  }
  // madarak, tücskök, bagoly, varjú: évszak és napszak szerint
  nature({ night, season }) {
    const r = Math.random();
    if (night > 0.6) { if (season < 2) for (let i = 0; i < 5; i++) this.tone(4300, i * 0.055, 0.03, 0.012); else if (r < 0.4) { this.tone(392, 0, 0.3, 0.02, 'sine', 360); this.tone(392, 0.45, 0.6, 0.024, 'sine', 340); } return; }
    if (season === 3) { if (r < 0.35) for (let i = 0; i < 2 + r * 6; i++) this.tone(560, i * 0.34, 0.22, 0.012, 'sawtooth', 400); return; }
    if (season === 0 && r < 0.16) { for (let i = 0; i < 3; i++) { this.tone(659, i * 1.05, 0.22, 0.022); this.tone(523, i * 1.05 + 0.33, 0.32, 0.022); } return; }
    if (season === 1 && r < 0.4) { this.hiss(0, 1.6, 0.035, 5400); this.hiss(0.25, 1.2, 0.03, 4900); return; }
    const f = 2200 + Math.random() * 1500, n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) this.tone(f * (1 + Math.random() * 0.2), i * 0.13, 0.09, 0.014, 'sine', f * (0.8 + Math.random() * 0.5));
  }
}
