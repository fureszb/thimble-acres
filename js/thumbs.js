// Bolti képek: a valódi 3D modellekről készülnek induláskor, így az ikon mindig azt mutatja, amit a pályán látsz.
import * as THREE from 'three';
import { Kit, mesh, matCrop, matTree, matAnimal, reseed } from './kit.js';
import { building, vehicle, cropGeo, treeGeo, CROP_GRID } from './models.js';
import { CROPS, BUILDINGS, MACHINES } from './data.js';

const goods = {
  tojas: k => { for (const [x, z, c] of [[-0.12, 0, '#f6e4cc'], [0.12, 0.04, '#e9c9a2'], [0, 0.16, '#fbf4e8']]) k.ball(0.11, c, x, 0.13, z, { s: [0.85, 1.12, 0.85] }); k.cyl(0.32, 0.26, 0.09, '#a9835a', 0, 0, 0.05, { seg: 18 }); },
  tej: k => { k.cyl(0.17, 0.19, 0.36, '#d3d9dc', 0, 0, 0, { seg: 18 }); k.cyl(0.1, 0.17, 0.09, '#c5ccd0', 0, 0.36, 0, { seg: 18 }); k.cyl(0.12, 0.12, 0.07, '#2b4a9b', 0, 0.45, 0, { seg: 18 }); k.cyl(0.192, 0.192, 0.06, '#2b4a9b', 0, 0.12, 0, { seg: 18 }); k.cyl(0.09, 0.075, 0.17, '#ffffff', 0.27, 0, 0.12, { seg: 14 }); },
  gyapju: k => { k.blob(0.2, '#efe8d8', -0.08, 0.17, 0, { rough: 0.14 }); k.blob(0.16, '#e2d8c2', 0.18, 0.14, 0.08, { rough: 0.14 }); k.blob(0.13, '#8a7758', 0.04, 0.12, 0.22, { rough: 0.14 }); },
  mez: k => { k.cyl(0.17, 0.17, 0.27, '#f0a81c', 0, 0, 0, { seg: 18 }); k.cyl(0.178, 0.178, 0.07, '#d0331f', 0, 0.28, 0, { seg: 18 }); k.box(0.2, 0.12, 0.02, '#fff7e4', 0, 0.08, 0.165); k.rod([0.25, 0.02, 0.1], [0.36, 0.34, -0.02], 0.014, '#a9835a'); k.ball(0.05, '#c98d2c', 0.25, 0.05, 0.1); },
};

export async function makeThumbs(r, tick) {
  const S = 192, out = {}, T = THREE.HalfFloatType, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1.5, 0.1, 60);
  const sun = new THREE.DirectionalLight('#fff0da', 3); sun.position.set(3, 5, 4); sc.add(sun, new THREE.HemisphereLight('#eef4ff', '#c9ae8c', 1.7));
  const W = Math.round(S * 1.5), a = new THREE.WebGLRenderTarget(W, S, { type: T, samples: 4 }), b = new THREE.WebGLRenderTarget(W, S);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, uniforms: { t: { value: a.texture } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.0,1.0); }', fragmentShader: 'varying vec2 u; uniform sampler2D t; void main(){ vec4 c=texture2D(t,u); vec3 x=clamp(c.rgb/max(c.a,0.001),0.0,1.0); gl_FragColor=vec4(pow(x,vec3(0.4545)),c.a); }' }));
  const qs = new THREE.Scene(); qs.add(quad); const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), px = new Uint8Array(W * S * 4), cv = document.createElement('canvas'); cv.width = W; cv.height = S; const x = cv.getContext('2d');
  const old = r.getClearColor(new THREE.Color()), oa = r.getClearAlpha();
  const shot = (id, o, az = 0.6, el = 0.42, k = 1) => {
    sc.add(o); const bb = new THREE.Box3().setFromObject(o), c = bb.getCenter(new THREE.Vector3()), rad = bb.getSize(new THREE.Vector3()).length() / 2;
    const d = rad / Math.sin(12 * Math.PI / 180) * 0.86 * k; cam.position.set(c.x + Math.sin(az) * Math.cos(el) * d, c.y + Math.sin(el) * d, c.z + Math.cos(az) * Math.cos(el) * d); cam.lookAt(c);
    r.setClearColor(0, 0); r.setRenderTarget(a); r.clear(); r.render(sc, cam); r.setRenderTarget(b); r.clear(); r.render(qs, qc); r.readRenderTargetPixels(b, 0, 0, W, S, px);
    const im = x.createImageData(W, S); for (let y = 0; y < S; y++) im.data.set(px.subarray((S - 1 - y) * W * 4, (S - y) * W * 4), y * W * 4); x.putImageData(im, 0, 0); out[id] = cv.toDataURL('image/png'); sc.remove(o); r.setRenderTarget(null);
  };
  const crop = id => {
    reseed(id.length * 37 + 1); const g = cropGeo[id](), n = Math.max(2, CROP_GRID[id] - 1), m = new THREE.InstancedMesh(g, matCrop, n * n), st = new Float32Array(n * n * 3).fill(1), M = new THREE.Matrix4(), grp = new THREE.Group();
    g.setAttribute('aState', new THREE.InstancedBufferAttribute(st, 3)); const sp = 1 / CROP_GRID[id]; for (let i = 0; i < n * n; i++) m.setMatrixAt(i, M.makeRotationY(i * 2.1).setPosition((i % n - (n - 1) / 2) * sp, 0, ((i / n | 0) - (n - 1) / 2) * sp));
    const k = new Kit(); k.box(n * sp + 0.12, 0.08, n * sp + 0.12, '#6b4a31', 0, -0.08, 0); grp.add(m, mesh(k.build())); return grp;
  };
  const jobs = [];
  for (const id in CROPS) jobs.push(() => shot(id, crop(id), 0.5, 0.36, id === 'tok' || id === 'krumpli' ? 0.95 : 0.9));
  for (const id in goods) jobs.push(() => { reseed(5); const k = new Kit(); goods[id](k); shot(id, mesh(k.build()), 0.35, 0.4); });
  for (const id in BUILDINGS) jobs.push(() => { if (id === 'fa') { reseed(400); shot(id, new THREE.Mesh(treeGeo.akac(), matTree), 0.5, 0.2); } else shot('b_' + id, building(id), 0.55, 0.42, 0.86); });
  jobs.push(() => { reseed(7); const k = new Kit(); k.box(2.4, 0.1, 1.5, '#86ab4c', 0, 0, 0); k.box(2.4, 0.03, 0.62, '#b08a5c', 0, 0.09, 0); for (const z of [-0.16, 0.16]) k.box(2.4, 0.012, 0.09, '#8f6d47', 0, 0.115, z); for (let i = 0; i < 26; i++) k.blob(0.03, '#cbb18a', (i / 26 - 0.5) * 2.3, 0.12, (i % 2 ? 1 : -1) * (0.27 + (i % 5) * 0.012), { det: 1 }); shot('b_ut', mesh(k.build()), 0.75, 0.5, 0.86); });
  for (const id in MACHINES) jobs.push(() => shot('m_' + id, vehicle(id), 0.75, 0.32, 0.9));
  for (let i = 0; i < jobs.length; i++) { jobs[i](); if (i % 4 === 3) { tick(i / jobs.length); await new Promise(f => setTimeout(f, 0)); } }
  out.b_fa = out.fa; r.setClearColor(old, oa); a.dispose(); b.dispose();
  return out;
}
export { matAnimal };
