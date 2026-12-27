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
import { Backups, dayOf, isId, BEFORE } from './mentesek.mjs';
import { Notifier, subscription, prefs, MAX_DEVICES } from './ertesites.mjs';
import { Village } from './falu.mjs';
import { Codes } from './kodok.mjs';

const E = process.env, DEV = process.argv.includes('dev') || !!E.KOZOS_STATIKUS, PORT = +(E.KOZOS_PORT || 8130), DATA = resolve(E.KOZOS_ADAT || 'adat'), APP = resolve(E.KOZOS_APP || join(import.meta.dirname, '..')), JS = pathToFileURL(join(APP, 'js') + sep).href;
const MAX = { farms: 2000, rooms: 25, online: 8, members: 40, all: 200, posta: 20, log: 40 }, IDLE = +(E.KOZOS_VAR || 60000), SAVE = 30000;
const RULES_FILE = join(APP, 'js', 'rules.js'), rulesNow = () => readFileSync(RULES_FILE, 'utf8').match(/RULES = '(\w+)'/)[1], RULES = rulesNow();
const { cleanName, cleanText } = await import(new URL('share.js', JS)), { LAND, N, CELLS } = await import(new URL('map.js', JS)), { DIFF, GOODS, BUILDINGS } = await import(new URL('data.js', JS)), { LANGS } = await import(new URL('i18n.js', JS)), { cleanLook, wearable } = await import(new URL('looks.js', JS)), { COMMANDS, HOST, SERVER } = await import(new URL('commands.js', JS)), { DISZ } = await import(new URL('utca.js', JS));
mkdirSync(DATA, { recursive: true });

const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', isCode = c => typeof c === 'string' && c.length === 6 && [...c].every(x => ABC.includes(x)), file = c => join(DATA, c + '.json');
const sha = t => createHash('sha256').update(t).digest('hex'), equal = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
const backups = new Backups(join(DATA, 'mentes')), falu = new Village(join(DATA, 'nyilvanos-farmok.json'), GOODS, code => rooms.get(code)?.deliver());
// teszt alatt a küldés a szülőfolyamathoz megy, nem az internetre
const notifier = new Notifier(join(DATA, 'ertesites-kulcs.json'), DEV && process.send ? async (s, body) => { process.send({ ert: JSON.parse(body), cim: s.endpoint }); } : null), BUNDLE = +(E.KOZOS_ERTESITES || 30000), REST = 10 * 60e3, SOON = Math.min(BUNDLE, 5000), CALL = 60e3;
const rooms = new Map(), loading = new Map(); let farms = readdirSync(DATA).filter(f => /^\w{6}\.json$/.test(f)).length, closing = false;

// egyszerű korlát címenként: ennyi próbálkozás fér egy időablakba
const limiter = (max, ms) => { const m = new Map(); setInterval(() => m.clear(), ms).unref(); return ip => { const n = (m.get(ip) || 0) + 1; m.set(ip, n); return n <= max; }; };
const mayCreate = limiter(20, 3600e3), mayJoin = limiter(40, 60e3), mayTry = limiter(10, 900e3), mayVisit = limiter(30, 60e3), mayPost = limiter(30, 600e3), mayIssue = limiter(10, 900e3);
const codes = new Codes(ABC, +(E.KOZOS_KODIDO || 600e3));

// a játékos jelszava: ezzel bármelyik eszközről ugyanaz a játékos (és gazda) marad. Csak a sózott lenyomata tárolódik.
const kdf = promisify(scrypt), isPass = v => typeof v === 'string' && v.length >= 6 && v.length <= 64, same = (a, b) => a.toLocaleLowerCase('hu') === b.toLocaleLowerCase('hu');
const seal = async v => { const salt = randomBytes(16).toString('hex'); return `${salt}:${(await kdf(v.normalize('NFC'), salt, 32)).toString('hex')}`; }, fits = async (v, kept) => { const [salt, h] = kept.split(':'); return equal((await kdf(v.normalize('NFC'), salt, 32)).toString('hex'), h); };

class Room {
  constructor(code, d) {
    Object.assign(this, { code, members: (d.members || []).map(({ key, ...p }) => ({ ...p, keys: p.keys || [key] })), log: d.log || [], created: d.created || Date.now(), name: d.name || '', nextId: d.nextId || 1, conns: new Set(), waiting: new Map(), dumps: [], asks: new Map(), saved: d.saved || 0, week: d.week || null, portak: new Map(), dead: false, dirty: !d.dump });
    this.worker = new Worker(new URL('farm.mjs', import.meta.url), { workerData: { js: JS, dump: d.dump, n: d.n, speed: d.speed, opt: d.opt }, resourceLimits: { maxOldGenerationSizeMb: 96 } });
    this.ready = new Promise((ok, no) => { this.worker.once('error', no); this.worker.on('message', m => { if (m.t === 'ready') ok(); else this.on(m); }); });
    this.ready.catch(() => {}); this.worker.on('error', e => { console.error(code, e); this.die(); }); this.worker.on('exit', () => this.die());
  }
  on(m) {
    if (m.t === 'frame') {
      this.dirty = true; for (const c of this.conns) if (c.live) send(c, m.s);
      for (const [who, day, ...q] of m.log) { this.log.push([this.members.find(p => p.id === who)?.name || '', day, ...q]); if (this.log.length > MAX.log) this.log.shift(); }
      for (const e of m.ev) this.tellAway('farm', e);
    } else if (m.t === 'portak') { this.portak = new Map(m.l); if (this.conns.size) this.tell(); }
    else if (m.t === 'valasz') { const f = this.asks.get(m.id); this.asks.delete(m.id); f?.(m.r); }
    else if (m.t === 'ruha') { const f = this.asks.get(m.id); this.asks.delete(m.id); f?.(m.v); }
    else if (m.t === 'vissza') { this.dirty = true; this.today = 0; this.calendar(); for (const c of this.conns) { c.live = false; this.snap(c); } this.back?.(m.ok); } else if (m.t === 'snap') { const c = this.waiting.get(m.to); this.waiting.delete(m.to); if (c && this.conns.has(c)) { c.live = true; this.moved = true; send(c, { t: 'snap', n: m.n, v: m.speed, d: m.dump, ...(c.hello || {}) }); c.hello = null; } }
    else if (m.t === 'dump') { this.name = m.name; falu.score(this, m); for (const f of this.dumps.splice(0)) f(m); }
  }
  // a szerver saját parancsa (piac, díj): ugyanúgy a képkockákkal megy ki, mint a játékosoké; azt adja vissza, sikerült-e
  ask(name, a) { if (this.dead) return Promise.resolve(false); const id = this.askId = (this.askId || 0) + 1; return new Promise(ok => { this.asks.set(id, ok); this.worker.postMessage({ t: 'cmd', c: [0, id, name, a, 1] }); }); }
  // új nap a naptárban: új közös feladatok, de csak ha épp játszik valaki
  calendar() { const d = Math.round(Date.parse(dayOf()) / 864e5); if (d === this.today || !this.awake) return; this.today = d; this.ask('ujnap', [d]); }
  // amit a játékos még nem érdemelt ki, azt a farm állapota alapján levesszük róla
  wear(v, who) { if (this.dead) return Promise.resolve(null); const id = this.askId = (this.askId || 0) + 1; return new Promise(ok => { this.asks.set(id, ok); this.worker.postMessage({ t: 'ruha', id, v, who }); }); }
  get here() { return new Set([...this.conns].filter(c => !c.away).map(c => c.me.id)); }
  get awake() { return [...this.conns].some(c => !c.away); }
  // ami a farmra várt, amíg aludt: a hét díja, az eladott áru ára
  deliver() {
    return this.delivering ||= (async () => {
      for (let i = 0, l; (l = falu.jar[this.code]) && i < l.length && this.awake;) { if (!await this.ask(...l[i])) { i++; continue; } l.splice(i, 1); if (!l.length) delete falu.jar[this.code]; this.dirty = true; falu.save(); await this.save(); }
    })().finally(() => { this.delivering = null; });
  }
  // értesítés azoknak, akik épp nincsenek itt: a belépés híre pár másodperc múlva megy, a farm hírei fél percig gyűlnek, és tíz percen belül csak egy megy belőlük
  tellAway(kind, e, but, only) { const here = this.here; for (const p of this.members) if (p.push?.length && p.id !== but && (!only || p === only) && !here.has(p.id)) { const q = p.push.some(s => s.k[kind] !== false) && ((this.mail ||= new Map()).get(p.id) || this.mail.set(p.id, { at: Date.now(), be: [], farm: [], posta: [] }).get(p.id)); if (q && q[kind].length < 12) q[kind].push(e); } }
  flush() {
    const here = this.here, now = Date.now();
    for (const [id, q] of this.mail || []) { const p = this.members.find(m => m.id === id); if (!p || here.has(id)) { this.mail.delete(id); continue; } if ((q.be.length || q.posta.length) && now - q.at >= SOON) { push(this, p, { ...q, farm: [] }); q.be = []; q.posta = []; q.at = now; } if (!q.farm.length) { if (!q.be.length && !q.posta.length) this.mail.delete(id); continue; } if (now - q.at < BUNDLE || now - (p.told || 0) < (E.KOZOS_ERTESITES ? 0 : REST)) continue; this.mail.delete(id); p.told = now; push(this, p, q); }
  }
  // a postaláda a gazdájáé: csak ő kapja meg, és a szerveren marad; az olvasatlan levelet újabb nem szorítja ki
  letter(p, l) {
    const box = p.posta ||= []; if (box.length >= MAX.posta) { const i = box.findIndex(q => !q.uj); if (i < 0) return false; box.splice(i, 1); }
    box.push({ n: this.nextId++, at: Date.now(), uj: 1, ...l }); this.dirty = true; this.tellAway('posta', l.ki, null, p); for (const c of this.conns) if (c.me === p) send(c, { t: 'posta', ki: l.ki, uj: fresh(p) }); return true;
  }
  // visszalépés egy korábbi mentésre; a mostani állapot is megmarad, hogy ez is visszavonható legyen
  async restore(id, who) {
    if (this.restoring) return false; this.restoring = true;
    try {
      const d = await backups.read(this.code, id); this.dirty = true; await this.save(); await backups.keep(this.code, file(this.code), BEFORE);
      const ok = await new Promise((ok, no) => { this.back = ok; this.worker.postMessage({ t: 'vissza', dump: d.dump }); setTimeout(no, 5000, new Error('nem válaszol')).unref(); }).catch(e => { console.error('visszaállítás', e.message); return false; }); if (!ok) return false;
      this.log.push([who.name, d.dump.raw.day, 'vissza']); if (this.log.length > MAX.log) this.log.shift(); for (const c of this.conns) send(c, { t: 'vissza', ki: who.name, nap: d.dump.raw.day, id }); await this.save(); return true;
    } finally { this.restoring = false; this.back = null; }
  }
  snap(c) { if (this.waiting.has(c.id)) return; this.waiting.set(c.id, c); this.worker.postMessage({ t: 'snap', to: c.id }); }
  people() { const on = new Set([...this.conns].map(c => c.me.id)), here = this.here; return this.members.filter(p => on.has(p.id) || p.host || this.portak.has(p.id) || this.members.length <= 12).map(p => ({ id: p.id, name: p.name, host: !!p.host, on: on.has(p.id), ert: !!p.push?.length, ...(on.has(p.id) && !here.has(p.id) ? { el: true } : {}), ...(p.fig ? { fig: p.fig } : {}) })); }
  // ki hol jár: csak akkor megy ki, ha valaki elmozdult
  spots() { if (!this.moved) return; this.moved = false; const l = [...this.conns].filter(c => c.pos).map(c => [c.me.id, ...c.pos]); if (l.length && this.conns.size > 1) { const s = JSON.stringify({ t: 'hol', l }); for (const c of this.conns) if (c.live) send(c, s); } }
  off(id) { this.worker.postMessage({ t: 'cmd', c: [id, 0, 'leszall', [], 0] }); }      // aki elment, annak a gépe hazamegy
  rest() { if (!this.conns.size) { clearTimeout(this.idle); this.idle = setTimeout(() => this.close(), IDLE); } }
  tell() { const s = JSON.stringify({ t: 'tagok', l: this.people() }); for (const c of this.conns) send(c, s); }
  wake() { this.worker.postMessage({ t: 'active', on: [...this.conns].some(c => !c.away) }); }      // csak akkor telik az idő, ha valaki nézi
  add(c) { clearTimeout(this.idle); this.conns.add(c); this.wake(); this.tell(); this.dirty = true; this.mail?.delete(c.me.id); this.deliver(); this.calendar(); }
  drop(c) { if (!this.conns.delete(c)) return; this.waiting.delete(c.id); if (this.dead) return; c.me.left = Date.now(); this.off(c.me.id); this.wake(); this.tell(); if (!this.conns.size) { this.save(); this.rest(); } }
  save() { this.saving = (this.saving || Promise.resolve()).then(() => this.write()).catch(e => console.error('mentés', this.code, e)); return this.saving; }
  async write() {
    if (this.dead || !this.dirty) return; this.dirty = false;
    const m = await new Promise((ok, no) => { this.dumps.push(ok); this.worker.postMessage({ t: 'dump' }); setTimeout(no, 5000, new Error('nem válaszol')).unref(); });
    if (this.saved && dayOf(this.saved) !== dayOf()) await backups.keep(this.code, file(this.code), dayOf(this.saved)).catch(e => console.error('napi mentés', this.code, e));      // a tegnapi utolsó állapot félrekerül, mielőtt felülíródna
    const saved = Date.now(), s = JSON.stringify({ code: this.code, name: m.name, created: this.created, saved, week: this.week, nextId: this.nextId, members: this.members, log: this.log, n: m.n, speed: m.speed, dump: m.dump });
    await writeFile(file(this.code) + '.uj', s, { mode: 0o600 }); await rename(file(this.code) + '.uj', file(this.code)); this.saved = saved;
  }
  async close() { if (this.conns.size) return; await this.save(); if (this.conns.size || this.dead) return; this.die(); }
  die() { if (this.dead) return; this.dead = true; clearTimeout(this.idle); if (rooms.get(this.code) === this) rooms.delete(this.code); for (const c of this.conns) c.close(1012); for (const f of this.asks.values()) f(false); this.asks.clear(); this.worker.terminate(); }
}

async function open(code) {
  if (rooms.has(code)) return rooms.get(code); if (loading.has(code)) return loading.get(code);
  if (!existsSync(file(code))) throw 'nincs'; if (rooms.size + loading.size >= MAX.rooms) throw 'sok';
  const p = (async () => { const d = JSON.parse(await readFile(file(code), 'utf8')); for (const [when, end] of [[d.dump && !d.dump.raw?.lands, '.regi.json'], [d.dump?.raw && 'pieces' in d.dump.raw, '.szigetek.json'], [d.dump?.buildings?.some(b => BUILDINGS[b.type]?.wing && b.i >= 0 && b.i < N), '.kicsik.json'], [d.dump?.flat?.length < CELLS, '.foldek.json'], [d.dump && !d.dump.raw?.team?.utca, '.portak.json'], [Object.values(d.dump?.raw?.team?.utca || {}).some(p => Array.isArray(p?.disz)), '.diszek.json']]) if (when) await copyFile(file(code), join(DATA, code + end), constants.COPYFILE_EXCL).catch(e => { if (e.code !== 'EEXIST') throw e; });      // nagy átalakítás előtt a farmról marad egy eredeti példány; ha a másolás nem sikerül, a farm nem nyílik meg
    const r = new Room(code, d); await r.ready; rooms.set(code, r); r.rest(); return r; })().finally(() => loading.delete(code)); loading.set(code, p); return p;
}
async function create(o) {
  if (farms >= MAX.farms || rooms.size + loading.size >= MAX.rooms) throw 'sok'; o = o && typeof o === 'object' ? o : {};
  let code; do code = Array.from({ length: 6 }, () => ABC[randomInt(ABC.length)]).join(''); while (existsSync(file(code)) || rooms.has(code));
  const opt = { map: Number.isInteger(o.map) && o.map > 0 && o.map < 1e5 ? o.map : randomInt(1, 1e5), land: Object.hasOwn(LAND, o.land) ? o.land : undefined, diff: Object.hasOwn(DIFF, o.diff) ? o.diff : 'kozepes', name: cleanName(o.name) };
  farms++; const r = new Room(code, { opt }); rooms.set(code, r); await r.ready; r.rest(); return r;
}

// a gyűjtött hírekből egy értesítés, a készülék nyelvén
async function push(room, p, q) {
  for (const s of [...p.push]) {
    const T = LANGS[s.l].push, l = [s.k.be && q.be.length && T.be([...new Set(q.be)], room.name), s.k.posta !== false && q.posta?.length && T.posta([...new Set(q.posta)], room.name), s.k.farm && T.farm(q.farm)].filter(Boolean); if (!l.length) continue;
    if (await notifier.send(s.s, { t: room.name || LANGS[s.l].ui.title, b: l.join('\n'), u: '#f=' + room.code, g: (q.posta?.length ? 'posta-' : q.be.length ? 'be-' : 'farm-') + room.code }) === false) { p.push = p.push.filter(o => o !== s); room.dirty = true; }
  }
}
// egy épp alvó farm játékosai is értesülnek arról, hogy elkelt az árujuk
async function pushTo(code, e) { const r = rooms.get(code); if (r) return r.tellAway('farm', e); const d = JSON.parse(await readFile(file(code), 'utf8')); for (const p of d.members) if (p.push?.length) await push({ name: d.name, code }, p, { be: [], farm: [e] }); }

const fresh = p => (p.posta || []).filter(l => l.uj).length;
const send = (c, m) => { if (c.readyState !== 1) return; if (c.bufferedAmount > 2e6) return c.terminate(); c.send(typeof m === 'string' ? m : JSON.stringify(m)); };
const fail = (c, m) => { if (!c.live) console.log('belépés elutasítva:', m); send(c, { t: 'hiba', m }); c.close(1000); };

async function hello(c, m) {
  if (m.r !== RULES) return fail(c, 'regi'); if (m.eszkoz !== undefined) return redeem(c, m); const nick = cleanName(m.nev).slice(0, 16); if (!nick) return fail(c, 'nev');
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
    if (room.members.length >= MAX.members) { const on = new Set([...room.conns].map(q => q.me)), free = p => !p.host && !on.has(p) && !room.portak.has(p.id); let i = room.members.findIndex(p => free(p) && !p.pass); if (i < 0) i = room.members.findIndex(free); if (i >= 0) room.members.splice(i, 1); else if (room.members.length >= MAX.all) return fail(c, 'tele'); }      // akinek portája van, az sosem esik ki
    ticket = randomBytes(16).toString('hex'); me = { id: room.nextId++, keys: [sha(ticket)], name: nick, host: !!m.uj, pass }; room.members.push(me);
  }
  if (!taken) me.name = nick; enter(c, room, me, ticket, m);
}
// innen közös: a jeggyel, jelszóval és eszközkóddal érkező ugyanúgy lép be
function enter(c, room, me, ticket, m) {
  if (!me.fig) { const v = cleanLook(m.fig); if (v) me.fig = wearable(v, null); } const home = !me.left || Date.now() - me.left > REST; me.seen = Date.now(); Object.assign(c, { room, me, key: sha(ticket), away: false, live: false }); c.hello = { kod: room.code, jegy: ticket, te: me.id, nev: me.name, posta: fresh(me), gazda: !!me.host, vedett: !!me.pass, ert: me.push?.find(s => s.key === c.key)?.k || null, naplo: room.log }; room.add(c); room.snap(c); if (home && !m.uj) room.tellAway('be', me.name, me.id); if (m.uj) room.save();
}

// másik eszközről kapott kód: jelszó nélkül ugyanaz a játékos lesz
async function redeem(c, m) {
  if (!mayTry('kod:' + c.ip)) return fail(c, 'sok'); const q = codes.take(m.eszkoz); if (!q) return fail(c, 'eszkoz');
  let room; try { room = await open(q.farm); } catch (e) { q.keep(); throw e; } const me = room.members.find(p => p.id === q.id); if (!me) return fail(c, 'eszkoz'); if (c.readyState !== 1 || room.dead) { q.keep(); return fail(c, 'szerver'); }
  for (const o of [...room.conns]) if (o.me === me) { fail(o, 'masik'); room.drop(o); } if (room.conns.size >= MAX.online) { q.keep(); return fail(c, 'tele'); }
  const ticket = randomBytes(16).toString('hex'); me.keys = [...me.keys.slice(-7), sha(ticket)]; enter(c, room, me, ticket, m); room.save();
}

// integetés, kész mondatok, rámutatás: nem változtat a tanyán, ezért csak továbbadjuk
const SIGNS = new Set(['integet', 'tanc', 'sziv', 'aratok', 'fa', 'ko', 'gyere', 'segits', 'koszi', 'szunet', 'ide']);
function sign(r, c, m, now) {
  if (!SIGNS.has(m.k) || now - (c.signed || 0) < 900) return; c.signed = now; const p = m.k === 'ide' && Array.isArray(m.p) && m.p.length === 2 && m.p.every(v => typeof v === 'number' && Math.abs(v) < 99) ? m.p.map(v => Math.round(v * 100) / 100) : null; if (m.k === 'ide' && !p) return;
  const s = JSON.stringify({ t: 'jel', ki: c.me.id, k: m.k, ...(p ? { p } : {}) }); for (const q of r.conns) if (q.live) send(q, s);
}

// egy játékos hívása minden készülékén; az értesítésre koppintva egyenesen a farmra ér
async function call(r, c, p) {
  const now = Date.now(), calls = r.calls ||= new Map(); if (!p.push?.length) return 'nincs'; if (now - (calls.get(p.id) || 0) < CALL) return 'var'; calls.set(p.id, now);
  const l = await Promise.all([...p.push].map(async s => { const ok = await notifier.send(s.s, { t: r.name || LANGS[s.l].ui.title, b: LANGS[s.l].push.hiv(c.me.name, r.name), u: '#f=' + r.code, g: 'hiv-' + r.code }, true); if (ok === false) { p.push = p.push.filter(o => o !== s); r.dirty = true; } return ok; })); if (l.some(Boolean)) return 'ok'; calls.delete(p.id); return l.includes(null) ? 'hiba' : 'nincs';
}
// ami nem parancs a tanyának: mentések, értesítések, a többi farm
const EXTRA = {
  fig: async (r, c, m) => { const f = cleanLook(m.v), v = f && await r.wear(f, c.me.id); if (!v) return; c.me.fig = v; r.dirty = true; r.tell(); },      // új figura: mindenki azonnal látja
  mentesek: async (r, c, m) => {
    if (!c.me.host) return; if (m.v === undefined) return send(c, { t: 'mentesek', l: await backups.list(r.code) }); if (!isId(m.v) || !(await backups.ids(r.code)).includes(m.v)) return send(c, { t: 'mentesek', hiba: 'nincs' });
    if (!await r.restore(m.v, c.me)) send(c, { t: 'mentesek', hiba: 'szerver' });
  },
  ert: (r, c, m) => {
    const me = c.me, rest = (me.push || []).filter(s => s.key !== c.key); if (m.s === undefined) return send(c, { t: 'ert', kulcs: notifier.keys.publicKey });
    if (m.s === null) { me.push = rest; r.dirty = true; r.tell(); return send(c, { t: 'ert', be: null }); } const s = subscription(m.s); if (!s) return send(c, { t: 'ert', hiba: 'cim' });
    const k = prefs(m.k); me.push = [...rest.filter(q => q.s.endpoint !== s.endpoint).slice(1 - MAX_DEVICES), { key: c.key, s, k, l: Object.hasOwn(LANGS, m.l) ? m.l : 'en' }]; r.dirty = true; r.tell(); send(c, { t: 'ert', be: k });
  },
  // egy távol lévő játékos hívása, 0: mindenkié, aki nincs itt
  hiv: async (r, c, m) => {
    if (m.id === 0) { const here = r.here, l = await Promise.all(r.members.filter(p => p !== c.me && p.push?.length && !here.has(p.id)).map(p => call(r, c, p))), n = l.filter(q => q === 'ok').length; return send(c, { t: 'hiv', r: n ? 'ok' : l.includes('hiba') ? 'hiba' : l.includes('var') ? 'var' : 'nincs', id: 0, n }); }
    const p = r.members.find(q => q.id === m.id); if (p && p !== c.me) send(c, { t: 'hiv', r: await call(r, c, p), id: m.id });
  },
  // postaláda: olvasás, törlés, üzenet és ajándék másnak
  posta: async (r, c, m) => {
    const me = c.me, hiba = h => send(c, { t: 'posta', hiba: h });
    if (m.id === undefined) { if (Number.isInteger(m.torol) && me.posta?.some(l => l.n === m.torol)) { me.posta = me.posta.filter(l => l.n !== m.torol); r.dirty = true; } send(c, { t: 'posta', l: me.posta || [] }); if (fresh(me)) { for (const l of me.posta) delete l.uj; r.dirty = true; } return; }
    const p = r.members.find(q => q.id === m.id), sz = cleanText(m.sz), k = Object.hasOwn(DISZ, m.k) ? m.k : null; if (!p || p === me || !(r.portak.get(p.id) >= 0) || (!sz && !k)) return hiba('hibas'); if (!mayPost(`${r.code}:${me.id}`)) return hiba('sok');
    if ((p.posta || []).filter(l => l.uj).length >= MAX.posta) return hiba('tele'); if (k && !await r.ask('portaajandek', [me.id, p.id, k])) return hiba('ajandek'); if (!r.letter(p, { ki: me.name, ...(sz ? { sz } : {}), ...(k ? { k } : {}) })) return hiba('tele'); send(c, { t: 'posta', ok: p.id });
  },
  // kód egy másik eszközhöz: magának bárki, a farm gazdája pedig egy tagnak, aki elfelejtette a jelszavát. A gazda jogaira más nem kaphat kódot.
  eszkoz: (r, c, m) => {
    const me = c.me, p = m.id === undefined ? me : r.members.find(q => q.id === m.id); if (!p || (p !== me && (!me.host || p.host))) return send(c, { t: 'eszkoz', hiba: 'gazda' }); if (!mayIssue(`${r.code}:${me.id}`)) return send(c, { t: 'eszkoz', hiba: 'sok' });
    const kod = codes.issue(r.code, p.id); if (p !== me) r.letter(p, { ki: me.name, kod: 1 }); send(c, { t: 'eszkoz', kod, id: p.id, el: codes.elet });
  },
  falu: async (r, c, m) => {
    const show = hiba => send(c, { t: 'falu', ...falu.view(r.code), ...(hiba ? { hiba } : {}) }), done = async () => { r.dirty = true; await Promise.all([r.save(), falu.save()]); show(); }; if (m.op === undefined) return show();
    if (m.op === 'nyilvanos') { if (!c.me.host) return show('gazda'); if (m.v) { falu.open(r.code); r.dirty = true; await r.save(); } else { falu.shut(r.code); } return show(); }
    if (r.trading) return show('foglalt'); r.trading = true;
    try {
      if (m.op === 'felad') { const why = falu.wrong(r.code, m.k, m.q, m.ar); if (why) return show(why); if (!await r.ask('piacra', [m.k, m.q])) return show('keves'); falu.add(r.code, m.k, m.q, m.ar); return await done(); }
      const o = falu.offers.find(q => q.id === m.id); if (!o) return show('elkelt'); const pub = falu.pubOf(r.code);
      if (m.op === 'vissza') { if (o.pub !== pub) return show('hibas'); falu.back(o); await r.deliver(); return await done(); }
      if (m.op !== 'vesz') return; if (!pub) return show('rejtett'); if (o.pub === pub) return show('hibas'); const i = falu.offers.indexOf(o), from = falu.farms[o.pub].code; falu.offers.splice(i, 1);      // lefoglalva: más már nem viheti el
      if (!await r.ask('piacvesz', [o.k, o.q, o.ar])) { if (falu.farms[o.pub]) falu.offers.splice(i, 0, o); else falu.owe(from, 'piacvissza', [o.k, o.q]); return show('nemfer'); }
      falu.owe(from, 'piacpenz', [o.k, o.q, o.ar]); pushTo(from, ['elkelt', o.k, o.q]).catch(e => console.error('értesítés', e.message)); await done();
    } finally { r.trading = false; }
  },
};

let conn = 0; const wss = new WebSocketServer({ noServer: true, maxPayload: 4096, perMessageDeflate: { threshold: 2048 } });
wss.on('connection', (c, req) => {
  Object.assign(c, { id: ++conn, ip: req.headers['x-real-ip'] || req.socket.remoteAddress, alive: true, tokens: 60, at: Date.now() }); let greeted = false; const born = Date.now(), late = setTimeout(() => greeted || c.terminate(), 10000);
  c.on('pong', () => { c.alive = true; }); c.on('error', e => console.log('kapcsolat hibája:', e.code || e.message)); c.on('close', code => { clearTimeout(late); if (greeted && c.hello) console.log(`belépés közben megszakadt: ${code}, ${Date.now() - born} ms`); c.room?.drop(c); });
  c.on('message', async (raw, bin) => {
    const now = Date.now(); c.tokens = Math.min(60, c.tokens + (now - c.at) * 0.035) - 1; c.at = now; if (c.tokens < 0) return c.tokens < -200 ? c.terminate() : undefined;      // harmincöt üzenet másodpercenként
    let m; try { m = bin ? null : JSON.parse(raw); } catch { m = null; } if (!m || typeof m !== 'object') return c.terminate();
    if (!greeted) { if (m.t !== 'be') return c.terminate(); greeted = true; try { await hello(c, m); } catch (e) { if (typeof e !== 'string') console.error('belépés', e); fail(c, typeof e === 'string' ? e : 'szerver'); } return; }
    const r = c.room; if (!r || r.dead) return;
    if (m.t === 'p' && Number.isInteger(m.id) && Array.isArray(m.a) && m.a.length <= 5 && typeof m.p === 'string' && (m.p === 'seb' || (Object.hasOwn(COMMANDS, m.p) && !SERVER.has(m.p))) && (!HOST.has(m.p) || c.me.host)) r.worker.postMessage({ t: 'cmd', c: [c.me.id, m.id, m.p, m.a, c.me.host ? 1 : 0] });
    else if (m.t === 'snap') { if (now - (c.snapped || 0) > 1500) { c.snapped = now; r.snap(c); } } else if (m.t === 'el') { const was = c.away; c.away = !!m.v; if (c.away) r.off(c.me.id); if (was !== c.away) r.tell(); r.wake(); if (!c.away) { r.deliver(); r.calendar(); } }
    else if (m.t === 'hol') { const p = m.p; if (Array.isArray(p) && (p.length === 3 || (p.length === 4 && [0, 1, 2].includes(p[3]))) && p.every(v => typeof v === 'number' && Math.abs(v) < 99)) { c.pos = p.map(v => Math.round(v * 100) / 100); r.moved = true; } }      // a negyedik szám: gyalog, lóháton vagy a házban
    else if (m.t === 'jel') sign(r, c, m, now);
    else if (m.t === 'jelszo') {
      const me = c.me; if (!isPass(m.v) || now - (c.sealed || 0) < 2000 || r.members.some(p => p !== me && p.pass && same(p.name, me.name))) return send(c, { t: 'jelszo', ok: false }); c.sealed = now;
      try { me.pass = await seal(m.v); me.keys = [c.key]; codes.drop(r.code, me.id); if (me.push) me.push = me.push.filter(s => s.key === c.key); r.dirty = true; r.save(); send(c, { t: 'jelszo', ok: true }); } catch (e) { console.error('jelszó', e.message); send(c, { t: 'jelszo', ok: false }); }
    } else if (Object.hasOwn(EXTRA, m.t) && now - (c.extra || 0) > 250) { c.extra = now; try { await EXTRA[m.t](r, c, m); } catch (e) { console.error(m.t, r.code, e); send(c, { t: m.t, hiba: 'szerver' }); } }
  });
});
setInterval(() => { for (const c of wss.clients) { if (!c.alive) { c.terminate(); continue; } c.alive = false; c.ping(); } }, 20000).unref();
setInterval(() => { for (const r of rooms.values()) r.save(); }, SAVE).unref();
setInterval(() => { for (const r of rooms.values()) r.spots(); }, 150).unref();
setInterval(() => { for (const r of rooms.values()) r.flush(); }, Math.min(5000, BUNDLE)).unref();
setInterval(() => { for (const r of rooms.values()) r.calendar(); }, 60e3).unref();
const weekly = () => { falu.expire(); falu.turn(); }; weekly(); setInterval(weekly, 60e3).unref();

// fejlesztéshez a játékot is kiszolgálja, élesben ez az nginx dolga
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2' };
const server = http.createServer(async (q, a) => {
  const url = new URL(q.url, 'http://x'), p = url.pathname, pub = url.searchParams.get('farm');
  if (p === '/kozos' && pub !== null) {      // vendégség egy nyilvános farmon: az utoljára mentett állapot, belépés nélkül
    const out = (n, o) => { a.writeHead(n, { 'content-type': 'application/json', 'cache-control': 'no-store' }); a.end(JSON.stringify(o)); }, f = Object.hasOwn(falu.farms, pub) && falu.farms[pub]; if (q.method !== 'GET' || !mayVisit(q.headers['x-real-ip'] || q.socket.remoteAddress)) return out(429, {}); if (!f) return out(404, {});
    try { return out(200, { dump: JSON.parse(await readFile(file(f.code), 'utf8')).dump }); } catch (e) { console.error('vendégség', e.message); return out(500, {}); }
  }
  if (p === '/kozos') { const g = url.searchParams.get('gond'); if (g && /^[\w-]{1,12}$/.test(g) && mayVisit(q.headers['x-real-ip'] || q.socket.remoteAddress)) console.log('az élő kapcsolat nem jött létre:', g, /iPhone|iPad|Android|Windows|Mac|Linux/.exec(q.headers['user-agent'])?.[0] || ''); a.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); return a.end(JSON.stringify({ rules: RULES })); }
  if (DEV) try { const f = resolve(APP, '.' + (p === '/' ? '/index.html' : decodeURIComponent(p))); if (f.startsWith(APP + sep) && TYPES[extname(f)] && !f.includes('node_modules')) { const b = await readFile(f); a.writeHead(200, { 'content-type': TYPES[extname(f)], 'cache-control': 'no-cache' }); return a.end(b); } } catch {}
  a.writeHead(404); a.end();
});
const okOrigin = q => { try { return new URL(q.headers.origin).host === q.headers.host; } catch { return false; } };      // más oldalról ne lehessen a játékos nevében kapcsolódni
server.on('upgrade', (q, s, head) => { if (!notifier.site && okOrigin(q)) notifier.site = q.headers.origin.replace(/^http:/, 'https:'); if (closing || new URL(q.url, 'http://x').pathname !== '/kozos' || !okOrigin(q) || wss.clients.size >= 300) return console.log('kapcsolódás visszautasítva:', closing ? 'leállás' : !q.headers.origin ? 'nincs origin' : !okOrigin(q) ? 'idegen origin' : 'egyéb'), s.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n'); wss.handleUpgrade(q, s, head, c => wss.emit('connection', c, q)); });
server.listen(PORT, '127.0.0.1', () => console.log(`közös farmok: http://localhost:${server.address().port}, ${farms} farm, szabályok: ${RULES}`));

async function stop(why) { if (closing) return; closing = true; console.log('leállás:', why); setTimeout(() => process.exit(1), 9000).unref(); await Promise.all([...rooms.values()].map(r => r.save())); await falu.saving; for (const c of wss.clients) c.close(1012); server.close(); setTimeout(() => process.exit(0), 200); }
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => stop(s)); process.on('message', m => m === 'stop' && stop(m));
// új változat került ki: ment és kilép, a systemd pedig az új szabályokkal indítja újra
if (!DEV) { let seen = 0; setInterval(() => { try { if (rulesNow() !== RULES || version() !== VERSION) { if (++seen >= 2) stop('új változat'); } else seen = 0; } catch { seen = 0; } }, 2000).unref(); }
const version = () => ['index.mjs', 'farm.mjs', 'mentesek.mjs', 'ertesites.mjs', 'falu.mjs', 'kodok.mjs'].map(f => statSync(join(import.meta.dirname, f)).mtimeMs).join(), VERSION = version();
