// Falusi utca: foglalás, alakítás, kiskert, zsebpénz, postaláda, felszabadítás, eszközváltás; a régi farmokon minden a helyén marad
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Sim } from '../js/sim.js';
import { Fleet } from '../js/fleet.js';
import { run, SERVER, HOST } from '../js/commands.js';
import { dump, revive, patch, step, digest } from '../js/sync.js';
import { clean, cleanText, pack, unpack, UZENET } from '../js/share.js';
import { BLOCK, PORTAK, STILUS, DISZ, VETEMENY, ZSEB, KEZDO, SEGITO, szakaszok, tisztaUtca } from '../js/utca.js';
import { DAY_SEC } from '../js/data.js';
import { SOUTH, UTCA, edge, setStreet, setLand, setMap, inStreet, ground, height, portaAt, portaXZ, portaUV } from '../js/map.js';
import { RULES } from '../js/rules.js';

const copy = o => JSON.parse(JSON.stringify(o)), fresh = () => { const s = new Sim(null, { map: 4711, diff: 'konnyu' }); new Fleet(s); s.money = 5e6; return s; }, cmd = (s, who, n, ...a) => run(s, n, a, true, who), regi = JSON.parse(readFileSync(new URL('./regi-deli.json', import.meta.url)));

{ // foglalás: az elsőé a hely, mindenkinek egy, és az utca továbbnő
  const s = fresh(), U = s.team.utca; assert.ok(cmd(s, 1, 'porta', 3)); assert.equal(cmd(s, 2, 'porta', 3), null, 'foglalt'); assert.equal(cmd(s, 1, 'porta', 4), null, 'már van'); for (const v of [-1, 8, 1.5, '4', null, undefined, NaN]) assert.equal(cmd(s, 2, 'porta', v), null, `${v}`); assert.ok(cmd(s, 2, 'porta', 4)); assert.equal(U[1].penz, KEZDO); assert.equal(s.portas(3), 1);
  for (let i = 3; i <= 8; i++) { assert.equal(szakaszok(U), 1); assert.ok(cmd(s, i, 'porta', [0, 1, 2, 5, 6, 7][i - 3])); } assert.equal(szakaszok(U), 2); assert.ok(cmd(s, 9, 'porta', 15)); for (let i = 10; i < 60; i++) for (let h = 0; h < PORTAK; h++) if (cmd(s, i, 'porta', h)) break; assert.equal(Object.keys(U).length, PORTAK); assert.equal(szakaszok(U), PORTAK / BLOCK); assert.equal(new Set(Object.values(U).map(p => p.h)).size, PORTAK);
}
{ // alakítás: csak a sajátját, a saját zsebpénzéből; amit megvett, az az övé marad
  const s = fresh(), m = s.money; assert.equal(cmd(s, 1, 'portastilus', 'fal', 1), null, 'porta nélkül'); cmd(s, 1, 'porta', 0); cmd(s, 2, 'porta', 1); const p = s.porta(1), q = copy(s.porta(2));
  assert.ok(cmd(s, 1, 'portastilus', 'fal', 1)); assert.equal(p.penz, KEZDO - STILUS.fal[1]); assert.ok(cmd(s, 1, 'portastilus', 'fal', 0)); assert.ok(cmd(s, 1, 'portastilus', 'fal', 1)); assert.equal(p.penz, KEZDO - STILUS.fal[1], 'másodszor ingyen'); assert.equal(cmd(s, 1, 'portastilus', 'teto', 4), null, 'nincs rá pénz');
  for (const a of [['van', 1], ['h', 1], ['toString', 0], ['fal', 99], ['fal', -1], ['fal', '1']]) assert.equal(cmd(s, 1, 'portastilus', ...a), null); p.penz = 5000; assert.ok(cmd(s, 1, 'portadisz', 0, 'pad')); assert.ok(cmd(s, 1, 'portadisz', 2, 'pad')); assert.deepEqual(p.disz, [null, null, 'pad', null], 'áttette, nem kettőzte'); assert.equal(p.penz, 5000 - DISZ.pad); assert.ok(cmd(s, 1, 'portadisz', 2, null)); for (const a of [[4, 'pad'], [0, '__proto__'], [0, 5], [0, null]]) assert.equal(cmd(s, 1, 'portadisz', ...a), null);
  assert.deepEqual(copy(s.porta(2)), q, 'a másé nem változott'); assert.equal(s.money, m, 'a közös kasszához nem nyúl');
  assert.ok(SERVER.has('portaajandek')); assert.equal(cmd(s, 1, 'portaajandek', 1, 2, 'torpe'), null, 'csak a szerver adhatja ki'); assert.ok(cmd(s, 0, 'portaajandek', 1, 2, 'torpe')); assert.ok(s.porta(2).van.includes('torpe') && s.porta(2).disz[0] === 'torpe'); assert.equal(p.penz, 5000 - DISZ.pad - DISZ.torpe); for (const a of [[1, 2, 'torpe'], [1, 1, 'kut'], [1, 9, 'kut'], [9, 1, 'kut'], [1, 2, 'x']]) assert.equal(cmd(s, 0, 'portaajandek', ...a), null);
}
{ // kiskert és zsebpénz
  const s = fresh(); cmd(s, 0, 'ujnap', 20000); cmd(s, 1, 'porta', 0); cmd(s, 2, 'porta', 1); const p = s.porta(1), q = s.porta(2); assert.ok(cmd(s, 1, 'portavet', 0, 'hagyma')); assert.equal(cmd(s, 1, 'portavet', 0, 'eper'), null, 'foglalt ágyás'); assert.equal(cmd(s, 1, 'portaszed', 0), null, 'még nem érett'); const was = q.penz; assert.equal(cmd(s, 2, 'portaontoz', 1), 1); assert.equal(q.penz, was + SEGITO); assert.equal(cmd(s, 2, 'portaontoz', 1), null, 'ma már megöntözték'); assert.equal(q.penz, was + SEGITO);
  s.day = 20; s.weather = 'napos'; s.kertnap(); const g = p.kert[0].g; assert.ok(Math.abs(g - 1 / VETEMENY.hagyma.nap) < 1e-3); s.kertnap(); assert.ok(Math.abs(p.kert[0].g - g * 1.5) < 1e-3, 'öntözés nélkül feleannyit nő'); while (p.kert[0].g < 1) s.kertnap(); const m = p.penz; assert.equal(cmd(s, 2, 'portaszed', 0), null, 'másé nem szedhető'); assert.equal(cmd(s, 1, 'portaszed', 0), VETEMENY.hagyma.ad); assert.equal(p.penz, m + VETEMENY.hagyma.ad); assert.equal(p.kert[0], null);
  cmd(s, 1, 'portavet', 1, 'eper'); s.day = 200; while (s.season !== 3) s.day++; s.kertnap(); assert.equal(p.kert[1].g, 0, 'télen pihen');
  const a = p.penz, b = q.penz, f = s.fields[0]; cmd(s, 1, 'locsol', f.id); assert.equal(p.penz, a + ZSEB.locsol); assert.equal(q.penz, b); s.stock.buza = 100; const got = cmd(s, 2, 'elad', 'buza', 50); assert.ok(Math.abs(q.penz - b - got * ZSEB.elad) < 0.02); const t = p.penz; for (let i = 0; i < 50; i++) cmd(s, 1, 'simogat', null); assert.equal(p.penz, t); cmd(s, 7, 'locsol', f.id); assert.ok(!s.team.utca[7], 'porta nélkül nincs zsebpénz');
}
{ // felszabadítás: csak a farm gazdája; a ház és minden dísz egy másik helyen várja a gazdáját
  const s = fresh(); cmd(s, 5, 'porta', 2); s.porta(5).penz = 9000; cmd(s, 5, 'portadisz', 1, 'kut'); cmd(s, 5, 'portastilus', 'teto', 3); const was = copy(s.team.utca[5]); assert.ok(HOST.has('portaki')); assert.equal(run(s, 'portaki', [5], false, 6), null); assert.ok(run(s, 'portaki', [5], true, 1)); assert.equal(s.porta(5), null); assert.equal(cmd(s, 5, 'portastilus', 'fal', 1), null); cmd(s, 6, 'porta', 2); assert.equal(cmd(s, 5, 'porta', 2), null); assert.ok(cmd(s, 5, 'porta', 4)); assert.deepEqual(copy(s.team.utca[5]), { ...was, h: 4 });
}
// régi farmok: az utca üresen jön hozzá, és semmi más nem változik; mentés, pillanatkép, megosztás oda-vissza
for (const [n, r] of regi.entries()) {
  assert.ok(!r.dump.raw.team?.utca); const { sim: s, fleet } = revive(copy(r.dump)); assert.deepEqual(s.team.utca, {}); for (const k of ['p', 'day', 'room', 'wall', 'floor', 'best', 'nap', 'het']) if (r.dump.raw.team?.[k] !== undefined) assert.deepEqual(copy(s.team[k]), r.dump.raw.team[k], `${n}: ${k}`); assert.equal(s.money, r.dump.raw.money); assert.deepEqual(copy(s.stock), r.dump.raw.stock); assert.deepEqual(s.lands, r.dump.raw.lands);
  assert.deepEqual(copy(s.buildings).map(b => [b.id, b.type, b.i, b.j]), r.dump.buildings.map(b => [b.id, b.type, b.i, b.j])); assert.deepEqual(new Sim(copy(r.save)).team.utca, {}); assert.deepEqual(new Sim(clean(copy(r.save))).team.utca, {});
  cmd(s, 0, 'ujnap', 20000); for (let i = 1; i < 5; i++) { assert.ok(cmd(s, i, 'porta', i)); cmd(s, i, 'portavet', 0, 'hagyma'); } cmd(s, 2, 'portastilus', 'virag', 1); assert.deepEqual(copy(new Sim(copy(s.save())).team.utca), copy(s.team.utca)); assert.deepEqual(copy(new Sim(clean(copy(s.save()))).team.utca), copy(s.team.utca)); assert.deepEqual(new Sim(await unpack(await pack(s.save()))).team.utca, {}, 'a vendég linkjében nincs benne');
  const a = revive(copy(dump(s))), b = revive(copy(dump(s))); for (let i = 1; i < DAY_SEC * 25; i++) { step(a.sim, a.fleet, 4, i); step(b.sim, b.fleet, 4, i); if (i % 100 === 0) for (const q of [a.sim, b.sim]) cmd(q, 3, 'portaontoz', 1); } assert.equal(digest(a.sim), digest(b.sim)); assert.ok(a.sim.team.utca[1].kert[0].g > 0); const c = revive(copy(dump(s))); if (patch(c.sim, dump(a.sim))) assert.equal(digest(c.sim), digest(a.sim)); const d = digest(a.sim); a.sim.team.utca[1].penz++; assert.notEqual(digest(a.sim), d, 'az eltérés kiderül'); void fleet;
}
{ // idegen adat
  const v = tisztaUtca({ __proto__: { h: 1 }, x: { h: 1 }, 1: { h: 2, fal: 99, teto: 2, van: ['fal1', 'fal0', 'fal77', 'pad', 'pad', '<b>', 5, null], disz: ['pad', 'pad', 'toString'], kert: [{ k: 'eper', g: 9, w: 5 }, { k: 'x' }, 7], penz: 1e99 }, 2: { h: 2 }, 3: null, 4: [], 5: { h: '3', penz: NaN } });
  assert.deepEqual(Object.keys(v), ['1', '2', '4', '5']); assert.deepEqual(v[1], { h: 2, fal: 0, teto: 2, kerites: 0, virag: 0, van: ['fal1', 'pad'], disz: ['pad', null, null, null], kert: [{ k: 'eper', g: 1, w: 1 }, null, null, null], penz: 1e7 }); assert.equal(v[2].h, -1, 'egy helyen egy porta'); assert.equal(v[5].h, -1); for (const x of [null, 5, 'a', []]) assert.deepEqual(tisztaUtca(x), {});
  assert.equal(cleanText('  Szia\n\u202e<b>Béla</b>\u0000  \u200b! '), 'Szia <b>Béla</b> !'); assert.equal([...cleanText('😀'.repeat(400))].length, UZENET); assert.equal(cleanText({}), '');
}
{ // az utca helye: a tanyához ér, és nem nyúl bele semmibe
  setMap(4711); setLand([]); setStreet(0); assert.equal(edge.z1, SOUTH); assert.ok(!inStreet(0, SOUTH + 1)); assert.equal(ground(0, SOUTH + 1), null); setStreet(1); assert.equal(edge.z1, SOUTH + UTCA.d); for (let x = -13.9; x < 14; x += 0.7) { assert.ok(Math.abs(ground(x, SOUTH + 1e-6) - height(x, SOUTH)) < 1e-3, 'lépcső a határon'); assert.equal(ground(x, SOUTH), height(x, SOUTH)); assert.equal(ground(x, SOUTH + 5), 0); }
  setStreet(5); const all = []; for (let h = 0; h < PORTAK; h++) { const p = portaAt(h); assert.ok(inStreet(p.x - UTCA.w / 2, p.z - 3) && inStreet(p.x + UTCA.w / 2, p.z + 3)); for (const q of all) assert.ok(Math.abs(q.x - p.x) >= UTCA.w || Math.abs(q.z - p.z) >= UTCA.sor); all.push(p); const [x, z] = portaXZ(h, 1.2, 2), uv = portaUV(x, z); assert.equal(uv.h, h); assert.ok(Math.abs(uv.u - 1.2) < 1e-9 && Math.abs(uv.v - 2) < 1e-9); } setStreet(0);
}
console.log('szabályok rendben');

// valódi szerver
let WS; try { WS = createRequire(new URL('../server/index.mjs', import.meta.url))('ws'); } catch { console.log('Kihagyva: előbb npm install --prefix server'); process.exit(0); }
const { Net } = await import('../js/net.js'), data = mkdtempSync(join(tmpdir(), 'porta-')), port = 21000 + process.pid % 20000, wait = ms => new Promise(r => setTimeout(r, ms)), until = async (fn, what, ms = 9000) => { const t = Date.now(); while (!fn()) { if (Date.now() - t > ms) throw new Error('időtúllépés: ' + what); await wait(15); } };
let srv, log = '', pushes = []; class Origin extends WS { constructor(u) { super(u, { origin: `http://localhost:${port}` }); this.on('error', () => {}); } }      // a szerver újraindulása közben elutasított kapcsolat után a kliens újra próbálkozik
const boot = async (env = {}) => { srv = spawn(process.execPath, ['server/index.mjs'], { env: { ...process.env, KOZOS_PORT: port, KOZOS_ADAT: data, KOZOS_STATIKUS: '1', KOZOS_VAR: '300', KOZOS_ERTESITES: '400', ...env }, stdio: ['ignore', 'pipe', 'pipe', 'ipc'] }); for (const s of [srv.stdout, srv.stderr]) s.on('data', b => { log += b; }); srv.on('message', m => m.ert && pushes.push(m.ert)); await new Promise((ok, no) => { srv.stdout.once('data', ok); srv.once('exit', () => no(new Error('nem indult el: ' + log))); }); }, halt = () => new Promise(r => { srv.once('exit', r); srv.send('stop'); });
const players = [], tick = setInterval(() => { for (const p of players) p.net.advance(0.02); }, 20);
const player = hello => { const p = { got: [], errors: [] }; p.net = new Net(`ws://localhost:${port}/kozos`, { enter() {}, people() {}, did() {}, speed() {}, state() {}, other: m => p.got.push(m), error: k => p.errors.push(k), secret: ok => { p.sealed = ok; } }, Origin); p.net.join({ r: RULES, ...hello }); players.push(p); p.cmd = (n, ...a) => new Promise(r => { const t = setTimeout(r, 6000, 'nincs válasz'); p.net.cmd(n, a, v => { clearTimeout(t); r(v); }); }); return p; };
const live = p => until(() => p.net.live, 'belépés').catch(e => { throw new Error(e.message + p.errors); }), ask = async (p, m) => { p.got = p.got.filter(q => q.t !== m.t); p.net.extra(m); const ok = q => q.t === m.t && !q.ki; await until(() => p.got.some(ok), 'válasz: ' + JSON.stringify(m)); return p.got.find(ok); }, saved = code => JSON.parse(readFileSync(join(data, code + '.json'), 'utf8'));

try {
  await boot(); const A = player({ nev: 'Anna', uj: { map: 4711, diff: 'konnyu', name: 'Utca' }, jelszo: 'titkos szó' }); await live(A); const kod = A.net.code; const B = player({ nev: 'Béla', kod }); await live(B);
  // egyszerre ugyanazt: az elsőé lesz
  const r = await Promise.all([A.cmd('porta', 2), B.cmd('porta', 2)]); assert.equal(r.filter(Boolean).length, 1); const [w, l] = r[0] ? [A, B] : [B, A]; assert.ok(await l.cmd('porta', 5)); assert.equal(A.net.sim.portas(2), w.net.me); await until(() => A.net.sim.portas(5) === l.net.me && B.net.sim.portas(5) === l.net.me, 'mindenki látja');
  // másét: a szerver sem engedi
  B.net.send({ t: 'p', id: 999, p: 'portaajandek', a: [A.net.me, B.net.me, 'pad'] }); B.net.send({ t: 'p', id: 1000, p: 'portaki', a: [A.net.me] }); await B.cmd('portaontoz', A.net.me); assert.ok(A.net.sim.porta(A.net.me)); assert.ok(!A.net.sim.porta(B.net.me).van.length);

  // postaláda: élőben jelez, távollétben értesít; a szöveg tisztított, a másiké nem olvasható
  A.got = []; assert.equal((await ask(B, { t: 'posta', id: A.net.me, sz: 'Szia <img src=x onerror=1>\u202e!' })).ok, A.net.me); await until(() => A.got.some(m => m.ki === 'Béla' && m.uj === 1), 'jelzés'); let box = (await ask(A, { t: 'posta' })).l; assert.deepEqual([box.length, box[0].ki, box[0].sz, box[0].uj], [1, 'Béla', 'Szia <img src=x onerror=1> !', 1]); assert.ok(!(await ask(A, { t: 'posta' })).l[0].uj, 'elolvasva'); assert.deepEqual((await ask(B, { t: 'posta' })).l, []);
  for (const m of [{ id: 77, sz: 'x' }, { id: B.net.me, sz: 'x' }, { id: A.net.me, sz: '  ' }, { id: A.net.me, sz: 5 }, { id: A.net.me, k: 'toString' }]) assert.equal((await ask(B, { t: 'posta', ...m })).hiba, 'hibas'); assert.equal((await ask(B, { t: 'posta', id: A.net.me, k: 'kut' })).hiba, 'ajandek', 'nincs rá zsebpénz'); assert.ok((await ask(B, { t: 'posta', id: A.net.me, k: 'pad', sz: 'Neked!' })).ok); await until(() => A.net.sim.porta(A.net.me).disz.includes('pad'), 'ajándék'); assert.equal((await ask(A, { t: 'posta', torol: box[0].n })).l.length, 1);
  const sub = { endpoint: 'https://fcm.googleapis.com/fcm/send/proba', keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) } }; await ask(A, { t: 'ert', s: sub, k: { be: false, farm: false }, l: 'hu' }); A.net.close(); await until(() => !B.net.people.find(p => p.id === A.net.me)?.on, 'elment'); assert.ok((await ask(B, { t: 'posta', id: A.net.me, sz: 'Titkos üzenet' })).ok); await until(() => pushes.length, 'értesítés'); assert.match(pushes[0].b, /Béla/); assert.ok(!JSON.stringify(pushes).includes('Titkos'), 'a szöveg nem megy ki az értesítésben');

  // eszközváltás: ugyanaz a játékos, egyszer használható kód, a név és a gazdaság marad
  const e = await ask(B, { t: 'eszkoz' }); assert.match(e.kod, /^[A-HJ-NP-Z2-9]{8}$/); assert.equal((await ask(B, { t: 'eszkoz', id: A.net.me })).hiba, 'gazda', 'tag nem kérhet kódot a gazda jogaira'); const B2 = player({ nev: 'Más', eszkoz: e.kod }); await live(B2); assert.deepEqual([B2.net.me, B2.net.nev, B2.net.host, B2.net.code], [B.net.me, 'Béla', false, kod]); await until(() => B.errors.includes('masik'), 'a régi eszköz kilép'); const X = player({ nev: 'X', eszkoz: e.kod }); await until(() => X.errors.length, 'elutasítás'); assert.deepEqual(X.errors, ['eszkoz'], 'másodszor nem jó');
  // a régi eszköz jegye is él tovább
  const jegy = B.net.ticket; B2.net.close(); const B3 = player({ nev: 'Béla', kod, jegy }); await live(B3); assert.equal(B3.net.me, B.net.me);
  // új kód a régit, a jelszócsere mindet érvényteleníti
  const k1 = (await ask(B3, { t: 'eszkoz' })).kod, k2 = (await ask(B3, { t: 'eszkoz' })).kod; B3.net.send({ t: 'jelszo', v: 'másik jelszó' }); await until(() => B3.sealed, 'jelszó'); for (const k of [k1, k2]) { const x = player({ nev: 'X', eszkoz: k }); await until(() => x.errors.length, 'elutasítás'); assert.deepEqual(x.errors, ['eszkoz']); }
  // a gazda kódot ad egy elfelejtett jelszóhoz: a tag levelet kap róla
  const A2 = player({ nev: 'Anna', kod, jegy: A.net.ticket }); await live(A2); assert.equal(A2.net.posta, 1); const h = await ask(A2, { t: 'eszkoz', id: B.net.me }); assert.equal(h.id, B.net.me); assert.ok((await ask(B3, { t: 'posta' })).l.some(q => q.kod && q.ki === 'Anna')); assert.equal((await ask(A2, { t: 'eszkoz', id: 555 })).hiba, 'gazda');
  // próbálkozás-korlát: utána a jó kód sem jut át erről a címről
  let last; for (let i = 0; i < 10; i++) { last = player({ nev: 'X', eszkoz: 'AAAAAAA' + 'BCDEFGHJKM'[i] }); await until(() => last.errors.length, 'elutasítás'); } assert.deepEqual(last.errors, ['sok']); const jo = player({ nev: 'X', eszkoz: h.kod }); await until(() => jo.errors.length, 'korlát'); assert.deepEqual(jo.errors, ['sok']);
  for (const k of [e.kod, k1, k2, h.kod]) assert.ok(!log.includes(k), 'kód a naplóban'); A2.net.close(); B3.net.close(); await halt(); const disk = readFileSync(join(data, kod + '.json'), 'utf8'); for (const k of [e.kod, k1, k2, h.kod]) assert.ok(!disk.includes(k), 'kód a lemezen'); console.log('postaláda és eszközváltás rendben');

  // régi közös farm: eredeti példány félretéve, a 40 tag fölötti farmon a portás tag megmarad
  const old = saved(kod), was = regi[0], d = { ...old, code: 'REGA22', nextId: 60, n: 5, dump: copy(was.dump), members: Array.from({ length: 40 }, (_, i) => ({ id: i + 1, name: 'T' + (i + 1), host: i === 0, keys: i < 2 ? old.members[i].keys : ['0'.repeat(64)] })) }; d.members[0].keys = old.members.find(m => m.host).keys; d.members[1].keys = ['1'.repeat(64)]; d.members[2].keys = old.members.find(m => !m.host).keys; const raw = JSON.stringify(d); writeFileSync(join(data, 'REGA22.json'), raw);
  await boot(); const G = player({ nev: 'T1', kod: 'REGA22', jegy: A.net.ticket }), T = player({ nev: 'T3', kod: 'REGA22', jegy: B3.net.ticket }); await live(G); await live(T); assert.equal(readFileSync(join(data, 'REGA22.portak.json'), 'utf8'), raw, 'az eredeti példány'); assert.ok(!existsSync(join(data, kod + '.portak.json')), 'az új farmról nem kell'); assert.equal(T.net.me, 3); assert.equal(Math.round(G.net.sim.loan), Math.round(was.dump.raw.loan)); assert.equal(G.net.sim.buildings.length, was.dump.buildings.length);
  assert.ok(await T.cmd('porta', 1)); await until(() => G.net.sim.portas(1) === 3, 'porta'); T.net.close(); await until(() => !G.net.people.find(p => p.id === 3)?.on, 'elment'); assert.ok(G.net.nameOf(3), 'a távollévő neve is látszik a kapuján');
  for (let i = 0; i < 4; i++) { const p = player({ nev: 'Jövevény' + i, kod: 'REGA22' }); await live(p); p.net.close(); await wait(60); } G.net.close(); await halt(); const after = saved('REGA22'); assert.ok(after.members.some(m => m.id === 3), 'a portás tag kiesett'); assert.ok(after.members.some(m => m.host)); assert.ok(after.members.length <= 40); assert.equal(after.dump.raw.team.utca[3].h, 1);
  // korábbi mentés visszaállítása a portákat nem viszi el
  mkdirSync(join(data, 'mentes', 'REGA22'), { recursive: true }); writeFileSync(join(data, 'mentes', 'REGA22', '2026-01-01.json'), raw); await boot(); const G2 = player({ nev: 'T1', kod: 'REGA22', jegy: A.net.ticket }); await live(G2); G2.net.extra({ t: 'mentesek', v: '2026-01-01' }); await until(() => G2.got.some(m => m.t === 'vissza') && G2.net.live && !G2.net.force, 'visszaállítás'); assert.equal(G2.net.sim.portas(1), 3, 'a porta a visszaállítás után is áll'); G2.net.close(); await halt();
  console.log('A falusi utca rendben.');
} finally { clearInterval(tick); for (const p of players) p.net.close(); srv?.kill(); await wait(200); rmSync(data, { recursive: true, force: true }); }
process.exit(0);
