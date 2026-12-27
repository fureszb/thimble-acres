// Összefogja a szimulációt, a látványt, a kamerát és a kezelőfelületet.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Sim } from './sim.js';
import { Fleet } from './fleet.js';
import { HALF, N, BI, BE, BJ, ROWS, CELLS, SOUTH, OUTER, PLOTS, WING, shown, plotOf, POND, wingAt, edge, height, ground, clamp, toTile, tileX, idx, bridgeHeight, waterField, setStreet, inStreet } from './map.js';
import { BUILDINGS, PIECES, COST, NATURE, FIELD_MAX, ANIMALS, FEST } from './data.js';
import { revive } from './sync.js';

const WALK_TIME = 0.35;                    // séta közben ennyivel lassabban telik a nap, hogy legyen idő a kézi munkára
import { L, ft, say, onLang } from './i18n.js';
import { matGhostOk, matGhostBad, U as U3 } from './kit.js';
import { building } from './models.js';
import { World } from './world.js';
import { Life } from './life.js';
import { Fx } from './fx.js';
import { Post } from './post.js';
import { Rig, MODES } from './camera.js';
import { Sound } from './audio.js';
import { makeThumbs } from './thumbs.js';
import { UI } from './ui.js';
import { Photo } from './photo.js';
import { Guide } from './guide.js';
import { clean, pack, unpack, dailyOpt, isDay, today } from './share.js';
import { offerApp } from './pwa.js';
import { run, run as command } from './commands.js';
import { Lobby, invited } from './lobby.js';
import { Peers, look } from './peers.js';
import { Together } from './together.js';
import { Home } from './home.js';
import { Utca } from './porta.js';
import { Portam } from './portam.js';

const $ = id => document.getElementById(id), KEY = 'tenyernyi-tanya-1', KEY_DAY = 'tenyernyi-tanya-nap', KEY_READ = 'tenyernyi-tanya-levelek', KEY_OLD = 'tenyernyi-tanya-regi', KEY_BACK = 'tenyernyi-tanya-honnan', OPT = 'tenyernyi-tanya-opt';
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }, del(k) { try { localStorage.removeItem(k); } catch {} } };
const wide = () => innerWidth > 820 || innerWidth > innerHeight;      // oldalt nyíló panel
const touch = matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const obj_ = v => v && typeof v === 'object' ? { ...v } : {};
const breathe = () => new Promise(r => setTimeout(r, 0)), progress = p => { $('toltes').firstChild.style.width = `${p * 100}%`; };

// mp: legfeljebb ennyi millió képpont készül, akármekkora is a kijelző; sh: hány képkockánként frissül az árnyék
const QUALITY = {
  magas: { shadow: 3072, grass: 10, crop: 1, rain: 1200, msaa: 4, taps: 22, pr: 2, mp: 3.2, sh: 1, lod: 32 },
  kozepes: { shadow: 2048, grass: 6, crop: 1, rain: 800, msaa: 2, taps: 16, pr: 1.5, mp: 1.5, sh: 2, lod: 24 },
  alacsony: { shadow: 1024, grass: 3, crop: 0.5, rain: 400, msaa: 0, taps: 10, pr: 1.15, mp: 0.9, sh: 3, lod: 15 },
};

// automatikus módban ezeken a lépcsőkön halad lefelé, ha a gép nem bírja (más programok miatt sem)
const STEPS = [{ mp: 1.5, msaa: 2, sh: 2, cap: 60, dof: 1, ao: 1, lod: 24 }, { mp: 1.0, msaa: 2, sh: 3, cap: 60, dof: 1, ao: 1, lod: 18 }, { mp: 0.75, msaa: 0, sh: 4, cap: 30, dof: 1, ao: 0, lod: 13 }, { mp: 0.55, msaa: 0, sh: 6, cap: 30, dof: 0, ao: 0, lod: 9 }];

class Game {
  constructor() {
    this.opt = { zene: true, hang: true, dof: true, vagas: !calm, napszak: 'auto', grafika: 'auto', ...store.get(OPT) };
    this.speed = 1; this.tool = null; this.auto = this.opt.grafika === 'auto'; const level = this.auto ? (touch ? 'alacsony' : 'kozepes') : this.opt.grafika;
    this.q = { ...QUALITY[level], cap: 60, dof: this.opt.dof };
    // az előző alkalommal bevált lépcső fölött eggyel próbálkozik újra
    this.step = touch ? 1 : Math.max(0, (this.opt.lepcso || 0) - 1); if (this.auto) this.applyStep(true);
    this.sound = new Sound(); this.sound.on = this.opt.hang; this.sound.music = this.opt.zene;
  }
  async init(hot) {
    onLang(() => { this.ui?.relabel(); this.world?.nameplate(); this.title(); if (this.photo?.on) this.photo.draw(); this.guide?.show(); });
    const r = this.r = new THREE.WebGLRenderer({ canvas: $('c'), antialias: false, powerPreference: 'high-performance' });
    r.localClippingEnabled = true; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.0; r.info.autoReset = true;
    progress(0.1); await breathe();
    this.thumbs = await makeThumbs(r, p => progress(0.1 + p * 0.4));
    try { await Promise.race([document.fonts.load('74px "Paytone One"', 'Tenyérnyi Thimble'), new Promise(f => setTimeout(f, 1500))]); } catch {}
    const q = new URLSearchParams(location.search), link = location.hash.startsWith('#t=') && location.hash.slice(3); this.nap = isDay(q.get('nap')) ? q.get('nap') : null;
    this.photo = new Photo(this); this.guide = new Guide(this); this.lobby = new Lobby(this); this.together = new Together(this); this.home = new Home(this); this.portam = new Portam(this); this.acted = 0;
    const save = hot?.sim || store.get(KEY); this.hasSave = !!save && !save.over; if (save && (save.v || 1) < 3 && !store.get(KEY_OLD)) store.set(KEY_OLD, save); if (save && (save.v || 1) < 5 && !store.get(KEY_OLD + '-4')) store.set(KEY_OLD + '-4', save); if (save?.v === 5 && save.buildings?.some(b => BUILDINGS[b[1]]?.wing && b[2] >= 0 && b[2] < N) && !store.get(KEY_OLD + '-5')) store.set(KEY_OLD + '-5', save);      // átalakítás előtt az eredeti állás mindig megmarad
    let guest = null; if (link) try { guest = await unpack(link); } catch (e) { console.warn('A meghívó nem olvasható.', e); this.badLink = true; }
    let farm = null; if (location.hash.startsWith('#l=')) try { farm = await this.guestFarm(location.hash.slice(3)); } catch (e) { console.warn('A farm nem nézhető meg.', e); this.shutFarm = true; }
    this.visit = !!(guest || farm); this.build(guest || (this.hasSave ? save : null), null, farm); progress(0.9); await breathe();
    for (const o of [this.world.rain, this.world.snow]) o.visible = true; this.r.shadowMap.needsUpdate = true; this.r.compile(this.scene, this.cam); this.post.render(this.scene, this.cam);
    this.frame(performance.now()); progress(1);
    setTimeout(() => $('toltes').hidden = true, 350); this.title();
    $('folytat').onclick = () => { this.start(); const n = this.opt.lepes; if (!this.visit && n > 0 && n < 90) this.guide.start(n); }; $('ujjatek').onclick = () => this.visit ? this.goHome() : this.ui.newGame(o => this.fresh(o), { warn: this.hasSave });
    $('napi').onclick = () => this.ui.daily(this.nap || today()); $('haza').onclick = () => this.goHome(); $('fotoz').onclick = () => this.photo.on ? this.photo.close() : this.photo.open(); if (this.badLink) this.ui.ask(L.ui.badLinkQ, L.ui.badLink, L.ui.done, () => {}, ''); if (this.shutFarm) this.ui.ask(L.ui.kozos.falu, L.ui.kozos.visitFail, L.ui.done, () => this.goHome(), '');
    if (farm) this.start();
    this.bind(); requestAnimationFrame(t => this.loop(t)); if (hot?.playing) this.start(true);
    const kod = !this.visit && location.hash.startsWith('#b=') && location.hash.slice(3); if (kod) history.replaceState(null, '', location.pathname + location.search); const code = !this.visit && invited(), home = code && this.back() === code; if (code) this.back(null); offerApp({ save: () => this.hasSave && !this.visit ? this.saveCode() : '', quiet: !!(this.visit || this.nap || this.badLink || code || kod || hot?.playing) }); if (kod) this.lobby.device(kod); if (code) this.lobby[home ? 'resume' : 'open'](code);
  }

  title() {
    const b = $('ujjatek'), v = this.visit; if (!this.world) return; b.disabled = false; say(b, v ? 'goHome' : this.hasSave ? 'newGame' : 'letsGo'); $('folytat').hidden = !v && !this.hasSave; say($('folytat'), v ? 'lookAround' : 'continue'); $('napi').hidden = v; if (this.nap) $('napi').classList.add('hivo');
    const p = document.querySelector('#cimlap p'); if (v) p.textContent = L.ui.visitText(this.sim.name || L.ui.noName, this.sim.year); else say(p, 'tagline'); this.lobby.title();
  }
  back(v) { try { if (v === undefined) return sessionStorage.getItem(KEY_BACK); if (v) sessionStorage.setItem(KEY_BACK, v); else sessionStorage.removeItem(KEY_BACK); } catch { return null; } }
  // vendégség egy nyilvános farmon: az utoljára mentett állapot, csak nézni lehet
  async guestFarm(pub) { if (!/^[0-9a-f]{12}$/.test(pub)) throw new Error('hibás azonosító'); const r = await fetch(`/kozos?farm=${pub}`); if (!r.ok) throw new Error(r.status); return revive((await r.json()).dump); }
  visitFarm(pub) { this.back(this.net.code); location.hash = `l=${pub}`; }
  goHome() { if (this.visit && this.back()) { location.hash = `f=${this.back()}`; return; } this.back(null); location.href = location.pathname + (new URLSearchParams(location.search).get('lang') ? `?lang=${L.code}` : ''); }
  fresh(o) { this.day = null; this.build(null, o); this.start(); if ((this.opt.lepes ?? 0) < 90) this.guide.start(); }
  // a napi kihívás külön mentésbe kerül, a saját tanyát nem érinti
  startDaily(day) { if (this.playing) this.save(); this.guide.pause(); const d = store.get(KEY_DAY) || {}; this.day = day; const run = d.run?.daily === day && !d.run.over ? d.run : null; this.build(run, run ? undefined : dailyOpt(day)); this.start(); }
  dailyBest() { return obj_(store.get(KEY_DAY)?.best); }
  finish(net) {
    const s = this.sim, d = store.get(KEY_DAY) || {}, best = obj_(d.best), old = best[s.daily]; best[s.daily] = Math.max(net, old ?? -1e12); for (const k of Object.keys(best).sort().slice(0, -60)) delete best[k];
    store.set(KEY_DAY, { best, run: null }); this.sound.play(net > (old ?? -1e12) ? 'vasar' : 'goal'); this.ui.open(null); this.ui.dailyEnd(s, old);
  }
  leaveDaily() { this.day = null; const save = store.get(KEY); this.hasSave = !!save && !save.over; if (this.hasSave) { this.build(save); this.start(); } else this.goHome(); }

  // minden játékosi művelet itt megy át; közös farmon a szerver sorolja be, és az eredmény a visszaérkezésekor derül ki
  cmd(name, args = [], fn) { if (!this.net) { const r = run(this.sim, name, args); fn?.(r); return r; } if (this.lobby.allowed(name)) this.net.cmd(name, args, fn); return null; }
  enter(net, sim, fleet, first) {
    const G = first ? null : { ...this.rig.goal }; this.net = net; sim.me = net.me; sim.mine = look(net.me, net.mine?.fig); this.day = null; if (first) this.guide.pause(); else if (this.photo.on) this.photo.close();
    this.build(null, null, { sim, fleet }); if (first) this.start(); else { this.rig.intro = null; Object.assign(this.rig.goal, G); this.rig.snap(); }
    net.letter ??= store.get(KEY_READ)?.[net.code] ?? sim.chapter; if (sim.over) this.broke(); else if (first) this.lobby.offerNotices(() => { if (this.net === net && !sim.over) this.portam.offer(() => { if (net.fresh && this.net === net && !sim.over) this.welcome(); }); });
  }
  // a linkkel meghívott új játékos fogadása
  welcome() { const T = L.ui.team; this.net.fresh = false; this.ui.ask(T.welcomeTitle(String(this.sim.name || T.someFarm).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)), T.welcome, T.welcomeYes, () => this.guide.start(0, true), T.welcomeNo); }
  speedIs(v) { this.speed = v; if (v) this.lastSpeed = v; this.ui.speed(v); }
  read(n) { if (!this.net) { this.sim.letter = n; return; } this.net.letter = n; store.set(KEY_READ, { ...store.get(KEY_READ), [this.net.code]: n }); }

  // új vagy betöltött tanya felépítése
  build(save, opt, ready) {
    if (ready) this.sim = ready.sim; else try { this.sim = new Sim(save || undefined, opt); } catch (e) { console.warn('A mentés nem olvasható, új játék indul.', e); if (save) store.set(KEY_OLD + '-hibas', save); this.sim = new Sim(); }
    const s = this.sim; if (this.home.on) this.home.close(); if (!this.net && !this.visit) s.me = 1; this.fleet = ready?.fleet || new Fleet(s); if (this.ghost) this.ghost = null; this.tool = null; this.sel = null;
    this.scene?.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); this.scene = new THREE.Scene();
    if (!this.env) { const p = new THREE.PMREMGenerator(this.r); this.env = p.fromScene(new RoomEnvironment(), 0.04).texture; p.dispose(); } this.scene.environment = this.env;
    this.cam ||= new THREE.PerspectiveCamera(26, innerWidth / innerHeight, 1, 400); this.fx = new Fx(this.scene); setStreet(0); this.portam.build(); this.world = new World(this.scene, s, this.q); this.world.todMode = this.opt.napszak;
    this.life = new Life(this.scene, s, this.fx, this.q); this.life.utca = this.utca = this.net ? new Utca(this.scene, this.world, s, this.q, id => this.net?.nameOf(id) || '') : null; this.peers = this.net ? new Peers(this.scene, this.net, s, this.life) : null; this.together.build(this.scene); this.life.trees = () => this.world.treeAt; this.cursor(); this.life.folk.send = (n, a, fn) => this.cmd(n, a, fn); this.life.folk.onBite = () => this.sound.play('csobban'); this.life.folk.onMiss = () => this.ui.toast({ text: L.ui.missed, kind: 'hir' });
    this.post ||= new Post(this.r, this.q);
    if (!this.rig) this.rig = new Rig(this.cam, $('c'), this.hooks()); this.rig.intro = { t: 0, yaw: 0.35 }; this.rig.mode = 'szabad';
    $('jelek').innerHTML = ''; this.ui = new UI(this); this.resize(); this.rig.update(0.001, {}); this.rig.snap();

    s.on('sale', ({ total }) => { this.sound.play('coin'); this.ui.moneyPop(total); this.fx.burst('erme', 0.4, 0.4, 1.5, 12, 1.1); })
      .on('ripe', () => this.sound.play('ripe'))
      .on('reaped', ({ f, qty, crop = f.crop }) => { this.sound.play('aratas'); this.ui.float(`+${L.amount(qty, crop)}`, tileX(f.i + f.w / 2 - 0.5), 0.9, tileX(f.j + f.d / 2 - 0.5)); })
      .on('product', ({ b, good, qty }) => { if (qty > 0 && this.rig.mode !== 'film' && !this.rig.intro && this.ui.floats.length < 12) this.ui.float(`+${L.qty(qty, good)}`, b.i - HALF + b.w / 2, 1.1, b.j - HALF + b.d / 2); })
      .on('buildingNew', ({ b, quiet }) => { if (!quiet) { this.sound.play('build'); this.fx.burst('por', b.i - HALF + b.w / 2, 0.1, b.j - HALF + b.d / 2, 18, 1.2); } })
      .on('buildingDone', b => { this.sound.play('goal'); this.fx.burst('por', b.i - HALF + b.w / 2, 0.2, b.j - HALF + b.d / 2, 26, 1.8); })
      .on('buildingUp', b => { this.sound.play('goal'); for (const k of ['por', 'erme']) this.fx.burst(k, b.i - HALF + b.w / 2, 0.6, b.j - HALF + b.d / 2, 22, 1.8); })
      .on('moved', o => { this.sound.play('build'); this.fx.burst('por', o.i - HALF + o.w / 2, 0.1, o.j - HALF + o.d / 2, 18, 1.4); })
      .on('land', p => { const P = PLOTS[p]; for (let i = 0; i < 6; i++) this.fx.burst('erme', P.i - HALF + (i + 0.5) * P.w / 6, 0.4, P.j - HALF + P.d / 2, 6, 1.4); })
      .on('chop', b => { this.sound.play('build'); this.fx.burst(b.type === 'fa' ? 'szal' : 'por', tileX(b.i), height(tileX(b.i), tileX(b.j)) + 0.35, tileX(b.j), 9, 0.9); })
      .on('fed', b => this.fx.burst('sziv', b.i - HALF + b.w / 2, 0.6, b.j - HALF + b.d / 2, 8, 0.9))
      .on('broken', m => { this.sound.play('broken'); this.fx.burst('korom', m.x, 0.5, m.z, 14, 0.5); if (this.life.driving === m) this.getOff(); })
      .on('visit', () => { if (s.visit) this.sound.play('beszel'); })
      .on('helped', ({ id }) => { this.sound.play('goal'); const g = this.life.folk.guest; if (g?.id === id) this.fx.burst('sziv', g.x, 0.6, g.z, 12, 0.8); if (s.visit?.who === id) s.visit = null; this.life.folk.greet(); })
      .on('name', () => this.world.nameplate())
      .on('fair', () => { if (s.fair) this.sound.play('vasar'); })
      .on('fox', () => { this.sound.play('roka'); if (this.speed > 1 && !this.net) { this.foxSpeed = this.speed; this.setSpeed(1); } })      // a gyorsítás kivár, hogy legyen idő közbelépni
      .on('foxGone', () => { this.sound.play(this.life.dog.hunt > 0 ? 'puli' : 'tyuk'); if (this.foxSpeed) { if (this.speed === 1) this.setSpeed(this.foxSpeed); this.foxSpeed = 0; } })
      .on('goal', g => { this.sound.play('goal'); this.ui.toast({ text: L.ui.goalDone(g.text, ft(g.reward)), kind: 'jo' }); this.mail = 2.5; })
      .on('machineUp', m => this.fx.burst('erme', m.x, 0.5, m.z, 16, 1))
      .on('weather', w => { if (w === 'vihar') this.cut({ x: 0, y: 1, z: 1, pitch: 0.3, dist: 30, yaw: this.rig.goal.yaw + 0.5, fov: 30 }); })
      .on('season', k => { if (this.playing) this.ui.season(k); if (k === 3 || k === 0) this.cut({ x: -0.8, y: 0.6, z: -1, pitch: 0.24, dist: 11, yaw: 0.5, fov: 30 }); })
      .on('day', () => this.save())
      .on('room', () => this.home.changed())
      .on('fest', () => { if (s.fest) this.sound.play('vasar'); })
      .on('gift', () => { this.sound.play('vasar'); for (const k of ['sziv', 'erme']) this.fx.burst(k, 0, 1.2, 0, 26, 2); })
      .on('egg', c => { this.sound.play('tojas'); this.ui.float(L.ui.eggFound((s.fest?.n || 0) + 1, FEST.husvet.need), tileX(c % N), 0.8, tileX(c / N | 0)); })
      .on('porta', () => this.portam.valtozott())
      .on('finish', net => this.finish(net))
      .on('broke', () => this.broke());
  }
  start(instant) {
    document.body.classList.toggle('vendegseg', this.visit); $('vendeg').hidden = !this.visit; if (this.visit) this.ui.visitBar();
    this.sound.start(); this.playing = true; document.body.classList.remove('cim'); $('cimlap').hidden = true; this.rig.intro = null; this.rig.idle = 0;
    Object.assign(this.rig.goal, { x: 0.8, y: 0, z: 2.6, yaw: 0.45, pitch: 0.7, dist: Math.min(this.rig.far, this.cam.aspect < 1 ? 34 : 27), fov: 26 }); this.rig.stiff = instant || calm ? 30 : 1.5; this.sound.play('rooster');
  }
  // Nagyapa levele akkor jön, amikor épp nem csinálsz mást
  post_() { const s = this.sim; if (s.chapter > (this.net ? this.net.letter : s.letter) && !this.tool && !this.ui.panel && !this.home.on && !this.sim.team.race && this.rig.mode !== 'film' && !$('ablak').open) { if ((this.mail = (this.mail ?? 1) - 0.5) <= 0) { this.sound.play('letter'); this.ui.letter(s.chapter); } } }
  // az újdonságok egyszer jelennek meg maguktól: kezdőnek pár nap után, másnak az első nyugodt pillanatban
  news_() { if (this.opt.hirek >= 3 || this.sim.day < 4 || this.sim.daily || this.guide.step || this.tool || this.ui.panel || this.home.on || this.sim.team.race || this.rig.mode === 'film' || $('ablak').open || this.sim.over) { this.calmFor = 0; return; } if ((this.calmFor = (this.calmFor || 0) + 0.5) < 3) return; this.setOpt('hirek', 3); this.ui.news(); }
  broke() {
    const s = this.sim, U = L.ui;
    if (this.net) { if (s.rescued) this.ui.ask(U.overQ, U.overText(s.year, s.seasonName, s.stats.harvests), U.kozos.leave, () => this.goHome(), this.net.host ? U.kozos.mentTitle : '', () => this.lobby.backups(), true); else if (this.net.host) this.ui.ask(U.brokeQ, U.brokeText, U.accept, () => this.cmd('mentoov'), '', null, true); else this.ui.ask(U.brokeQ, U.kozos.waitHost, U.done, () => {}, ''); return; }
    if (!s.rescued) this.ui.ask(U.brokeQ, U.brokeText, U.accept, () => s.rescue(), U.newGame, () => this.restart(true), true);
    else this.ui.ask(U.overQ, U.overText(s.year, s.seasonName, s.stats.harvests), U.newGame, () => this.restart(true), '', null, true);
  }
  restart(must) { this.ui.newGame(o => { store.del(KEY); this.fresh(o); }, { must, warn: !must }); }

  // --- mentés, beállítások ------------------------------------------------
  save() { if (!this.playing || this.sim.over || this.visit || this.net) return; if (this.sim.daily) store.set(KEY_DAY, { ...store.get(KEY_DAY), run: this.sim.save() }); else store.set(KEY, this.sim.save()); }
  saveCode() { return btoa(unescape(encodeURIComponent(JSON.stringify(this.sim.save())))); }
  loadCode(c) { try { const o = clean(JSON.parse(decodeURIComponent(escape(atob(c.trim()))))); new Sim(o); store.set(KEY, o); this.build(o); this.start(); this.ui.toast({ text: L.ui.loaded, kind: 'jo' }); } catch { this.ui.toast({ text: L.ui.badCode, kind: 'baj' }); } }
  async shareLink() { return `${location.origin}${location.pathname}#t=${await pack(this.sim.save())}`; }
  setOpt(k, v) {
    this.opt[k] = v; store.set(OPT, this.opt);
    if (k === 'zene') this.sound.music = v; if (k === 'dof') this.post.setDof(v && (!this.auto || !!STEPS[this.step].dof)); if (k === 'napszak') this.world.todMode = v;
    if (k === 'grafika') { this.auto = v === 'auto'; const n = QUALITY[this.auto ? (touch ? 'alacsony' : 'kozepes') : v]; Object.assign(this.q, { msaa: n.msaa, pr: n.pr, mp: n.mp, sh: n.sh, lod: n.lod, cap: 60 }); if (this.auto) this.step = touch ? 1 : 0; const on = this.opt.dof; if (on !== this.q.dof) this.post.setDof(on); this.world.sun.shadow.mapSize.setScalar(n.shadow); this.world.sun.shadow.map?.dispose(); this.world.sun.shadow.map = null; if (this.auto) this.applyStep(); else this.resize(); }
  }
  toggleSound() { this.sound.start(); this.opt.hang = !this.sound.on; this.sound.setOn(this.opt.hang); store.set(OPT, this.opt); }
  setSpeed(v) { this.sound.play('click'); if (this.net) this.cmd('seb', [v]); else this.speedIs(v); }

  applyStep(quiet) { const { dof, ...n } = STEPS[this.step]; Object.assign(this.q, n); this.q.pr = touch ? 1.8 : 1.5; const on = !!(dof && this.opt.dof); if (quiet) this.q.dof = on; else { if (on !== this.q.dof) this.post.setDof(on); this.resize(); } }

  // --- eszközök -----------------------------------------------------------
  tap(k) {
    this.sound.play('click');
    if (k === 'szant') this.setTool(this.tool?.kind === 'field' ? null : { kind: 'field' }); else if (k === 'bont') this.setTool(this.tool?.kind === 'bont' ? null : { kind: 'bont' });
    else { this.setTool(null); this.ui.open(this.ui.panel?.k === k ? null : k); }
  }
  setTool(t) {
    if (this.tool?.kind === 'porta' && t?.kind !== 'porta') this.portam.toolOff();
    if (this.tool?.kind === 'disz') this.portam.diszVege(); if (this.tool?.back) { if (this.rig.mode === 'szabad') { Object.assign(this.rig.goal, this.tool.back); this.rig.stiff = 5; } this.rig.high = false; for (const e of this.tool.pins || []) e.remove(); $('c').style.cursor = ''; } if (!t) this.from = null;
    if (this.ghost) { this.scene.remove(this.ghost); this.ghost = null; } this.tool = t; this.tiles.count = 0; $('cimke').hidden = true; if (t) { if (this.rig.mode !== 'szabad' && t.kind !== 'mutat') { const from = { mode: this.rig.mode, goal: { ...this.rig.goal } }; this.camera('szabad'); this.from = from; } this.sel = null; this.ui.open(null); } else this.ui.open(this.ui.panel?.k || null, this.ui.panel?.o);
    if (t?.kind === 'build' || (t?.kind === 'mozgat' && t.o && !t.o.tiles)) { const k = t.type || t.o.type; if (BUILDINGS[k].wing) return this.sideTool(t, k); this.ghost = building(k === 'fa' ? 'viragos' : k); this.ghost.traverse(o => { if (o.isMesh) { o.castShadow = false; o.material = matGhostOk; } }); this.ghost.visible = false; this.scene.add(this.ghost); }
    if (t?.kind === 'fold') return this.landTool(t); if (t?.kind === 'porta') return this.portam.eszkoz(t); if (t?.kind === 'disz') return this.portam.diszEszkoz(t); this.toolBar(t);
  }
  // mégse: vissza abba a nézetbe, ahonnan az eszköz indult
  cancel() { const v = this.from, disz = this.tool?.kind === 'disz'; this.setTool(null); if (disz) this.ui.open('portam', 'disz'); if (v && v.mode !== 'film') { this.rig.setMode(v.mode); Object.assign(this.rig.goal, v.goal); } }
  toolBar(t) {
    const s = $('segito'); s.hidden = !t; s.classList.toggle('oldalt', !!t?.sides); s.classList.toggle('utcas', t?.kind === 'porta'); if (!t) return;
    const U = L.ui, put = t.kind === 'build' || !!t.o, text = t.kind === 'porta' ? U.porta.sugo : t.kind === 'fold' ? U.landPick : t.sides ? U.sideHelp(BUILDINGS[t.type || t.o.type].name) : t.kind === 'mutat' ? U.team.pointHelp : t.kind === 'mozgat' ? (t.o ? U[touch ? 'placeTouch' : 'placeMouse'](t.o.tiles ? U.field : BUILDINGS[t.o.type].name) : U.movePick) : t.kind === 'field' ? U.fieldHelp(ft(this.sim.fieldTile)) : t.kind === 'ut' ? U.roadHelp(ft(COST.roadTile)) : t.kind === 'bont' ? U.removeHelp(ft(COST.clearTree)) : U[touch ? 'placeTouch' : 'placeMouse'](BUILDINGS[t.type].name);
    s.innerHTML = `<span>${text}</span>${put && touch && !t.sides ? `<button class="gomb" id="letesz">${U.place}</button>` : ''}<button class="gomb m" id="megse">${t.kind === 'porta' ? U.porta.kesobb : put || t.sides || t.kind === 'mutat' ? U.cancel : U.done}</button>`; $('megse').onclick = () => this.cancel(); if ($('letesz')) $('letesz').onclick = () => this.placeGhost(); this.ui.tools(['mutat', 'porta'].includes(t.kind) ? null : t.kind === 'field' ? 'szant' : t.kind === 'bont' ? 'bont' : 'epit');
    if (put && touch && !t.sides) this.moveGhost(innerWidth / 2, innerHeight / 2);
  }
  cursor() {
    const g = new THREE.PlaneGeometry(0.94, 0.94); g.rotateX(-Math.PI / 2); this.tiles = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false }), CELLS); this.tiles.count = 0; this.tiles.frustumCulled = false; this.tiles.renderOrder = 3; this.tiles.setColorAt(0, new THREE.Color('#fff'));
    this.frameBox = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.95 }); for (let i = 0; i < 4; i++) this.frameBox.add(new THREE.Mesh(new THREE.BoxGeometry(1, 0.05, 0.06), m)); this.frameBox.visible = false; this.scene.add(this.tiles, this.frameBox);
  }
  outline(o) { const f = this.frameBox; f.visible = !!o && !BUILDINGS[o.type]?.wing; if (!f.visible) return; const w = o.w + 0.08, d = o.d + 0.08; f.position.set(o.i - HALF + o.w / 2, (o.type === 'malom' || NATURE[o.type] ? Math.max(0, height(o.i - HALF + o.w / 2, o.j - HALF + o.d / 2)) : 0) + 0.06, o.j - HALF + o.d / 2); f.children.forEach((c, i) => { const a = i < 2; c.scale.x = a ? w + 0.06 : d + 0.06; c.rotation.y = a ? 0 : Math.PI / 2; c.position.set(a ? 0 : (i === 2 ? -w / 2 : w / 2), 0, a ? (i ? d / 2 : -d / 2) : 0); }); }
  showTiles(list) { const M = new THREE.Matrix4(), ok = new THREE.Color('#bfe0ff'), bad = new THREE.Color('#ff5a45'), may = new THREE.Color('#6d7f8c'); list.forEach(([i, j, good], n) => { this.tiles.setMatrixAt(n, M.makeTranslation(tileX(i), 0.075, tileX(j))); this.tiles.setColorAt(n, good ? ok : good === null ? may : bad); }); this.tiles.count = list.length; this.tiles.instanceMatrix.needsUpdate = true; this.tiles.instanceColor.needsUpdate = true; }
  label(t, x, y, bad) { const e = $('cimke'); e.hidden = !t; if (!t) return; e.textContent = t; e.className = bad ? 'baj' : ''; e.style.transform = `translate(${clamp(x + 16, 8, innerWidth - e.offsetWidth - 8)}px,${clamp(y - 46, 8, innerHeight - 50)}px)`; }
  rect() { const [a, b] = [this.tool.a, this.tool.b], cl = (p, q) => clamp(q, p - FIELD_MAX + 1, p + FIELD_MAX - 1), x = cl(a[0], b[0]), z = cl(a[1], b[1]); return [Math.min(a[0], x), Math.min(a[1], z), Math.abs(a[0] - x) + 1, Math.abs(a[1] - z) + 1]; }
  drawRect(x, y) { const [i, j, w, d] = this.rect(), l = []; for (let b = 0; b < d; b++) for (let a = 0; a < w; a++) l.push([i + a, j + b, this.sim.open(i + a, j + b)]); this.showTiles(l); const c = this.sim.checkField(i, j, w, d); this.label(c.ok ? `${w}×${d}, ${ft(c.cost)}` : c.why, x, y, !c.ok || c.cost > this.sim.money); }
  drawRoad(x, y) { const p = this.sim.roadPath(this.tool.a, this.tool.b), c = this.sim.checkRoad(p); this.showTiles(p.map(([i, j]) => [i, j, ['ut', 'utalap'].includes(this.sim.cell(i, j)) || this.sim.open(i, j)])); this.label(c.ok ? ft(c.cost) : c.why, x, y, !c.ok || c.cost > this.sim.money); return p; }
  // a szőlőhegy, az erdő és a tó a tanya oldalához illeszkedik: a kamera az egész tanyát mutatja, minden szóba jövő helyen gomb áll; húzni, nagyítani közben is lehet
  sideTool(t, k) {
    t.sides = this.sim.sides().filter(q => t.o ? this.sim.checkMove(t.o, ...q) : this.sim.checkBuilding(k, ...q)).map(q => [...q, WING.w, WING.d]); if (!t.sides.length) { this.ui.toast({ text: L.msg.noSide, kind: 'baj' }); t.sides = null; return this.cancel(); }
    this.overview(t, q => { const b = this.sim.wingOn(q[0], q[1], t.o); return b ? L.ui.swap(BUILDINGS[b.type].name) : L.ui.here; });
  }
  // eladó földek: ugyanez a nézet, minden megvehető telken az ára
  landTool(t) { t.sides = PLOTS.flatMap((P, p) => this.sim.canLand(p) ? [[P.i, P.j, P.w, P.d, p]] : []); this.overview(t, q => ft(this.sim.landCost(q[4]))); }
  overview(t, text) {
    const g = this.rig.goal, a = this.cam.aspect, z0 = Math.min(edge.z0, ...t.sides.map(q => q[1] - HALF)), z1 = Math.max(HALF, ...t.sides.map(q => q[1] + q[3] - HALF)), X = Math.max(HALF + WING.w, ...t.sides.flatMap(q => [HALF - q[0], q[0] + q[2] - HALF])), tan = Math.tan(13 * Math.PI / 180), pitch = a < 1 ? 1.15 : 0.95; t.back = { ...g }; this.rig.high = true; this.toolBar(t);
    // a térkép a fejléc és a súgósáv közé férjen be
    const [up, low] = this.band(), h = this.vh, dist = Math.min(this.rig.far, Math.max(X / (tan * a) * 1.08, (z1 - z0) / 2 * Math.sin(pitch) / tan * 1.12 * h / (low - up)));
    Object.assign(g, { x: 0, y: 0, z: (z1 + z0) / 2 + (h - low - up) / h * dist * tan / Math.sin(pitch), yaw: 0, pitch, fov: 26, dist }); this.rig.stiff = 4;
    t.pins = t.sides.map(q => { const e = document.createElement('button'); e.className = `hely ${t.kind === 'fold' ? 'elado' : ''}`; e.textContent = text(q); e.onclick = () => this.pickSide(q); $('jelek').append(e); return e; });
    this.showSides();
  }
  band() { const h = this.vh; return [Math.min(110, h * 0.12), h < 480 ? h - 58 : $('segito').getBoundingClientRect().top - 12]; }      // a képernyő szabad sávja helyválasztás közben
  sideUnder(x, y) { const p = this.ground(x, y), i = p && p.x + HALF, j = p && p.z + HALF; return p ? this.tool.sides.find(q => i >= q[0] && i < q[0] + q[2] && j >= q[1] && j < q[1] + q[3]) : undefined; }
  pickSide(q) { if (!q) return; if (this.tool.kind === 'porta') return this.portam.valaszt(q[4]); if (this.tool.kind === 'fold') { this.cancel(); return this.selectLand(q[4]); } this.tool.at = [q[0], q[1]]; this.placeGhost(); }
  showSides(on) { this.showTiles(this.tool.sides.flatMap(q => Array.from({ length: q[2] * q[3] }, (_, n) => [q[0] + n % q[2], q[1] + Math.floor(n / q[2]), q === on || !on]))); }
  // a gombok a helyek fölött állnak; ami kilógna a képből, az a szélén marad elérhető
  pins() {
    const t = this.tool; if (!t?.pins) return; const w = this.vw, h = this.vh, low = this.band()[1];
    t.sides.forEach((q, n) => { const e = t.pins[n], v = (this.pv ||= new THREE.Vector3()).set(q[0] - HALF + q[2] / 2, !['fold', 'porta'].includes(t.kind) && this.sim.wingOn(q[0], q[1], t.o) ? 2 : 0, q[1] - HALF + q[3] / 2).project(this.cam), k = e.offsetWidth / 2 + 8; e.style.display = v.z > 1 || (t.kind === 'porta' && (Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1)) ? 'none' : ''; e.style.transform = `translate(${clamp((v.x + 1) / 2 * w, k, w - k).toFixed(1)}px,${clamp((1 - v.y) / 2 * h, Math.min(130, h * 0.2), low - 24).toFixed(1)}px) translate(-50%,-50%)`; });
  }
  moveGhost(x, y) {
    if (this.tool.kind === 'disz') return this.portam.huz(x, y);
    if (this.tool.sides) { const q = this.sideUnder(x, y); if (this.tool.kind === 'porta') { $('c').style.cursor = q && !this.sim.portas(q[4]) ? 'pointer' : ''; return; } const c = this.tool.o ? 0 : this.tool.kind === 'fold' ? q && this.sim.landCost(q[4]) : this.sim.buildCost(this.tool.type); this.showSides(q); this.label(q && (c ? ft(c) : L.ui.move), x, y); $('c').style.cursor = q ? 'pointer' : ''; return; }
    const p = this.ground(x, y), o = this.tool.o, s = this.sim, B = o || BUILDINGS[this.tool.type]; if (!p) return; const i = clamp(Math.round(p.x + HALF - B.w / 2), BI, BE - B.w), j = clamp(Math.round(p.z + HALF - B.d / 2), BJ, ROWS - B.d), ok = o ? s.checkMove(o, i, j) : s.checkBuilding(this.tool.type, i, j), l = [], cost = o ? s.moveCost(o) : s.buildCost(this.tool.type);
    this.tool.at = [i, j]; if (this.ghost) { this.ghost.visible = true; this.ghost.position.set(i - HALF + B.w / 2, 0.02, j - HALF + B.d / 2); this.ghost.traverse(q => { if (q.isMesh) q.material = ok ? matGhostOk : matGhostBad; }); } for (let b = 0; b < B.d; b++) for (let a = 0; a < B.w; a++) l.push([i + a, j + b, s.isFree(i + a, j + b) || (o && s.cell(i + a, j + b) === o)]); this.showTiles(l); if (!touch) this.label(ok ? (cost ? ft(cost) : L.ui.move) : L.ui.noFit, x, y, !ok);
  }
  placeGhost() {
    const t = this.tool; if (!t?.at) return; if (t.kind === 'disz') return this.portam.letesz(); if (t.o) return this.cmd('athelyez', [t.o.id, ...t.at], r => { if (!r || this.tool !== t) return; if (t.more) this.setTool({ kind: 'mozgat' }); else this.cancel(); if (t.sides) this.rig.focusOn(t.o.i - HALF + t.o.w / 2, t.o.j - HALF + t.o.d / 2 + (wide() ? 0 : 3), 40); });
    this.cmd('epit', [t.type, ...t.at], b => { if (b && !BUILDINGS[t.type].deco) { this.setTool(null); this.select(b); } });
  }

  hooks() {
    const ghost = t => ['build', 'disz'].includes(t?.kind) || !!t?.o;      // előnézettel letehető
    return {
      clear: (c, d, dist) => { const r = this.ray2 ||= new THREE.Raycaster(); r.set(new THREE.Vector3(c.x, c.y, c.z), new THREE.Vector3(...d)); r.far = dist; let m = dist; for (const g of [...this.world.buildings.values(), ...(this.utca?.hazak.values() || [])].map(q => q.g || q)) { if (Math.hypot(g.position.x - c.x, g.position.z - c.z) > 7) continue; const h = r.intersectObject(g.userData.hard || g, true)[0]; if (h) m = Math.min(m, h.distance * 0.88); } return Math.max(0.55, m); },
      ground: (x, y) => this.ground(x, y), mode: m => this.onMode(m), shots: () => this.shots(), wake: () => { if (this.rig.mode === 'film') this.camera('szabad'); },
      toolDown: (x, y) => { const t = this.tool; if (t?.sides) return false; if (t?.kind === 'field') { const p = this.ground(x, y); if (!p) return false; t.a = t.b = [toTile(p.x), toTile(p.z)]; this.drawRect(x, y); return true; } if (t?.kind === 'ut') { const p = this.ground(x, y); if (!p) return false; t.a = t.b = [toTile(p.x), toTile(p.z)]; this.drawRoad(x, y); return true; } if (ghost(t)) { this.moveGhost(x, y); return true; } return false; },
      toolMove: (x, y) => { const t = this.tool; if (!t) return; if (t.kind === 'field') { const p = this.ground(x, y); if (p) { t.b = [toTile(p.x), toTile(p.z)]; this.drawRect(x, y); } } else if (t.kind === 'ut') { const p = this.ground(x, y); if (p && t.a) { t.b = [clamp(toTile(p.x), BI, BE - 1), clamp(toTile(p.z), BJ, ROWS - 1)]; this.drawRoad(x, y); } } else if (ghost(t)) this.moveGhost(x, y); },
      toolUp: () => { const t = this.tool; if (!t) return; if (t.kind === 'field') { const r = this.rect(); t.a = null; this.tiles.count = 0; this.label(); if (r[2] * r[3] > 1) { this.cmd('tabla', r, f => { if (!f) return; this.sound.play('build'); this.fx.burst('por', r[0] - HALF + r[2] / 2, 0.1, r[1] - HALF + r[3] / 2, 24, 1.6); this.setTool(null); this.select(f); }); } else this.ui.toast({ text: L.ui.dragRect, kind: 'hir' }); } else if (t.kind === 'ut') { if (!t.a) return; const p = [...t.a, ...t.b]; t.a = null; this.tiles.count = 0; this.label(); this.cmd('ut', p, r => r && this.sound.play('build')); } else if (!touch && ghost(t)) this.placeGhost(); },
      toolCancel: () => { if (['field', 'ut'].includes(this.tool?.kind)) { this.tool.a = null; this.tiles.count = 0; this.label(); } },
      hover: (x, y) => { if (touch) return; this.mouse = [x, y]; const t = this.tool; if (ghost(t) || t?.sides) return this.moveGhost(x, y); if (t?.kind === 'field' || t?.kind === 'ut') { const p = this.ground(x, y); if (p) this.showTiles([[toTile(p.x), toTile(p.z), this.sim.open(toTile(p.x), toTile(p.z))]]); return; } this.hoverDirty = true; },
      click: (x, y) => this.click(x, y),
    };
  }
  ground(x, y) {
    const ray = this.ray ||= new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x / this.vw * 2 - 1, 1 - y / this.vh * 2), this.cam); const o = ray.ray.origin, d = ray.ray.direction; if (d.y > -0.02) return null; let t = -o.y / d.y;
    for (let k = 0; k < 6; k++) { const X = o.x + d.x * t, Z = o.z + d.z * t, h = clamp(ground(X, Z) ?? 0, -0.2, 4); t = (h - o.y) / d.y; } const px = o.x + d.x * t, pz = o.z + d.z * t, m = this.tool?.sides ? 14 : 3; return px < edge.x0 - m || px > edge.x1 + m || pz < edge.z0 - m || pz > edge.z1 + 3 ? null : { x: px, z: pz };
  }
  pick(x, y) {
    const p = this.ground(x, y), r = this.ray.ray; for (const m of this.sim.machines) if (r.distanceToPoint(new THREE.Vector3(m.x, 0.35, m.z)) < 0.45) return { m };
    let best = null; for (const [b, g] of this.world.buildings) { const h = this.ray.intersectObject(g.userData.hard || g, true)[0]; if (h && (!best || h.distance < best.d)) best = { d: h.distance, b }; } if (best) return best; if (this.utca) { for (const [h, q] of this.utca.hazak) { const e = this.ray.intersectObject(q.g.userData.hard, true)[0]; if (e && (!best || e.distance < best.d)) best = { d: e.distance, hely: h }; } if (best) return best; if (p && inStreet(p.x, p.z)) return { hely: this.utca.hely(p.x, p.z) }; } if (!p) return {}; const w = wingAt(p.x, p.z); if (w) return { b: w };
    const i = toTile(p.x), j = toTile(p.z), f = this.sim.fieldAt(i, j), b = this.sim.buildingAt(i, j), q = plotOf(i, j); return f ? { f } : b ? { b } : PLOTS[q] && (q < OUTER || this.sim.lands.includes(q)) && (!this.sim.lands.includes(q) || this.sim.wild(q).length) ? { land: q } : {};
  }
  // a kutya bármelyik nézetből megsimogatható, a többi állat séta közben
  pickAnimal(x, y) {
    this.ground(x, y); const r = this.ray.ray, far = d => Math.max(0.3, d * 0.011), at = (o, h) => { const v = new THREE.Vector3(o.x, (o.y || 0) + h, o.z); return r.distanceToPoint(v) < far(v.distanceTo(r.origin)); }, L = this.life, f = L.f, close = a => Math.hypot(a.x - f.x, a.z - f.z) < 2.4;
    if (at(L.dog, 0.14)) return { kind: 'pet', a: L.dog, species: 'puli' };
    if (this.rig.mode === 'seta') for (const k of ANIMALS) for (const a of L.herd[k].list) if (close(a) && at(a, { tyuk: 0.12, kacsa: 0.13, liba: 0.2, nyul: 0.12, alpaka: 0.5 }[k] || 0.3)) return { kind: 'pet', a, b: a.b, species: k };
    return null;
  }
  pickEgg(x, y) { this.ground(x, y); return this.life.feast.pick(this.ray.ray); }
  pickFolk(x, y) {                         // vendég és róka
    this.ground(x, y); const r = this.ray.ray, F = this.life.folk, at = (o, h, k) => { const v = new THREE.Vector3(o.x, (o.y || 0) + h, o.z); return r.distanceToPoint(v) < Math.max(k, v.distanceTo(r.origin) * 0.013); };
    if (F.fox && !F.fox.flee && at(F.fox, 0.2, 0.45)) return { kind: 'uz' }; if (F.guest && !F.guest.away && at(F.guest, 0.35, 0.35)) return { kind: 'beszel', id: F.guest.id }; return null;
  }
  click(x, y) {
    if (this.rig.intro || this.rig.mode === 'film' || this.photo.on) return; if (this.tool?.kind === 'mutat') { const p = this.ground(x, y); if (p) { this.together.send('ide', [p.x, p.z]); this.setTool(null); } return; } if (this.visit) { const pet = this.pickAnimal(x, y); if (pet) this.interact(pet); return; } const who = !this.tool && this.pickFolk(x, y); if (who) return this.interact(who); const pet = !this.tool && this.pickAnimal(x, y); if (pet) return this.interact(pet); const egg = !this.tool && this.pickEgg(x, y); if (egg) return this.interact({ kind: 'himes', c: egg }); const h = this.pick(x, y);
    if (this.tool?.sides) return this.pickSide(this.sideUnder(x, y));
    if (this.tool?.kind === 'mozgat') { const o = h.f || h.b; if (o?.fixed) this.ui.toast({ text: L.ui.moveFixed, kind: 'hir' }); else if (o?.job || o?.busy) this.ui.toast({ text: L.msg.busy, kind: 'hir' }); else if (o) { this.sound.play('click'); this.setTool({ kind: 'mozgat', o, more: true }); } return; }
    if (this.tool?.kind === 'bont') { if (NATURE[h.b?.type]) this.cmd('fa', [h.b.id], r => { if (r) { this.sound.play('build'); this.fx.burst('por', tileX(h.b.i), 0.3, tileX(h.b.j), 10); } }); else if (h.f || (h.b && !h.b.fixed)) { this.setTool(null); this.select(h.f || h.b); } else if (h.b) this.ui.toast({ text: L.ui.fixedThing, kind: 'hir' }); else { const p = this.ground(x, y); if (p && ['ut', 'utalap'].includes(this.sim.cell(toTile(p.x), toTile(p.z)))) this.cmd('utbont', [toTile(p.x), toTile(p.z)], r => r && this.sound.play('build')); } return; }
    if (h.m) this.ui.card = h.m.id; if (this.rig.mode === 'seta') return; if (h.hely >= 0) { const id = this.sim.portas(h.hely); this.sound.play('click'); if (id) return this.portam.masik(id); if (!this.portam.en) return this.setTool({ kind: 'porta' }); } if (h.m) return this.follow(h.m); if (h.land !== undefined && !this.sim.daily) return this.selectLand(h.land); if (NATURE[h.b?.type]) { this.sound.play('click'); this.ui.open('termeszet', h.b); } else if (h.f || h.b) this.select(h.f || h.b); else if (this.ui.panel) this.ui.open(null);
  }
  select(o) { this.sound.play('click'); this.ui.open(o.tiles ? 'tabla' : 'epulet', o); if (this.rig.mode === 'szabad') this.rig.focusOn(o.i - HALF + o.w / 2 + (wide() ? 1.6 : 0), o.j - HALF + o.d / 2 + (wide() ? 0 : 3), BUILDINGS[o.type]?.wing ? 32 : 24); }
  selectLand(p) { this.sound.play('click'); this.ui.open('telek', p); const P = PLOTS[p]; if (this.rig.mode === 'szabad') this.rig.focusOn(P.i - HALF + P.w / 2 + (wide() ? 1.6 : 0), P.j - HALF + P.d / 2 + (wide() ? 0 : 4), p < OUTER ? 30 : 44); }
  showLand() { if (PLOTS.some((_, p) => this.sim.canLand(p))) return this.setTool({ kind: 'fold' }); if (this.rig.mode !== 'szabad') this.camera('szabad'); this.selectLand(0); }
  onPanel(p) { this.sel = p?.k === 'telek' ? PLOTS[p.o] : p?.o?.w ? p.o : null; this.outline(this.sel); }

  // --- kamera -------------------------------------------------------------
  camera(m) { if (this.rig.intro || this.photo.on) return; this.sound.play('click'); if (m !== 'szabad' && this.tool) this.setTool(null); if (m === 'gep') { const list = this.sim.machines; if (this.rig.mode === 'gep') this.target = list[(list.indexOf(this.target) + 1) % list.length]; else this.target = list.find(q => q.state !== 'all') || list[0]; } if (m === 'seta' || m === 'film') this.ui.open(null); this.rig.setMode(m); if (m === 'gep') this.ui.toast({ text: L.ui.followHint(this.ui.mname(this.target)), kind: 'hir' }); }
  follow(m) { if (!m) return; if (this.tool) this.setTool(null); this.ui.open(null); this.target = m; this.rig.setMode('gep'); }
  onMode(m) {
    if (m !== 'seta' && this.life?.driving) this.getOff(); if (m !== 'seta') this.life?.unride();
    this.ui?.mode(m); document.body.classList.toggle('filmes', m === 'film'); document.body.classList.toggle('setal', m === 'seta'); $('film').hidden = m !== 'film'; $('bot').hidden = $('futas').hidden = !(m === 'seta' && touch); this.life.walking = m === 'seta'; $('muveletek').hidden = true;
    if (m === 'seta') { this.rig.goal.yaw = this.life.f.h + Math.PI; this.ui.toast({ text: touch ? L.ui.walkTouch : L.ui.walkHint, kind: 'hir' }); }
  }
  cut(a) { if (!this.opt.vagas || !this.playing || this.ui.panel || this.tool || (this.lastCut && performance.now() - this.lastCut < 80000)) return; if (this.rig.playEvent({ a, dur: 6.5 })) this.lastCut = performance.now(); }
  shots() {
    const s = this.sim, L = [], add = (a, b, dur = 10, track) => L.push({ a: { y: 0.4, fov: 30, ...a }, b: { y: 0.4, fov: 30, ...a, ...b }, dur, track }), at = o => ({ x: o.i - HALF + o.w / 2, z: o.j - HALF + o.d / 2 }), y0 = Math.random() * 6;
    add({ x: 0, z: 0, yaw: y0, pitch: 0.42, dist: 38, fov: 26 }, { yaw: y0 + 0.9, pitch: 0.6 }, 12); add({ x: -1, z: -1.6, y: 0.6, yaw: 0.9, pitch: 0.16, dist: 7 }, { yaw: 0.1, dist: 5.2 }); const crop = s.fields.filter(f => f.crop && f.growth > 0.4).sort((a, b) => b.growth - a.growth)[0]; if (crop) add({ ...at(crop), y: 0.25, yaw: 1.2, pitch: 0.12, dist: 5 }, { yaw: 0.4, pitch: 0.2, dist: 6.5 }, 11);
    for (const m of s.machines) if (m.state !== 'all') add({ x: m.x, z: m.z, yaw: m.h + 2.2, pitch: 0.2, dist: 4.6 }, { yaw: m.h + 3.6, dist: 6 }, 11, () => m);
    for (const b of s.buildings.filter(b => BUILDINGS[b.type]?.animal).slice(0, 3)) add({ ...at(b), y: 0.3, yaw: 0.5, pitch: 0.18, dist: 4.4 }, { yaw: -0.4, pitch: 0.28 }, 9); add({ x: -10, z: -11, y: 3.2, yaw: 0.9, pitch: 0.12, dist: 8 }, { yaw: 0.2, dist: 9.5 }, 10); add({ x: POND.x, z: POND.z, y: -0.1, yaw: 0.9, pitch: 0.14, dist: 6 }, { yaw: 1.5, pitch: 0.24, dist: 8 }, 10); const g = s.buildings.find(b => b.type === 'golya'); if (g) add({ ...at(g), y: 1.8, yaw: 2, pitch: 0.05, dist: 4 }, { yaw: 1.1 }, 8);
    for (const b of s.buildings) if (PIECES[b.type] && !b.left) add({ ...at(b), yaw: -0.6, pitch: 0.3, dist: 15 }, { yaw: 0.5, pitch: 0.42 }, 11);
    const gu = this.life.folk.guest; if (gu) add({ x: gu.x, z: gu.z, y: 0.35, yaw: 0.8, pitch: 0.12, dist: 3.2 }, { yaw: 0.1 }, 8, () => gu);
    add({ x: this.life.f.x, z: this.life.f.z, y: 0.35, yaw: 0.3, pitch: 0.14, dist: 3.4 }, { yaw: 1.1 }, 8, () => this.life.f); return L;
  }

  // --- billentyűk, botkormány ----------------------------------------------
  bind() {
    new ResizeObserver(() => { this.sized = true; }).observe($('c'));      // telefon elforgatásakor az innerWidth még a régi lehet, a vászon mérete viszont mindig a valódi
    addEventListener('hashchange', () => { if (location.hash.startsWith('#t=') || location.hash.startsWith('#f=') || location.hash.startsWith('#l=') || location.hash.startsWith('#b=')) location.reload(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) this.save(); this.last = 0; this.sound.pause(document.hidden); }); addEventListener('pagehide', () => this.save()); for (const n of ['pointermove', 'pointerdown', 'wheel']) addEventListener(n, () => this.seen = performance.now(), { passive: true, capture: true });
    addEventListener('keydown', e => {
      if (e.target.closest?.('input,textarea,select') || $('ablak').open || this.home.on || !this.playing || e.metaKey || e.ctrlKey) return; const k = e.code; if (k === 'KeyP') { this.photo.on ? this.photo.close() : this.photo.open(); return; } if (this.photo.on) { if (k === 'Escape') this.photo.close(); return; } if (this.rig.mode === 'film' && k !== 'KeyH') { this.camera('szabad'); return; }
      if (k === 'Space' && e.target.tagName !== 'BUTTON') { e.preventDefault(); this.setSpeed(this.speed ? 0 : this.lastSpeed || 1); } else if (k === 'Escape') { if (this.tool) this.cancel(); else if (this.ui.panel) this.ui.open(null); else if (this.rig.mode !== 'szabad') this.camera('szabad'); }
      else if (k === 'KeyH') document.body.classList.toggle('rejt'); else if (k === 'KeyC' && !$('kutyus').hidden) this.callDog(); else if (k === 'KeyR' && this.tool?.kind === 'disz') this.portam.fordit(); else if (['KeyF', 'KeyG', 'KeyR'].includes(k) && this.near) this.interact(this.near[['KeyF', 'KeyG', 'KeyR'].indexOf(k)]); else if (/^Digit[1-4]$/.test(k)) this.camera(MODES[+k[5] - 1]); if (k.startsWith('Arrow')) e.preventDefault();
    });
    const b = $('bot'), kn = b.firstChild, mv = e => { const r = b.getBoundingClientRect(), R = r.width / 2, x = (e.clientX - r.left - R) / (R * 0.74), y = (e.clientY - r.top - R) / (R * 0.74), l = Math.max(1, Math.hypot(x, y)); this.rig.stick = [x / l, y / l]; kn.style.transform = `translate(${x / l * R * 0.61}px,${y / l * R * 0.61}px)`; }, end = () => { this.rig.stick = [0, 0]; kn.style.transform = ''; };
    b.onpointerdown = e => { b.setPointerCapture(e.pointerId); mv(e); }; b.onpointermove = e => { if (b.hasPointerCapture(e.pointerId)) mv(e); }; b.onpointerup = b.onpointercancel = end; { const q = $('futas'), set = v => { this.run = v; q.setAttribute('aria-pressed', v); }; q.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); set(!this.run); navigator.vibrate?.(12); }; q.onclick = e => { if (!e.detail) set(!this.run); }; q.oncontextmenu = e => e.preventDefault(); }      // kattintás helyett érintésre vált: a botkormányt fogó másik ujj mellett a telefon nem küld kattintást
    $('kutyus').onclick = () => this.callDog(); $('muveletek').onclick = e => { const b = e.target.closest('button'); if (b) this.interact(this.near?.[+b.dataset.n]); };
    window.claude?.hot?.snapshot(() => ({ sim: this.sim.save(), playing: this.playing }));
  }
  // hívni csak a kutya mellől lehet; ha már jön, a gomb akkor látszik, amikor megállsz
  byDog() { const { dog, f, driving, come } = this.life; return this.dogNear = !driving && !this.life.horse && Math.hypot(dog.x - f.x, dog.z - f.z) < (this.dogNear ? 1.9 : 1.4) && (!come || f.v < 0.15); }
  callDog() { const L2 = this.life; if (L2.come) L2.stay(); else L2.come = true; this.sound.play('puli'); }
  interact(n = this.near?.[0]) {
    if (!n) return; this.acted++; const s = this.sim, F = this.life.folk, U = L.ui, S = k => this.sound.play(k), f = this.life.f;
    ({
      pet: () => { this.life.doPet(n); this.cmd('simogat', [n.b?.id ?? null]); S(n.species); }, tabla: () => this.ui.open('tabla', n.f), haz: () => this.ui.open('bank'), otthon: () => this.home.open(), lovagol: () => { if (this.life.ride(n.a)) { S('lo'); Object.assign(this.rig.goal, { dist: Math.max(this.rig.goal.dist, 3.8), pitch: 0.34 }); } }, leszallo: () => this.life.unride(), gepek: () => this.ui.open('gep'), beszel: () => { S('beszel'); this.ui.open('szomszed', n.id); }, uz: () => this.cmd('roka'),
      vezet: () => this.cmd('vezet', [n.m.id], r => r && !this.net && this.getOn(n.m)), leszall: () => this.getOff(), vag: () => this.cmd('vag', [n.b.id]), etet: () => this.cmd('etet', [n.b.id], r => r && S(n.b.type)), arat: () => this.cmd('arat', [n.f.id], r => r && S('ripe')),
      tojas: () => this.cmd('tojas', [n.b.id], r => { if (r) { S('tojas'); this.ui.float(`+${L.qty(2, 'tojas')}`, n.x, 0.4, n.z); } }), kanna: () => { F.can = 10; S('csobban'); }, locsol: () => { F.water(n.f); S('locsol'); },
      himes: () => this.cmd('himestojas', [n.c]), porta: () => this.ui.open(n.id === this.net.me ? 'portam' : 'porta', n.id === this.net.me ? undefined : n.id),
      horgasz: () => { const r = F.fish(kg => { if (!(kg > 0)) return; this.ui.float(`+${L.qty(kg, 'hal')}`, f.x, 1, f.z); S('ripe'); if (!F.bites) this.ui.toast({ text: U.noBite, kind: 'hir' }); }); S(r === null || r === 'be' ? 'click' : 'csobban'); },
    })[n.kind]?.();
  }
  getOn(m) { this.life.mount(m); this.sound.play('motor'); Object.assign(this.rig.goal, { dist: 4.8, pitch: 0.42 }); if (!this.drove) this.ui.toast({ text: touch ? L.ui.driveTouch : L.ui.driveHint, kind: 'hir' }); this.drove = true; }
  getOff() { if (this.net) { if (this.net.live) this.net.cmd('leszall', []); return; } this.fleet.leave(); this.offSeat(); }
  offSeat() { this.life.dismount(); if (this.rig.mode === 'seta' || !this.net) Object.assign(this.rig.goal, { dist: 2.7, pitch: 0.3 }); }
  // közös farmon a szerver sorrendje dönti el, ki ül a gépen; a képernyő ezt követi
  seat() {
    const n = this.net, m = n.live && this.sim.machines.find(q => q.by === n.me) || null, at = this.life.driving; if (at && at !== m) { n.wheel = null; this.offSeat(); }
    if (m && this.rig.mode !== 'seta') { if (!this.leaving) { this.leaving = true; this.getOff(); } } else { this.leaving = false; if (m && at !== m) { n.wheel = null; this.getOn(m); } }
    const f = this.life.f; n.here(f.x, f.z, f.h, this.home.on ? 2 : this.life.horse ? 1 : 0);
  }
  actionName(n, U) {
    return { pet: () => U.pet[n.species], tabla: () => U.manageField, haz: () => U.books, otthon: () => U.team.enter, lovagol: () => U.team.ride, leszallo: () => U.team.unride, gepek: () => U.openMachines, beszel: () => U.talk(L.folk[n.id].name), uz: () => U.chase, himes: () => U.marks.tojas, porta: () => n.id === this.net.me ? U.porta.gomb : U.porta.kie(this.portam.nev(n.id)).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), vezet: () => U.drive(this.ui.mname(n.m)), leszall: () => U.getOff, vag: () => U[n.b.type === 'fa' ? 'chop' : 'mine'](n.b.hit || 0, NATURE[n.b.type].hits), etet: () => U.handFeed, arat: () => U.reapHere, tojas: () => U.pickEggs, kanna: () => U.fillCan, locsol: () => U.waterField(this.life.folk.can), horgasz: () => n.up ? U.pull : n.on ? U.waitBite : U.goFish }[n.kind]();
  }
  walkInput() {
    const K = this.rig.keys, [sx, sy] = this.rig.stick, x = (K.has('KeyD') || K.has('ArrowRight') ? 1 : 0) - (K.has('KeyA') || K.has('ArrowLeft') ? 1 : 0) + sx, z = (K.has('KeyS') || K.has('ArrowDown') ? 1 : 0) - (K.has('KeyW') || K.has('ArrowUp') ? 1 : 0) + sy; this.life.input = [x, z, this.rig.goal.yaw, this.run || K.has('ShiftLeft') || K.has('ShiftRight')];
    const drv = this.life.driving; if (drv) { const v = [clamp(x, -1, 1), clamp(-z, -1, 1)]; if (this.net) this.net.steer(...v); else this.fleet.input = v; this.life.input = null; }
    const f = this.life.f; if (this.rig.idle > 1 && f.v > (drv ? 0.12 : 0.4) && z < 0.5) { const d = Math.atan2(Math.sin(f.h + Math.PI - this.rig.goal.yaw), Math.cos(f.h + Math.PI - this.rig.goal.yaw)); this.rig.goal.yaw += d * 0.016 * (drv ? 2 : x ? 0.6 : 1.2); }
    if (touch) { $('bot').hidden = !!this.ui.panel; $('futas').hidden = !!this.ui.panel || !!drv; }      // a botkormány ne takarja a megnyitott ablakot
    this.near = drv ? this.life.folk.driving() : this.life.nearby(); { const id = !drv && this.utca?.itt(f.x, f.z, 0.8); if (id && this.near.length < 3) this.near.push({ kind: 'porta', id }); } if (this.visit) this.near = this.near.filter(n => n.kind === 'pet' || n.kind === 'otthon'); const U = L.ui, box = $('muveletek'), h = this.ui.panel || this.tool?.kind === 'mutat' ? '' : this.near.map((n, i) => `<button data-n="${i}" ${i ? '' : 'id="muvelet"'}>${this.actionName(n, U)}${touch ? '' : `<kbd>${'FGR'[i]}</kbd>`}</button>`).join(''); box.hidden = !h; if (h !== this.nearH) box.innerHTML = this.nearH = h;
  }

  // --- képkockák ----------------------------------------------------------
  resize(top) { const c = $('c'), w = this.vw = c.clientWidth || innerWidth, h = this.vh = c.clientHeight || innerHeight; this.sized = false; const pr = Math.min(top || devicePixelRatio || 1, this.q.pr, Math.sqrt(this.q.mp * 1e6 / (w * h))); this.r.setPixelRatio(pr); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.post.size(w, h, pr); }
  // 60 kép/mp a felső határ; ha máshol gépelsz vagy szünetel a játék, sokkal ritkábban rajzol
  loop(t) {
    requestAnimationFrame(q => this.loop(q)); if (document.hidden) { this.raf = 0; return; }
    this.adapt(t);
    const seen = document.hasFocus() || t - (this.seen || 0) < 2500 || t < 12000, cap = !seen ? 8 : !this.playing || (!this.speed && this.rig.idle > 3) ? 30 : this.q.cap;
    if (this.last && t - this.last < 1000 / cap - 3) return; this.frame(t);
  }
  frame(t) {
    const dt = Math.min(0.15, this.last ? (t - this.last) / 1000 : 0.016); this.last = t; if (this.net) { this.net.advance(dt); if (this.playing) this.seat(); } const s = this.sim, run = this.net ? (this.net.live && !s.over ? this.speed : 0) : this.playing && !$('ablak').open && !document.hidden ? this.speed : this.playing ? 0 : 0.6;
    let left = this.net ? 0 : dt * run; while (left > 1e-5) { const d = Math.min(0.05, left); if (this.playing && !this.visit) s.tick(this.rig.mode === 'seta' ? d * WALK_TIME : d); if (!this.visit) this.fleet.update(d); left -= d; }
    if (!this.net && this.playing && !this.visit && run) s.raceTick(dt);
    if (this.playing && !this.visit && (this.gt = (this.gt || 0) - dt) < 0) { this.gt = 0.5; if (!this.net) { s.checkGoal(); const d = Math.round(Date.parse(today()) / 864e5); if (s.team.nap !== d && !s.daily) { command(s, 'ujnap', [d], true, 0); } } this.post_(); this.news_(); this.together.bar(); }
    if (this.home.on) { if (this.sized) this.resize(); this.life.inside = true; this.home.render(dt); this.guide.tick(dt); this.ui.tick(dt); this.together.update(dt, false); this.sound.update({ wind: 0, rain: this.world.rainAmt * 0.3, engine: 0, thresh: 0, water: 0, night: this.world.night, season: s.season, herd: [], close: 0 }); return; }
    if (this.rig.mode === 'seta') this.walkInput(); else this.near = null;
    if (this.rig.mode === 'gep' && !s.machines.includes(this.target)) this.target = s.machines[0];
    this.life.night = this.world.night; this.life.update(dt, dt * run, this.cam); if (this.life.step) { this.life.step = false; const f = this.life.f; this.sound.step(U3.uSnow.value > 0.5 ? 'ho' : bridgeHeight(f.x, f.z) !== null ? 'fa' : inStreet(f.x, f.z) ? (this.utca.ut(f.x, f.z) > 0.5 ? 'ut' : 'fu') : s.grid[idx(clamp(toTile(f.x), BI, BE - 1), clamp(toTile(f.z), BJ, ROWS - 1))] === 'ut' ? 'ut' : 'fu'); } if (this.life.flew) { this.life.flew = false; this.sound.play('szarnyak', 0.7); } this.rig.update(dt, { machine: this.target, farmer: { x: this.life.f.x, y: this.life.f.y, z: this.life.f.z } }); this.cam.updateMatrixWorld();
    if (this.playing && this.opt.vagas && this.rig.mode === 'szabad' && this.rig.idle > 75 && !this.ui.panel && !this.tool && this.speed) { this.rig.setMode('film'); }
    if (this.utca) { this.utca.update(dt); this.portam.update(); } this.world.aim = this.rig.cur; this.world.update(dt, dt * run, this.cam, this.fx); this.fx.light.value = 1.05 - this.world.night * 0.72 - this.world.dark * 0.25; this.fx.update(dt); if (this.hoverDirty && !this.tool && !this.sel && this.mouse && this.rig.mode === 'szabad') { this.hoverDirty = false; const pup = this.pickFolk(...this.mouse) || this.pickAnimal(...this.mouse), p = !pup && this.ground(...this.mouse), o = p && (s.fieldAt(toTile(p.x), toTile(p.z)) || s.buildingAt(toTile(p.x), toTile(p.z)) || wingAt(p.x, p.z)); this.outline(o || null); $('c').style.cursor = pup || o || (p && this.utca?.itt(p.x, p.z)) ? 'pointer' : ''; } else if (this.rig.mode !== 'szabad' && !this.sel) this.frameBox.visible = false;
    if (s.weather === 'jeg' && run && Math.random() < dt * 9) this.sound.play('jeg');
    if (s.weather === 'vihar' && run && Math.random() < dt * 0.22) { this.world.flash = 1; this.rig.shake = 0.6; this.sound.play('thunder'); }
    const u = this.post.u, m = this.rig.mode; u.uFocus.value = this.rig.focus; u.uAper.value += ((this.photo.on ? this.photo.aper : { szabad: 1.55, gep: 1.1, seta: 0.75, film: 1.5 }[m]) - u.uAper.value) * Math.min(1, dt * 3); u.uNight.value = this.world.night; u.uDusk.value = this.world.dusk || 0; u.uBars.value += ((m === 'film' || this.rig.event ? 1 : 0) - u.uBars.value) * Math.min(1, dt * 4); u.uFade.value = this.rig.fade || 0;
    if (this.sized) this.resize();
    { const b = $('kutyus'), on = this.playing && this.rig.mode === 'seta' && !this.photo?.on && !(touch && this.ui.panel) && this.byDog(); b.hidden = !on; if (on && b.dataset.c !== `${this.life.come}`) { b.dataset.c = this.life.come; b.innerHTML = (this.life.come ? L.ui.dogStay : L.ui.dogCome) + (touch ? '' : '<kbd>C</kbd>'); } }
    document.body.classList.toggle('tel', U3.uSnow.value > 0.5); if (document.body.dataset.ev !== `${this.sim.season}`) document.body.dataset.ev = this.sim.season;
    this.fno = (this.fno || 0) + 1; if (this.fno % this.q.sh === 0 || this.fno < 4) this.r.shadowMap.needsUpdate = true;
    this.post.render(this.scene, this.cam);
    this.guide.tick(dt); this.ui.tick(dt); this.ui.marks((x, y, z) => this.project(x, y, z), dt); this.pins(); { const show = this.rig.mode !== 'film' && !this.photo.on; this.peers?.update(dt, (x, y, z) => this.project(x, y, z), show); this.together.update(dt, show); } const near = s.machines.reduce((a, q) => q.state === 'all' ? a : Math.max(a, 1 / (1 + (Math.hypot(q.x - this.cam.position.x, q.z - this.cam.position.z, this.cam.position.y) / 6) ** 2)), 0); this.sound.update({ wind: this.world.cloudy, rain: this.world.rainAmt, engine: run ? near : 0, thresh: run && s.machines.some(q => q.type === 'kombajn' && q.work) ? near : 0, water: this.brook(dt), night: this.world.night, season: s.season, herd: s.buildings, close: clamp(1.3 - this.rig.goal.dist / 34, 0, 1) });
  }
  // a patak csobogása attól függ, milyen közel járunk a vízhez
  brook(dt) { if ((this.bt = (this.bt || 0) - dt) < 0) { this.bt = 0.4; const g = this.rig.goal, w = (shown(g.x, g.z) ? waterField(g.x, g.z) : waterField(clamp(g.x, -HALF, HALF), clamp(g.z, -HALF, SOUTH))).w; this.bw = clamp(1 - w / 6, 0, 1) * clamp(1.2 - g.dist / 26, 0, 1) * (1 - U3.uSnow.value); } return this.bw; }
  project(x, y, z) { const v = (this.pv ||= new THREE.Vector3()).set(x, y, z).project(this.cam); return v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1 ? null : [(v.x + 1) / 2 * this.vw, (1 - v.y) / 2 * this.vh]; }
  adapt(t) {                               // a képernyőfrissítések valódi távolságát figyeli, így mások terhelését is érzi
    const d = this.raf ? t - this.raf : 0; this.raf = t; if (!this.auto || !this.playing || d <= 0 || d > 2000) return;
    // az utolsó másodperc középértéke számít: egy-egy megakadás nem rontja le a képet, a tartós lassúság viszont 1 mp alatt kiderül
    const L = this.rafs ||= []; L.push(d); let sum = 0; for (const x of L) sum += x; while (L.length > 5 && sum - L[0] > 1000) sum -= L.shift();
    if (sum < 900 || L.length < 5 || t < (this.calm || (this.calm = t + 1500))) return;
    const S = [...L].sort((x, y) => x - y), n = S.length, med = S[n >> 1], saver = med > 31 && med < 36 && S[Math.floor(n * 0.85)] - S[Math.floor(n * 0.15)] < 5;   // egyenletes 30 kép/mp: energiatakarékos mód, nem lassulás
    if (med > 22 && !saver && this.step < STEPS.length - 1) { this.step = Math.min(STEPS.length - 1, this.step + (med > 90 ? 3 : med > 45 ? 2 : 1)); this.opt.lepcso = this.step; store.set(OPT, this.opt); this.applyStep(); this.calm = t + 1000; L.length = 0; }
    else if (med < 18.5 && this.opt.lepcso !== this.step && t > this.calm + 20000) { this.opt.lepcso = this.step; store.set(OPT, this.opt); }
  }
}

const game = window.tanya = new Game(), boot = hot => game.init(hot && hot.sim ? hot : null).catch(e => { console.error(e); say($('ujjatek'), 'failed'); say(document.querySelector('#cimlap p'), 'needGl'); });
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data);
