// A közös farmok szervere: farm létrehozása, csatlakozás kóddal, a parancsok sorrendje, mentés.
// Az nginx mögött, csak helyben hallgat. A játékszabályok a kitelepített js mappából jönnek, így mindig egyeznek a böngészőkével.
import http from 'node:http';
import { Worker } from 'node:worker_threads';
import { randomBytes, randomInt, createHash, timingSafeEqual, scrypt } from 'node:crypto';
import { promisify } from 'node:util';
import { readFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { readFile, writeFile, rename, copyFile, constants } from 'node:fs/promises';
import { join, resolve, extname, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WebSocketServer } from 'ws';

const E = process.env, DEV = process.argv.includes('dev') || !!E.KOZOS_STATIKUS, PORT = +(E.KOZOS_PORT || 8130), DATA = resolve(E.KOZOS_ADAT || 'adat'), APP = resolve(E.KOZOS_APP || join(import.meta.dirname, '..')), JS = pathToFileURL(join(APP, 'js') + sep).href;
const MAX = { farms: 2000, rooms: 25, online: 8, members: 40, log: 40 }, IDLE = +(E.KOZOS_VAR || 60000), SAVE = 30000;
const RULES_FILE = join(APP, 'js', 'rules.js'), rulesNow = () => readFileSync(RULES_FILE, 'utf8').match(/RULES = '(\w+)'/)[1], RULES = rulesNow();
const { cleanName } = await import(new URL('share.js', JS)), { LAND } = await import(new URL('map.js', JS)), { DIFF } = await import(new URL('data.js', JS)), { COMMANDS, HOST } = await import(new URL('commands.js', JS));
mkdirSync(DATA, { recursive: true });

const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', isCode = c => typeof c === 'string' && c.length === 6 && [...c].every(x => ABC.includes(x)), file = c => join(DATA, c + '.json');
const sha = t => createHash('sha256').update(t).digest('hex'), equal = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const rooms = new Map(), loading = new Map(); let farms = readdirSync(DATA).filter(f => /^\w{6}\.json$/.test(f)).length, closing = false;

// egyszerű korlát címenként: ennyi próbálkozás fér egy időablakba
const limiter = (max, ms) => { const m = new Map(); setInterval(() => m.clear(), ms).unref(); return ip => { const n = (m.get(ip) || 0) + 1; m.set(ip, n); return n <= max; }; };
const mayCreate = limiter(20, 3600e3), mayJoin = limiter(40, 60e3), mayTry = limiter(10, 900e3);

// a játékos jelszava: ezzel bármelyik eszközről ugyanaz a játékos (és gazda) marad. Csak a sózott lenyomata tárolódik.
const kdf = promisify(scrypt), isPass = v => typeof v === 'string' && v.length >= 6 && v.length <= 64, same = (a, b) => a.toLocaleLowerCase('hu') === b.toLocaleLowerCase('hu');
const seal = async v => { const salt = randomBytes(16).toString('hex'); return `${salt}:${(await kdf(v.normalize('NFC'), salt, 32)).toString('hex')}`; }, fits = async (v, kept) => { const [salt, h] = kept.split(':'); return equal((await kdf(v.normalize('NFC'), salt, 32)).toString('hex'), h); };

class Room {
  constructor(code, d) {
    Object.assign(this, { code, members: (d.members || []).map(({ key, ...p }) => ({ ...p, keys: p.keys || [key] })), log: d.log || [], created: d.created || Date.now(), name: d.name || '', nextId: d.nextId || 1, conns: new Set(), waiting: new Map(), dumps: [], dead: false, dirty: !d.dump });
    this.worker = new Worker(new URL('farm.mjs', import.meta.url), { workerData: { js: JS, dump: d.dump, n: d.n, speed: d.speed, opt: d.opt }, resourceLimits: { maxOldGenerationSizeMb: 96 } });
    this.ready = new Promise((ok, no) => { this.worker.once('error', no); this.worker.on('message', m => { if (m.t === 'ready') ok(); else this.on(m); }); });
    this.ready.catch(() => {}); this.worker.on('error', e => { console.error(code, e); this.die(); }); this.worker.on('exit', () => this.die());
  }
  on(m) {
    if (m.t === 'frame') {
      this.dirty = true; for (const c of this.conns) if (c.live) send(c, m.s);
      for (const [who, day, ...q] of m.log) { this.log.push([this.members.find(p => p.id === who)?.name || '', day, ...q]); if (this.log.length > MAX.log) this.log.shift(); }
    } else if (m.t === 'snap') { const c = this.waiting.get(m.to); this.waiting.delete(m.to); if (c && this.conns.has(c)) { c.live = true; this.moved = true; send(c, { t: 'snap', n: m.n, v: m.speed, d: m.dump, ...(c.hello || {}) }); c.hello = null; } }
    else if (m.t === 'dump') { this.name = m.name; for (const f of this.dumps.splice(0)) f(m); }
  }
  snap(c) { if (this.waiting.has(c.id)) return; this.waiting.set(c.id, c); this.worker.postMessage({ t: 'snap', to: c.id }); }
  people() { const on = new Set([...this.conns].map(c => c.me.id)); return this.members.filter(p => on.has(p.id) || p.host || this.members.length <= 12).map(p => ({ id: p.id, name: p.name, host: !!p.host, on: on.has(p.id) })); }
  // ki hol jár: csak akkor megy ki, ha valaki elmozdult
  spots() { if (!this.moved) return; this.moved = false; const l = [...this.conns].filter(c => c.pos).map(c => [c.me.id, ...c.pos]); if (l.length && this.conns.size > 1) { const s = JSON.stringify({ t: 'hol', l }); for (const c of this.conns) if (c.live) send(c, s); } }
  off(id) { this.worker.postMessage({ t: 'cmd', c: [id, 0, 'leszall', [], 0] }); }      // aki elment, annak a gépe hazamegy
  rest() { if (!this.conns.size) { clearTimeout(this.idle); this.idle = setTimeout(() => this.close(), IDLE); } }
  tell() { const s = JSON.stringify({ t: 'tagok', l: this.people() }); for (const c of this.conns) send(c, s); }
  wake() { this.worker.postMessage({ t: 'active', on: [...this.conns].some(c => !c.away) }); }      // csak akkor telik az idő, ha valaki nézi
  add(c) { clearTimeout(this.idle); this.conns.add(c); this.wake(); this.tell(); this.dirty = true; }
  drop(c) { if (!this.conns.delete(c)) return; this.waiting.delete(c.id); if (this.dead) return; this.off(c.me.id); this.wake(); this.tell(); if (!this.conns.size) { this.save(); this.rest(); } }
  save() { this.saving = (this.saving || Promise.resolve()).then(() => this.write()).catch(e => console.error('mentés', this.code, e)); return this.saving; }
  async write() {
    if (this.dead || !this.dirty) return; this.dirty = false;
    const m = await new Promise((ok, no) => { this.dumps.push(ok); this.worker.postMessage({ t: 'dump' }); setTimeout(no, 5000, new Error('nem válaszol')).unref(); });
    const s = JSON.stringify({ code: this.code, name: m.name, created: this.created, saved: Date.now(), nextId: this.nextId, members: this.members, log: this.log, n: m.n, speed: m.speed, dump: m.dump });
    await writeFile(file(this.code) + '.uj', s, { mode: 0o600 }); await rename(file(this.code) + '.uj', file(this.code));
  }
  async close() { if (this.conns.size) return; await this.save(); if (this.conns.size || this.dead) return; this.die(); }
  die() { if (this.dead) return; this.dead = true; clearTimeout(this.idle); if (rooms.get(this.code) === this) rooms.delete(this.code); for (const c of this.conns) c.close(1012); this.worker.terminate(); }
}

async function open(code) {
  if (rooms.has(code)) return rooms.get(code); if (loading.has(code)) return loading.get(code);
  if (!existsSync(file(code))) throw 'nincs'; if (rooms.size + loading.size >= MAX.rooms) throw 'sok';
  const p = (async () => { const d = JSON.parse(await readFile(file(code), 'utf8')); if (d.dump && !d.dump.raw?.lands) await copyFile(file(code), join(DATA, code + '.regi.json'), constants.COPYFILE_EXCL).catch(e => { if (e.code !== 'EEXIST') throw e; });      // a nagy bővítés előtti farmról marad egy eredeti példány
    const r = new Room(code, d); await r.ready; rooms.set(code, r); r.rest(); return r; })().finally(() => loading.delete(code)); loading.set(code, p); return p;
}
async function create(o) {
  if (farms >= MAX.farms || rooms.size + loading.size >= MAX.rooms) throw 'sok'; o = o && typeof o === 'object' ? o : {};
  let code; do code = Array.from({ length: 6 }, () => ABC[randomInt(ABC.length)]).join(''); while (existsSync(file(code)) || rooms.has(code));
  const opt = { map: Number.isInteger(o.map) && o.map > 0 && o.map < 1e5 ? o.map : randomInt(1, 1e5), land: Object.hasOwn(LAND, o.land) ? o.land : undefined, diff: Object.hasOwn(DIFF, o.diff) ? o.diff : 'kozepes', name: cleanName(o.name) };
  farms++; const r = new Room(code, { opt }); rooms.set(code, r); await r.ready; r.rest(); return r;
}

const send = (c, m) => { if (c.readyState !== 1) return; if (c.bufferedAmount > 2e6) return c.terminate(); c.send(typeof m === 'string' ? m : JSON.stringify(m)); };
const fail = (c, m) => { send(c, { t: 'hiba', m }); c.close(1000); };

async function hello(c, m) {
  if (m.r !== RULES) return fail(c, 'regi'); const nick = cleanName(m.nev).slice(0, 16); if (!nick) return fail(c, 'nev');
  let room, pass = null; if (m.uj) { if (!isPass(m.jelszo)) return fail(c, 'rovid'); if (!mayCreate(c.ip)) return fail(c, 'sok'); pass = await seal(m.jelszo); room = await create(m.uj); } else { if (!mayJoin(c.ip)) return fail(c, 'sok'); if (!isCode(m.kod)) return fail(c, 'nincs'); room = await open(m.kod); }
  let ticket = typeof m.jegy === 'string' && m.jegy.length === 32 ? m.jegy : null, me = ticket && room.members.find(p => p.keys.some(k => equal(k, sha(ticket))));
  const taken = room.members.find(p => p !== me && p.pass && same(p.name, nick));
  if (!me && taken) {      // ez a név jelszóval védett: vagy ő az, vagy másik nevet kell választani
    if (!m.jelszo) return fail(c, 'jelszo'); if (!isPass(m.jelszo)) return fail(c, 'rossz'); if (!mayTry(`${room.code}:${taken.id}`)) return fail(c, 'sok'); if (!await fits(m.jelszo, taken.pass)) return fail(c, 'rossz');
    me = taken; ticket = randomBytes(16).toString('hex'); me.keys = [...me.keys.slice(-7), sha(ticket)];
  }
  if (c.readyState !== 1) return; if (room.dead) return fail(c, 'szerver');
  for (const q of [...room.conns]) if (me && q.me === me) { fail(q, 'masik'); room.drop(q); }      // ugyanaz a játékos máshol is megnyitotta
  if (room.conns.size >= MAX.online) return fail(c, 'tele');
  if (!me) {
    ticket = randomBytes(16).toString('hex'); me = { id: room.nextId++, keys: [sha(ticket)], name: nick, host: !!m.uj, pass }; room.members.push(me);
    if (room.members.length > MAX.members) { const on = new Set([...room.conns].map(q => q.me)), free = p => !p.host && p !== me && !on.has(p); let i = room.members.findIndex(p => free(p) && !p.pass); if (i < 0) i = room.members.findIndex(free); if (i >= 0) room.members.splice(i, 1); }
  }
  if (!taken) me.name = nick; me.seen = Date.now(); Object.assign(c, { room, me, key: sha(ticket), away: false, live: false }); c.hello = { kod: room.code, jegy: ticket, te: me.id, gazda: !!me.host, vedett: !!me.pass, naplo: room.log }; room.add(c); room.snap(c); if (m.uj) room.save();
}

let conn = 0; const wss = new WebSocketServer({ noServer: true, maxPayload: 4096, perMessageDeflate: { threshold: 2048 } });
wss.on('connection', (c, req) => {
  Object.assign(c, { id: ++conn, ip: req.headers['x-real-ip'] || req.socket.remoteAddress, alive: true, tokens: 60, at: Date.now() }); let greeted = false; const late = setTimeout(() => greeted || c.terminate(), 10000);
  c.on('pong', () => { c.alive = true; }); c.on('error', () => {}); c.on('close', () => { clearTimeout(late); c.room?.drop(c); });
  c.on('message', async (raw, bin) => {
    const now = Date.now(); c.tokens = Math.min(60, c.tokens + (now - c.at) * 0.035) - 1; c.at = now; if (c.tokens < 0) return c.tokens < -200 ? c.terminate() : undefined;      // harmincöt üzenet másodpercenként
    let m; try { m = bin ? null : JSON.parse(raw); } catch { m = null; } if (!m || typeof m !== 'object') return c.terminate();
    if (!greeted) { if (m.t !== 'be') return c.terminate(); greeted = true; try { await hello(c, m); } catch (e) { if (typeof e !== 'string') console.error('belépés', e); fail(c, typeof e === 'string' ? e : 'szerver'); } return; }
    const r = c.room; if (!r || r.dead) return;
    if (m.t === 'p' && Number.isInteger(m.id) && Array.isArray(m.a) && m.a.length <= 5 && typeof m.p === 'string' && (m.p === 'seb' || Object.hasOwn(COMMANDS, m.p)) && (!HOST.has(m.p) || c.me.host)) r.worker.postMessage({ t: 'cmd', c: [c.me.id, m.id, m.p, m.a, c.me.host ? 1 : 0] });
    else if (m.t === 'snap') { if (now - (c.snapped || 0) > 1500) { c.snapped = now; r.snap(c); } } else if (m.t === 'el') { c.away = !!m.v; if (c.away) r.off(c.me.id); r.wake(); }
    else if (m.t === 'hol') { const p = m.p; if (Array.isArray(p) && p.length === 3 && p.every(v => typeof v === 'number' && Math.abs(v) < 99)) { c.pos = p.map(v => Math.round(v * 100) / 100); r.moved = true; } }
    else if (m.t === 'jelszo') {
      const me = c.me; if (!isPass(m.v) || now - (c.sealed || 0) < 2000 || r.members.some(p => p !== me && p.pass && same(p.name, me.name))) return send(c, { t: 'jelszo', ok: false }); c.sealed = now;
      try { me.pass = await seal(m.v); me.keys = [c.key]; r.dirty = true; r.save(); send(c, { t: 'jelszo', ok: true }); } catch (e) { console.error('jelszó', e.message); send(c, { t: 'jelszo', ok: false }); }
    }
  });
});
setInterval(() => { for (const c of wss.clients) { if (!c.alive) { c.terminate(); continue; } c.alive = false; c.ping(); } }, 20000).unref();
setInterval(() => { for (const r of rooms.values()) r.save(); }, SAVE).unref();
setInterval(() => { for (const r of rooms.values()) r.spots(); }, 150).unref();

// fejlesztéshez a játékot is kiszolgálja, élesben ez az nginx dolga
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer(async (q, a) => {
  const p = new URL(q.url, 'http://x').pathname; if (p === '/kozos') { a.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); return a.end(JSON.stringify({ rules: RULES })); }
  if (DEV) try { const f = resolve(APP, '.' + (p === '/' ? '/index.html' : decodeURIComponent(p))); if (f.startsWith(APP + sep) && TYPES[extname(f)] && !f.includes('node_modules')) { const b = await readFile(f); a.writeHead(200, { 'content-type': TYPES[extname(f)], 'cache-control': 'no-cache' }); return a.end(b); } } catch {}
  a.writeHead(404); a.end();
});
const okOrigin = q => { try { return new URL(q.headers.origin).host === q.headers.host; } catch { return false; } };      // más oldalról ne lehessen a játékos nevében kapcsolódni
server.on('upgrade', (q, s, head) => { if (closing || new URL(q.url, 'http://x').pathname !== '/kozos' || !okOrigin(q) || wss.clients.size >= 300) return s.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); wss.handleUpgrade(q, s, head, c => wss.emit('connection', c, q)); });
server.listen(PORT, '127.0.0.1', () => console.log(`közös farmok: http://localhost:${server.address().port}, ${farms} farm, szabályok: ${RULES}`));

async function stop(why) { if (closing) return; closing = true; console.log('leállás:', why); setTimeout(() => process.exit(1), 9000).unref(); await Promise.all([...rooms.values()].map(r => r.save())); for (const c of wss.clients) c.close(1012); server.close(); setTimeout(() => process.exit(0), 200); }
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => stop(s)); process.on('message', m => m === 'stop' && stop(m));
// új változat került ki: ment és kilép, a systemd pedig az új szabályokkal indítja újra
if (!DEV) { let seen = 0; setInterval(() => { try { if (rulesNow() !== RULES || version() !== VERSION) { if (++seen >= 2) stop('új változat'); } else seen = 0; } catch { seen = 0; } }, 2000).unref(); }
const version = () => ['index.mjs', 'farm.mjs'].map(f => statSync(join(import.meta.dirname, f)).mtimeMs).join(), VERSION = version();
