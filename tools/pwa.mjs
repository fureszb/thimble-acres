// npm run pwa: beírja a sw.js-be a játék fájljait és a tartalmukból képzett változatszámot
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = new URL('../', import.meta.url), at = f => new URL(f, root);
const walk = d => readdirSync(at(d), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(`${d}/${e.name}`) : `${d}/${e.name}`);
export const files = () => ['css', 'icons', 'js', 'vendor'].flatMap(walk).filter(f => /\.(js|css|png|woff2)$/.test(f)).concat('manifest.webmanifest').sort();

// a sorvégek ne számítsanak, így Windowson és Linuxon ugyanaz a változatszám
const body = f => /\.(png|woff2)$/.test(f) ? readFileSync(at(f)) : readFileSync(at(f), 'utf8').replace(/\r\n/g, '\n');
export function stamp(src) {
  const list = files(), clean = src.replace(/\r\n/g, '\n').replace(/^const VERSION = .*$/m, "const VERSION = '';").replace(/^const FILES = .*$/m, 'const FILES = [];'), h = createHash('sha256').update(clean);
  for (const f of ['index.html', ...list]) h.update(`\0${f}\0`).update(body(f));
  return clean.replace("const VERSION = '';", `const VERSION = '${h.digest('hex').slice(0, 12)}';`).replace('const FILES = [];', `const FILES = ${JSON.stringify(list)};`);
}
// a közös farm szabályainak lenyomata: a szerver és a böngésző csak azonos szabályokkal játszhat együtt
const RULE_FILES = ['commands', 'data', 'fleet', 'looks', 'map', 'share', 'sim', 'sync', 'team', 'utca'];
export const rules = () => { const h = createHash('sha256'); for (const f of RULE_FILES) h.update(`\0${f}\0`).update(body(`js/${f}.js`)); return `// npm run pwa írja, kézzel ne módosítsd\nexport const RULES = '${h.digest('hex').slice(0, 12)}';\n`; };
if (process.argv[1] === fileURLToPath(import.meta.url)) { writeFileSync(at('js/rules.js'), rules()); const out = stamp(readFileSync(at('sw.js'), 'utf8')); writeFileSync(at('sw.js'), out); console.log(out.match(/VERSION = '(\w+)'/)[1], files().length, 'fájl'); }
