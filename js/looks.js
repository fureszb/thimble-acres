// A közös farm játékosainak figurája: a választék és az ellenőrzése. DOM és Three.js nélkül, mert a szerver is ezt használja.
export const COLORS = ['#2b4a9b', '#3f8f4f', '#b5482f', '#7a4a9c', '#c78a1e', '#2f8a94', '#a33d6d', '#5a5f6b', '#d3382b', '#f1b92f', '#f2ede2', '#2c2a30'];
export const SKINS = ['#f6d2b4', '#e9b48a', '#d1966b', '#a86f48', '#7c4d31', '#573524'], HAIRS = ['#6b4a2e', '#2a211c', '#a5672f', '#e0b45c', '#b5472a', '#cfcac2', '#e58ab0', '#4f8fc0'];
// sorrend: ez a hálózati alak is, ezért új elem csak a listák végére kerülhet
export const PARTS = {
  test: ['ferfi', 'no'], bor: SKINS, haj: ['rovid', 'gondor', 'felhosszu', 'hosszu', 'lofarok', 'copf', 'konty', 'kopasz'], hajszin: HAIRS, szakall: ['nincs', 'bajusz', 'kecske', 'teli'],
  ruha: ['kertesz', 'ing', 'polo', 'melleny', 'ruha', 'szoknya', 'kabat', 'nepviselet'], szin1: COLORS, szin2: COLORS,
  fej: ['nincs', 'szalma', 'sapka', 'kendo', 'kalap', 'kotott', 'koszoru'], fejszin: COLORS, szem: ['nincs', 'szemuveg', 'napszemuveg'], extra: ['nincs', 'sal', 'hatizsak', 'csokor', 'taska', 'virag'], extraszin: COLORS,
};
const KEYS = Object.keys(PARTS);
// akárhonnan jött számsorból érvényes figura, vagy semmi
export const cleanLook = v => Array.isArray(v) && v.length === KEYS.length && v.every((n, i) => Number.isInteger(n) && n >= 0 && n < PARTS[KEYS[i]].length) ? [...v] : null;
export const unpack = v => Object.fromEntries(KEYS.map((k, i) => [k, v[i]])), pack = o => KEYS.map(k => o[k]);
// aki még nem választott: a régi gazda, a sorszáma szerinti ruhaszínnel
export const basic = id => pack({ test: 0, bor: 1, haj: 0, hajszin: 0, szakall: 1, ruha: 0, szin1: (id - 1) % 8, szin2: 10, fej: 1, fejszin: 8, szem: 0, extra: 0, extraszin: 8 });
export const random = (r = Math.random) => { const o = Object.fromEntries(KEYS.map(k => [k, Math.floor(r() * PARTS[k].length)])); if (o.test) o.szakall = 0; else if (o.ruha === 4 || o.ruha === 5) o.ruha = 0; if (o.szin2 === o.szin1) o.szin2 = (o.szin1 + 5) % COLORS.length; if (o.hajszin > 5 && r() < 0.6) o.hajszin %= 6; return pack(o); };
