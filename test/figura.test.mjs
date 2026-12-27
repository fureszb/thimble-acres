// A közös farm játékosainak figurája: érvényes választék, szövegek, modellek, mentés és továbbítás valódi szerverrel
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { RULES } from '../js/rules.js';
import { PARTS, basic, cleanLook, pack, unpack, random } from '../js/looks.js';
import { LANGS } from '../js/i18n.js';

for (let id = 1; id <= 40; id++) assert.deepEqual(cleanLook(basic(id)), basic(id));
for (let i = 0; i < 500; i++) { const v = random(); assert.deepEqual(cleanLook(v), v); assert.deepEqual(pack(unpack(v)), v); }
const good = basic(3); for (const bad of [null, undefined, 'x', {}, [], good.slice(1), [...good, 0], good.map(String), good.map(() => -1), good.map(() => 99), good.map(() => 0.5), good.map(() => null), good.map((n, i) => i ? n : NaN), { length: 13 }]) assert.equal(cleanLook(bad), null, JSON.stringify(bad));
for (const l in LANGS) { const K = LANGS[l].ui.kozos; for (const k in PARTS) { assert.ok(K.figParts[k], `${l} ${k}`); if (PARTS[k][0][0] !== '#') assert.equal(K.figNames[k].length, PARTS[k].length, `${l} ${k}`); } }
console.log('választék rendben');

let WS; try { WS = createRequire(new URL('../server/index.mjs', import.meta.url))('ws'); } catch { console.log('A szerveres rész kihagyva: előbb npm install --prefix server'); process.exit(0); }
const { Net } = await import('../js/net.js'), data = mkdtempSync(join(tmpdir(), 'figura-')), wait = ms => new Promise(r => setTimeout(r, ms)), port = 40000 + process.pid % 20000; let srv, err = '';
const boot = async () => { srv = spawn(process.execPath, ['server/index.mjs'], { env: { ...process.env, KOZOS_PORT: port, KOZOS_ADAT: data, KOZOS_STATIKUS: '1', KOZOS_VAR: '300' }, stdio: ['ignore', 'pipe', 'pipe', 'ipc'] }); srv.stderr.on('data', b => { err += b; }); await new Promise((ok, no) => { srv.stdout.once('data', ok); srv.once('exit', () => no(new Error('nem indult el: ' + err))); }); }, halt = () => new Promise(r => { srv.once('exit', r); srv.send('stop'); });
const until = async (fn, what, ms = 8000) => { const t = Date.now(); while (!fn()) { if (Date.now() - t > ms) throw new Error('időtúllépés: ' + what); await wait(15); } };
class Origin extends WS { constructor(u) { super(u, { origin: `http://localhost:${port}` }); this.on('error', () => {}); } }      // a szerver újraindulása közben elutasított kapcsolat után a kliens újra próbálkozik
const come = async hello => { const n = new Net(`ws://localhost:${port}/kozos`, { enter() {}, people() {}, did() {}, speed() {}, state() {}, error() {} }, Origin); n.join({ r: RULES, ...hello }); await until(() => n.live && n.mine, 'belépés'); return n; }, seen = (n, id) => n.people.find(p => p.id === id)?.fig?.join();
try {
  await boot(); const a = random(), b = random(), c = random(), A = await come({ nev: 'Anna', uj: { map: 5 }, jelszo: 'titkos szó', fig: a }), kod = A.code;
  const B = await come({ nev: 'Béla', kod, fig: 'rossz' }); assert.equal(seen(B, A.me), a.join()); assert.equal(B.mine.fig, undefined);      // érvénytelen figura: marad az alap
  B.extra({ t: 'fig', v: b }); await until(() => seen(A, B.me) === b.join() && seen(B, B.me) === b.join(), 'élő csere');
  B.extra({ t: 'fig', v: b.map(() => 99) }); B.extra({ t: 'fig', v: '<b>' }); B.extra({ t: 'fig' }); await wait(1300); assert.equal(seen(A, B.me), b.join()); assert.ok(A.live && B.live);
  const jegy = B.ticket, id = B.me; B.close(); await wait(200); await halt(); const f = join(data, kod + '.json'), d = JSON.parse(readFileSync(f)); assert.deepEqual(d.members.find(p => p.id === id).fig, b);
  delete d.members.find(p => p.id === A.me).fig; writeFileSync(f, JSON.stringify(d)); await boot();                        // Anna mostantól régi, figura nélküli tag
  const B2 = await come({ nev: 'Béla', kod, jegy, fig: c }); assert.equal(B2.me, id); assert.equal(B2.mine.fig.join(), b.join(), 'a farmon mentett figura az erősebb'); await until(() => A.live && B2.people.find(p => p.id === A.me)?.on, 'Anna visszajön', 20000); assert.equal(seen(B2, A.me), undefined);
  A.close(); B2.close(); await wait(100); await halt(); assert.equal(err, '', err); console.log('mentés és továbbítás rendben');
} catch (e) { console.error(err); srv?.kill(); throw e; } finally { rmSync(data, { recursive: true, force: true }); }
process.exit(0);
