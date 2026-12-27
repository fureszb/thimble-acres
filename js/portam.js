// Saját porta a képernyőn: helyválasztás az utcán, a Portám ablak, mások portája, postaláda és az eszközváltás.
import { L, ft } from './i18n.js';
import { HALF, SOUTH, UTCA, street, portaAt } from './map.js';
import { STILUS, DISZ, HELYEK, VETEMENY, SEGITO, BLOCK, erett } from './utca.js';
import { FAL, TETO, VIRAG } from './porta.js';
import { UZENET } from './share.js';
import { ico } from './ui.js';
import { qrSvg } from './qr.js';

const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const LAPOK = { haz: 'porta', disz: 'unnep', kert: 'level', posta: 'beszed' }, SZIN = { fal: FAL, teto: TETO, virag: VIRAG };
export class Portam {
  constructor(g) { this.g = g; this.hely = 0; this.vazlat = ''; this.targy = ''; this.itt = 0; $('portam').onclick = () => { g.sound.play('click'); if (g.ui.panel?.k === 'portam') return g.ui.open(null); this.megnyit(); }; }
  get net() { return this.g.net; }
  get en() { return this.net && this.g.sim.porta(this.net.me); }
  nev(id) { return this.net.nameOf(+id) || L.ui.team.gone; }
  build() { this.utan = null; this.kesz = false; this.itt = 0; this.lev = null; }
  bar() { const e = $('portam'), n = this.net, k = n?.posta || 0; e.hidden = !n; if (!n) return; const h = `${ico('porta')}${L.ui.porta.gomb}${k ? `<em>${k}</em>` : ''}`; if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; } }
  // a Portám gomb: van hely, akkor odaviszi a kamerát, különben helyet választat
  megnyit(lap) { const g = this.g; if (!this.en) return g.setTool({ kind: 'porta' }); if (g.tool) g.setTool(null); this.oda(this.net.me); g.ui.open('portam', lap || (this.net.posta ? 'posta' : 'haz')); }
  oda(id) {
    const g = this.g, p = g.sim.porta(id); if (!p) return; if (g.rig.mode !== 'szabad') g.camera('szabad'); const o = portaAt(p.h), alle = innerWidth <= 820 && innerWidth < innerHeight, a = (o.s > 0 ? 0 : Math.PI) + (alle ? 0 : 0.3), x = alle ? 0 : 2.1, z = alle ? 2.6 : 0;
    Object.assign(g.rig.goal, { x: o.x + Math.cos(a) * x + Math.sin(a) * z, y: 0, z: o.z - Math.sin(a) * x + Math.cos(a) * z, yaw: a, pitch: 0.62, dist: alle ? 26 : 19, fov: 26 }); g.rig.stiff = 3; g.rig.idle = 0;
  }
  masik(id) { const g = this.g; if (id === this.net.me) { this.oda(id); return g.ui.open('portam', 'haz'); } if (this.kinek !== id) { this.kinek = id; this.vazlat = this.targy = ''; } this.oda(id); g.ui.open('porta', id); }

  // --- helyválasztás ------------------------------------------------------------
  // belépéskor, akinek nincs portája; then: ami utána jönne
  offer(then) {
    const g = this.g, U = L.ui.porta, d = $('ablak'); if (this.en) return then(); this.utan = then; let megy = false;
    g.ui.ask(U.kerdes, this.net.sim.team.utca[this.net.me] ? U.vissza : U.szoveg, U.valaszt, () => { megy = true; g.setTool({ kind: 'porta' }); }, U.kesobb); d.onclose = () => { if (!d.open && !megy) this.vege(); };
  }
  vege() { const f = this.utan; this.utan = null; f?.(); }
  // a kamera arra a szakaszra néz, ahol van még szabad hely; álló képen az utca hosszában
  eszkoz(t) {
    const g = this.g, U = g.sim.team.utca, telt = new Set(Object.values(U).map(p => p.h)), a = g.cam.aspect, tan = Math.tan(13 * Math.PI / 180), allo = a < 1, first = !t.back; t.back ||= { ...g.rig.goal }; g.rig.high = true; if (first) g.toolBar(t);
    if (first) {
      let h = 0; while (h < street.n * BLOCK && telt.has(h)) h++; const b = Math.min(h, street.n * BLOCK - 1) >> 3 << 3, cx = (portaAt(b).x + portaAt(b + 3).x) / 2, [u0, low] = g.band(), up = allo ? Math.max(u0, $('egyutt').getBoundingClientRect().bottom + 20) : u0, H = g.vh, k = H / (low - up), pitch = allo ? 1.25 : 1.05, w = allo ? UTCA.d - 5 : 28, m = allo ? 26 : UTCA.d - 5, yaw = allo ? Math.PI / 2 : 0;
      const dist = Math.min(g.rig.far, Math.max(w / 2 / (tan * a), m / 2 * Math.sin(pitch) / tan * k) * 1.12), q = (H - low - up) / H * dist * tan / Math.sin(pitch); Object.assign(g.rig.goal, { x: cx + Math.sin(yaw) * q, y: 0, z: SOUTH + (UTCA.ut[0] + UTCA.ut[1]) / 2 + Math.cos(yaw) * q, yaw, pitch, fov: 26, dist }); g.rig.stiff = 4;
    }
    for (const e of t.pins || []) e.remove(); t.sides = Array.from({ length: street.n * BLOCK }, (_, h) => { const o = portaAt(h); return [o.x + HALF - UTCA.w / 2, o.z + HALF - UTCA.sor / 2, UTCA.w, UTCA.sor, h]; });
    t.pins = t.sides.map(q => { const id = g.sim.portas(q[4]), e = document.createElement(id ? 'span' : 'button'); e.className = id ? 'hely' : 'hely szabad'; e.textContent = id ? this.nev(id) : L.ui.porta.ide; if (!id) e.onclick = () => this.valaszt(q[4]); $('jelek').append(e); return e; });
  }
  valaszt(h) {
    const g = this.g, U = L.ui.porta; if (g.sim.portas(h)) return; g.cmd('porta', [h], r => {
      if (g.tool?.kind !== 'porta') return; if (!r) { g.ui.toast({ text: U.elvitte, kind: 'baj' }); return this.eszkoz(g.tool); }
      this.kesz = true; g.from = null; g.setTool(null); this.oda(this.net.me); g.sound.play('goal'); const o = portaAt(h); for (const k of ['erme', 'sziv']) g.fx.burst(k, o.x, 0.8, o.z, 20, 1.8); g.ui.toast({ text: U.tied, kind: 'jo' });
      if (this.net.safe) return this.vege(); g.lobby.secret(U.jelszo); $('ablak').onclose = () => { if (!$('ablak').open) this.vege(); };
    });
  }
  toolOff() { if (this.kesz) this.kesz = false; else setTimeout(() => this.vege(), 0); }
  valtozott() { const g = this.g; if (g.tool?.kind === 'porta') g.utca.frissit(), this.eszkoz(g.tool); }

  // --- ablakok ------------------------------------------------------------------
  sajat(lap = 'haz') {
    const U = L.ui.porta, n = this.net, p = this.en; if (!n) return null; if (!p) return { t: U.cim, h: `<p>${n.sim.team.utca[n.me] ? U.vissza : U.szoveg}</p><button class="gomb" id="p-valaszt" data-a="p_valaszt">${U.valaszt}</button>` };
    const ar = (van, c) => van ? U.megvan : c ? ft(c) : U.ingyen, vesz = (van, c) => van || p.penz >= c; let h = '';
    if (lap === 'haz') h = Object.keys(STILUS).map(m => `<h3>${U.mik[m]}</h3><div class="valtozatok" role="radiogroup" aria-label="${U.mik[m]}">${STILUS[m].map((c, i) => { const van = !c || p.van.includes(m + i); return `<button role="radio" id="p-${m}${i}" data-a="p_stilus" data-v="${m}:${i}" aria-checked="${p[m] === i}" ${vesz(van, c) ? '' : 'disabled'}>${SZIN[m] ? `<i style="--c:${SZIN[m][i] || 'transparent'}"></i>` : ''}<b>${U.nevek[m][i]}</b><small>${ar(van, c)}</small></button>`; }).join('')}</div>`).join('');
    else if (lap === 'disz') h = `<p class="halk">${U.diszText}</p><div class="valtozatok ketto" role="radiogroup" aria-label="${U.lapok.disz}">${Array.from({ length: HELYEK }, (_, i) => `<button role="radio" id="p-hely${i}" data-a="p_hely" data-v="${i}" aria-checked="${this.hely === i}"><b>${U.helyek[i]}</b><small>${p.disz[i] ? U.diszek[p.disz[i]] : U.ures}</small></button>`).join('')}</div><h3>${U.helyek[this.hely]}</h3><div class="valtozatok ketto">${p.disz[this.hely] ? `<button id="p-le" data-a="p_disz" data-v=""><b>${U.leszed}</b><small>${U.diszek[p.disz[this.hely]]}</small></button>` : ''}${Object.entries(DISZ).map(([k, c]) => { const van = p.van.includes(k), itt = p.disz[this.hely] === k; return `<button id="p-d-${k}" data-a="p_disz" data-v="${k}" aria-pressed="${itt}" ${!itt && vesz(van, c) ? '' : 'disabled'}><b>${U.diszek[k]}</b><small>${ar(van, c)}</small></button>`; }).join('')}</div>`;
    else if (lap === 'kert') { const hely = p.kert.includes(null), szomjas = p.kert.some(a => a && !a.w && !erett(a)); h = `<div class="agyak">${p.kert.map((a, i) => `<div><b>${a ? U.novenyek[a.k] : U.ures}</b><small>${!a ? U.agy(i + 1) : erett(a) ? U.erett : U.no(Math.floor(a.g * 100), !!a.w)}</small>${erett(a) ? `<button class="gomb" id="p-szed${i}" data-a="p_szed" data-v="${i}">${U.szed(ft(VETEMENY[a.k].ad))}</button>` : ''}</div>`).join('')}</div>${szomjas ? `<button class="gomb" id="p-ontoz" data-a="p_ontoz">${ico('csepp')}${U.ontoz}</button>` : ''}<p class="halk">${U.kertText}</p>${hely ? `<h3>${U.ultet}</h3><div class="valtozatok ketto">${Object.entries(VETEMENY).map(([k, v]) => `<button id="p-v-${k}" data-a="p_vet" data-v="${k}" ${p.penz >= v.ar ? '' : 'disabled'}><b>${U.novenyek[k]}</b><small>${U.novenySor(ft(v.ar), v.nap, ft(v.ad))}</small></button>`).join('')}</div>` : ''}`; }
    else { if (n.live && (!this.lev || n.posta) && Date.now() - (this.kerve || 0) > 3000) { this.kerve = Date.now(); n.extra({ t: 'posta' }); } h = !this.lev ? `<p class="halk">${L.ui.kozos.faluLoad}</p>` : this.lev.length ? [...this.lev].reverse().map(l => `<div class="postalevel ${l.uj ? 'uj' : ''}"><b>${esc(l.ki)}</b><small>${new Date(l.at).toLocaleDateString(L.code, { month: 'short', day: 'numeric' })}</small>${l.sz ? `<p>${esc(l.sz)}</p>` : ''}${l.k && U.diszek[l.k] ? `<p>${U.kapott(U.diszek[l.k])}</p>` : ''}${l.kod ? `<p>${U.kodotKert}</p>` : ''}<button id="p-t${l.n}" data-a="p_torol" data-v="${l.n}" aria-label="${U.torol}">${ico('zar')}</button></div>`).join('') : `<p>${U.nincsLevel}</p>`; }
    return { t: U.cim, h: `<p class="zsebpenz">${U.zseb} <b>${ft(p.penz)}</b></p>${this.g.ui.tabs('p', 'p_lap', LAPOK, U.lapok, lap, { posta: n.posta })}${h}${lap === 'haz' ? `<p class="halk">${U.zsebText}</p>` : ''}<button class="gomb m" id="p-kod" data-a="p_kod">${U.masEszkoz}</button>` };
  }
  masok(id) {
    const U = L.ui.porta, n = this.net, s = this.g.sim, p = n && s.porta(id); if (!p) return null; const nev = this.nev(id), szomjas = p.kert.filter(a => a && !a.w && !erett(a)).length, van = p.kert.some(Boolean), adhat = this.en ? Object.entries(DISZ).filter(([k, c]) => !p.van.includes(k) && c <= this.en.penz) : [], tag = n.people.find(q => q.id === id);
    return { t: U.kie(nev), h: `<button class="gomb" id="p-ontoz" data-a="p_ontoz" data-v="${id}" ${szomjas ? '' : 'disabled'}>${ico('csepp')}${szomjas ? U.ontozi(ft(szomjas * SEGITO)) : van ? U.nemSzomjas : U.nincsKert}</button>
      <h3>${U.posta}</h3><label for="puzenet">${U.uzenet}<textarea id="puzenet" data-a="p_ir" rows="3" maxlength="${UZENET}">${esc(this.vazlat)}</textarea></label>${adhat.length ? `<label for="ptargy">${U.ajandek}<select id="ptargy" data-a="p_targy"><option value="">${U.semmi}</option>${adhat.map(([k, c]) => `<option value="${k}" ${this.targy === k ? 'selected' : ''}>${U.diszek[k]}, ${ft(c)}</option>`).join('')}</select></label>` : `<p class="halk">${U.nincsAjandek}</p>`}<button class="gomb" id="p-kuld" data-a="p_kuld" data-v="${id}">${U.kuld}</button>
      ${n.host ? `<h3>${U.gazda}</h3>${tag && !tag.host ? `<button class="gomb m" id="p-kodtag" data-a="p_kodtag" data-v="${id}">${U.kodTag}</button>` : ''}<button class="gomb m" id="p-ki" data-a="p_ki" data-v="${id}">${U.felszabadit}</button>` : ''}` };
  }
  do(a, v) {
    const g = this.g, n = this.net, U = L.ui.porta, c = (k, args, fn) => g.cmd(k, args, r => { if (r) fn?.(r); g.ui.refresh(); }), hang = k => () => g.sound.play(k); if (!n) return;
    ({
      valaszt: () => g.setTool({ kind: 'porta' }), lap: () => { g.ui.panel.o = v; $('ptest').scrollTop = 0; }, stilus: () => { const [m, i] = v.split(':'); c('portastilus', [m, +i], hang('build')); }, hely: () => { this.hely = +v; }, disz: () => c('portadisz', [this.hely, v || null], hang('build')),
      vet: () => c('portavet', [this.en.kert.indexOf(null), v], hang('build')), szed: () => c('portaszed', [+v], ad => { g.sound.play('ripe'); g.ui.toast({ text: U.szedve(ft(ad)), kind: 'jo' }); }), ontoz: () => c('portaontoz', [v ? +v : n.me], hang('locsol')),
      ir: () => { this.vazlat = v; }, targy: () => { this.targy = v; }, torol: () => { if (g.lobby.allowed('posta')) n.extra({ t: 'posta', torol: +v }); },
      kuld: () => { const sz = $('puzenet').value.trim(); this.vazlat = sz; if (!sz && !this.targy) return $('puzenet').focus(); if (g.lobby.allowed('posta')) n.extra({ t: 'posta', id: +v, sz, ...(this.targy ? { k: this.targy } : {}) }); },
      ki: () => g.ui.ask(U.felQ(esc(this.nev(v))), U.felText, U.felszabadit, () => c('portaki', [+v], () => g.ui.open(null))), kod: () => { if (g.lobby.allowed('eszkoz')) n.extra({ t: 'eszkoz' }); },
      kodtag: () => v && g.ui.ask(U.kodTag, U.kodTagText(esc(this.nev(v))), U.kodKer, () => { if (g.lobby.allowed('eszkoz')) n.extra({ t: 'eszkoz', id: +v }); }),
    })[a]?.();
  }
  got(m) {
    const g = this.g, n = this.net, U = L.ui.porta, say = (text, kind) => g.ui.toast({ text, kind });
    if (m.t === 'eszkoz') return m.kod ? this.kodAblak(m) : say(m.hiba === 'sok' ? L.ui.kozos.errors.sok : L.ui.kozos.hostOnly, 'baj');
    if (m.hiba) say(U.hibak[m.hiba] || U.hibak.hibas, 'baj'); else if (m.ok) { this.vazlat = this.targy = ''; if ($('puzenet')) $('puzenet').value = ''; g.sound.play('letter'); say(U.elment, 'jo'); }
    else if (m.l) { this.lev = m.l; n.posta = 0; } else if (m.ki) { n.posta = m.uj; this.lev = null; this.kerve = 0; g.sound.play('letter'); say(U.jott(m.ki), 'jo'); } this.bar();
  }
  // a kód csak itt látszik; a QR helyben készül, a kód a link # utáni részében van, így lekérdezésben nem megy ki
  kodAblak({ kod, id, el }) {
    const U = L.ui.porta, d = $('ablak'), link = `${location.origin}${location.pathname}#b=${kod}`; if (d.open) d.close(); let kep = ''; try { kep = qrSvg(link); } catch {}      // szokatlanul hosszú cím: marad a beírható kód
    d.innerHTML = `<div class="fej"><h2>${id === this.net.me ? U.masEszkoz : esc(U.kodCim(this.nev(id)))}</h2></div><div class="test gorgo eszkozkod">${kep}<div><p>${U.kodText}</p><div class="farmkod"><small>${U.kod}</small><b>${kod.slice(0, 4)} ${kod.slice(4)}</b></div><p class="halk">${U.kodMeddig(Math.round(el / 60000))}</p><p class="baj-t">${id === this.net.me ? U.kodVigyazz : esc(U.kodNeki(this.nev(id)))}</p><button class="gomb" id="nem">${L.ui.done}</button></div></div>`;
    $('nem').onclick = () => d.close(); d.onclose = () => { if (!d.open) d.innerHTML = ''; }; d.showModal();
  }
  // séta közben: kinek a kapuján lépett be
  update() { const g = this.g; if (!g.utca) return; const f = g.life.f, id = g.rig.mode === 'seta' ? g.utca.itt(f.x, f.z) : 0; if (id === this.itt) return; this.itt = id; if (id) g.ui.toast({ text: id === this.net.me ? L.ui.porta.itthon : L.ui.porta.kie(this.nev(id)), kind: 'hir' }); }
}
