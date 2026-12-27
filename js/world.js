// A makett maga: domborzat, metszett földrétegek, víz, fű, fák, táblák, felhők, csapadék, fények.
import * as THREE from 'three';
import { L } from './i18n.js';
import { edge, setWings, setLand, shown, wings, N, ROWS, CELLS, OUTER, SOUTH, PLOTS, plotOf, HALF, inMap, toTile, WATER_Y, height, waterField, roadMask, noise, hash, clamp, lerp, smooth, idx, tileX, BRIDGE, LAND, map, streamInfo } from './map.js';
import { NATURE, BUILDINGS } from './data.js';
import { T_RAW, T_SOWN, T_CUT } from './sim.js';
import { Kit, U, mesh, patch, std, matProp, matTree, matCrop, matGrass, matGlow, depthTree, depthCrop, reseed, rnd } from './kit.js';
import { building, treeGeo, farTree, rockGeo, cropGeo, CROP_GRID } from './models.js';
import { wing } from './wings.js';

const col = h => new THREE.Color(h);
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const WHITE = new THREE.Color('#8cc4f0');      // a vízben tükröződő ég
const MID = (SOUTH - HALF) / 2;                // a makett közepe észak-déli irányban
const TREES = 1600, ROCKS = 500;
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const FR = new THREE.Frustum(), BALL = new THREE.Sphere(new THREE.Vector3(), 3.4);
const compose = (x, y, z, ry, sx, sy = sx) => M4.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, ry), S.set(sx, sy, sx)), TILT = new THREE.Quaternion(), AX = new THREE.Vector3(1, 0, 0.6).normalize();

// évszakok hangulata
const LOOK = [
  { bg: ['#fbe3d6', '#f3b7a6'], ga: '#86a84a', gb: '#557f3a', la: '#94c84c', lb: '#5c9a3a', leaf: 0.92, bloom: 1, snow: 0 },
  { bg: ['#ffe9bd', '#f7bd6c'], ga: '#a3a350', gb: '#6a823a', la: '#6fa83e', lb: '#3e7c34', leaf: 1, bloom: 0, snow: 0 },
  { bg: ['#f8d3b2', '#d98a62'], ga: '#b29a4c', gb: '#7f7c3a', la: '#e0982f', lb: '#c4502a', leaf: 0.86, bloom: 0, snow: 0 },
  { bg: ['#dfe3f4', '#9fa9d3'], ga: '#a9a878', gb: '#8a9168', la: '#a5683a', lb: '#8a5a38', leaf: 0.0, bloom: 0, snow: 1 },
];
// napszakok: idő, magasság, irány, napfény színe és ereje, ég, talaj, környezeti fény, éjszaka mértéke
const SKY = [
  [0.00, 0.40, -1.15, '#ffc78c', 3.1, '#c3d3f2', '#a08a6e', 0.80, 0],
  [0.20, 0.84, -0.75, '#fff0d6', 3.5, '#c9dcfa', '#a3926f', 0.86, 0],
  [0.48, 0.90, 0.35, '#ffeed0', 3.5, '#c9dcfa', '#a3926f', 0.86, 0],
  [0.66, 0.44, 0.95, '#ffbe78', 3.5, '#c9c6ea', '#96785e', 0.76, 0],
  [0.75, 0.21, 1.2, '#ff8a42', 3.6, '#a99ad8', '#7a5660', 0.72, 0.18],
  [0.80, 0.16, 1.28, '#ff7048', 1.9, '#8580cc', '#574a66', 0.72, 0.6],
  [0.85, 0.55, 0.6, '#93aaff', 1.45, '#5569c0', '#2a3058', 0.62, 1],
  [0.94, 0.55, -0.5, '#93aaff', 1.45, '#5569c0', '#2a3058', 0.62, 1],
  [1.00, 0.40, -1.15, '#ffc78c', 3.1, '#c3d3f2', '#a08a6e', 0.80, 0],
];

export class World {
  constructor(scene, sim, q) {
    this.scene = scene; this.sim = sim; this.q = q;
    this.tod = 0.1; this.todMode = 'auto'; this.night = 0; this.cloudy = 0; this.rainAmt = 0; this.snowAmt = 0; this.dark = 0;
    this.look = { ...this.lookNow(), first: true };
    this.lights(); this.backdrop(); this.terrain(); this.skirt(); this.water(); this.plinth(); this.bridge();
    this.grass(); this.trees(); this.signs(); this.winter(); this.sky(); this.fieldsInit();
    this.buildings = new Map(); setWings([]); setLand(sim.lands); for (const p of sim.lands) if (p >= OUTER) this.outland(p); this.waterWalls();
    for (const b of sim.buildings) this.addBuilding(b, true);
    this.applySeason(1);
    sim.on('buildingNew', ({ b, quiet }) => this.addBuilding(b, quiet)).on('buildingGone', b => this.dropBuilding(b)).on('buildingDone', b => this.finish(b)).on('site', b => this.fence(b)).on('buildingUp', b => this.rebuild(b, 0.35)).on('moved', o => this.moved(o))
      .on('land', p => { setLand(sim.lands); if (p < OUTER) this.paintLand(); else { this.outland(p); this.waterWalls(); this.dirtyGrass = this.dirtyRoad = true; } this.signs(); }).on('day', () => { if (sim.buildings.some(b => b.type === 'fa' && b.left)) this.dirtyTrees = true; }).on('chop', b => { this.shaken = this.treeIx.get(b); if (this.shaken) this.shaken.t = 0.5; });
    const road = () => this.dirtyRoad = this.dirtyGrass = true; sim.on('road', road).on('roadNew', road); if (sim.roads.size || sim.roadJobs.length) road();
  }

  // --- fények és háttér ---------------------------------------------------
  lights() {
    const sun = this.sun = new THREE.DirectionalLight('#fff', 3), r = 22;
    sun.castShadow = true; sun.shadow.mapSize.setScalar(this.q.shadow);
    Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 5, far: 130 });
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.035; sun.shadow.radius = 3.2;
    this.hemi = new THREE.HemisphereLight('#dfeaff', '#b59a78', 1.2);
    this.lamps = [[-2.4, 1.0, 1.0], [4.4, 1.3, 0.4], [8.6, 1.2, 0.6]].map(p => { const l = new THREE.PointLight('#ffb566', 0, 7, 1.8); l.position.set(...p); this.scene.add(l); return l; });
    this.scene.add(sun, sun.target, this.hemi);
  }
  backdrop() {
    this.bg = { uTop: { value: col('#fff') }, uLow: { value: col('#ccc') } };
    const dome = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: this.bg,
      vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'varying vec3 vD; uniform vec3 uTop,uLow; void main(){ float t = smoothstep(-0.95, 0.35, vD.y); gl_FragColor = vec4(mix(uLow, uTop, t), 1.0); }',
    }));
    dome.renderOrder = -10; this.dome = dome; this.scene.add(dome);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(140, 48), new THREE.ShadowMaterial({ opacity: 0.26, color: '#40202a' }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -3.36; floor.receiveShadow = true;
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const x = cv.getContext('2d');
    x.filter = 'blur(16px)'; x.fillStyle = '#000'; x.fillRect(58, 58, 140, 140);
    this.ao = new THREE.Mesh(new THREE.PlaneGeometry(60, 118), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0.5, depthWrite: false, color: '#3a1c26' }));
    this.ao.rotation.x = -Math.PI / 2; this.ao.position.set(0, -3.35, MID);
    this.scene.add(floor, this.ao);
  }

  // --- föld ---------------------------------------------------------------
  landGeo(i0, j0, w, d) {
    const seg = w * 4, n = seg + 1, rows = d * 4, all = n * (rows + 1), pos = new Float32Array(all * 3), nor = new Float32Array(all * 3), mask = new Float32Array(all * 3), index = [];
    for (let j = 0; j <= rows; j++) for (let i = 0; i < n; i++) {
      const k = (j * n + i) * 3, x = i0 + i / 4 - HALF, z = j0 + j / 4 - HALF, h = height(x, z), e = 0.12;
      pos.set([x, h, z], k);
      const nx = height(x - e, z) - height(x + e, z), nz = height(x, z - e) - height(x, z + e), l = Math.hypot(nx, 2 * e, nz);
      nor.set([nx / l, 2 * e / l, nz / l], k);
      const w = waterField(x, z).w;
      mask.set([1 - smooth(-0.12, 0.14, roadMask(x, z)), 1 - smooth(0.0, 0.42, w), smooth(0.25, 0.75, Math.hypot(nx, nz) / l)], k);
      if (i < seg && j < rows) { const a = j * n + i; index.push(a, a + n, a + 1, a + 1, a + n, a + n + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('aMask', new THREE.BufferAttribute(mask, 3)); g.setAttribute('aWild', new THREE.BufferAttribute(new Float32Array(all), 1)); g.setIndex(index);
    this.lots.push({ g, i0, j0, w, d, road: mask.filter((_, k) => k % 3 === 0) }); return g;
  }
  terrain() {
    this.lots = []; const g = this.landGeo(0, 0, N, ROWS), mat = patch(std({ vertexColors: false, roughness: 0.95 }), {
      key: 'terrain', vpars: 'attribute vec3 aMask; attribute float aWild; varying vec3 vMask; varying vec3 vW; varying float vWild;', vert: 'vMask = aMask; vW = position; vWild = aWild;',
      fpars: `varying vec3 vMask; varying vec3 vW; varying float vWild; float glint;
        float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }`,
      frag: `float n1 = vn(vW.xz*0.55), n2 = vn(vW.xz*3.1), n3 = vn(vW.xz*17.0);
        float n4 = vn(vW.xz*0.17 + 7.0), px = fwidth(vW.x) + fwidth(vW.z);
        vec3 gr = mix(uGrassB, uGrassA, clamp(n1*0.9 + n2*0.35 - 0.15, 0.0, 1.0)) * (0.8 + 0.24*n3) * (0.82 + 0.34*n4);
        { vec2 q = vW.xz*5.5, c = floor(q); vec2 o = vec2(h2(c), h2(c+31.0))*0.6+0.2; float f = step(1.02 - 0.4*n4, h2(c+77.0)) * smoothstep(0.07 + 0.08*h2(c+13.0), 0.04, length(fract(q)-o)); gr = mix(gr, h2(c+5.0) > 0.45 ? vec3(0.95,0.93,0.86) : vec3(0.95,0.72,0.16), f * uBloom * (1.0-uSnow) * smoothstep(0.09, 0.03, px) * step(max(vMask.x, vMask.y), 0.1)); }
        vec3 dirt = mix(vec3(0.42,0.30,0.18), vec3(0.62,0.48,0.31), n2) * (0.8 + 0.35*n3);
        vec3 mud = mix(vec3(0.30,0.24,0.15), vec3(0.52,0.44,0.29), n2);
        gr = mix(gr, vec3(0.44,0.42,0.38)*(0.7+0.5*n3), vMask.z * smoothstep(0.35, 0.7, n2));
        gr = mix(gr, gr * vec3(0.62, 0.7, 0.72), vWild * 0.85); gr = mix(gr, vec3(0.93,0.88,0.72), smoothstep(0.5, 0.2, abs(vWild - 0.5)) * 0.75 * step(0.5, fract((vW.x + vW.z) * 1.4)));      // a meg nem vett föld sötétebb, szaggatott határral
        gr = mix(gr, mud, vMask.y);
        float rd = vMask.x; float rut = smoothstep(0.1, 0.0, abs(abs(vW.z - 1.5) - 0.2) - 0.05) * step(1.8, vW.x);
        gr = mix(gr, dirt * (1.0 - 0.16*rut), rd);
        snCover = clamp(1.0 - rd*(0.45 + 0.5*n2) - vMask.y*0.45 + (n1-0.5)*0.5, 0.0, 1.0); snCover = smoothstep(0.12, 0.5, snCover + n3*0.2) * (0.86 + 0.14*n2);
        diffuseColor.rgb = gr * (1.0 - 0.28*uWet); snTone = mix(vec3(0.80,0.88,1.0), vec3(1.03,1.02,1.0), smoothstep(0.25, 0.75, n1*0.6 + n4*0.4));
        vec2 gc = floor(vW.xz*80.0); glint = step(0.992, h2(gc + floor(uTime*1.3 + h2(gc)*9.0))) * smoothstep(0.45, 0.2, length(fract(vW.xz*80.0)-0.5)) * uSnow * snCover * smoothstep(0.016, 0.006, px);`,
    });
    const gb = mat.onBeforeCompile; mat.onBeforeCompile = sh => { gb(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(0.9, 0.95, 1.0) * glint * 1.3;'); };
    const m = this.ground = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = true; this.scene.add(m); this.paintLand();
  }
  paintLand() { const a = this.ground.geometry.attributes.aWild, n = N * 4 + 1, L = this.sim.lands; for (let j = N * 4 + 1; j <= ROWS * 4; j++) for (let i = 0; i < n; i++) a.array[j * n + i] = L.includes(plotOf(Math.min(N - 1, i >> 2), Math.min(ROWS - 1, j >> 2))) ? 0 : 1; a.needsUpdate = true; }
  // a játékos útjai: a csempék közepét összekötő sávok; negatív = rajta vagyunk, soft: még készül
  builtRoad(x, z) {
    const s = this.sim, ti = toTile(x), tj = toTile(z); let d = 9, soft = false;
    for (let j = tj - 1; j <= tj + 1; j++) for (let i = ti - 1; i <= ti + 1; i++) {
      if (!inMap(i, j)) continue; const c = s.grid[idx(i, j)], wip = c === 'utalap'; if (!wip && !s.roads.has(idx(i, j))) continue;
      const cx = tileX(i), cz = tileX(j); let q = Math.hypot(x - cx, z - cz);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (!['ut', 'utalap'].includes(s.cell(i + a, j + b)) && shown(tileX(i + a), tileX(j + b))) continue; const t = clamp((x - cx) * a + (z - cz) * b, 0, 0.6); q = Math.min(q, Math.hypot(x - cx - a * t, z - cz - b * t)); }
      if (q - 0.37 < d) { d = q - 0.37; soft = wip; }
    }
    return { d, soft };
  }
  paintRoads() { for (const l of this.lots) this.paintLot(l); }
  paintLot({ g, i0, j0, w, d, road }) {
    const a = g.attributes.aMask, n = w * 4 + 1, X = i0 - HALF, Z = j0 - HALF;
    for (let j = 0; j <= d * 4; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, x = X + i / 4, z = Z + j / 4, r = this.builtRoad(clamp(x, X + 0.01, X + w - 0.01), clamp(z, Z + 0.01, Z + d - 0.01));
      a.array[k * 3] = r.d > 1 ? road[k] : Math.max(road[k], (1 - smooth(-0.1, 0.16, r.d + (noise(x * 1.7, z * 1.7) - 0.5) * 0.12)) * (r.soft ? 0.5 : 1));
    }
    a.needsUpdate = true;
  }
  // metszett földrétegek a megadott oldalakon: [hely az oldal mentén, kifelé mutató irány, hossz]
  cut(sides, top = height) {
    const rows = 22, bot = -2.25, pos = [], colr = [], index = [], c = new THREE.Color();
    const layer = (y, u) => {
      const w = (noise(u * 0.7, 3) - 0.5) * 0.35 + (noise(u * 2.3, 8) - 0.5) * 0.12;
      const d = y + w;
      return d > -0.2 ? '#5d3f2a' : d > -0.55 ? '#7b5232' : d > -0.98 ? '#b98f52' : d > -1.12 ? '#8d8578' : d > -1.62 ? '#c5a66c' : '#8f7f73';
    };
    let base = 0;
    const side = (at, nx, nz, cnt) => {
      for (let i = 0; i <= cnt; i++) {
        const [x, z] = at(i / 4), felso = top(x, z), u = x * 1.0 + z * 1.7;
        for (let r = 0; r <= rows; r++) {
          const t = r / rows, y = lerp(felso, bot, t), out = r === 0 ? 0 : (noise(u * 1.9, y * 3.2) - 0.35) * 0.13;
          pos.push(x + nx * out, y, z + nz * out);
          c.set(layer(y - felso * 0.55, u)); const k = 0.86 + noise(u * 9, y * 14) * 0.26; colr.push(c.r * k, c.g * k, c.b * k);
          if (i < cnt && r < rows) { const a = base + i * (rows + 1) + r, b = a + rows + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
        }
      }
      base += (cnt + 1) * (rows + 1);
    };
    for (const [at, nx, nz, len] of sides) side(at, nx, nz, len * 4);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setIndex(index); g.computeVertexNormals();
    const m = new THREE.Mesh(g, this.cutMat ||= std({ roughness: 1 })); m.receiveShadow = true; m.castShadow = true; return m;
  }
  skirt() {
    this.scene.add(this.cut([[u => [u - HALF, SOUTH], 0, 1, N], [u => [HALF, SOUTH - u], 1, 0, ROWS], [u => [HALF - u, -HALF], 0, -1, N], [u => [-HALF, u - HALF], -1, 0, ROWS]]));
    reseed(77); const k = new Kit();
    for (let i = 0; i < 140; i++) {
      const u = (rnd() - 0.5) * 27.4, w = MID + (rnd() - 0.5) * (ROWS - 0.6), y = -0.7 - rnd() * 1.4, f = i % 6, p = f === 0 ? [u, y, SOUTH] : f === 1 ? [u, y, -HALF] : f % 2 ? [HALF, y, w] : [-HALF, y, w];
      if (y > height(p[0], p[2]) - 0.35) continue;
      k.blob(0.06 + rnd() * 0.13, ['#a79d90', '#8b8279', '#c3b8a4'][i % 3], ...p, { det: 1, rough: 0.25, s: [1.2, 0.8, 1.2] });
    }
    this.scene.add(mesh(k.build()));
  }
  // egy tégla alakú föld vízfelülete
  waterGeo(i0, j0, w, d) {
    const n = w * 4 + 1, X = i0 - HALF, Z = j0 - HALF, pos = [], dep = [], index = [], map = new Map();
    const vid = (i, j) => { const k = j * n + i; if (!map.has(k)) { map.set(k, pos.length / 3); const x = X + i / 4, z = Z + j / 4; pos.push(x, 0, z); dep.push(clamp((WATER_Y - height(x, z)) / 0.5, 0, 1)); } return map.get(k); };
    for (let j = 0; j < d * 4; j++) for (let i = 0; i < n - 1; i++) {
      if ([[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, b]) => height(X + (i + a) / 4, Z + (j + b) / 4) > WATER_Y)) continue;
      const a = vid(i, j), b = vid(i + 1, j), c = vid(i, j + 1), d = vid(i + 1, j + 1); index.push(a, c, b, b, c, d);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aDep', new THREE.Float32BufferAttribute(dep, 1)); g.setIndex(index); g.computeVertexNormals(); return g;
  }
  water() {
    const uni = { uDeep: { value: col('#0f6079') }, uShallow: { value: col('#4cbcab') } }, g = this.waterGeo(0, 0, N, ROWS);
    const mat = patch(new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.12, metalness: 0.0, transparent: true, opacity: 0.86, envMapIntensity: 1.4 }), {
      key: 'water', snow: false, vpars: 'attribute float aDep; varying float vDep; varying vec3 vW;', vert: 'vDep = aDep; vW = position;',
      fpars: `varying float vDep; varying vec3 vW; uniform vec3 uDeep, uShallow, uSky, uSun;
        float wh(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float wn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(wh(i),wh(i+vec2(1,0)),f.x), mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x), f.y); }
        float wav2(vec2 p){ float t = uTime; return wn(p*2.6 + vec2(t*0.38, t*0.24))*0.62 + wn(p*7.0 - vec2(t*0.55, -t*0.4))*0.38; }
        float wave(vec2 p){ float t = uTime; return wn(p*2.1 + vec2(t*0.35, t*0.22))*0.55 + wn(p*4.7 - vec2(t*0.5, -t*0.31))*0.3 + wn(p*10.0 + vec2(-t*0.6, t*0.8))*0.15; }`,
      frag: `float wv = wave(vW.xz), shore = vDep + 0.05*(wv - 0.5) + 0.018*sin(uTime*1.1 + vW.x*2.0 + vW.z*1.6);
        diffuseColor.rgb = mix(uShallow, uDeep, smoothstep(0.02, 0.8, vDep)) * (0.82 + 0.36*wv);
        float ca = 1.0 - abs(wn(vW.xz*5.0 + vec2(uTime*0.3, -uTime*0.2)) - wn(vW.xz*5.6 - vec2(uTime*0.25, uTime*0.3))) * 6.0; diffuseColor.rgb += max(0.0, ca) * 0.16 * smoothstep(0.6, 0.1, vDep) * vec3(0.8, 1.0, 0.85);      // fényháló a sekély vízben
        float foam = smoothstep(0.075, 0.03, shore) * smoothstep(0.3, 0.6, wn(vW.xz*9.0 + uTime*0.2) + 0.25); foam += smoothstep(0.02, 0.0, abs(shore - 0.13 - 0.02*sin(uTime*0.8 + vW.x))) * smoothstep(0.5, 0.75, wn(vW.xz*4.0 - uTime*0.15)) * 0.5;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93), foam * (1.0-uSnow));
        float ice = uSnow * smoothstep(1.35, 0.7, vDep + 0.3*wn(vW.xz*1.3)); vec3 ic = mix(vec3(0.46,0.62,0.74), vec3(0.74,0.82,0.9), wn(vW.xz*2.3)*0.7 + 0.4*smoothstep(0.35, 0.05, vDep)); float crack = 1.0 - smoothstep(0.0, 0.035, abs(wn(vW.xz*1.9) - 0.5)); diffuseColor.rgb = mix(diffuseColor.rgb, ic + crack*0.12, ice);
        diffuseColor.a = mix(0.9, 0.97, ice);`,
    });
    mat.userData.uniforms = uni; this.waterMat = mat;
    const base = mat.onBeforeCompile;
    mat.onBeforeCompile = sh => { base(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float e = 0.06; float w0 = wav2(vW.xz); vec2 g = vec2(wav2(vW.xz+vec2(e,0.0)) - w0, wav2(vW.xz+vec2(0.0,e)) - w0) / e * 0.12 * (1.0-0.9*ice) * mix(0.45, 1.0, smoothstep(0.06, 0.015, fwidth(vW.x) + fwidth(vW.z))); normal = normalize(normal + (viewMatrix * vec4(-g.x, 0.0, -g.y, 0.0)).xyz); }
      float fr = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0) * (1.0 - 0.6*ice); vec3 mirror = uSky * (0.25 + 0.2*dot(uSun, vec3(0.33))) ; `).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      diffuseColor.rgb *= 1.0 - 0.7*fr; totalEmissiveRadiance += mirror * fr * 0.85;`); };
    const m = new THREE.Mesh(g, mat); m.position.y = WATER_Y; m.receiveShadow = true; this.scene.add(m); this.scene.add(this.shoreBits(41, 27.5, ROWS - 0.5, 0, MID, 2200, 420));
  }
  // a vágott széleken látszó „műgyanta" vízfal; ahol a föld folytatódik, nincs rá szükség
  waterWalls() {
    if (this.walls) { this.scene.remove(this.walls); this.walls.geometry.dispose(); }
    const p2 = [], ix = []; let b = 0;
    const wall = (at, o, len) => { let prev = false; for (let i = 0; i <= len * 8; i++) { const [x, z] = at(i / 8), h = height(x, z), wet = h < WATER_Y && !shown(x + o[0], z + o[1]); if (wet) { p2.push(x + o[0], WATER_Y, z + o[1], x + o[0], h, z + o[1]); if (prev) ix.push(b - 2, b - 1, b, b, b - 1, b + 1); b += 2; } prev = wet; } };
    for (const { i0, j0, w, d } of this.lots) { const x = i0 - HALF, z = j0 - HALF; wall(u => [x + u, z], [0, -0.05], w); wall(u => [x, z + u], [-0.05, 0], d); wall(u => [x + w, z + u], [0.05, 0], d); }
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(p2, 3)); g2.setIndex(ix); g2.computeVertexNormals();
    this.walls = new THREE.Mesh(g2, this.wallMat ||= new THREE.MeshStandardMaterial({ color: '#3f97a3', roughness: 0.1, transparent: true, opacity: 0.8, side: THREE.DoubleSide })); this.scene.add(this.walls);
  }
  // kavicsok, nád
  shoreBits(seed, W, D, cx, cz, tries, most) {
    reseed(seed); const k = new Kit();
    for (let i = 0; i < tries && k.parts.length < most; i++) {
      const x = cx + (rnd() - 0.5) * W, z = cz + (rnd() - 0.5) * D, w = waterField(x, z).w;
      if (w > 0.28 || w < -0.35) continue;
      const h = height(x, z);
      if (i % 3) k.blob(0.05 + rnd() * 0.1, ['#b0a797', '#938a7c', '#cfc5b0'][i % 3], x, h + 0.02, z, { det: 1, rough: 0.2, s: [1.2, 0.75, 1] });
      else for (let q = 0; q < 4; q++) { const a = rnd() * 6, l = 0.3 + rnd() * 0.3, X = x + (rnd() - 0.5) * 0.2, Z = z + (rnd() - 0.5) * 0.2; k.rod([X, h, Z], [X + Math.cos(a) * 0.05, h + l, Z + Math.sin(a) * 0.05], 0.011, '#7d9a4a', { seg: 4, r2: 0.005 }); k.rod([X + Math.cos(a) * 0.05, h + l, Z + Math.sin(a) * 0.05], [X + Math.cos(a) * 0.06, h + l + 0.1, Z + Math.sin(a) * 0.06], 0.018, '#6e4a2c', { seg: 5 }); }
    }
    return k.parts.length ? mesh(k.build()) : new THREE.Group();
  }
  // megvett keleti, nyugati vagy északi föld: saját talaj, víz, oldalfal, talapzat; így csak az kerül kirajzolásra, amije a gazdának van
  outland(p) {
    const { i, j, w, d } = PLOTS[p], x0 = i - HALF, z0 = j - HALF, x1 = x0 + w, z1 = z0 + d, cx = x0 + w / 2, cz = z0 + d / 2, G = new THREE.Group();
    const m = new THREE.Mesh(this.landGeo(i, j, w, d), this.ground.material); m.receiveShadow = m.castShadow = true;
    const sides = [[u => [x0 + u, z1], 0, 1, w], [u => [x1, z1 - u], 1, 0, d], [u => [x1 - u, z0], 0, -1, w], [u => [x0, z0 + u], -1, 0, d]];
    G.add(m, this.cut(sides)); const q = this.waterGeo(i, j, w, d); if (q.index.count) { const v = new THREE.Mesh(q, this.waterMat); v.position.y = WATER_Y; v.receiveShadow = true; G.add(v); } G.add(this.shoreBits(41 + p, w - 0.5, d - 0.5, cx, cz, 360, 90));
    reseed(100 + p); const k = new Kit(), W = w + 1.5, D = d + 1.5; for (let n = 0; n < 40; n++) { const [at, , , len] = sides[n % 4], [x, z] = at(0.4 + rnd() * (len - 0.8)), y = -0.7 - rnd() * 1.4; if (y < height(x, z) - 0.35) k.blob(0.06 + rnd() * 0.13, ['#a79d90', '#8b8279', '#c3b8a4'][n % 3], x, y, z, { det: 1, rough: 0.25, s: [1.2, 0.8, 1.2] }); } G.add(mesh(k.build()));
    const b = new Kit(); b.box(W, 0.95, D, '#7d4a2c', cx, -3.321, cz, { bev: 0.16, vary: 0 }); b.box(W - 0.75, 0.22, D - 0.75, '#93592f', cx, -2.441, cz, { bev: 0.08, vary: 0 });
    for (let n = 0; n < 24; n++) { const y = -3.2 + rnd() * 0.72, l = 0.6 + rnd() * 3, c = n % 2 ? '#6d3f25' : '#8c5533', s = n % 4 < 2 ? 1 : -1; if (n % 2) b.box(l, 0.012, 0.01, c, cx + (rnd() - 0.5) * (W - l - 1), y, cz + s * (D / 2 + 0.002)); else b.box(0.01, 0.012, l, c, cx + s * (W / 2 + 0.002), y, cz + (rnd() - 0.5) * (D - l - 1)); }
    G.add(mesh(b.build(), this.baseMat)); const ao = new THREE.Mesh(new THREE.PlaneGeometry(W * 2.03, D * 2.03), this.ao.material); ao.rotation.x = -Math.PI / 2; ao.position.set(cx, -3.355, cz); G.add(ao);
    this.showers.push(...this.shower(G, cx, cz, w, d)); this.scene.add(G); this.turf(i, j, w, d);
    reseed(200 + p); this.heaps(w * d / 12 | 0, cx, cz, w - 1, d - 1);
  }
  // saját eső és hó, a tanyáéval együtt
  shower(to, cx, cz, w, d) {
    return [this.rain, this.snow].map(r => { const g = r.geometry.clone(), n = g.attributes.position.count, step = r.isPoints ? 1 : 2; g.setDrawRange(0, Math.floor(n * w * d / (N * ROWS) / step) * step); const m = new r.constructor(g, r.material), k = d / 54.6; m.scale.set(w / 27.6, 1, k); m.position.set(cx, 0, cz - MID * k); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; to.add(m); return [r, m]; });
  }
  plinth() {
    const k = new Kit(); reseed(5);
    k.box(29.5, 0.95, ROWS + 1.5, '#7d4a2c', 0, -3.32, MID, { bev: 0.16, vary: 0 }); k.box(28.75, 0.22, ROWS + 0.75, '#93592f', 0, -2.44, MID, { bev: 0.08, vary: 0 });
    for (let i = 0; i < 110; i++) { const y = -3.2 + rnd() * 0.72, l = 1 + rnd() * 5, r = rnd() - 0.5, u = r * (28 - l), w = MID + r * (ROWS - l), Z = ROWS / 2 + 0.752; const c = i % 2 ? '#6d3f25' : '#8c5533'; if (i % 4 === 0) k.box(l, 0.012, 0.01, c, u, y, MID + Z); else if (i % 4 === 1) k.box(0.01, 0.012, l, c, 14.752, y, w); else if (i % 4 === 2) k.box(l, 0.012, 0.01, c, u, y, MID - Z); else k.box(0.01, 0.012, l, c, -14.752, y, w); }
    const g = mesh(k.build(), this.baseMat = std({ roughness: 0.45 })); this.scene.add(g);
    this.plates = []; const p = this.tabla = this.plate(() => this.sim.name || L.ui.title, 4.6, 0.62); p.position.set(0, -2.86, SOUTH + 0.78); this.scene.add(p);
  }
  nameplate() { for (const f of this.plates) f(); }
  plate(name, w, h) {                      // réztábla; nyelvváltáskor újraíródik
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round(1024 * h / w / 4) * 4; const H = cv.height, x = cv.getContext('2d');
    const gr = x.createLinearGradient(0, 0, 1024, H); gr.addColorStop(0, '#c99b45'); gr.addColorStop(0.5, '#f1d488'); gr.addColorStop(1, '#b98a3a');
    x.strokeStyle = '#6b4a17'; x.lineWidth = 5; x.textAlign = 'center'; x.textBaseline = 'middle';
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const draw = () => { x.fillStyle = gr; x.fillRect(0, 0, 1024, H); x.strokeRect(16, 16, 992, H - 32); x.fillStyle = '#4f3510'; x.font = '74px "Paytone One", Georgia, serif'; x.fillText(name(), 512, H / 2 + 6); t.needsUpdate = true; }; this.plates.push(draw); draw();
    return new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), [0, 1, 2, 3, 5].reduce((a, i) => (a[i] = new THREE.MeshStandardMaterial({ color: '#b98a3a', roughness: 0.4 }), a), [,,,, new THREE.MeshStandardMaterial({ map: t, roughness: 0.35, metalness: 0.25 })]));
  }
  bridge() {
    const k = new Kit(), n = 13; reseed(9);
    for (let i = 0; i < n; i++) { const t = i / (n - 1) * 2 - 1; k.box(BRIDGE.wid, 0.04, 0.17, i % 2 ? '#a9835a' : '#997249', 0, 0.09 + 0.24 * (1 - t * t), t * BRIDGE.len / 2, { r: [t * 0.35, 0, 0], vary: 0.1 }); }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const t = i / 2 - 1, y = 0.1 + 0.24 * (1 - t * t), x = s * BRIDGE.wid / 2; k.box(0.045, 0.3, 0.045, '#7d5a3c', x, y, t * 1.15); if (i < 4) { const u = (i + 1) / 2 - 1; k.rod([x, y + 0.28, t * 1.15], [x, 0.1 + 0.24 * (1 - u * u) + 0.28, u * 1.15], 0.018, '#7d5a3c'); } }
    const g = mesh(k.build()); g.position.set(BRIDGE.x, 0, BRIDGE.z); g.rotation.y = -BRIDGE.a; this.scene.add(g);
  }

  // --- fű, fák ------------------------------------------------------------
  grass() {
    const k = new Kit(); reseed(3);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.5, r = 0.03, h = 0.075 + rnd() * 0.06, x = Math.cos(a) * r, z = Math.sin(a) * r, g = new THREE.BufferGeometry(), c = Math.cos(a) * 0.014, s = Math.sin(a) * 0.014;
      g.setAttribute('position', new THREE.Float32BufferAttribute([x - s, 0, z + c, x + s, 0, z - c, x * 2.3, h, z * 2.3], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
      k.add(g, '#ffffff', { grad: [0, 0.12, 0.72, 1.2], vary: 0.05 });
    }
    this.tuft = k.geo(); this.turfs = []; this.turf(0, 0, N, ROWS); this.refreshGrass();
  }
  turf(i0, j0, w, d) {
    const per = this.q.grass, m = new THREE.InstancedMesh(this.tuft, matGrass, w * d * per), M = []; m.receiveShadow = true; m.boundingSphere = new THREE.Sphere(new THREE.Vector3(i0 + w / 2 - HALF, 0.5, j0 + d / 2 - HALF), Math.hypot(w, d) / 2 + 2);
    for (let j = j0; j < j0 + d; j++) for (let i = i0; i < i0 + w; i++) for (let q = 0; q < per; q++) {
      const s = j * 991 + i * 37 + q * 7.7, x = i - HALF + hash(s, 1), z = j - HALF + hash(s, 2), h = height(x, z);
      const okp = roadMask(x, z) > 0.16 && waterField(x, z).w > 0.3;
      M.push(okp ? compose(x, h - 0.005, z, hash(s, 3) * 6.28, 0.75 + hash(s, 4) * 0.8).clone() : null);
    }
    this.scene.add(m); this.turfs.push({ m, M, per, i0, j0, w, d });
  }
  refreshGrass() { for (const t of this.turfs) this.refreshTurf(t); }
  refreshTurf({ m: tufts, M, per, i0, j0, w, d }) {
    let n = 0; for (let j = j0; j < j0 + d; j++) for (let i = i0; i < i0 + w; i++) {
      const c = this.sim.grid[idx(i, j)], open = c === null || c === 'domb' || c === 'viz' || c === 'ut' || !!NATURE[c?.type];
      const road = c === 'utalap' || this.sim.roads.has(idx(i, j));
      for (let q = 0; q < per; q++, n++) { const m = M[n]; tufts.setMatrixAt(n, m && (open || road) && !(road && this.builtRoad(m.elements[12], m.elements[14]).d < 0.1) ? m : ZERO); }
    }
    tufts.instanceMatrix.needsUpdate = true;
  }
  trees() {
    this.treeM = {};
    for (const k in treeGeo) {
      const make = geo => { reseed(k.length * 101); const m = new THREE.InstancedMesh(geo(k), matTree, TREES); m.customDepthMaterial = depthTree; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; this.scene.add(m); return m; };
      this.treeM[k] = { near: make(q => treeGeo[q]()), far: make(farTree), all: new Float32Array(TREES * 16), n: 0, setMatrixAt(i, M) { M.toArray(this.all, i * 16); } };
    }
    const r = this.rocks = new THREE.InstancedMesh(rockGeo(), matProp, ROCKS); r.castShadow = r.receiveShadow = true; r.frustumCulled = false; r.count = 0; this.scene.add(r);
    this.refreshTrees();
  }
  refreshTrees() {
    const n = {}; for (const k in this.treeM) n[k] = 0;
    this.treeAt = []; this.treeIx = new Map(); this.shaken = null; let rocks = 0;
    const put = (kind, x, z, s, r, b) => { const m = this.treeM[kind]; if (n[kind] >= TREES) return; if (b) this.treeIx.set(b, { m, i: n[kind], x, z, s, r }); m.setMatrixAt(n[kind]++, compose(x, height(x, z), z, r, s, s * (0.92 + hash(x, z) * 0.2))); };
    for (const b of this.sim.buildings) if (b.type === 'szikla' && rocks < ROCKS) { const h = hash(b.i * 1.3, b.j * 2.9), x = tileX(b.i), z = tileX(b.j), s = 0.85 + h * 0.4; this.treeIx.set(b, { m: this.rocks, i: rocks, x, z, s, r: h * 6.28 }); this.rocks.setMatrixAt(rocks++, compose(x, height(x, z) - 0.03, z, h * 6.28, s)); }
    this.rocks.count = rocks; this.rocks.instanceMatrix.needsUpdate = true;
    for (const b of this.sim.buildings) if (b.type === 'fa') {
      const h = hash(b.i * 1.7, b.j * 2.3), h2 = hash(b.j * 3.1, b.i * 1.1), x = tileX(b.i) + (h - 0.5) * 0.35, z = tileX(b.j) + (h2 - 0.5) * 0.35, hill = height(x, z) > 0.25, wet = waterField(x, z).w < 2.2;
      const own = LAND[map.land].fa, kind = own ? own[Math.floor(h * 2.999)] : hill ? (h < 0.4 ? 'fenyo' : h < 0.8 ? 'akac' : 'nyar') : wet && h < 0.6 ? 'nyar' : h < 0.45 ? 'gyumolcs' : 'akac';
      const s = (0.82 + h2 * 0.45) * (b.left ? 0.75 - 0.05 * Math.min(10, b.left) : 1); put(kind, x, z, s, h * 6.28, b); this.treeAt.push([x, z]);
      if (h2 > 0.45 && !b.left) put('bokor', x + (h - 0.5) * 0.9, z + 0.32, 0.6 + h * 0.6, h2 * 6);
    }
    for (const k in this.treeM) this.treeM[k].n = n[k]; this.treeKey = '';
  }
  // csak a képen (vagy annak szélén, az árnyékuk miatt) lévő fák rajzolódnak, a távoliak egyszerűbb alakkal
  cullTrees(cam) {
    const e = cam.matrixWorld.elements, key = `${e[12].toFixed(2)},${e[13].toFixed(2)},${e[14].toFixed(2)},${e[8].toFixed(3)},${e[9].toFixed(3)},${cam.fov.toFixed(1)},${cam.aspect.toFixed(3)},${this.q.lod}`; if (key === this.treeKey) return; this.treeKey = key;
    FR.setFromProjectionMatrix(M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const lim = (this.q.lod * 26 / cam.fov) ** 2;
    for (const k in this.treeM) {
      const T = this.treeM[k], a = T.all, near = T.near.instanceMatrix.array, far = T.far.instanceMatrix.array; let n = 0, f = 0;
      for (let i = 0; i < T.n; i++) { const o = i * 16; BALL.center.set(a[o + 12], a[o + 13] + 0.7, a[o + 14]); if (!FR.intersectsSphere(BALL)) continue; const close = BALL.center.distanceToSquared(cam.position) < lim, to = close ? near : far, at = (close ? n++ : f++) * 16; for (let j = 0; j < 16; j++) to[at + j] = a[o + j]; }
      for (const [m, c] of [[T.near, n], [T.far, f]]) { m.count = c; m.instanceMatrix.clearUpdateRanges(); if (c) { m.instanceMatrix.addUpdateRange(0, c * 16); m.instanceMatrix.needsUpdate = true; } }
    }
  }

  // eladó telkek táblája, a megvett földek sarkain karók
  signs() {
    if (this.sign) { this.scene.remove(this.sign); this.sign.traverse(o => o.geometry?.dispose()); } const k = new Kit(); reseed(63);
    PLOTS.forEach((P, p) => {
      if (p >= OUTER) return; const x0 = P.i - HALF, z0 = P.j - HALF, y = (x, z) => Math.max(WATER_Y, height(x, z)), own = this.sim.lands.includes(p);
      if (own) return; const x = x0 + P.w / 2, z = z0 + 0.6, h = y(x, z); for (const s of [-0.42, 0.42]) k.box(0.07, 0.95, 0.07, '#8a6242', x + s, h, z); k.box(1.15, 0.46, 0.05, '#d9b26a', x, h + 0.5, z + 0.04, { bev: 0.02 }); k.box(1.0, 0.05, 0.02, '#a8452f', x, h + 0.8, z + 0.075); k.box(0.7, 0.05, 0.02, '#4a372a', x, h + 0.68, z + 0.075); k.box(0.5, 0.05, 0.02, '#4a372a', x, h + 0.58, z + 0.075);
      for (const [a, b] of [[0.15, 0.15], [P.w - 0.15, 0.15], [0.15, P.d - 0.15], [P.w - 0.15, P.d - 0.15]]) { const e = y(x0 + a, z0 + b); k.box(0.07, 0.42, 0.07, '#c7a36c', x0 + a, e, z0 + b); k.box(0.08, 0.08, 0.08, '#d3382b', x0 + a, e + 0.36, z0 + b); }
    });
    this.sign = k.parts.length ? mesh(k.build()) : new THREE.Group(); this.scene.add(this.sign);
  }
  // csak télen látszik: hóember, hóbuckák, karácsonyfa és fényfüzér a ház előtt
  winter() {
    const k = new Kit(); reseed(12); const W = '#f4f8ff';
    for (const [x, z, s] of [[-3.7, 0.9, 1], [2.6, 3.1, 0.7]]) { if (this.sim.cell(toTile(x), toTile(z)) !== null) continue; k.ball(0.27 * s, W, x, 0.22 * s, z, { seg: 16, seg2: 12, vary: 0 }); k.ball(0.19 * s, W, x, 0.58 * s, z, { seg: 16, seg2: 12, vary: 0 }); k.ball(0.13 * s, W, x, 0.84 * s, z, { seg: 14, seg2: 10, vary: 0 }); k.add(new THREE.ConeGeometry(0.025 * s, 0.14 * s, 7), '#f07a1c', { p: [x, 0.84 * s, z + 0.18 * s], r: [Math.PI / 2, 0, 0] }); for (const q of [-1, 1]) { k.ball(0.016 * s, '#1d1a18', x + q * 0.045 * s, 0.88 * s, z + 0.115 * s, { seg: 6, seg2: 5 }); k.rod([x + q * 0.16 * s, 0.6 * s, z], [x + q * 0.42 * s, 0.78 * s, z + 0.05], 0.013, '#5b4030'); } k.cyl(0.1 * s, 0.1 * s, 0.13 * s, '#26272b', x, 0.95 * s, z); k.cyl(0.16 * s, 0.16 * s, 0.02, '#26272b', x, 0.94 * s, z); k.cyl(0.14 * s, 0.15 * s, 0.06 * s, '#d3382b', x, 0.7 * s, z); }
    const heap = this.heap = (k, cx, cz, w, d) => { const x = cx + (rnd() - 0.5) * w, z = cz + (rnd() - 0.5) * d, c = this.sim.grid[idx(toTile(x), toTile(z))]; if ((c !== null && c !== 'domb') || roadMask(x, z) < 0.4) return; const r = 0.22 + rnd() * 0.34; k.add(new THREE.SphereGeometry(r, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), W, { p: [x, height(x, z) - 0.03, z], s: [1.3, 0.42, 1], vary: 0.01 }); }; for (let i = 0; i < 150; i++) heap(k, 0, MID, 27, ROWS - 1);
    for (let i = 0; i < 15; i++) { const t = i / 14 * 2 - 1; k.ball(0.035, ['#ff5a4a', '#ffd23e', '#5fd07a', '#6fb6ff'][i % 4], -1.5 + t * 1.25, 0.66 - (1 - ((i % 5) / 2 - 1) ** 2) * 0.05, -1.26, { glow: true, seg: 7, seg2: 5, vary: 0 }); }
    const g = this.wint = new THREE.Group(); g.add(mesh(k.build())); g.visible = false; this.scene.add(g);
  }
  heaps(n, cx, cz, w, d) { const k = new Kit(); for (let i = 0; i < n; i++) this.heap(k, cx, cz, w, d); if (k.parts.length) this.wint.add(mesh(k.build())); }

  // --- épületek -----------------------------------------------------------
  addBuilding(b, quiet) {
    if (NATURE[b.type]) { if (this.buildings) this.dirtyTrees = true; return; }
    const side = BUILDINGS[b.type]?.wing; if (side && !wings.includes(b)) setWings([...wings, b]); else if (side) setWings([...wings]);
    const g = side ? wing(this, b) : building(b.type, b.lvl, b.w, b.d), x = b.i - HALF + b.w / 2, z = b.j - HALF + b.d / 2;
    let y = 0; if (b.type === 'malom') { y = 9; for (const [a, c] of [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]]) y = Math.min(y, height(x + a, z + c)); y += 0.06; }
    g.position.set(x, y, z); this.scene.add(g); this.buildings.set(b, g); this.dirtyGrass = true;
    if (b.left) this.scaffold(b, g); else if (!quiet && !side) { g.userData.pop = 0; g.scale.setScalar(0.01); } if (b.up) this.fence(b);
  }
  rebuild(b, pop) { this.dropBuilding(b); this.addBuilding(b, true); const g = this.buildings.get(b); if (g && pop !== undefined && !b.left && !g.userData.hut) g.userData.pop = pop; }
  fence(b) { const g = this.buildings.get(b); if (!g || g.userData.rig) return; g.updateMatrixWorld(true); g.userData.rig = this.rig(b, g, new THREE.Box3().setFromObject(g).max.y); }      // szintlépés alatt csak állvány áll a ház körül
  moved(o) {
    this.dirtyGrass = true; if (NATURE[o.type]) { this.dirtyTrees = true; return; } if (!o.tiles) return this.rebuild(o, 0.35);
    const v = this.fv.get(o); if (v?.m) { this.scene.remove(v.m); v.m.geometry.dispose(); v.m.dispose(); } if (v?.irr) this.scene.remove(v.irr); this.fv.delete(o); this.syncField(o);
  }
  // építkezés: a ház alulról fölfelé készül el, körülötte állvány és faanyag
  scaffold(b, g) {
    const part = g.userData.stuff || g; g.updateMatrixWorld(true); const h = new THREE.Box3().setFromObject(part).max.y, plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
    part.traverse(o => { if (!o.isMesh) return; const m = o.material.clone(); m.onBeforeCompile = o.material.onBeforeCompile; m.customProgramCacheKey = o.material.customProgramCacheKey; m.clippingPlanes = [plane]; m.clipShadows = true; m.side = THREE.DoubleSide; o.userData.done = o.material; o.material = m; });
    g.userData.site = { b, plane, h, s: this.rig(b, g, h), base: g.position.y };
  }
  rig(b, g, h) {
    const hut = g.userData.hut; if (hut) b = { i: b.i, j: b.j, w: hut.w + 0.6, d: hut.d + 0.4 };      // a birtokrészen csak a ház köré kerül állvány
    const k = new Kit(), W = b.w / 2 - 0.12, D = b.d / 2 - 0.12, H = Math.min(1.7, Math.max(0.7, h * 0.8)); reseed(b.i * 31 + b.j * 7 + 3);
    const nx = Math.max(1, Math.round(b.w / 1.4)), nz = Math.max(1, Math.round(b.d / 1.4));
    for (let a = 0; a <= nx; a++) for (const s of [-1, 1]) k.rod([-W + 2 * W * a / nx, 0, s * D], [-W + 2 * W * a / nx, H, s * D], 0.022, '#c7a36c', { vary: 0.1 });
    for (let a = 1; a < nz; a++) for (const s of [-1, 1]) k.rod([s * W, 0, -D + 2 * D * a / nz], [s * W, H, -D + 2 * D * a / nz], 0.022, '#c7a36c', { vary: 0.1 });
    for (const y of [0.45, 0.92, 1.4]) if (y < H) { for (const s of [-1, 1]) { k.box(2 * W + 0.12, 0.025, 0.16, '#b98f5a', 0, y, s * D, { vary: 0.12 }); k.box(0.16, 0.025, 2 * D + 0.12, '#b98f5a', s * W, y, 0, { vary: 0.12 }); } }
    k.rod([-W + 0.1, 0, D + 0.1], [-W + 0.35, H, D + 0.02], 0.014, '#8a6242'); k.rod([-W + 0.24, 0, D + 0.1], [-W + 0.49, H, D + 0.02], 0.014, '#8a6242'); for (let i = 1; i < H * 7; i++) { const t = i / (H * 7); k.rod([-W + 0.1 + 0.25 * t, H * t, D + 0.1 - 0.08 * t], [-W + 0.24 + 0.25 * t, H * t, D + 0.1 - 0.08 * t], 0.01, '#8a6242', { seg: 4 }); }
    for (let i = 0; i < 6; i++) k.box(0.75, 0.05, 0.1, '#cfa771', W * 0.45 + (i % 2) * 0.05, 0.03 + (i / 3 | 0) * 0.055, D * 0.55 + (i % 3) * 0.12, { vary: 0.14 }); k.add(new THREE.ConeGeometry(0.24, 0.2, 10), '#d9c08c', { p: [-W * 0.4, 0.1, D * 0.6] });
    const s = mesh(k.build()); s.position.copy(g.position); if (hut) s.position.add(V.set(hut.x, hut.y, hut.z)); this.scene.add(s); return s;
  }
  finish(b) {
    const g = this.buildings.get(b), q = g?.userData.site; if (!q) return; this.scene.remove(q.s); q.s.traverse(o => o.geometry?.dispose()); delete g.userData.site;
    g.traverse(o => { if (o.userData.done) { o.material.dispose(); o.material = o.userData.done; delete o.userData.done; } }); if (!g.userData.hut) g.userData.pop = 0.35;
  }
  dropBuilding(b) {
    if (NATURE[b.type]) { this.dirtyTrees = true; return; }
    const g = this.buildings.get(b); if (g) { for (const s of [g.userData.site?.s, g.userData.rig]) if (s) { this.scene.remove(s); s.traverse(o => o.geometry?.dispose()); } this.scene.remove(g); this.buildings.delete(b); if (g.userData.hut) { setWings(this.sim.buildings.filter(q => wings.includes(q))); this.plates.splice(this.plates.indexOf(g.userData.plate), 1); } } this.dirtyGrass = true;
  }

  // --- táblák -------------------------------------------------------------
  fieldsInit() {
    const k = new Kit(), rows = 20, p = [], ix = [];
    for (let r = 0; r <= rows; r++) for (let i = 0; i <= 2; i++) { const t = r / rows, e = 0.022 + 0.018 * Math.sin(t * Math.PI * 2 * 5 - Math.PI / 2); p.push(i / 2 - 0.5, e, t - 0.5); if (r < rows && i < 2) { const a = r * 3 + i; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals();
    this.soil = new THREE.InstancedMesh(g, patch(std({ vertexColors: false, roughness: 1 }), {
      key: 'soil', vpars: 'varying vec3 vW;', vert: 'vW = (instanceMatrix * vec4(position,1.0)).xyz;', fpars: 'varying vec3 vW;',
      frag: 'diffuseColor.rgb *= vColor * (0.8 + 0.4 * fract(sin(dot(floor(vW.xz*22.0), vec2(12.9,78.2)))*43758.5)) * (0.62 + 9.0 * clamp(vW.y - 0.016, 0.0, 0.05));',
    }), CELLS);
    this.soil.receiveShadow = true; this.soil.frustumCulled = false; this.soil.count = 0;
    this.soil.setColorAt(0, col('#fff')); this.scene.add(this.soil);
    this.cropG = {}; for (const c in cropGeo) { reseed(c.length * 37 + 1); this.cropG[c] = cropGeo[c](); }
    this.fv = new Map(); this.fieldT = 0;
    const s = this.sim; for (const f of s.fields) this.syncField(f);
    s.on('fieldNew', f => { this.syncField(f); this.dirtyGrass = this.dirtySoil = true; }).on('field', f => this.syncField(f)).on('tile', ({ f }) => this.syncField(f))
      .on('fieldGone', f => { const v = this.fv.get(f); if (v?.m) { this.scene.remove(v.m); v.m.dispose(); } if (v?.irr) this.scene.remove(v.irr); this.fv.delete(f); this.dirtyGrass = this.dirtySoil = true; });
    this.dirtySoil = true;
  }
  syncField(f) {
    let v = this.fv.get(f); if (!v) this.fv.set(f, v = {});
    const kind = f.crop || (f.stage === 'tarlo' && f.lastCrop) || null, dens = CROP_GRID[kind] - (this.q.crop < 1 && CROP_GRID[kind] > 3 ? 1 : 0);
    if (v.kind !== kind) {
      if (v.m) { this.scene.remove(v.m); v.m.geometry.dispose(); v.m.dispose(); v.m = null; }
      v.kind = kind;
      if (kind) {
        const n = dens * dens, g = this.cropG[kind].clone(), cnt = f.w * f.d * n;
        v.st = new THREE.InstancedBufferAttribute(new Float32Array(cnt * 3), 3); v.st.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aState', v.st);
        const m = v.m = new THREE.InstancedMesh(g, matCrop, cnt); m.customDepthMaterial = depthCrop; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; v.n = n;
        let q = 0;
        for (let t = 0; t < f.w * f.d; t++) for (let a = 0; a < dens; a++) for (let b = 0; b < dens; b++) {
          const i = f.i + t % f.w, j = f.j + (t / f.w | 0), s = i * 31 + j * 57 + a * 3.3 + b * 7.1, jit = 0.32 / dens;
          m.setMatrixAt(q++, compose(i - HALF + (a + 0.5) / dens + (hash(s, 1) - 0.5) * jit, 0.03, j - HALF + (b + 0.5) / dens + (hash(s, 2) - 0.5) * jit, hash(s, 3) * 6.28, 0.86 + hash(s, 4) * 0.3));
        }
        this.scene.add(m);
      }
    }
    if (kind) {
      const g = f.growth, size = 0.07 + 0.93 * smooth(0, 0.85, g), hp = f.stage === 'tarlo' ? 1 : clamp(f.health / 100 * (f.moist < 12 ? 0.8 : 1), 0.15, 1), stub = ['buza', 'kukorica', 'zab'].includes(kind) ? f.straw ? 0.27 : 0.17 : 0, a = v.st.array;
      for (let t = 0, q = 0; t < f.tiles.length; t++) {
        const s = f.tiles[t], sz = s === T_SOWN ? size : s === T_CUT ? stub : 0, rp = s === T_CUT ? 1 : g;
        for (let n = 0; n < v.n; n++) { a[q++] = sz; a[q++] = rp; a[q++] = hp; }
      }
      v.st.needsUpdate = true;
    }
    if (f.irrig && !v.irr) {
      const k = new Kit(); v.heads = [];
      for (let b = 1; b < f.d + 1; b += 2) for (let a = 1; a < f.w + 1; a += 2) { const x = Math.min(a, f.w - 0.5) - 0.0, z = Math.min(b, f.d - 0.5); k.rod([x, 0, z], [x, 0.62, z], 0.014, '#aeb6bb'); k.box(0.07, 0.03, 0.03, '#2b4a9b', x, 0.61, z); v.heads.push([f.i - HALF + x, 0.66, f.j - HALF + z]); }
      v.irr = mesh(k.build()); v.irr.position.set(f.i - HALF, 0, f.j - HALF); this.scene.add(v.irr);
    }
    this.dirtySoil = true;
  }
  syncSoil() {
    let n = 0; const dry = col('#a37f56'), wet = col('#5c3d29'), raw = col('#b08d62'), c = new THREE.Color();
    for (const f of this.sim.fields) {
      const rot = f.w >= f.d ? 0 : Math.PI / 2, m = f.moist / 100;
      for (let t = 0; t < f.tiles.length; t++) {
        const turned = f.tiles[t] !== T_RAW || f.stage === 'ures';
        this.soil.setMatrixAt(n, compose(tileX(f.i + t % f.w), 0.016, tileX(f.j + (t / f.w | 0)), rot, 1.002, turned ? 1 : 0.35));
        c.copy(turned ? dry : raw).lerp(wet, turned ? 0.15 + m * 0.75 : m * 0.45); this.soil.setColorAt(n++, c);
      }
    }
    this.soil.count = n; this.soil.instanceMatrix.needsUpdate = true; this.soil.instanceColor.needsUpdate = true;
  }

  // --- felhők, csapadék ---------------------------------------------------
  sky() {
    this.cloudMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, transparent: true, emissive: '#ffffff', emissiveIntensity: 0.12 });
    this.clouds = []; reseed(21);
    for (let i = 0; i < 11; i++) {
      const k = new Kit(), n = 5 + (i % 3);
      for (let q = 0; q < n; q++) { const t = q / (n - 1) - 0.5, r = 0.95 - Math.abs(t) * 0.8 + rnd() * 0.25; k.blob(r, '#ffffff', t * 4.2, r * 0.45 + rnd() * 0.15, (rnd() - 0.5) * 1.1, { det: 2, rough: 0.16, vary: 0, s: [1, 0.72, 1] }); }
      const m = new THREE.Mesh(k.geo(), this.cloudMat); m.castShadow = true; m.renderOrder = 5;
      m.userData = { x: ((i * 4) % 11) / 11 * 34 - 17, z: MID + (((i * 5) % 11) / 11 - 0.45) * (ROWS - 4), y: 7.4 + (i % 3) * 0.7, s: 0.8 + rnd() * 0.5, v: 0.35 + rnd() * 0.25, rank: i * 7 / 11 }; this.clouds.push(m); this.scene.add(m);
    }
    const make = (n, line) => {
      const p = [], e = [];
      for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * 27.6, y = Math.random(), z = MID + (Math.random() - 0.5) * (ROWS - 0.4); p.push(x, y, z); e.push(0); if (line) { p.push(x, y, z); e.push(1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(e, 1));
      const u = { uTime: U.uTime, uA: { value: 0 }, uPx: { value: 1 } };
      const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
        vertexShader: line
          ? 'attribute float aE; uniform float uTime; varying float vE; void main(){ vec3 p=position; float s=fract(p.y - uTime*(1.5+fract(p.x*7.3)*0.5)); p.y = s*8.6 + aE*0.42; p.x += (p.y)*0.06; vE=aE; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.0); }'
          : 'uniform float uTime,uPx; void main(){ vec3 p=position; float s=fract(p.y - uTime*(0.09+fract(p.x*7.3)*0.05)); p.y=s*8.6; p.x+=sin(uTime*0.8+position.z*3.0)*0.35; p.z+=cos(uTime*0.7+position.x*3.0)*0.35; vec4 v=modelViewMatrix*vec4(p,1.0); gl_PointSize = min(uPx*0.075/-v.z, uPx*0.011); gl_Position=projectionMatrix*v; }',
        fragmentShader: line ? 'varying float vE; uniform float uA; void main(){ gl_FragColor=vec4(0.82,0.9,1.0, uA*(0.12+0.5*(1.0-vE))); }' : 'uniform float uA; void main(){ float d=length(gl_PointCoord-0.5); gl_FragColor=vec4(vec3(1.0), uA*smoothstep(0.5,0.25,d)); }' });
      const o = line ? new THREE.LineSegments(g, m) : new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 6; o.visible = false; this.scene.add(o); return o;
    };
    this.showers = []; this.rain = make(this.q.rain * 1.8 | 0, true); this.snow = make(this.q.rain * 2.6 | 0, false);
  }

  lookNow() {                              // az évszakok lágyan mennek át egymásba
    const s = this.sim, t = (s.day % 12 + s.time) / 12, cur = LOOK[s.season], nxt = LOOK[(s.season + 1) % 4], k = smooth(0.78, 1, t) * 0.5, p = 0.5 + smooth(0, 0.18, t) * 0.5, prv = s.day < 12 ? cur : LOOK[(s.season + 3) % 4];
    const mix = f => { let a = f(cur); if (t < 0.18) a = blend(f(prv), a, p); return k ? blend(a, f(nxt), k) : a; };
    const blend = (a, b, q) => typeof a === 'number' ? lerp(a, b, q) : col(a).lerp(col(b), q);
    const T = LAND[map.land].tint, wash = c => { c.r *= T[0]; c.g *= T[1]; c.b *= T[2]; return c; };      // minden tájnak saját zöldje van
    return { top: col(mix(l => l.bg[0])), low: col(mix(l => l.bg[1])), ga: wash(col(mix(l => l.ga))), gb: wash(col(mix(l => l.gb))), la: col(mix(l => l.la)), lb: col(mix(l => l.lb)), leaf: mix(l => l.leaf), bloom: mix(l => l.bloom), snow: mix(l => l.snow) };
  }
  applySeason(k) {
    const n = this.lookNow(), c = this.look;
    for (const q in n) c[q] = typeof n[q] === 'number' ? lerp(c[q], n[q], k) : c[q].lerp(n[q], k);
    U.uGrassA.value.copy(c.ga); U.uGrassB.value.copy(c.gb); U.uLeafA.value.copy(c.la); U.uLeafB.value.copy(c.lb); U.uLeafSize.value = c.leaf; U.uBloom.value = c.bloom; U.uSnow.value = c.snow;
  }

  update(dt, simDt, cam, fx) {
    const w = this.sim.weather, k = 1 - Math.exp(-dt * 0.9);
    U.uTime.value += dt;
    const want = { napos: 0.25, hoseg: 0.05, felhos: 0.8, eso: 0.95, vihar: 1, ho: 0.85, jeg: 0.95 }[w];
    this.cloudy = lerp(this.cloudy, want, k); this.dark = lerp(this.dark, w === 'vihar' ? 1 : w === 'jeg' ? 0.75 : w === 'eso' ? 0.55 : w === 'ho' ? 0.2 : w === 'felhos' ? 0.18 : 0, k);
    this.rainAmt = lerp(this.rainAmt, w === 'eso' ? 0.75 : w === 'vihar' ? 1 : w === 'jeg' ? 0.55 : 0, k * 1.4); this.snowAmt = lerp(this.snowAmt, w === 'ho' ? 1 : this.sim.season === 3 ? 0.45 : 0, k * 1.2); this.wint.visible = U.uSnow.value > 0.55;      // télen mindig szállingózik
    U.uWind.value = lerp(U.uWind.value, w === 'vihar' ? 2.2 : w === 'jeg' ? 1.7 : w === 'eso' ? 1.0 : w === 'hoseg' ? 0.3 : 0.6, k); U.uWet.value = lerp(U.uWet.value, this.rainAmt, k * 0.5);
    this.applySeason(1 - Math.exp(-dt * 1.2));

    // napszak
    if (this.todMode === 'auto') this.tod = (this.tod + dt / 260) % 1;
    else { const goal = typeof this.todMode === 'number' ? this.todMode : { nap: 0.32, alkony: 0.745, ej: 0.88 }[this.todMode]; this.tod = lerp(this.tod, goal, 1 - Math.exp(-dt * 1.6)); }
    let a = SKY[0], b = SKY[1]; for (let i = 0; i < SKY.length - 1; i++) if (this.tod >= SKY[i][0]) { a = SKY[i]; b = SKY[i + 1]; }
    const t = smooth(0, 1, (this.tod - a[0]) / (b[0] - a[0])), mixc = (o, i) => o.set(a[i]).lerp(col(b[i]), t), el = lerp(a[1], b[1], t), az = lerp(a[2], b[2], t);
    this.night = lerp(a[8], b[8], t);
    const A = this.aim, near = A && A.dist < 38, sr = !near ? Math.hypot(edge.x1 - edge.x0, edge.z1 - edge.z0) / 2 + 0.2 : A.dist < 17 ? 14 : 22, tx = near ? Math.round(A.x / 2) * 2 : (edge.x0 + edge.x1) / 2, tz = near ? Math.round(A.z / 2) * 2 : (edge.z0 + edge.z1) / 2, sc = this.sun.shadow.camera;
    if (sc.right !== sr) { Object.assign(sc, { left: -sr, right: sr, top: sr, bottom: -sr }); sc.updateProjectionMatrix(); }
    this.sun.target.position.set(tx, 0, tz); this.sun.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(62).add(this.sun.target.position);
    mixc(this.sun.color, 3); this.sun.intensity = lerp(a[4], b[4], t) * (1 - this.dark * 0.62) * (w === 'hoseg' ? 1.06 : 1) * (1 - U.uSnow.value * 0.3);
    mixc(this.hemi.color, 5); mixc(this.hemi.groundColor, 6); this.hemi.intensity = lerp(a[7], b[7], t) * (1 - this.dark * 0.12) * (1 - U.uSnow.value * 0.1);
    this.flash = Math.max(0, (this.flash || 0) - dt * 3.2); this.hemi.intensity += this.flash * 3.5;
    const nite = col('#2b3164'), dk = Math.max(this.night * 0.88, this.dark * 0.36);
    this.bg.uTop.value.copy(this.look.top).lerp(nite, dk); this.bg.uLow.value.copy(this.look.low).lerp(col('#171a3c'), dk); this.dusk = smooth(0.62, 0.74, this.tod) * smooth(0.83, 0.77, this.tod) * (1 - this.dark); this.bg.uTop.value.lerp(col('#ffc18a'), this.dusk * 0.75); this.bg.uLow.value.lerp(col('#d8606c'), this.dusk * 0.7); this.bg.uTop.value.addScalar(this.flash * 0.25); U.uSky.value.copy(this.bg.uTop.value).lerp(WHITE, 0.72 * (1 - this.dusk * 0.6) * (1 - this.night * 0.8)); U.uSun.value.copy(this.sun.color).multiplyScalar(this.sun.intensity * (1 - this.night * 0.6));
    matGlow.emissiveIntensity = this.night * 2.6 + this.dark * 0.25; for (const l of this.lamps) l.intensity = this.night * 5.5;
    this.scene.environmentIntensity = lerp(0.42, 0.12, this.night) * (1 - this.dark * 0.25);

    // felhők: fentről áttetszők, alulról vattaszerűek
    const see = smooth(5.5, 13, cam.position.y); this.cloudMat.opacity = lerp(0.96, 0, see); this.cloudMat.color.set('#ffffff').lerp(col('#7c8399'), this.dark); this.cloudMat.depthWrite = see < 0.4;
    for (const c of this.clouds) {
      const u = c.userData; u.x += dt * u.v * (0.6 + U.uWind.value * 0.7); const x0 = Math.min(-16.5, edge.x0 + 4), x1 = Math.max(16.5, edge.x1 - 4); if (u.x > x1) { u.x = x0; u.z = (edge.z0 + edge.z1) / 2 + (Math.random() - 0.5) * (edge.z1 - edge.z0 - 4); }
      const fade = smooth(0, 4, Math.min(u.x - x0, x1 - u.x)), vis = clamp(this.cloudy * 7.6 - u.rank, 0, 1), s = u.s * fade * vis; c.visible = s > 0.02; c.scale.setScalar(Math.max(0.001, s)); c.position.set(u.x, u.y + Math.sin(U.uTime.value * 0.3 + u.rank) * 0.12, u.z);
    }
    this.rain.visible = this.rainAmt > 0.02; this.rain.material.uniforms.uA.value = this.rainAmt; this.snow.visible = this.snowAmt > 0.02; for (const [a, b] of this.showers) b.visible = a.visible; this.snow.material.uniforms.uA.value = this.snowAmt; this.snow.material.uniforms.uPx.value = innerHeight / Math.tan(cam.fov * Math.PI / 360);

    for (const [b, g] of this.buildings) {
      if (!b.left) g.userData.live?.(b, this.sim, dt, simDt > 0, fx);
      const q = g.userData.site; if (q) { const p = 1 - q.b.left / this.sim.siteDays(q.b); q.plane.constant = q.base + 0.06 + (q.h - q.base) * clamp(p * 1.03, 0, 1); if (simDt > 0 && Math.random() < dt * 3) fx.spawn('por', q.b.i - HALF + Math.random() * q.b.w, q.plane.constant, q.b.j - HALF + Math.random() * q.b.d, 0, 0.1, 0, 0.8); }
      g.userData.anim?.(U.uTime.value, dt, U.uWind.value, this.sim.season);
      if (g.userData.pop !== undefined) { const p = g.userData.pop = g.userData.pop + dt * 2.2; const e = p >= 1 ? 1 : 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2; g.scale.set(1, Math.max(0.01, e), 1).multiplyScalar(Math.min(1, 0.6 + p * 0.4)); if (p >= 1) { g.scale.setScalar(1); delete g.userData.pop; } }
    }
    // növekvő táblák ritkított frissítése
    this.fieldT -= dt; if (this.fieldT <= 0) { this.fieldT = 0.3; for (const f of this.sim.fields) if (f.stage === 'no') this.syncField(f); this.dirtySoil = true; }
    if (this.dirtySoil) { this.syncSoil(); this.dirtySoil = false; }
    const sh = this.shaken; if (sh && sh.t > 0) { sh.t = Math.max(0, sh.t - dt); compose(sh.x, height(sh.x, sh.z), sh.z, sh.r, sh.s); M4.compose(V, Q.premultiply(TILT.setFromAxisAngle(AX, Math.sin(sh.t * 34) * sh.t * 0.16)), S); sh.m.setMatrixAt(sh.i, M4); if (sh.m.all) this.treeKey = ''; else sh.m.instanceMatrix.needsUpdate = true; }
    if (this.dirtyTrees) { this.refreshTrees(); this.dirtyTrees = false; } this.cullTrees(cam);
    if (this.dirtyRoad) { this.paintRoads(); this.dirtyRoad = false; }
    if (this.dirtyGrass) { this.refreshGrass(); this.dirtyGrass = false; }
    if (this.sim.season !== 3 && simDt > 0) for (const f of this.sim.fields) if (f.irrig && f.pumpOn && f.moist < 73) for (const h of this.fv.get(f)?.heads || []) if (Math.random() < dt * 26) { const a = U.uTime.value * 2.4 + h[0], v = 0.7 + Math.random() * 0.7; fx.spawn('viz', h[0], h[1], h[2], Math.cos(a) * v, 1.5, Math.sin(a) * v); }
  }
}
export { streamInfo };
