// Minden hang helyben, kódból készül: környezeti zajok, gépek, visszajelzések és egy önmagát író, lassú citera-dallam.
export class Sound {
  constructor() { this.on = true; this.music = true; this.vol = 0.7; }
  start() {
    if (this.c) { this.c.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.c = new A(); this.out = c.createGain(); this.out.gain.value = this.on ? this.vol : 0;
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; this.out.connect(lim).connect(c.destination);
    const len = c.sampleRate * 2, b = this.noiseBuf = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; l = (l + 0.04 * w) / 1.04; d[i] = w * 0.35 + l * 3; }
    this.wind = this.noise('bandpass', 420, 0.6); this.rain = this.noise('highpass', 1500, 0.4);
    // motor: két fűrészfog szűrőn át
    const m = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 240; m.gain.value = 0; for (const h of [46, 69.5]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = h; o.connect(f); o.start(); } f.connect(m).connect(this.out); this.motor = m;
    // visszhang a zenéhez
    const dl = c.createDelay(1), fb = c.createGain(), lp = c.createBiquadFilter(); dl.delayTime.value = 0.37; fb.gain.value = 0.34; lp.frequency.value = 1800; dl.connect(lp).connect(fb).connect(dl); lp.connect(this.out); this.echo = dl;
    this.next = c.currentTime + 1.2; this.step = 0; this.note = 4; this.birdAt = c.currentTime + 2;
  }
  noise(type, freq, q) { const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noiseBuf; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(this.out); s.start(); return { f, g }; }
  pause(v) { if (!this.c) return; if (v) this.c.suspend(); else this.c.resume(); }   // háttérben teljes csend
  setOn(v) { this.on = v; if (this.c) this.out.gain.setTargetAtTime(v ? this.vol : 0, this.c.currentTime, 0.05); }
  tone(f, t, d, g, type = 'sine', to) { if (!this.c || !this.on) return; const c = this.c, o = c.createOscillator(), v = c.createGain(), s = c.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, s); if (to) o.frequency.exponentialRampToValueAtTime(to, s + d); v.gain.setValueAtTime(0.0001, s); v.gain.exponentialRampToValueAtTime(g, s + 0.008); v.gain.exponentialRampToValueAtTime(0.0001, s + d); o.connect(v).connect(this.out); o.start(s); o.stop(s + d + 0.05); return v; }
  hiss(t, d, g, freq, type = 'bandpass') { if (!this.c || !this.on) return; const c = this.c, s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain(), a = c.currentTime + t; s.buffer = this.noiseBuf; f.type = type; f.frequency.value = freq; v.gain.setValueAtTime(g, a); v.gain.exponentialRampToValueAtTime(0.0001, a + d); s.connect(f).connect(v).connect(this.out); s.start(a, Math.random()); s.stop(a + d); }
  play(n) {
    switch (n) {
      case 'click': this.tone(520, 0, 0.06, 0.08, 'triangle', 380); break;
      case 'coin': this.tone(988, 0, 0.12, 0.09, 'triangle'); this.tone(1319, 0.08, 0.35, 0.09, 'triangle'); break;
      case 'build': this.tone(160, 0, 0.16, 0.3, 'triangle', 80); this.hiss(0, 0.12, 0.25, 900); this.tone(240, 0.11, 0.14, 0.2, 'triangle', 120); break;
      case 'broken': this.hiss(0, 0.5, 0.5, 500); for (let i = 0; i < 4; i++) this.tone(120 - i * 14, i * 0.13, 0.1, 0.16, 'square', 60); break;
      case 'hammer': this.tone(900, 0, 0.05, 0.05, 'triangle', 500); this.hiss(0, 0.05, 0.1, 1800); break;
      case 'goal': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, i * 0.11, 0.5, 0.08, 'triangle')); break;
      case 'kattan': this.hiss(0, 0.03, 0.4, 2600, 'highpass'); this.hiss(0.09, 0.05, 0.3, 1800); break;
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
      case 'puli': this.tone(430, 0, 0.09, 0.16, 'square', 210); this.tone(430, 0.2, 0.1, 0.14, 'square', 200); break;
    }
  }
  pluck(f, t, g) { const c = this.c; for (const [m, v, d] of [[1, 1, 1.6], [2, 0.4, 0.9], [3.01, 0.16, 0.5]]) { const o = c.createOscillator(), e = c.createGain(); o.type = 'triangle'; o.frequency.value = f * m; e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(g * v, t + 0.006); e.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(e); e.connect(this.out); e.connect(this.echo); o.start(t); o.stop(t + d + 0.05); } }
  update(s) {                              // s: { wind, rain, engine 0..1, night, season, paused }
    if (!this.c || this.c.state !== 'running') return; const t = this.c.currentTime, set = (p, v) => p.setTargetAtTime(v, t, 0.4);
    set(this.wind.g.gain, 0.02 + s.wind * 0.035); this.wind.f.frequency.setTargetAtTime(330 + Math.sin(t * 0.4) * 90 + s.wind * 80, t, 0.5); set(this.rain.g.gain, s.rain * 0.12); set(this.motor.gain, s.engine * 0.11);
    if (t > this.birdAt) { this.birdAt = t + 1.5 + Math.random() * 6; if (s.rain < 0.2) { if (s.night > 0.6) { if (s.season < 3) for (let i = 0; i < 5; i++) this.tone(4300, i * 0.055, 0.03, 0.012); } else if (s.season < 3) { const f = 2200 + Math.random() * 1500, n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) this.tone(f * (1 + Math.random() * 0.2), i * 0.13, 0.09, 0.014, 'sine', f * (0.8 + Math.random() * 0.5)); } } }
    if (this.music) while (this.next < t + 0.3) {                                   // ötfokú, véletlenszerűen lépkedő dallam bordun alappal
      const sc = s.season === 3 ? [220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3] : [196, 220, 261.6, 293.7, 329.6, 392, 440, 523.3], n = this.step++, q = 0.46;
      if (n % 8 === 0) { this.pluck(sc[0] / 2, this.next, 0.045); this.pluck(sc[3] / 2, this.next + 0.02, 0.03); }
      if (Math.random() < (n % 2 ? 0.36 : 0.74) && n % 32 < 26) { this.note = Math.max(1, Math.min(7, this.note + [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)])); this.pluck(sc[this.note], this.next, 0.032 * (0.7 + Math.random() * 0.5)); }
      this.next += q * (n % 2 ? 0.92 : 1.08);
    }
  }
}
