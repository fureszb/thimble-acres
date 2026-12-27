// Egy közös farm saját szálon: a térkép modulszintű állapot, ezért egy szálon csak egy tanya futhat.
import { parentPort as port, workerData as W } from 'node:worker_threads';
const [{ Sim }, { Fleet }, { run, note }, { dump, revive, step, digest, RATE }, { wearable }] = await Promise.all(['sim', 'fleet', 'commands', 'sync', 'looks'].map(f => import(new URL(`${f}.js`, W.js))));

let sim, fleet, n = W.n || 0, speed = W.speed ?? 1, queue = [], active = false, next = 0;
if (W.dump) ({ sim, fleet } = revive(W.dump)); else { sim = new Sim(null, W.opt); fleet = new Fleet(sim); }
for (const m of sim.machines) if (m.by) fleet.leave(m.by);      // betöltéskor még senki sem ül gépen
// amiről érdemes hírt adni annak, aki nincs itt
let ev = []; const told = (...e) => { if (ev.length < 12) ev.push(e); };
const hook = () => sim.on('ripe', f => told('erett', f.crop)).on('buildingDone', b => { if (b.type !== 'fa') told('kesz', b.type); }).on('buildingUp', b => told('szint', b.type, b.lvl)).on('broken', m => told('rossz', m.type)); hook();
const state = () => ({ n, speed, dump: dump(sim) });
// kinek van portája: őket a szerver sosem törli a tagok közül
let lakok = ''; const portak = () => { const l = Object.entries(sim.team.utca).map(([id, p]) => [+id, p.h]), s = l.join(); if (s !== lakok) { lakok = s; port.postMessage({ t: 'portak', l }); } };

port.on('message', m => {
  if (m.t === 'cmd') { if (queue.length < 400) queue.push(m.c); }
  else if (m.t === 'ruha') port.postMessage({ t: 'ruha', id: m.id, v: wearable(m.v, sim.team.p[m.who]) });
  else if (m.t === 'active') { if (m.on && !active) next = performance.now(); active = m.on; }
  else if (m.t === 'snap') port.postMessage({ t: 'snap', to: m.to, ...state() });
  else if (m.t === 'dump') port.postMessage({ t: 'dump', name: sim.name, day: sim.day, sales: sim.stats.sales, ...state() });
  else if (m.t === 'vissza') {              // korábbi mentés: a képkockák számozása folytatódik; a porták maradnak, ahogy most vannak
    let ok = true; try { const q = revive(m.dump); q.sim.team.utca = sim.team.utca; ({ sim, fleet } = q); for (const g of sim.machines) if (g.by) fleet.leave(g.by); hook(); } catch (e) { ok = false; console.error('visszaállítás', e); }
    if (ok) queue = queue.filter(c => c[0] === 0); port.postMessage({ t: 'vissza', ok });
  }
});

// c: [játékos, sorszám, parancs, paraméterek, gazda-e]
function frame() {
  n++; const cmds = queue.splice(0, 30), log = [];
  for (const [who, id, name, a, host] of cmds) {
    if (name === 'seb') { if ([0, 1, 2, 4].includes(a[0])) speed = a[0]; continue; }
    let r = null; try { r = run(sim, name, a, !!host, who); } catch (e) { console.error('parancs', name, e); }
    if (who === 0) port.postMessage({ t: 'valasz', id, r: !!r }); const q = note(sim, name, a, r); if (q) log.push([who, sim.day, ...q]);
  }
  step(sim, fleet, speed, n);
  const out = [n]; if (cmds.length || n % 40 === 0) out.push(cmds); if (n % 40 === 0) out.push(digest(sim));
  if (cmds.length) portak(); port.postMessage({ t: 'frame', s: JSON.stringify(out), log, ev }); ev = [];
}
setInterval(() => { if (!active) return; const now = performance.now(); if (now - next > 2000) next = now; while (next <= now) { next += 1000 / RATE; frame(); } }, 1000 / RATE / 2);
portak(); port.postMessage({ t: 'ready' });
