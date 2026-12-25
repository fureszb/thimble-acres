// A telepíthető változat épsége: friss service worker, létező fájlok, nincs külső függőség
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { files, stamp, rules } from '../tools/pwa.mjs';

const at = f => new URL('../' + f, import.meta.url), read = f => readFileSync(at(f), 'utf8'), list = files();
const sw = read('sw.js').replace(/\r\n/g, '\n'); assert.equal(sw, stamp(sw), 'elavult sw.js, futtasd: npm run pwa');

assert.equal(read('js/rules.js').replace(/\r\n/g, '\n'), rules(), 'elavult js/rules.js, futtasd: npm run pwa');

const html = read('index.html'), map = JSON.parse(html.match(/<script type="importmap">(.*?)<\/script>/s)[1]).imports;
assert.ok(!/(?:src|href)="https?:/.test(html), 'külső hivatkozás az index.html-ben');
for (const [, f] of html.matchAll(/(?:src|href)="([^"#]+)"/g)) assert.ok(list.includes(f), `nincs a gyorsítótárban: ${f}`);
for (const f of list.filter(f => f.endsWith('.js'))) for (const [, m] of read(f).matchAll(/from\s*['"](three[^'"]*)['"]/g)) {
  const t = m === 'three' ? map.three : m.replace('three/addons/', map['three/addons/']);
  assert.ok(list.includes(t.replace('./', '')), `${f}: hiányzó modul: ${m}`);
}
const man = JSON.parse(read('manifest.webmanifest'));
for (const i of man.icons) { assert.ok(existsSync(at(i.src)), i.src); const b = readFileSync(at(i.src)); assert.equal(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`, i.sizes, i.src); }
console.log(`PWA rendben, ${list.length} fájl.`);
