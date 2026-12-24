// Utófeldolgozás: a makett-hatás lelke. Mélységélesség egy menetben, halvány ragyogás, árnyalás, keretezés.
import * as THREE from 'three';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const LIN = `uniform float uNear,uFar; float lin(float d){ return uNear*uFar/(uFar - d*(uFar-uNear)); }
uniform float uFocus,uAper; float coc(float z){ float r = uFocus*0.07; return clamp(sign(z-uFocus)*max(0.0, abs(z-uFocus)-r)/z*uAper, -1.0, 1.0); }`;

export class Post {
  constructor(r, q) {
    this.r = r; this.q = q; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.quad);
    const u = this.u = { tC: { value: null }, tD: { value: null }, tB: { value: null }, tG: { value: null }, uPx: { value: new THREE.Vector2() }, uNear: { value: 0.1 }, uFar: { value: 400 }, uFocus: { value: 30 }, uAper: { value: 1.4 }, uMax: { value: 9 }, uNight: { value: 0 }, uFade: { value: 0 }, uBars: { value: 0 }, uAspect: { value: 1 }, uSat: { value: 1.1 }, uWarm: { value: 0 } };
    const mk = (fs, o = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, ...o });
    this.mPre = mk(`varying vec2 vUv; uniform sampler2D tC,tD; ${LIN}
      void main(){ vec3 c = texture2D(tC, vUv).rgb; gl_FragColor = vec4(min(c, vec3(6.0)), coc(lin(texture2D(tD, vUv).x))); }`);
    this.mDof = mk(`varying vec2 vUv; uniform sampler2D tB; uniform vec2 uPx; uniform float uMax;
      void main(){ vec4 c0 = texture2D(tB, vUv); float s0 = abs(c0.a)*uMax; vec3 col = c0.rgb; float tot = 1.0, cov = 0.0, r = 1.0;
        for (int i=1;i<TAPS;i++){ float fi=float(i); r = sqrt(fi/float(TAPS))*uMax; float a = fi*2.39996323; vec4 s = texture2D(tB, vUv + vec2(cos(a),sin(a))*uPx*r); float sz = abs(s.a)*uMax; if (s.a > c0.a) sz = min(sz, s0*2.0); float m = smoothstep(r-1.0, r+1.0, sz); col += mix(col/tot, s.rgb, m); tot += 1.0; cov += m; }
        gl_FragColor = vec4(col/tot, max(abs(c0.a), cov/float(TAPS))); }`, { defines: { TAPS: q.taps } });
    this.mBri = mk('varying vec2 vUv; uniform sampler2D tB; void main(){ vec3 c = texture2D(tB, vUv).rgb; float l = max(c.r,max(c.g,c.b)); gl_FragColor = vec4(c*smoothstep(1.1,2.4,l),1.0); }');
    const blur = d => mk(`varying vec2 vUv; uniform sampler2D tG; uniform vec2 uPx; void main(){ vec3 c = texture2D(tG,vUv).rgb*0.2; vec2 d = ${d}*uPx*2.0; c += (texture2D(tG,vUv+d*1.4).rgb+texture2D(tG,vUv-d*1.4).rgb)*0.2; c += (texture2D(tG,vUv+d*3.3).rgb+texture2D(tG,vUv-d*3.3).rgb)*0.13; c += (texture2D(tG,vUv+d*5.6).rgb+texture2D(tG,vUv-d*5.6).rgb)*0.07; gl_FragColor=vec4(c,1.0); }`);
    this.mH = blur('vec2(1.0,0.0)'); this.mV = blur('vec2(0.0,1.0)');
    this.mOut = mk(`varying vec2 vUv; uniform sampler2D tC,tD,tB,tG; uniform float uNight,uFade,uBars,uAspect,uSat,uWarm; ${LIN}
      void main(){ vec3 c = texture2D(tC, vUv).rgb;
        #ifdef DOF
          vec4 b = texture2D(tB, vUv); float k = max(abs(coc(lin(texture2D(tD, vUv).x))), b.a); c = mix(c, b.rgb, smoothstep(0.05, 0.3, k)); c += texture2D(tG, vUv).rgb * (0.16 + 0.4*uNight);
        #endif
        float l = dot(c, vec3(0.2126,0.7152,0.0722)); c = mix(vec3(l), c, uSat); c *= mix(vec3(1.0), vec3(1.14, 1.0, 0.76), uWarm);
        vec2 q = (vUv-0.5)*vec2(min(uAspect,1.6)/1.6,1.0); c *= 1.0 - 0.34*smoothstep(0.28, 0.85, length(q));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        float bar = step(uBars*0.09, vUv.y) * step(uBars*0.09, 1.0-vUv.y); gl_FragColor.rgb *= bar * (1.0-uFade); }`, { toneMapped: true, defines: q.dof ? { DOF: 1 } : {} });
    this.rt = null;
  }
  size(w, h, pr) {
    for (const t of [this.rt, this.a, this.b, this.g1, this.g2]) t?.dispose(); this.rt?.depthTexture?.dispose();
    const W = Math.max(2, Math.round(w * pr)), H = Math.max(2, Math.round(h * pr)), T = THREE.HalfFloatType, o = { type: T, depthBuffer: false };
    this.rt = new THREE.WebGLRenderTarget(W, H, { type: T, samples: this.q.msaa }); this.rt.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
    this.a = new THREE.WebGLRenderTarget(W >> 1, H >> 1, o); this.b = new THREE.WebGLRenderTarget(W >> 1, H >> 1, o); this.g1 = new THREE.WebGLRenderTarget(W >> 3, H >> 3, o); this.g2 = new THREE.WebGLRenderTarget(W >> 3, H >> 3, o);
    this.u.uMax.value = Math.max(3, H / 2 / 60); this.u.uAspect.value = w / h;
  }
  pass(m, to, px) { this.quad.material = m; if (px) this.u.uPx.value.set(1 / px.width, 1 / px.height); this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  setDof(on) { this.q.dof = on; this.mOut.defines = on ? { DOF: 1 } : {}; this.mOut.needsUpdate = true; }
  render(scene, cam) {
    const u = this.u; u.uNear.value = cam.near; u.uFar.value = cam.far;
    this.r.setRenderTarget(this.rt); this.r.render(scene, cam);
    this.calls = this.r.info.render.calls; this.tris = this.r.info.render.triangles;
    u.tC.value = this.rt.texture; u.tD.value = this.rt.depthTexture;
    if (this.q.dof) {
      this.pass(this.mPre, this.a); u.tB.value = this.a.texture; this.pass(this.mDof, this.b, this.a);
      u.tB.value = this.b.texture; this.pass(this.mBri, this.g1); u.tG.value = this.g1.texture; this.pass(this.mH, this.g2, this.g1); u.tG.value = this.g2.texture; this.pass(this.mV, this.g1, this.g1); u.tG.value = this.g1.texture;
    }
    this.pass(this.mOut, null);
  }
}
