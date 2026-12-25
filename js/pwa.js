// Telepíthető alkalmazás: service worker, frissítés a címlapon, és segítség a játék letöltéséhez Androidon, iPhone-on és gépen.
import { L } from './i18n.js';

const $ = id => document.getElementById(id), onTitle = () => document.body.classList.contains('cim');

let swapNow = null;
// --- service worker: az új változatra csak a címlapon vált, játék közben sosem tölt újra ---
if ('serviceWorker' in navigator) addEventListener('load', async () => {
  const sw = navigator.serviceWorker;
  try {
    const reg = await sw.register('sw.js', { updateViaCache: 'none' });
    const swap = () => {
      if (!reg.waiting || !sw.controller || !onTitle()) return;     // első telepítéskor nincs mit cserélni
      sw.addEventListener('controllerchange', () => { if (onTitle()) location.reload(); }, { once: true }); reg.waiting.postMessage('frissits');
    };
    swapNow = async () => { await reg.update(); swap(); }; swap(); reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') swap(); }); });
  } catch (e) { console.warn('service worker', e); }
});

// a szerver újabb szabályokkal fut, mint ez a példány
export const update = () => (swapNow ? swapNow() : Promise.resolve()).catch(() => {});

// --- letöltés -----------------------------------------------------------
const UA = navigator.userAgent, SEEN = 'tenyernyi-tanya-letoltes';
const ios = /iPhone|iPad|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), android = /Android/.test(UA);   // az iPad gépnek mondja magát
const embedded = /FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|Line\/|; wv\)/.test(UA);     // más alkalmazás beépített böngészőjéből nem lehet telepíteni
const inApp = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const svg = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const SIGN = { oszt: svg('<path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/>'), hozza: svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8v8M8 12h8"/>'), menu: svg('<path d="M12 5v.1M12 12v.1M12 19v.1" stroke-width="4"/>'), le: svg('<path d="M12 3v12M7 10l5 5 5-5M4 20h16"/>'), pipa: svg('<path d="M4 12.500 10 18 20 6"/>'), bongeszo: svg('<circle cx="12" cy="12" r="9"/><path d="M15.500 8.500l-2 5-5 2 2-5z"/>') };
let prompt = null, done = false, code = () => '', shown = false;

const refresh = () => { $('letolt').hidden = inApp || done || !(ios || android || prompt); if (shown) draw(); };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; refresh(); });
addEventListener('appinstalled', () => { prompt = null; done = true; refresh(); });

async function copy(b, text) { try { await navigator.clipboard.writeText(text); b.textContent = L.ui.app.copied; } catch { b.outerHTML = `<textarea readonly rows="3">${text}</textarea>`; } }

function draw() {
  const d = $('ablak'), A = L.ui.app, save = ios && !embedded && !done ? code() : '';
  const steps = done || prompt ? null : embedded ? [['menu', A.embedded[0]], ['bongeszo', A.embedded[1]]] : ios ? [['oszt', A.ios[0]], ['hozza', A.ios[1]], ['pipa', A.ios[2]]] : [['menu', A.android[0]], ['hozza', A.android[1]], ['pipa', A.android[2]]];
  d.innerHTML = `<div class="fej"><h2>${done ? A.doneTitle : A.title}</h2></div><div class="test"><div class="appfej"><img src="icons/icon-192.png" alt="" width="64" height="64"><p>${done ? A.doneText : A.text}</p></div>`
    + (steps ? `<ol class="lepesek">${steps.map(([k, t]) => `<li>${SIGN[k]}<span>${t}</span></li>`).join('')}</ol>` : '')
    + (save ? `<div class="appment"><p>${A.saveNote}</p><button class="gomb m" id="appkod">${L.ui.codeCopy}</button></div>` : '')
    + (embedded && !done ? `<button class="gomb m" id="appcim">${A.copyLink}</button>` : '')
    + (prompt ? `<div class="ket"><button class="gomb m" id="appnem">${A.later}</button><button class="gomb" id="appigen">${SIGN.le}${A.install}</button></div>` : `<button class="gomb" id="appnem">${done ? L.ui.done : A.play}</button>`) + '</div>';
  $('appnem').onclick = () => d.close();
  if (prompt) $('appigen').onclick = async () => { const p = prompt; prompt = null; p.prompt(); const { outcome } = await p.userChoice; if (outcome !== 'accepted') { d.close(); refresh(); } };
  if (save) $('appkod').onclick = e => copy(e.currentTarget, save);                                         // base64
  if (embedded && !done) $('appcim').onclick = e => copy(e.currentTarget, location.origin + location.pathname);
}
function open() { const d = $('ablak'); if (d.open) return; shown = true; draw(); d.onclose = () => { shown = false; }; d.showModal(); }

// a kész címlap hívja; save: a meglévő tanya kódja vagy üres, quiet: meghívóval vagy napi kihívással érkezőt nem állít meg
export function offerApp({ save, quiet }) {
  code = save; $('letolt').onclick = open; refresh();
  if (quiet || inApp || !(ios || android)) return;
  try { if (localStorage.getItem(SEEN)) return; localStorage.setItem(SEEN, '1'); } catch { return; }
  open();
}
