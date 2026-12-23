// Nyelvválasztás. L mindig az éppen használt nyelv szövegtára; váltáskor nem kell újratölteni az oldalt.
import hu from './lang/hu.js';
import en from './lang/en.js';

export const LANGS = { hu, en };
export let L = hu;
export const ft = n => L.ft(n);

const KEY = 'tenyernyi-tanya-nyelv', web = typeof document !== 'undefined', known = c => Object.hasOwn(LANGS, c);
const kept = k => { try { return localStorage.getItem(k); } catch { return null; } };
const watchers = [];
export const onLang = fn => watchers.push(fn);

// sorrend: ?lang=en a címben, korábbi választás, régi (még csak magyar) mentés, a böngésző nyelve, végül angol
function pick() {
  const asked = new URLSearchParams(location.search).get('lang'); if (known(asked)) return asked;
  if (known(kept(KEY))) return kept(KEY);
  if (kept('tenyernyi-tanya-1') || kept('tenyernyi-tanya-opt')) return 'hu';
  for (const l of navigator.languages || [navigator.language]) { const c = l.slice(0, 2).toLowerCase(); if (known(c)) return c; }
  return 'en';
}

export function setLang(code) {
  if (!known(code)) return;
  L = LANGS[code]; if (!web) return;
  try { localStorage.setItem(KEY, code); } catch {}
  const u = new URL(location.href); if (u.searchParams.has('lang') && u.searchParams.get('lang') !== code) { u.searchParams.delete('lang'); try { history.replaceState(null, '', u); } catch {} }
  document.documentElement.lang = code; document.title = L.ui.title;
  for (const e of document.querySelectorAll('[data-t]')) e.textContent = L.ui[e.dataset.t];
  for (const e of document.querySelectorAll('[data-ta]')) e.setAttribute('aria-label', L.ui[e.dataset.ta]);
  for (const e of document.querySelectorAll('[data-lang]')) e.setAttribute('aria-pressed', e.dataset.lang === code);
  for (const fn of watchers) fn();
}

// olyan felirat, amely nyelvváltáskor magától követi a nyelvet
export const say = (e, key) => { e.dataset.t = key; e.textContent = L.ui[key]; };

if (web) {
  for (const e of document.querySelectorAll('[data-lang]')) e.onclick = () => setLang(e.dataset.lang);
  setLang(pick()); document.documentElement.classList.add('kesz');
}
