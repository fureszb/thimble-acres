// Apró részecskék egyetlen közös készletből: por, pelyva, füst, víz, szívecske, érme, méh.
import * as THREE from 'three';

const KIND = {                             // szín, méret, élettartam, gravitáció, növekedés, fékezés
  por:    ['#c2a27a', 0.07, 1.3, -0.12, 1.6, 1.6],
  pelyva: ['#ecca6a', 0.04, 1.2, 1.4, 0.2, 1.2],
  fust:   ['#d9d6d6', 0.07, 3.0, -0.28, 2.2, 0.8],
  korom:  ['#4b4a50', 0.08, 2.4, -0.3, 2.0, 0.9],
  viz:    ['#d8f1ff', 0.026, 0.85, 3.6, 0, 0.2],
  sziv:   ['#ff4d6a', 0.06, 1.5, -0.5, 0.3, 1.5],
  erme:   ['#ffcf3a', 0.055, 1.4, 1.8, 0, 0.6],
  toll:   ['#fffaf0', 0.035, 2.2, 0.9, 0.2, 1.6],
  jeg:    ['#f3fbff', 0.034, 0.9, 5, 0, 0.1],
  mag:    ['#ffd152', 0.026, 1.25, 4.2, 0, 0.35],
  szal:   ['#e6c56a', 0.03, 1.3, 2.4, 0, 1.4],
  fenypor: ['#f2d79a', 0.075, 2.2, -0.1, 2.4, 1.2],
  level:  ['#d9822b', 0.05, 4.2, 0.28, 0, 0.5],
  meh:    ['#f2b51d', 0.018, 2.6, 0, 0, 0],
};
const SOFT = new Set(['por', 'fust', 'korom', 'fenypor']);
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color();

export class Fx {
  constructor(scene, max = 900) {
    this.max = max; this.p = []; this.m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 0.9 }), max);
    this.m.frustumCulled = false; this.m.count = 0; this.m.setColorAt(0, C.set('#fff')); this.m.castShadow = false; scene.add(this.m);
    // por és füst: a kamera felé forduló, puha szélű pamacsok
    const g = new THREE.PlaneGeometry(2, 2); this.aA = new THREE.InstancedBufferAttribute(new Float32Array(max), 1); this.aP = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4); this.aC = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
    const ig = this.ig = new THREE.InstancedBufferGeometry(); ig.index = g.index; ig.attributes.position = g.attributes.position; ig.setAttribute('aA', this.aA); ig.setAttribute('aP', this.aP); ig.setAttribute('aC', this.aC); ig.instanceCount = 0;
    this.light = { value: 1 }; this.soft = new THREE.Mesh(ig, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uL: this.light },
      vertexShader: 'attribute float aA; attribute vec4 aP; attribute vec3 aC; varying vec2 vP; varying float vA; varying vec3 vC; void main(){ vP=position.xy; vA=aA; vC=aC; vec4 v=modelViewMatrix*vec4(aP.xyz,1.0); v.xy+=position.xy*aP.w; gl_Position=projectionMatrix*v; }',
      fragmentShader: 'varying vec2 vP; varying float vA; varying vec3 vC; uniform float uL; void main(){ float d=length(vP); float a=smoothstep(1.0,0.15,d)*vA; if(a<0.004) discard; gl_FragColor=vec4(vC*uL*(0.86+0.2*vP.y), a); }' }));
    this.soft.frustumCulled = false; this.soft.renderOrder = 4; scene.add(this.soft);
  }
  spawn(kind, x, y, z, vx = 0, vy = 0, vz = 0, k = 1) { if (this.p.length < this.max) this.p.push({ d: KIND[kind], kind, x, y, z, vx, vy, vz, t: 0, k: k * (0.75 + Math.random() * 0.5), r: Math.random() * 6 }); }
  burst(kind, x, y, z, n, v = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = Math.random() * v; this.spawn(kind, x, y, z, Math.cos(a) * r, 0.6 + Math.random() * v, Math.sin(a) * r); } }
  update(dt) {
    let n = 0;
    for (let i = this.p.length - 1; i >= 0; i--) {
      const p = this.p[i], [, size, life, grav, grow, drag] = p.d; p.t += dt; const t = p.t / life;
      if (t >= 1 || p.y < -0.25) { this.p[i] = this.p[this.p.length - 1]; this.p.pop(); continue; }
      const f = Math.exp(-drag * dt); p.vx *= f; p.vz *= f; p.vy = p.vy * f - grav * dt;
      if (p.kind === 'meh') { p.vx = Math.cos(p.t * 5 + p.r) * 0.6; p.vz = Math.sin(p.t * 4 + p.r) * 0.6; p.vy = Math.cos(p.t * 7 + p.r) * 0.25; }
      if (p.kind === 'level') { p.vx += Math.sin(p.t * 3 + p.r) * dt * 1.6; p.vz += Math.cos(p.t * 2.4 + p.r) * dt * 1.6; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    }
    let k = 0;
    for (const p of this.p) if (SOFT.has(p.kind)) {
      const t = p.t / p.d[2]; this.aP.setXYZW(k, p.x, p.y, p.z, p.d[1] * p.k * (1.5 + p.d[4] * t * 1.6)); this.aA.setX(k, 0.5 * Math.min(1, t * 6) * (1 - t) ** 1.4); C.set(p.d[0]); this.aC.setXYZ(k++, C.r, C.g, C.b);
    }
    this.ig.instanceCount = k; this.aP.needsUpdate = this.aA.needsUpdate = this.aC.needsUpdate = true;
    for (const p of this.p) {
      if (SOFT.has(p.kind)) continue;
      const t = p.t / p.d[2], s = p.d[1] * p.k * (1 + p.d[4] * t) * Math.min(1, t * 8) * (1 - t ** 3);
      const sq = p.kind === 'erme' ? 0.25 : p.kind === 'szal' ? 2.6 : p.kind === 'level' ? 0.14 : 1, sx = p.kind === 'szal' ? s * 0.35 : s;
      this.m.setMatrixAt(n, M.compose(P.set(p.x, p.y, p.z), Q.setFromEuler(E.set(p.r + p.t * 3, p.r, p.t * 2)), S.set(sx, s * sq, sx))); C.set(p.d[0]); if (p.kind === 'level') C.offsetHSL((p.r / 6 - 0.6) * 0.09, 0, (p.r / 6 - 0.5) * 0.12); this.m.setColorAt(n++, C);
    }
    this.m.count = n; this.m.instanceMatrix.needsUpdate = true; if (this.m.instanceColor) this.m.instanceColor.needsUpdate = true;
  }
}
