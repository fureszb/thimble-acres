// Építőkészlet: apró alakzatokból összeolvasztott, csúcsonként színezett modellek és a közös anyagok.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const U = {                        // minden árnyaló által közösen használt értékek
  uTime: { value: 0 }, uWind: { value: 0.5 }, uSnow: { value: 0 }, uWet: { value: 0 }, uSky: { value: new THREE.Color('#dfeaff') }, uSun: { value: new THREE.Color('#ffffff') },
  uLeafA: { value: new THREE.Color('#6fae3c') }, uLeafB: { value: new THREE.Color('#3f7f35') }, uLeafSize: { value: 1 }, uBloom: { value: 0 },
  uGrassA: { value: new THREE.Color('#8cc04a') }, uGrassB: { value: new THREE.Color('#5f9a3a') },
};

const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
let seed = 1;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export const reseed = s => { seed = s; };

export class Kit {
  constructor() { this.parts = []; this.glows = []; }
  // o: p hely, r forgatás, s méret, glow világít, vary színszórás, plusz tetszőleges saját attribútum (x)
  add(geo, color, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
    const p = o.p || [0, 0, 0], r = o.r || [0, 0, 0], s = o.s ?? 1;
    _m.compose(new THREE.Vector3(...p), _q.setFromEuler(_e.set(...r)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
    g.applyMatrix4(_m);
    if (o.flat) g.computeVertexNormals();
    const n = g.attributes.position.count, col = new Float32Array(n * 3), v = o.vary ?? 0.04;
    _c.set(color);
    const j = 1 + (rnd() - 0.5) * 2 * v;
    for (let i = 0; i < n; i++) {
      let k = j;
      if (o.grad) { const y = g.attributes.position.getY(i); k *= o.grad[2] + (o.grad[3] - o.grad[2]) * Math.min(1, Math.max(0, (y - o.grad[0]) / (o.grad[1] - o.grad[0]))); }
      col[i * 3] = _c.r * k; col[i * 3 + 1] = _c.g * k; col[i * 3 + 2] = _c.b * k;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    for (const a in o.x || {}) {
      const val = o.x[a], w = val.length || 1, arr = new Float32Array(n * w);
      for (let i = 0; i < n; i++) for (let q = 0; q < w; q++) arr[i * w + q] = w === 1 ? +val : val[q];
      g.setAttribute(a, new THREE.BufferAttribute(arr, w));
    }
    (o.glow ? this.glows : this.parts).push(g);
    return this;
  }
  // y mindig az alja
  box(w, h, d, c, x = 0, y = 0, z = 0, o = {}) {
    const m = Math.min(w, h, d), g = m > 0.05 ? new RoundedBoxGeometry(w, h, d, 1, Math.min(o.bev ?? 0.025, m * 0.3)) : new THREE.BoxGeometry(w, h, d);
    return this.add(g, c, { ...o, p: [x, y + h / 2, z] });
  }
  cyl(r1, r2, h, c, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.CylinderGeometry(r1, r2, h, o.seg || 12), c, { ...o, p: [x, y + h / 2, z] }); }
  rod(a, b, r, c, o = {}) {               // rúd két pont között
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
    const g = new THREE.CylinderGeometry(o.r2 ?? r, r, L, o.seg || 6);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    return this.add(g, c, { ...o, p: A.add(B).multiplyScalar(0.5).toArray() });
  }
  ball(r, c, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.SphereGeometry(r, o.seg || 12, o.seg2 || 8), c, { ...o, p: [x, y, z] }); }
  blob(r, c, x = 0, y = 0, z = 0, o = {}) {   // csomós gömb: lomb, felhő, szőr
    const g = new THREE.IcosahedronGeometry(r, o.det ?? 2), p = g.attributes.position, k = rnd() * 50, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const u = v.clone().multiplyScalar(3.1 / r);
      const n = Math.sin(u.x + k) * Math.sin(u.y * 1.2 + k * 2) * Math.sin(u.z * 1.1 + k * 3);
      v.multiplyScalar(1 + n * (o.rough ?? 0.22)); p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    // sima normálisok gömbszerűen, kis facettával
    const nn = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); nn.setXYZ(i, nn.getX(i) * 0.35 + v.x * 0.65, nn.getY(i) * 0.35 + v.y * 0.65, nn.getZ(i) * 0.35 + v.z * 0.65); }
    return this.add(g, c, { ...o, p: [x, y, z] });
  }
  // nyeregtető sorokban egymásra csúszó cserepekkel; a gerinc x irányú
  roof(w, d, h, c, x, y, z, o = {}) {
    const rows = o.rows || 5, over = o.over ?? 0.12, half = d / 2 + over, sl = Math.hypot(half, h), a = Math.atan2(h, half);
    for (const side of [1, -1]) for (let k = 0; k < rows; k++) {
      const t = (k + 0.5) / rows;
      this.box(w + over * 2 - 0.004 * k, 0.035, sl / rows * 1.28, c, 0, 0, 0, { vary: 0.09, bev: 0.008 });
      const g = this.parts.pop();
      g.translate(0, -0.0175, 0); g.rotateX(side * (a + 0.07)); g.translate(x, y + h * (1 - t) + 0.02, z + side * half * t);
      this.parts.push(g);
    }
    this.cyl(0.035, 0.035, w + over * 2, c, 0, 0, 0, { seg: 8 });
    const r = this.parts.pop(); r.translate(0, -(w + over * 2) / 2, 0); r.rotateZ(Math.PI / 2); r.translate(x, y + h + 0.035, z); this.parts.push(r);
    return this;
  }
  gable(w, d, h, c, x, y, z, o) {         // oromfal a tető alá
    const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, h); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(-w / 2, 0, 0);
    return this.add(g, c, { ...o, p: [x, y, z] });
  }
  window(w, h, x, y, z, ry = 0, frame = '#3f6fa8') {
    const c = Math.cos(ry), s = Math.sin(ry), at = (u, v) => [x + u * c + v * s, z - u * s + v * c];
    const put = (bw, bh, bd, col, u, yy, v, o = {}) => { const [px, pz] = at(u, v); this.box(bw, bh, bd, col, px, y + yy, pz, { r: [0, ry, 0], ...o }); };
    put(w + 0.06, h + 0.06, 0.03, frame, 0, -0.03, 0);
    put(w, h, 0.03, '#2c3f55', 0, 0, 0.008, { glow: true, vary: 0 });
    put(0.018, h, 0.03, frame, 0, 0, 0.014); put(w, 0.018, 0.03, frame, 0, h / 2, 0.014);
    put(w + 0.1, 0.03, 0.07, '#efe6d6', 0, -0.06, 0.02);
    return this;
  }
  fence(x0, z0, x1, z1, c = '#a9835a', gate) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 0.5)), a = -Math.atan2(z1 - z0, x1 - x0);
    for (let k = 0; k <= n; k++) this.box(0.055, 0.34, 0.055, c, x0 + (x1 - x0) * k / n, 0, z0 + (z1 - z0) * k / n, { vary: 0.15, r: [0, a, (rnd() - 0.5) * 0.06] });
    for (const y of [0.12, 0.24]) this.box(L, 0.035, 0.025, c, (x0 + x1) / 2, y, (z0 + z1) / 2, { r: [0, a, 0], vary: 0.12 });
    return this;
  }
  build() {
    const main = this.parts.length ? mergeGeometries(this.parts) : null, glow = this.glows.length ? mergeGeometries(this.glows) : null;
    return { main, glow };
  }
  geo() { return mergeGeometries(this.parts); }
}

// --- közös anyagok --------------------------------------------------------
const SNOW = `#include <normal_fragment_maps>
  { float sn = smoothstep(0.35, 0.8, inverseTransformDirection(normal, viewMatrix).y) * uSnow * snCover; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.71,0.76,0.86) * snTone, sn); }`;
function patch(mat, { vpars = '', vert = '', frag = '', fpars = '', snow = true, up = false, key }) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, mat.userData.uniforms || {});
    const un = 'uniform float uTime,uWind,uSnow,uWet,uLeafSize,uBloom; uniform vec3 uLeafA,uLeafB,uGrassA,uGrassB;\n';
    sh.vertexShader = un + vpars + '\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vert);
    if (sh.fragmentShader.includes('<normal_fragment_maps>')) {
      sh.fragmentShader = un + fpars + '\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float snCover = 1.0; vec3 snTone = vec3(1.0);\n' + frag);
      if (up) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); vec3 nonPerturbedNormal = normal;');      // a fűszálak a talajjal együtt kapják a fényt
      if (snow) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', SNOW);
    }
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}
const std = o => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0, ...o });

export const matProp = patch(std(), { key: 'prop' });
export const matMetal = patch(std({ roughness: 0.42, metalness: 0.15 }), { key: 'metal' });
export const matGlow = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, emissive: '#ffb45e', emissiveIntensity: 0 });
export const matGhostOk = new THREE.MeshStandardMaterial({ color: '#bfe8ff', transparent: true, opacity: 0.62, roughness: 0.6, emissive: '#2f6fd0', emissiveIntensity: 0.25 });
export const matGhostBad = new THREE.MeshStandardMaterial({ color: '#ff8a7a', transparent: true, opacity: 0.6, roughness: 0.6, emissive: '#d0281e', emissiveIntensity: 0.35 });

// lomb: aLeaf 0 törzs, 1 levél, 2 virág/gyümölcs; aPiv a levélcsomó közepe
const TREE_V = `
  float lf = step(0.5, aLeaf);
  float grow = aLeaf > 1.5 ? uBloom : uLeafSize;
  transformed = mix(transformed, aPiv + (transformed - aPiv) * grow, lf);
  #ifdef USE_INSTANCING
    float ph = instanceMatrix[3].x * 1.3 + instanceMatrix[3].z * 0.9;
  #else
    float ph = 0.0;
  #endif
  float sw = max(0.0, transformed.y - 0.25);
  transformed.x += sin(uTime * 1.7 + ph) * sw * sw * 0.035 * uWind + sin(uTime * 4.3 + ph + transformed.z * 6.0) * lf * 0.012 * uWind;
  transformed.z += cos(uTime * 1.3 + ph) * sw * sw * 0.025 * uWind;`;
const TREE_P = 'attribute float aLeaf; attribute vec3 aPiv; varying float vLeaf; varying float vRnd;';
export const matTree = patch(std({ roughness: 0.9 }), {
  key: 'tree', vpars: TREE_P,
  vert: TREE_V + ' vLeaf = aLeaf; vRnd = fract(sin(ph * 12.9 + aPiv.x * 7.0 + aPiv.y * 13.0) * 43758.5);',
  fpars: 'varying float vLeaf; varying float vRnd;',
  frag: 'if (vLeaf > 0.5 && vLeaf < 1.5) diffuseColor.rgb = vColor.rgb * mix(uLeafA, uLeafB, vRnd);',
});
// állat: aLeg = (fázis, forgáspont y, mennyi), aHead = (y, z, mennyi); példányonként aAct = (fázis, lépés, fejhajtás)
const ANIMAL_V = `
  if (aLeg.z > 0.0) { float s = sin(aAct.x + aLeg.x) * aAct.y; transformed.z += s * (aLeg.y - transformed.y) * 0.9; }
  if (aHead.z > 0.0) { float a = aAct.z * aHead.z, c = cos(a), n = sin(a); vec2 q = transformed.yz - aHead.xy; transformed.yz = aHead.xy + vec2(q.x * c - q.y * n, q.x * n + q.y * c); }`;
const ANIMAL_P = 'attribute vec3 aLeg; attribute vec3 aHead; attribute vec3 aAct;';
export const matAnimal = patch(std({ roughness: 0.88 }), { key: 'animal', vpars: ANIMAL_P, vert: ANIMAL_V, snow: false });

// növény: aYoung fiatal szín, aFruit termés mértéke, aPiv termés tövé; példányonként aState = (méret, érettség, egészség)
const CROP_V = `
  vec3 st = aState;
  float fr = smoothstep(0.35, 0.95, st.y);
  transformed = mix(transformed, aPiv + (transformed - aPiv) * fr, step(0.5, aFruit));
  transformed *= vec3(mix(0.55, 1.0, st.x), st.x, mix(0.55, 1.0, st.x)) * step(0.001, st.x);
  float cph = instanceMatrix[3].x * 0.9 + instanceMatrix[3].z * 0.6;
  float bend = transformed.y * transformed.y;
  transformed.x += (sin(uTime * 2.1 + cph) + 0.5 * sin(uTime * 3.7 + cph * 2.3)) * bend * 0.42 * uWind + (1.0 - st.z) * bend * 0.5;
  transformed.z += cos(uTime * 1.6 + cph * 1.4) * bend * 0.22 * uWind;
  float gust = smoothstep(0.35, 1.0, sin(dot(instanceMatrix[3].xz, vec2(0.75, 0.45)) - uTime * 1.5 + sin(instanceMatrix[3].z * 0.6 + uTime * 0.2) * 1.4)) * min(1.0, uWind);
  transformed.x += gust * bend * 0.55; transformed.y -= gust * bend * 0.12;`;
const CROP_P = 'attribute vec3 aYoung; attribute float aFruit; attribute vec3 aPiv; attribute vec3 aState; varying vec3 vCrop;';
export const matCrop = patch(std({ roughness: 0.85, side: THREE.DoubleSide }), {
  key: 'crop', vpars: CROP_P,
  vert: CROP_V + ` vCrop = mix(aYoung, color, aFruit > 0.5 ? 1.0 : smoothstep(0.55, 1.0, st.y));
    float tone = (1.0 + gust * 0.3 * transformed.y) * 0.86 + 0.28 * fract(sin(dot(instanceMatrix[3].xz, vec2(12.98, 78.2))) * 43758.5);
    vCrop = mix(vec3(0.33, 0.24, 0.13), vCrop * tone, 0.35 + 0.65 * st.z);`,
  fpars: 'varying vec3 vCrop;', frag: 'diffuseColor.rgb = vCrop;',
});
const GRASS_V = `
  float gph = instanceMatrix[3].x * 0.8 + instanceMatrix[3].z * 0.7;
  float gb = transformed.y * transformed.y * 9.0;
  transformed.x += sin(uTime * 1.9 + gph) * gb * 0.05 * uWind; transformed.y *= 1.0 - uSnow * 0.45;`;
export const matGrass = patch(std({ roughness: 0.95, side: THREE.DoubleSide }), {
  key: 'grass', snow: false, up: true, vpars: 'varying float vG; varying float vGy;', vert: GRASS_V + ' vGy = position.y; vG = fract(sin(dot(instanceMatrix[3].xz, vec2(5.98, 41.2))) * 43758.5);',
  fpars: 'varying float vG; varying float vGy;', frag: 'diffuseColor.rgb = mix(uGrassB * 0.8, mix(uGrassA, uGrassB, vG * 0.8) * 1.35, smoothstep(0.0, 0.16, vGy)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.62, 0.56), uSnow * 0.55);',
});

const depth = (pars, vert, key) => patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), { vpars: pars, vert, key: 'd' + key });
export const depthTree = depth('attribute float aLeaf; attribute vec3 aPiv;', TREE_V, 'tree');
export const depthAnimal = depth(ANIMAL_P, ANIMAL_V, 'animal');
export const depthCrop = depth('attribute float aFruit; attribute vec3 aPiv; attribute vec3 aState;', CROP_V, 'crop');

export function mesh(built, mat = matProp) {
  const g = new THREE.Group();
  if (built.main) { const m = new THREE.Mesh(built.main, mat); m.castShadow = m.receiveShadow = true; g.add(m); }
  if (built.glow) { const m = new THREE.Mesh(built.glow, matGlow); g.add(m); }
  return g;
}
export { patch, std };
