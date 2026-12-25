// A társak figurái a közös farmon: merre járnak, mit vezetnek, és kik ők. Csak látvány, a gazdálkodásra nincs hatása.
import { farmer } from './models.js';
import { footing } from './map.js';

const COLORS = ['#2b4a9b', '#3f8f4f', '#b5482f', '#7a4a9c', '#c78a1e', '#2f8a94', '#a33d6d', '#5a5f6b'], wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// mindenkinek saját ruhaszín és saját álldogáló hely jut
export const look = id => ({ color: COLORS[(id - 1) % 8], home: [-1.7 + ((id - 1) % 4) * 0.55, 0.3 + Math.floor(((id - 1) % 8) / 4) * 0.7] });

export class Peers {
  constructor(scene, net, sim) { Object.assign(this, { scene, net, sim, all: new Map() }); document.getElementById('nevek').innerHTML = ''; }
  update(dt, proj, show) {
    const { net, sim, all } = this, on = new Map(net.live ? net.people.filter(p => p.on && p.id !== net.me).map(p => [p.id, p]) : []);
    for (const [id, q] of all) if (!on.has(id)) { this.scene.remove(q.mesh); q.tag.remove(); all.delete(id); }
    for (const [id, p] of on) {
      const at = net.spots.get(id), m = sim.machines.find(m => m.by === id); if (!at && !m) continue; let q = all.get(id);
      if (!q) { const mesh = farmer(look(id).color), tag = document.createElement('span'); this.scene.add(mesh); document.getElementById('nevek').append(tag); all.set(id, q = { mesh, tag, x: at?.[0] ?? m.x, z: at?.[1] ?? m.z, h: 0, v: 0, phase: 0 }); }
      if (q.tag.textContent !== p.name) q.tag.textContent = p.name;
      if (m) Object.assign(q, { x: m.x, z: m.z, h: m.h, v: 0 });
      else {
        const dx = at[0] - q.x, dz = at[1] - q.z, d = Math.hypot(dx, dz), k = d > 4 ? 1 : Math.min(1, dt * 7); q.x += dx * k; q.z += dz * k; q.h += wrap(at[2] - q.h) * Math.min(1, dt * 9);
        q.v += ((d > 0.02 && d <= 4 ? Math.min(3, d * k / Math.max(dt, 1e-3)) : 0) - q.v) * Math.min(1, dt * 8); q.phase += q.v * dt * 9.5;
      }
      const y = footing(q.x, q.z), u = q.mesh.userData, sw = Math.sin(q.phase) * Math.min(0.75, q.v * 0.55); q.mesh.visible = !m;
      q.mesh.position.set(q.x, y + Math.abs(Math.sin(q.phase)) * Math.min(1, q.v) * 0.018, q.z); q.mesh.rotation.y = q.h; u.ll.rotation.x = sw; u.rl.rotation.x = -sw; u.la.rotation.x = -sw * 0.9; u.ra.rotation.x = sw * 0.9; u.la.rotation.z = -0.1; u.ra.rotation.z = 0.1;
      const s = show && proj(q.x, y + (m ? 1.15 : 0.85), q.z); q.tag.style.display = s ? '' : 'none'; if (s) q.tag.style.transform = `translate(calc(${s[0].toFixed(1)}px - 50%),${s[1].toFixed(1)}px)`;
    }
  }
}
