// Utófeldolgozás: a makett-hatás lelke. Mélységélesség egy menetben, halvány ragyogás, árnyalás, keretezés.
import * as THREE from 'three';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const LIN = `uniform float uNear,uFar; float lin(float d){ return uNear*uFar/(uFar - d*(uFar-uNear)); }
uniform float uFocus,uAper; float coc(float z){ float d = z-uFocus, r = uFocus*(d < 0.0 ? 0.2 : 0.08); return clamp(sign(d)*max(0.0, abs(d)-r)/z*uAper*(d < 0.0 ? 0.42 : 1.0), -0.6, 1.0); }`;

export class Post {
  constructor(r, q) {
    this.r = r; this.q = q; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.quad);
    const u = this.u = { tC: { value: null }, tD: { value: null }, tB: { value: null }, tG: { value: null }, uPx: { value: new THREE.Vector2() }, uNear: { value: 0.1 }, uFar: { value: 400 }, uFocus: { value: 30 }, uAper: { value: 1.4 }, uMax: { value: 9 }, uNight: { value: 0 }, uFade: { value: 0 }, uBars: { value: 0 }, uAspect: { value: 1 }, uSat: { value: 1.1 }, uWarm: { value: 0 }, tA: { value: null }, uTan: { value: new THREE.Vector2() }, uDusk: { value: 0 } };
    const mk = (fs, o = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false, ...o });
    // környezeti árnyékolás a mélységből: a tárgyak töve és a zugok sötétebbek, a talajhoz „odaülnek"
    this.mAo = mk(`varying vec2 vUv; uniform sampler2D tD; uniform vec2 uPx,uTan; ${LIN}
      vec3 at(vec2 uv){ vec2 s = vec2(textureSize(tD, 0)); uv = (floor(uv*s)+0.5)/s; float z = lin(texture2D(tD, uv).x); return vec3((uv*2.0-1.0)*uTan*z, z); }
      void main(){ vec3 p = at(vUv); vec3 a = at(vUv+vec2(uPx.x,0.0))-p, b = p-at(vUv-vec2(uPx.x,0.0)), c = at(vUv+vec2(0.0,uPx.y))-p, d = p-at(vUv-vec2(0.0,uPx.y));
        vec3 n = normalize(cross(abs(a.z)<abs(b.z)?a:b, abs(c.z)<abs(d.z)?c:d)); if (n.z > 0.0) n = -n;
        float R = 0.55, sr = min(0.09, R/(p.z*uTan.y*2.0)), rot = dot(mod(floor(gl_FragCoord.xy), 4.0), vec2(1.0, 4.0))/16.0*6.2832*2.236, o = 0.0;
        for (int i=0;i<8;i++){ float f = (float(i)+0.5)/8.0, t = rot + float(i)*2.39996; vec3 v = at(vUv + vec2(cos(t)*uTan.y/uTan.x, sin(t))*sr*f) - p; float q = dot(v,v); o += max(0.0, dot(v,n) - 0.012*p.z*0.1)/(q+0.02) * max(0.0, 1.0 - q/(R*R)); }
        gl_FragColor = vec4(vec3(clamp(1.0 - o*0.2, 0.0, 1.0)), 1.0); }`);
    const AO = `uniform sampler2D tA; float ao(vec2 uv, vec2 px){ uv = floor(uv/px+0.5)*px; return (texture2D(tA, uv+px).r + texture2D(tA, uv-px).r + texture2D(tA, uv+vec2(px.x,-px.y)).r + texture2D(tA, uv+vec2(-px.x,px.y)).r)*0.25; } vec3 shade(vec3 c, float a){ return c*mix(vec3(0.16,0.14,0.26), vec3(1.0), a); }`;
    this.mPre = mk(`varying vec2 vUv; uniform sampler2D tC,tD; uniform vec2 uPx; ${AO} ${LIN}
      void main(){ vec3 c = shade(texture2D(tC, vUv).rgb, ao(vUv, uPx)); gl_FragColor = vec4(min(c, vec3(6.0)), coc(lin(texture2D(tD, vUv).x))); }`);
    this.mDof = mk(`varying vec2 vUv; uniform sampler2D tB; uniform vec2 uPx; uniform float uMax;
      void main(){ vec4 c0 = texture2D(tB, vUv); float s0 = abs(c0.a)*uMax; vec3 col = c0.rgb; float tot = 1.0, cov = 0.0, r = 1.0;
        for (int i=1;i<TAPS;i++){ float fi=float(i); r = sqrt(fi/float(TAPS))*uMax; float a = fi*2.39996323; vec4 s = texture2D(tB, vUv + vec2(cos(a),sin(a))*uPx*r); float sz = abs(s.a)*uMax; if (s.a > c0.a) sz = min(sz, s0*2.0); float m = smoothstep(r-1.0, r+1.0, sz); col += mix(col/tot, s.rgb, m); tot += 1.0; cov += m; }
        gl_FragColor = vec4(col/tot, max(abs(c0.a), cov/float(TAPS))); }`, { defines: { TAPS: q.taps } });
    this.mBri = mk('varying vec2 vUv; uniform sampler2D tB; void main(){ vec3 c = texture2D(tB, vUv).rgb; float l = max(c.r,max(c.g,c.b)); gl_FragColor = vec4(c*smoothstep(1.1,2.4,l),1.0); }');
    const blur = d => mk(`varying vec2 vUv; uniform sampler2D tG; uniform vec2 uPx; void main(){ vec3 c = texture2D(tG,vUv).rgb*0.2; vec2 d = ${d}*uPx*2.0; c += (texture2D(tG,vUv+d*1.4).rgb+texture2D(tG,vUv-d*1.4).rgb)*0.2; c += (texture2D(tG,vUv+d*3.3).rgb+texture2D(tG,vUv-d*3.3).rgb)*0.13; c += (texture2D(tG,vUv+d*5.6).rgb+texture2D(tG,vUv-d*5.6).rgb)*0.07; gl_FragColor=vec4(c,1.0); }`);
    this.mH = blur('vec2(1.0,0.0)'); this.mV = blur('vec2(0.0,1.0)');
    this.mOut = mk(`varying vec2 vUv; uniform sampler2D tC,tD,tB,tG; uniform vec2 uPx; uniform float uNight,uFade,uBars,uAspect,uSat,uWarm,uDusk; ${AO} ${LIN}
      void main(){ vec3 c = shade(texture2D(tC, vUv).rgb, ao(vUv, uPx));
        #ifdef DOF
          vec4 b = texture2D(tB, vUv); float k = max(abs(coc(lin(texture2D(tD, vUv).x))), b.a); c = mix(c, b.rgb, smoothstep(0.05, 0.3, k)); c += texture2D(tG, vUv).rgb * (0.2 + 0.4*uNight + 0.25*uDusk);
        #endif
        float l = dot(c, vec3(0.2126,0.7152,0.0722)); c = mix(vec3(l), c, uSat); c *= mix(vec3(1.0), vec3(1.14, 1.0, 0.76), uWarm);
        l = dot(c, vec3(0.2126,0.7152,0.0722)); c *= mix(vec3(0.94,0.98,1.10), vec3(1.03,1.0,0.96), smoothstep(0.02, 0.45, l));      // hűvös árnyék, meleg fény
        vec2 q = (vUv-0.5)*vec2(min(uAspect,1.6)/1.6,1.0); c *= 1.0 - 0.34*smoothstep(0.28, 0.85, length(q));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        float bar = step(uBars*0.09, vUv.y) * step(uBars*0.09, 1.0-vUv.y); gl_FragColor.rgb *= bar * (1.0-uFade); }`, { toneMapped: true, defines: q.dof ? { DOF: 1 } : {} });
    this.rt = null; this.white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); this.white.needsUpdate = true;
  }
  size(w, h, pr) {
    for (const t of [this.rt, this.a, this.b, this.g1, this.g2, this.o]) t?.dispose(); this.rt?.depthTexture?.dispose();
    const W = Math.max(2, Math.round(w * pr)), H = Math.max(2, Math.round(h * pr)), T = THREE.HalfFloatType, o = { type: T, depthBuffer: false };
    this.rt = new THREE.WebGLRenderTarget(W, H, { type: T, samples: this.q.msaa }); this.rt.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType);
    this.o = new THREE.WebGLRenderTarget(W >> 1, H >> 1, { depthBuffer: false, format: THREE.RedFormat }); this.a = new THREE.WebGLRenderTarget(W >> 1, H >> 1, o); this.b = new THREE.WebGLRenderTarget(W >> 1, H >> 1, o); this.g1 = new THREE.WebGLRenderTarget(W >> 3, H >> 3, o); this.g2 = new THREE.WebGLRenderTarget(W >> 3, H >> 3, o);
    this.u.uMax.value = Math.max(3, H / 2 / 60); this.u.uAspect.value = w / h;
  }
  pass(m, to, px) { this.quad.material = m; if (px) this.u.uPx.value.set(1 / px.width, 1 / px.height); this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  setDof(on) { this.q.dof = on; this.mOut.defines = on ? { DOF: 1 } : {}; this.mOut.needsUpdate = true; }
  render(scene, cam) {
    const u = this.u; u.uNear.value = cam.near; u.uFar.value = cam.far;
    this.r.setRenderTarget(this.rt); this.r.render(scene, cam);
    this.calls = this.r.info.render.calls; this.tris = this.r.info.render.triangles;
    u.tC.value = this.rt.texture; u.tD.value = this.rt.depthTexture; u.uTan.value.set(1 / cam.projectionMatrix.elements[0], 1 / cam.projectionMatrix.elements[5]); if (this.q.ao === 0) u.tA.value = this.white; else { this.pass(this.mAo, this.o, this.o); u.tA.value = this.o.texture; }
    if (this.q.dof) {
      this.pass(this.mPre, this.a, this.o); u.tB.value = this.a.texture; this.pass(this.mDof, this.b, this.a);
      u.tB.value = this.b.texture; this.pass(this.mBri, this.g1); u.tG.value = this.g1.texture; this.pass(this.mH, this.g2, this.g1); u.tG.value = this.g2.texture; this.pass(this.mV, this.g1, this.g1); u.tG.value = this.g1.texture;
    }
    this.pass(this.mOut, null, this.o);
  }
}
