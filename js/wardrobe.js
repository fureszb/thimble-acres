// Ruhásszekrény: a saját figura összeállítása forgatható 3D előnézettel, a választék képein is a saját figurával.
import * as THREE from 'three';
import { L } from './i18n.js';
import { figure, drop } from './figure.js';
import { PARTS, LOCK, unpack, pack, random, isOpen } from './looks.js';
import { ico } from './ui.js';

const $ = id => document.getElementById(id), HEAD = { y: 0.57, d: 0.98 }, FULL = { y: 0.36, d: 1.8 }, WEAR = { y: 0.27, d: 1.42 }, CHEST = { y: 0.4, d: 1.5 };
// fülenként a választható részek; a színek csak akkor látszanak, ha van mit színezni
const TABS = { alak: ['test', 'bor', 'szakall'], haj: ['haj', 'hajszin'], ruha: ['ruha', 'szin1', 'szin2'], fej: ['fej', 'fejszin'], extra: ['szem', 'extra', 'extraszin'] }, VIEW = { test: FULL, ruha: WEAR, extra: CHEST }, NEEDS = { fejszin: 'fej', extraszin: 'extra' };

// v: a mostani figura; done(új figura): mentéskor; back: bezáráskor; p: a játékos lapja, ebből látszik, mi van kinyitva
export function wardrobe(v, done, back, p = null) {
  const d = $('ablak'), K = L.ui.kozos, o = unpack(v); let tab = 'alak', r = null, me = null, spin = 0.35, held = null, turned = false, raf = 0;
  d.onclose = null; if (d.open) d.close();
  d.innerHTML = `<div class="szekreny"><div class="fej"><h2>${K.fig}</h2></div><div class="szinpad"><canvas tabindex="0" id="figkep" role="img" aria-label="${K.fig}"></canvas><p>${K.figText}</p><button class="gomb" id="figveletlen">${K.figRandom}</button></div>
    <div><div class="fulek" role="tablist">${Object.keys(TABS).map(k => `<button role="tab" id="ful-${k}" data-ful="${k}">${K.figTabs[k]}</button>`).join('')}</div></div><div class="test" id="figlap" role="tabpanel"></div><div class="ket zaro"><button class="gomb m" id="nem">${L.ui.cancel}</button><button class="gomb" id="igen">${K.figSave}</button></div></div>`;
  const c = $('figkep'), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 20), sun = new THREE.DirectionalLight('#fff0da', 2.6), S = 152; sun.position.set(2, 4, 4); scene.add(sun, new THREE.HemisphereLight('#eef4ff', '#c9ae8c', 1.9));
  try { r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true }); } catch (e) { console.warn('nincs előnézet', e); }      // kép nélkül is használható
  const aim = ({ y, d }, az, aspect) => { cam.aspect = aspect; cam.position.set(Math.sin(az) * d, y + 0.13 * d, Math.cos(az) * d); cam.lookAt(0, y, 0); cam.updateProjectionMatrix(); };
  const size = () => { const w = c.clientWidth, h = c.clientHeight; if (!r || !w) return; r.setPixelRatio(Math.min(2, devicePixelRatio)); r.setSize(w, h, false); };
  const dress = () => { if (!r) return; if (me) { scene.remove(me); drop(me); } me = figure(pack(o)); scene.add(me); };
  // egy választás képe: a saját figura azzal az egy eltéréssel
  const picture = (to, k, i) => { const g = figure(pack({ ...o, [k]: i })), x = to.getContext('2d'); me.visible = false; scene.add(g); aim(VIEW[k] || HEAD, k === 'extra' && ['hatizsak', 'kopeny', 'szarny'].includes(PARTS[k][i]) ? 2.6 : 0.42, 1); r.setPixelRatio(1); r.setSize(S, S, false); r.render(scene, cam); x.clearRect(0, 0, S, S); x.drawImage(c, 0, 0); scene.remove(g); drop(g); me.visible = true; };
  const draw = () => {
    const box = $('figlap'), top = box.scrollTop, was = document.activeElement?.id;
    for (const b of d.querySelectorAll('[data-ful]')) { b.setAttribute('aria-selected', b.dataset.ful === tab); b.tabIndex = b.dataset.ful === tab ? 0 : -1; }
    box.innerHTML = TABS[tab].filter(k => !NEEDS[k] || o[NEEDS[k]]).map(k => { const colors = PARTS[k][0][0] === '#', name = K.figParts[k]; return `<h3>${name}</h3><div class="${colors ? 'szinek' : 'mintak'}" role="radiogroup" aria-label="${name}">${PARTS[k].map((q, i) => { const lock = !isOpen(p, k, q) && LOCK[k][q]; return `<button role="radio" ${lock ? 'aria-disabled="true"' : ''} id="fg-${k}-${i}" data-k="${k}" data-i="${i}" aria-checked="${o[k] === i}" ${colors ? `style="--c:${q}" aria-label="${K.figColor(name, i + 1)}"` : ''}>${colors ? '' : `${r ? `<canvas width="${S}" height="${S}" aria-hidden="true"></canvas>` : ''}${K.figNames[k][i]}${lock ? `<small>${ico('lakat')}${L.ui.team.lock[lock[0]](lock[1])}</small>` : ''}`}</button>`; }).join('')}</div>${LOCK[k] ? `<p class="halk">${L.ui.team.lockNote}</p>` : ''}`; }).join('');
    dress(); if (r) { for (const b of box.querySelectorAll('.mintak button')) picture(b.querySelector('canvas'), b.dataset.k, +b.dataset.i); size(); frame(); }
    box.scrollTop = top; if (was?.startsWith('fg-')) $(was)?.focus({ preventScroll: true });
  };
  const frame = () => { const a = c.clientWidth / Math.max(1, c.clientHeight); aim(tab === 'haj' || tab === 'fej' ? { y: 0.55, d: 1.25 } : { y: 0.36, d: 2 }, 0, a); me.rotation.y = spin; r.render(scene, cam); };
  const loop = t => { if (!c.isConnected) return end(); raf = requestAnimationFrame(loop); if (!turned && !matchMedia('(prefers-reduced-motion: reduce)').matches) spin = Math.sin(t / 1400) * 0.55; frame(); };      // szemből ringatózik, amíg meg nem forgatják
  d.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.ful) { tab = b.dataset.ful; $('figlap').scrollTop = 0; draw(); } else if (b.dataset.k && b.getAttribute('aria-disabled') !== 'true') { o[b.dataset.k] = +b.dataset.i; draw(); } };
  d.onkeydown = e => {                      // nyilakkal: a fülek és a figura forgatása
    const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!s) return; if (e.target === c) { turned = true; spin += s * 0.25; e.preventDefault(); } else if (e.target.dataset.ful) { const l = Object.keys(TABS); tab = l[(l.indexOf(tab) + s + l.length) % l.length]; draw(); $('ful-' + tab).focus(); e.preventDefault(); }
  };
  c.onpointerdown = e => { held = e.clientX; turned = true; c.setPointerCapture(e.pointerId); }; c.onpointermove = e => { if (held === null) return; spin += (e.clientX - held) * 0.012; held = e.clientX; }; c.onpointerup = c.onpointercancel = () => { held = null; };
  $('figveletlen').onclick = () => { Object.assign(o, unpack(random(Math.random, p))); draw(); }; $('nem').onclick = () => d.close(); $('igen').onclick = () => { done(pack(o)); d.close(); };
  // az előző ablak bezárása késve is megérkezhet, és hálózati hibánál más ablak is a helyünkre léphet
  const closed = () => { if (!d.open || !c.isConnected) end(); }, end = () => { d.removeEventListener('close', closed); cancelAnimationFrame(raf); removeEventListener('resize', size); const ours = c.isConnected; d.onclick = d.onkeydown = null; if (me) drop(me); if (r) { r.dispose(); r.forceContextLoss(); } if (ours) back?.(); };
  d.addEventListener('close', closed); d.showModal(); addEventListener('resize', size); draw(); if (r) raf = requestAnimationFrame(loop); $('ful-' + tab).focus({ preventScroll: true });
}
