// Közös farm valódi szerverrel: több játékos, megszakadó kapcsolat, jogosultság, hibás és rosszindulatú üzenetek, mentés és újraindítás
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { RULES } from '../js/rules.js';
import { digest, dump } from '../js/sync.js';
let WS; try { WS = createRequire(new URL('../server/index.mjs', import.meta.url))('ws'); } catch { console.log('Kihagyva: előbb npm install --prefix server'); process.exit(0); }
const { Net } = await import('../js/net.js');

const data = mkdtempSync(join(tmpdir(), 'kozos-')), wait = ms => new Promise(r => setTimeout(r, ms)), port = 20000 + process.pid % 20000;
let srv, err = '';
const boot = async (env = {}) => { srv = spawn(process.execPath, ['server/index.mjs'], { env: { ...process.env, KOZOS_PORT: port, KOZOS_ADAT: data, KOZOS_STATIKUS: '1', KOZOS_VAR: '300', ...env }, stdio: ['ignore', 'pipe', 'pipe', 'ipc'] }); srv.stderr.on('data', b => { err += b; }); await new Promise((ok, no) => { srv.stdout.once('data', ok); srv.once('exit', () => no(new Error('nem indult el: ' + err))); }); };
const halt = () => new Promise(r => { srv.once('exit', r); srv.send('stop'); });
const until = async (fn, what, ms = 8000) => { const t = Date.now(); while (!fn()) { if (Date.now() - t > ms) throw new Error('időtúllépés: ' + what); await wait(15); } };
class Origin extends WS { constructor(u) { super(u, { origin: `http://localhost:${port}` }); } }

// a Net egy szálon egy térképet kezel, ezért minden játékos ugyanazon a farmon van, mint ennek a folyamatnak a térképe
const players = []; const tick = setInterval(() => { for (const p of players) if (!p.frozen) p.net.advance(0.02); }, 20);
function join_(hello) { const p = { toasts: [], errors: [], states: [], did: [], enters: 0 }; p.net = new Net(`ws://localhost:${port}/kozos`, { enter: () => p.enters++, people() {}, did: (...a) => p.did.push(a), speed: v => { p.speed = v; }, state: v => p.states.push(v), error: k => p.errors.push(k) }, Origin); p.net.join({ r: RULES, ...hello }); players.push(p); p.cmd = (n, ...a) => new Promise(r => { const t = setTimeout(r, 6000, 'nincs válasz'); p.net.cmd(n, a, v => { clearTimeout(t); r(v); }); }); return p; }
const same = async (...ps) => { await until(() => ps.every(p => p.net.live && p.net.sim), 'csatlakozás'); const n = Math.max(...ps.map(p => p.net.n)) + 10; const seen = await Promise.all(ps.map(async p => { const adv = p.net.play.bind(p.net); let d; p.net.play = f => { const r = adv(f); if (p.net.n === n) d = JSON.stringify(dump(p.net.sim)); return r; }; await until(() => d, 'közös képkocka'); delete p.net.play; return d; })); const diff = (a, b, at = '') => a && b && typeof a === 'object' && typeof b === 'object' ? [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap(k => diff(a[k], b[k], `${at}.${k}`)) : Object.is(a, b) ? [] : [`${at}: ${JSON.stringify(a)?.slice(0, 80)} / ${JSON.stringify(b)?.slice(0, 80)}`]; for (const d of seen) assert.deepEqual(diff(JSON.parse(d), JSON.parse(seen[0])), []); };

try {
  await boot(); const A = join_({ nev: 'Anna', uj: { map: 4711, diff: 'konnyu', name: 'Próbafarm <b>' }, jelszo: 'titkos szó' }); await until(() => A.net.live, 'létrehozás'); const code = A.net.code; assert.match(code, /^[A-Z2-9]{6}$/); assert.ok(A.net.host); assert.equal(A.net.sim.name, 'Próbafarm b');
  const B = join_({ nev: 'Béla', kod: code }), C = join_({ nev: 'Cili', kod: code }); await until(() => B.net.live && C.net.live, 'csatlakozás'); assert.ok(!B.net.host); await until(() => A.net.people.filter(p => p.on).length === 3, 'három játékos'); await same(A, B, C);
  console.log('csatlakozás rendben');

  // bizonytalan hálózat: a belépés magától újrapróbálja, de kérés közben megszakadt új játékost vagy új farmot nem küld el kétszer
  { const flaky = (bad, early) => { let n = 0; return class { constructor() { this.n = ++n; this.readyState = 1; setTimeout(() => { if (this.n <= bad && early) return this.onclose({}); this.onopen(); if (this.n <= bad) this.onclose({}); }, 1); } static get count() { return n; } send() { this.sent = true; } close() {} }; };
    const go = (hello, K) => { const e = [], q = new Net('ws://x', { error: k => e.push(k), state() {} }, K); q.join(hello); return { e, q, K }; }, host = { nev: 'Anna', kod: code, jegy: 'x'.repeat(32) };
    const a = go(host, flaky(2, true)), b = go(host, flaky(2, false)), c = go({ nev: 'Új', uj: {} }, flaky(9, false)), d = go({ nev: 'Új', kod: code }, flaky(1, true)); await until(() => a.K.count === 3 && b.K.count === 3 && d.K.count === 2 && c.e.length, 'újrapróbálás', 9000); await wait(300);
    assert.deepEqual([a.e, b.e, c.e, d.e, c.K.count], [[], [], ['szerver'], [], 1]); for (const x of [a, b, c, d]) x.q.close(); console.log('bizonytalan hálózat rendben'); }

  const spot = k => { for (let i = 2; i < 26; i++) for (let j = 2; j < 26; j++) if (A.net.sim.checkBuilding(k, i, j)) return [i, j]; };
  // közös munka: mindenki mindenkinél ugyanazt látja
  A.net.cmd('seb', [4]); await until(() => A.net.speed === 4 && B.net.speed === 4 && C.net.speed === 4, 'közös sebesség');
  const f = B.net.sim.fields.find(q => q.stage === 'ures') || B.net.sim.fields[0], money = A.net.sim.money; assert.equal((await B.cmd('tabla', 4, 20, 3, 3) ?? await B.cmd('tabla', 18, 20, 3, 3))?.tiles?.length ?? 9, 9);
  const done = await Promise.all([C.cmd('epit', 'mehes', ...spot('mehes')), A.cmd('gepvesz', 'traktor'), C.cmd('biztos', true)]); assert.ok(done.every(Boolean), 'elutasított parancs'); await Promise.all([A.cmd('ut', 5, 5, 9, 5), B.cmd('vet', f.id, 'buza')]); await same(A, B, C); assert.ok(A.net.sim.money < money); assert.ok(A.net.sim.insured && B.net.sim.insured); assert.ok(A.did.some(d => d[0] === B.net.me)); assert.ok(B.net.log.some(l => l[0] === 'Béla'));
  // ketten ugyanazt: a tábla csak egyszer vethető be, a pénz csak egyszer fogy
  const g = A.net.sim.fields.find(q => ['ures', 'tarlo'].includes(q.stage) && !q.job && Object.keys(q)); if (g) { const crop = ['buza', 'kukorica', 'lucerna', 'krumpli', 'napraforgo'].find(k => A.net.sim.canSow(g, k)); if (crop) { const r = await Promise.all([A.cmd('vet', g.id, crop), B.cmd('vet', g.id, crop)]); assert.equal(r.filter(Boolean).length, 1, 'kétszer vetették be'); } }
  await same(A, B, C); console.log('közös munka rendben');

  // jogosultság: a vendég nem bonthat, és nem hazudhatja magát gazdának
  const loan = A.net.sim.loan; B.net.cmd('felvesz', []); B.net.cmd('szunt', [f.id]); B.net.send({ t: 'p', id: 9999, p: 'felvesz', a: [], host: 1, gazda: true }); await wait(500); assert.equal(A.net.sim.loan, loan); assert.ok(A.net.sim.fields.some(q => q.id === f.id)); assert.ok(await A.cmd('felvesz')); await same(A, B, C); assert.equal(B.net.sim.loan, A.net.sim.loan);
  // hibás paraméterek nem viszik el a farmot
  for (const a of [['elad', 'buza', -5], ['elad', 'buza', 1e308], ['elad', '__proto__', 1], ['elad', 'buza', '5'], ['vet', f.id, 'constructor'], ['tabla', 0, 0, 1e9, 1], ['tabla', -5, 2, 3, 3], ['ut', 1, 1, 99, 99], ['ut', null, {}, [], 'x'], ['epit', 'toString', 1, 1], ['nevezes', 'buza'], ['nevezes', [[], {}]], ['recept', 1, '__proto__'], ['erdomod', 7], ['seb', 100], ['segit', 'valueOf']]) C.net.cmd(a[0], a.slice(1)); C.net.cmd('nincsilyen', []); C.net.cmd('constructor', []); await wait(400); await same(A, B, C); assert.equal(A.net.speed, 4);
  console.log('jogosultság és hibás parancsok rendben');

  // gépvezetés: egy gépen egy ember ül, kettőn ketten; mindenki ugyanazt látja, és aki elmegy, annak a gépe hazaindul
  A.net.cmd('seb', [1]); await until(() => A.net.speed === 1, 'lassítás'); const [m1, m2] = A.net.sim.machines.filter(m => !m.broken && !m.fix), at = p => p.net.sim.machines.find(m => m.id === m1.id);
  assert.equal((await Promise.all([B.cmd('vezet', m1.id), C.cmd('vezet', m1.id)])).filter(Boolean).length, 1, 'ketten ültek egy gépre'); await until(() => at(A).by && at(B).by && at(C).by, 'mindenki látja a vezetőt'); await until(() => !(at(A).refill > 0), 'tankolás vége', 15000); const D1 = at(A).by === B.net.me ? B : C, D2 = D1 === B ? C : B; assert.ok(await D2.cmd('vezet', m2.id)); assert.ok(!(await D2.cmd('vezet', m1.id)));
  const from = [at(A).x, at(A).z]; D1.net.steer(0.3, 1); D2.net.steer(-0.5, 1); D2.net.cmd('kormany', [5, 1]); D2.net.cmd('kormany', ['1', null]); await wait(1500); D1.net.steer(0, -1); await wait(700); await same(A, B, C); assert.ok(Math.hypot(at(A).x - from[0], at(A).z - from[1]) > 0.05, 'nem mozdult a gép'); assert.equal(at(A).state, 'kezi');
  assert.ok(await D1.cmd('leszall')); await until(() => !at(A).by, 'leszállás'); D2.net.ws.terminate(); await until(() => !A.net.sim.machines.some(m => m.by), 'elment vezető'); await until(() => D2.states.at(-1) === true, 'visszatérés'); await same(A, B, C); A.net.cmd('seb', [4]); await until(() => A.net.speed === 4, 'gyorsítás');
  // ki hol jár
  B.net.here(3.21, -4.5, 7); C.net.send({ t: 'hol', p: [1e9, 0, 0] }); C.net.send({ t: 'hol', p: 'x' }); await until(() => A.net.spots.get(B.net.me)?.[0] === 3.21, 'látszik a másik'); assert.ok(!A.net.spots.has(C.net.me)); console.log('vezetés és figurák rendben');

  // megszakadt kapcsolat: a többiek közben dolgoznak, a visszatérő ugyanonnan folytatja, ugyanazként
  const me = B.net.me; B.net.ws.terminate(); await until(() => B.states.at(-1) === false, 'szakadás'); assert.ok(await A.cmd('epit', 'bala', ...spot('bala'))); await until(() => B.states.at(-1) === true, 'visszatérés'); assert.equal(B.net.me, me); await same(A, B, C);
  // elcsúszott gép: az ellenőrző szám észreveszi, és helyreáll
  B.net.real(); B.net.sim.money += 12345; B.net.sim.seed ^= 7; await until(() => B.net.sim.seed === A.net.sim.seed || Math.abs(B.net.sim.money - A.net.sim.money) < 5000, 'helyreállás'); await wait(2500); await same(A, B, C); assert.equal(B.errors.length, 0);
  // lefagyott lap: percekkel később is felzárkózik
  C.frozen = true; await wait(6500); C.frozen = false; C.net.away(false); await wait(300); await same(A, B, C); console.log('szakadás, elcsúszás, lemaradás rendben');

  // ugyanazzal a jeggyel második helyről: az új él, a régi kap egy üzenetet
  const B2 = join_({ nev: 'Béla', kod: code, jegy: B.net.ticket }); await until(() => B2.net.live && B.errors.includes('masik'), 'második lap'); assert.equal(B2.net.me, me);
  for (const [h, e] of [[{ nev: 'X', kod: 'AAAAAA' }, 'nincs'], [{ nev: '', kod: code }, 'nev'], [{ nev: 'X', kod: '../../' }, 'nincs'], [{ nev: 'X', uj: {} }, 'rovid'], [{ nev: 'X', uj: {}, jelszo: 'rövid' }, 'rovid'], [{ nev: 'X', kod: code, r: 'regi' }, 'regi']]) { const p = join_(h); await until(() => p.errors.length, e); assert.equal(p.errors[0], e); }

  // jelszó: új eszközről, jegy nélkül is ugyanaz a játékos, és a gazda gazda marad
  for (const [h, e] of [[{ nev: 'anna', kod: code }, 'jelszo'], [{ nev: 'Anna', kod: code, jelszo: 'nem ez az' }, 'rossz'], [{ nev: 'Anna', kod: code, jelszo: { length: 9 } }, 'rossz']]) { const p = join_(h); await until(() => p.errors.length, e); assert.equal(p.errors[0], e); assert.ok(!p.net.sim); }
  const old = { ...A.net }, A2 = join_({ nev: 'ANNA', kod: code, jelszo: 'titkos szó' }); await until(() => A2.net.live, 'gazda új eszközről'); assert.ok(A2.net.host); assert.equal(A2.net.me, old.me); assert.notEqual(A2.net.ticket, old.ticket); await until(() => A.errors.includes('masik'), 'a régi lap szól'); assert.equal(A2.net.people.filter(p => p.host).length, 1);
  const A3 = join_({ nev: 'Anna', kod: code, jegy: old.ticket }); await until(() => A3.net.live, 'a régi eszköz jegye is él'); assert.ok(A3.net.host);
  // jelszócsere után a többi eszköz jegye nem ér semmit
  A3.net.send({ t: 'jelszo', v: 'rövid' }); A3.net.send({ t: 'jelszo', v: 'új titkos' }); await wait(700); const A4 = join_({ nev: 'Anna', kod: code, jegy: A2.net.ticket }); await until(() => A4.errors.length, 'visszavont jegy'); assert.equal(A4.errors[0], 'jelszo');
  for (let i = 0; i < 12; i++) { const p = join_({ nev: 'Anna', kod: code, jelszo: 'próba' + i + 'xx' }); await until(() => p.errors.length, 'találgatás'); if (i > 9) assert.equal(p.errors[0], 'sok'); } assert.ok(A3.net.live);
  const swap = A3; players.splice(players.indexOf(A), 1); Object.assign(A, swap); players.splice(players.indexOf(swap), 1); players.push(A); console.log('jelszó rendben');

  // rosszindulatú kliensek
  await new Promise(r => { const w = new WS(`ws://localhost:${port}/kozos`, { origin: 'https://gonosz.example' }); w.on('error', r); w.on('open', () => assert.fail('idegen oldalról is beenged')); });
  for (const junk of ['{', '[]', '"x"', 'null', '{"t":"p"}', Buffer.from([1, 2, 3]), 'x'.repeat(9000)]) await new Promise(r => { const w = new Origin(`ws://localhost:${port}/kozos`); w.on('open', () => w.send(junk)); w.on('error', () => {}); w.on('close', r); });
  for (let i = 0; i < 1500; i++) C.net.send({ t: 'p', id: i, p: 'simogat', a: [null] }); await wait(600); await same(A, B2); console.log('rosszindulatú kliensek rendben');

  // nyolc hely
  const more = Array.from({ length: 7 }, (_, i) => join_({ nev: 'V' + i, kod: code })); await until(() => more.some(p => p.errors.includes('tele')) && more.filter(p => p.net.live).length >= 5, 'telt ház'); for (const p of more) p.net.close();

  // mentés, leállás, újraindítás: minden megmarad, a játékosok maguktól visszatérnek
  await until(() => A.net.people.filter(p => p.on).length <= 3, 'kiürül'); await same(A, B2); A.net.cmd('seb', [0]); await until(() => A.net.speed === 0 && B2.net.speed === 0, 'szünet'); await wait(200); const before = digest(A.net.sim), day = A.net.sim.day; await halt(); assert.deepEqual(readdirSync(data), [code + '.json']); const saved = readFileSync(join(data, code + '.json'), 'utf8'); assert.ok(!saved.includes(A.net.ticket), 'a belépőjegy nyíltan van a mentésben'); assert.ok(!saved.includes('titkos'), 'a jelszó nyíltan van a mentésben');
  // az első kiadás mentésében még egy jegy volt, jelszó nélkül
  const v1 = JSON.parse(saved); for (const p of v1.members) if (p.id === B2.net.me) { p.key = p.keys.at(-1); delete p.keys; } writeFileSync(join(data, code + '.json'), JSON.stringify(v1));
  await boot(); await until(() => A.net.live && B2.net.live, 'visszatérés az újraindítás után', 15000); assert.equal(digest(A.net.sim), before); assert.equal(A.net.sim.day, day); assert.ok(A.net.host); assert.equal(B2.net.me, me); await same(A, B2);
  // üres farmon áll az idő
  A.net.cmd('seb', [4]); await until(() => A.net.speed === 4, 'tempó'); const n = A.net.n; for (const p of players) p.net.close(); await wait(1800); const D = join_({ nev: 'Dani', kod: code }); await until(() => D.net.live, 'újranyitás'); assert.ok(D.net.n - n < 25, `üresen is telt az idő: ${D.net.n - n}`); D.net.close(); await halt();
  assert.equal(err, '', 'hiba a szerver naplójában'); console.log('A közös farm szervere rendben.');
} catch (e) { console.error(e, err); process.exitCode = 1; srv?.kill(); } finally { clearInterval(tick); for (const p of players) p.net.close(); await wait(100); rmSync(data, { recursive: true, force: true }); }
process.exit();
