// Egy közös farm saját szálon: a térkép modulszintű állapot, ezért egy szálon csak egy tanya futhat.
import { parentPort as port, workerData as W } from 'node:worker_threads';
const [{ Sim }, { Fleet }, { run, note }, { dump, revive, step, digest, RATE }] = await Promise.all(['sim', 'fleet', 'commands', 'sync'].map(f => import(new URL(`${f}.js`, W.js))));

let sim, fleet, n = W.n || 0, speed = W.speed ?? 1, queue = [], active = false, next = 0;
if (W.dump) ({ sim, fleet } = revive(W.dump)); else { sim = new Sim(null, W.opt); fleet = new Fleet(sim); }
for (const m of sim.machines) if (m.by) fleet.leave(m.by);      // betöltéskor még senki sem ül gépen
const state = () => ({ n, speed, dump: dump(sim) });

port.on('message', m => {
  if (m.t === 'cmd') { if (queue.length < 400) queue.push(m.c); }
  else if (m.t === 'active') { if (m.on && !active) next = performance.now(); active = m.on; }
  else if (m.t === 'snap') port.postMessage({ t: 'snap', to: m.to, ...state() });
  else if (m.t === 'dump') port.postMessage({ t: 'dump', name: sim.name, day: sim.day, ...state() });
});

// c: [játékos, sorszám, parancs, paraméterek, gazda-e]
function frame() {
  n++; const cmds = queue.splice(0, 30), log = [];
  for (const [who, , name, a, host] of cmds) {
    if (name === 'seb') { if ([0, 1, 2, 4].includes(a[0])) speed = a[0]; continue; }
    let r = null; try { r = run(sim, name, a, !!host, who); } catch (e) { console.error('parancs', name, e); }
    const q = note(sim, name, a, r); if (q) log.push([who, sim.day, ...q]);
  }
  step(sim, fleet, speed, n);
  const out = [n]; if (cmds.length || n % 40 === 0) out.push(cmds); if (n % 40 === 0) out.push(digest(sim));
  port.postMessage({ t: 'frame', s: JSON.stringify(out), log });
}
setInterval(() => { if (!active) return; const now = performance.now(); if (now - next > 2000) next = now; while (next <= now) { next += 1000 / RATE; frame(); } }, 1000 / RATE / 2);
port.postMessage({ t: 'ready' });
