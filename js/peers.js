// A társak figurái a közös farmon: merre járnak, mit vezetnek, és kik ők. Csak látvány, a gazdálkodásra nincs hatása.
import { figure, drop, gesture, seat } from './figure.js';
import { SADDLE } from './life.js';
import { basic, cleanLook } from './looks.js';
import { footing } from './map.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// mindenkinek saját figura és saját álldogáló hely jut
export const look = (id, fig) => ({ fig: cleanLook(fig) || basic(id), home: [-1.7 + ((id - 1) % 4) * 0.55, 0.3 + Math.floor(((id - 1) % 8) / 4) * 0.7] });

export class Peers {
  constructor(scene, net, sim, life) { Object.assign(this, { scene, net, sim, life, all: new Map() }); document.getElementById('nevek').innerHTML = ''; }
  update(dt, proj, show) {
    const { net, sim, all } = this, on = new Map(net.live ? net.people.filter(p => p.on && p.id !== net.me).map(p => [p.id, p]) : []);
    for (const [id, q] of all) if (!on.has(id)) { this.life.giveBack(q.horse); this.life.dropPet(id); this.scene.remove(q.mesh); drop(q.mesh); q.tag.remove(); all.delete(id); }
    for (const [id, p] of on) {
      const at = net.spots.get(id), m = sim.machines.find(m => m.by === id); if (!at && !m) continue; let q = all.get(id); const how = m ? 0 : at[3] || 0; const { fig } = look(id, p.fig), key = fig.join();
      if (!q) { const mesh = figure(fig), tag = document.createElement('span'); this.scene.add(mesh); document.getElementById('nevek').append(tag); all.set(id, q = { mesh, tag, key, x: at?.[0] ?? m.x, z: at?.[1] ?? m.z, h: 0, v: 0, phase: 0 }); }
      if (q.key !== key) { this.scene.remove(q.mesh); drop(q.mesh); q.mesh = figure(fig); q.key = key; this.scene.add(q.mesh); }      // átöltözött
      if (q.tag.textContent !== p.name) q.tag.textContent = p.name;
      if (m) Object.assign(q, { x: m.x, z: m.z, h: m.h, v: 0 });
      else {
        const dx = at[0] - q.x, dz = at[1] - q.z, d = Math.hypot(dx, dz), k = d > 4 ? 1 : Math.min(1, dt * 7); q.x += dx * k; q.z += dz * k; q.h += wrap(at[2] - q.h) * Math.min(1, dt * 9);
        q.v += ((d > 0.02 && d <= 4 ? Math.min(how === 1 ? 5.5 : 3, d * k / Math.max(dt, 1e-3)) : 0) - q.v) * Math.min(1, dt * 8); q.phase += q.v * dt * 9.5;
      }
      const y = footing(q.x, q.z), u = q.mesh.userData, sw = Math.sin(q.phase) * Math.min(0.75, q.v * 0.55); q.mesh.visible = !m && how !== 2;
      if (q.horse && (how !== 1 || !this.life.herd.lo.list.includes(q.horse))) { this.life.giveBack(q.horse); q.horse = null; } if (how === 1 && !q.horse) q.horse = this.life.lend(q.x, q.z); this.life.petOf(id, q, how === 2, dt);
      q.mesh.position.set(q.x, y + Math.abs(Math.sin(q.phase)) * Math.min(1, q.v) * 0.018, q.z); q.mesh.rotation.y = q.h; u.ll.rotation.x = sw; u.rl.rotation.x = -sw; u.la.rotation.x = -sw * 0.9; u.ra.rotation.x = sw * 0.9; u.la.rotation.z = -0.1; u.ra.rotation.z = 0.1; u.ll.rotation.z = u.rl.rotation.z = u.body.rotation.z = 0;
      if (q.horse) { const H = q.horse; Object.assign(H, { x: q.x, z: q.z, h: q.h, y }); H.phase += q.v * dt * 8.8; H.amp += (Math.min(1, q.v * 0.35) - H.amp) * Math.min(1, dt * 8); q.mesh.position.y = y + SADDLE; seat(q.mesh); }
      if (q.sign && ((q.sign.t += dt) > (q.sign.k === 'tanc' ? 4 : 2.4))) q.sign = null; if (q.sign && !(q.horse && q.sign.k === 'tanc')) gesture(q.mesh, q.sign.k, q.sign.t); q.how = how; q.y = y + (m ? 1.15 : q.horse ? 1.35 : 0.85);
      const s = show && how !== 2 && proj(q.x, q.y, q.z); q.tag.style.display = s ? '' : 'none'; if (s) q.tag.style.transform = `translate(calc(${s[0].toFixed(1)}px - 50%),${s[1].toFixed(1)}px)`;
    }
  }
}
