import * as THREE from "three";
import { SKY_GLSL, type Sky } from "./sky";
/** The sea. Real waves are many sine waves, and long ones run faster than short ones. Three square, repeating patches (240, 37 and 6 m)
 *  are drawn new for every picture, each the sum of 40 waves, and the water is put together from them. */
const N = 40, SIZES = [241, 37, 6.1], TURN = [0, 0.61, -1.07];
function waves(L: number, lo: number, hi: number, slope: number, wind: number, spread: number, seed: number) {
  let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, a: number[] = [], w: number[] = [], used = new Set<string>(); let sum = 0;
  while (w.length < N) {
    const n = lo * (hi / lo) ** ((w.length + rnd()) / N), t = wind + (rnd() + rnd() + rnd() - 1.5) * spread, i = Math.round(n * Math.cos(t)), j = Math.round(n * Math.sin(t)); if (!i && !j) continue; if (used.has(i + "," + j) && rnd() < 0.9) continue; used.add(i + "," + j);
    const k = (2 * Math.PI * Math.hypot(i, j)) / L, st = Math.hypot(i, j) ** -0.32; sum += (st * st) / 2; a.push(i, j, st / k, rnd() * 6.283); w.push(Math.sqrt(9.81 * k + 0.000074 * k * k * k));
  }
  const f = slope / Math.sqrt(sum); for (let i = 0; i < N; i++) a[i * 4 + 2] *= f; return { a, w };
}
export class Sea {
  u: Record<string, THREE.IUniform>; mesh: THREE.Mesh; private rt: THREE.WebGLRenderTarget[]; private set; private mat: THREE.ShaderMaterial; private quad = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); drift = 0;
  constructor(sky: Sky, foam: THREE.Texture, wake: THREE.Texture, small = false) {
    const ph = 2.2; this.set = [waves(SIZES[0], 2, 15, 0.062, ph, 1.5, 11), waves(SIZES[1], 2.6, 17, 0.094, ph - TURN[1], 2.0, 23), waves(SIZES[2], 2.6, 18, 0.12, ph - TURN[2], 2.8, 37)];
    const n = small ? 128 : 256;
    this.rt = SIZES.map(() => { const t = new THREE.WebGLRenderTarget(n, n, { count: 2, type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping }); t.textures.forEach((x) => { x.anisotropy = small ? 2 : 6; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; }); return t; });
    this.mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { w: { value: new Float32Array(N * 4) }, L: { value: 1 } }, vertexShader: `out vec2 q; void main(){ q = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`,
      fragmentShader: `precision highp float; in vec2 q; uniform vec4 w[${N}]; uniform float L; layout(location = 0) out vec4 a; layout(location = 1) out vec4 b;
        void main(){ float h = 0., J = 0.; vec2 d = vec2(0.), s = vec2(0.); for (int i = 0; i < ${N}; i++) { vec4 v = w[i]; vec2 k = v.xy * 6.2831853; float p = dot(k, q) + v.w, S = sin(p), C = cos(p); vec2 kk = k / L; vec2 dir = normalize(v.xy); h += v.z * C; d -= dir * v.z * S; s -= kk * v.z * S; J += length(kk) * v.z * C; }
          a = vec4(h, d, J); b = vec4(s, dot(s, s), J); }` });
    const tri = new THREE.BufferGeometry(); tri.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const m = new THREE.Mesh(tri, this.mat); m.frustumCulled = false; this.quad.add(m);
    this.u = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), uGlow: sky.u.uGlow, uSun: { value: sky.sun }, uSunCol: sky.u.uSunCol, uGain: sky.u.uGain, uYaw: sky.u.uYaw, uPic: sky.u.uPic, uGrade: sky.u.uGrade, dA: { value: this.rt[0].textures[0] }, dB: { value: this.rt[1].textures[0] }, sA: { value: this.rt[0].textures[1] }, sB: { value: this.rt[1].textures[1] }, sC: { value: this.rt[2].textures[1] }, uFoam: { value: foam }, uWake: { value: wake }, uDrift: { value: 0 }, uWakeOn: { value: 1 }, uTime: { value: 0 }, uCalm: { value: 1 }, uDeep: { value: new THREE.Color(0.004, 0.032, 0.062) }, uLit: { value: new THREE.Color(0.012, 0.15, 0.17) }, uShip: { value: new THREE.Vector4(0, 0, 1, 0) }, uShipOn: { value: 1 }, uFar: { value: 5200 } };
    const mat = new THREE.ShaderMaterial({ lights: true, uniforms: this.u,
      vertexShader: `#include <common>
        #include <shadowmap_pars_vertex>
        uniform sampler2D dA, dB, uWake; uniform float uDrift, uWakeOn, uCalm; uniform vec4 uShip; varying vec3 vW; varying vec2 vS; varying float vH;
        void main(){ vec3 p = (modelMatrix * vec4(position, 1.)).xyz; float r = distance(p, cameraPosition); vec2 q = p.xz - vec2(0., uDrift); float fa = 1. - smoothstep(260., 1500., r), fb = 1. - smoothstep(50., 240., r);
          vec3 a = textureLod(dA, q / ${SIZES[0].toFixed(1)}, 0.).xyz * fa; mat2 R = mat2(${Math.cos(TURN[1]).toFixed(5)}, ${Math.sin(TURN[1]).toFixed(5)}, ${(-Math.sin(TURN[1])).toFixed(5)}, ${Math.cos(TURN[1]).toFixed(5)}); vec3 b = textureLod(dB, (R * q) / ${SIZES[1].toFixed(1)}, 1.).xyz * fb; b.yz = b.yz * R;
          vec2 s = mat2(uShip.z, uShip.w, -uShip.w, uShip.z) * (p.xz - uShip.xy); vS = s; float w = 0.; if (uWakeOn > 0. && abs(s.x) < 128. && s.y > -128. && s.y < 598.) w = (textureLod(uWake, vec2(s.x / 256. + .5, (s.y + 170.) / 768.), 0.).b - .5) * 2.5 * uWakeOn;
          p.y += (a.x + b.x) * uCalm + w; p.xz += (a.yz * .9 + b.yz * .8) * uCalm; vH = a.x * uCalm + w * .6; vW = p; vec4 worldPosition = vec4(p, 1.); vec4 mvPosition = viewMatrix * worldPosition; gl_Position = projectionMatrix * mvPosition;
          #include <shadowmap_vertex>
        }`,
      fragmentShader: `#include <common>
        #include <packing>
        #include <lights_pars_begin>
        #include <shadowmap_pars_fragment>
        #include <shadowmask_pars_fragment>
        ${SKY_GLSL}
        uniform sampler2D sA, sB, sC, uFoam, uWake, uPic; uniform float uDrift, uWakeOn, uTime, uCalm, uShipOn, uFar; uniform vec3 uDeep, uLit; uniform vec4 uShip; varying vec3 vW; varying vec2 vS; varying float vH;
        vec3 skyAt(vec3 d){ float e = asin(clamp(d.y, 0., 1.)) / (PI_ * .25), q = atan(d.z, d.x) / (2. * PI_) + .5 - uYaw / (2. * PI_); vec3 c = textureLod(uPic, vec2(q, 1. - min(e, .99)), 0.).rgb; return grade(c * c * 3.) * uGain; }
        void main(){
          vec3 E = cameraPosition - vW; float r = length(E); vec3 V = E / r; vec2 q = vW.xz - vec2(0., uDrift);
          mat2 RB = mat2(${Math.cos(TURN[1]).toFixed(5)}, ${Math.sin(TURN[1]).toFixed(5)}, ${(-Math.sin(TURN[1])).toFixed(5)}, ${Math.cos(TURN[1]).toFixed(5)}), RC = mat2(${Math.cos(TURN[2]).toFixed(5)}, ${Math.sin(TURN[2]).toFixed(5)}, ${(-Math.sin(TURN[2])).toFixed(5)}, ${Math.cos(TURN[2]).toFixed(5)});
          vec4 a = texture2D(sA, q / ${SIZES[0].toFixed(1)}), b = texture2D(sB, RB * q / ${SIZES[1].toFixed(1)}), c = texture2D(sC, RC * q / ${SIZES[2].toFixed(1)}); vec3 big = texture2D(uFoam, q / 1730. + .2).rgb; float gust = .62 + .8 * smoothstep(.25, .8, big.b);
          vec2 sb = b.xy * RB, sc = c.xy * RC; vec2 s = (a.xy + (sb + sc) * gust) * uCalm; float var = (max(a.z - dot(a.xy, a.xy), 0.) + (max(b.z - dot(b.xy, b.xy), 0.) + max(c.z - dot(c.xy, c.xy), 0.)) * gust * gust) * uCalm * uCalm + .0011;
          vec3 wk = vec3(0., 0., .5); if (uWakeOn > 0. && abs(vS.x) < 127.5 && vS.y > -169.5 && vS.y < 597.) { vec2 t = vec2(vS.x / 256. + .5, (vS.y + 170.) / 768.); wk = texture2D(uWake, t).rgb; float hx = texture2D(uWake, t + vec2(1.4 / 256., 0.)).b - texture2D(uWake, t - vec2(1.4 / 256., 0.)).b, hy = texture2D(uWake, t + vec2(0., 1.4 / 768.)).b - texture2D(uWake, t - vec2(0., 1.4 / 768.)).b; vec2 g = vec2(hx, hy) * 2.5 / 2.8; s += (g * mat2(uShip.z, uShip.w, -uShip.w, uShip.z)) * .85; wk.rg *= uWakeOn; }
          vec3 Nn = normalize(vec3(-s.x, 1., -s.y)); float sg = sqrt(var), nv = max(dot(Nn, V), .02); if (dot(Nn, V) < .05) Nn = normalize(Nn + V * (.06 - dot(Nn, V)));
          float F = .02 + .98 * pow(1. - nv, 5. * exp(-2.69 * sg)) / (1. + 22.7 * pow(sg, 1.5)); vec3 R = reflect(-V, Nn); R.y = abs(R.y) + sg * .22; R = normalize(R);
          float sh = getShadowMask(); vec3 ref = soft(R, 1.2 + sg * 9.); 
          if (uShipOn > 0.) { mat2 M = mat2(uShip.z, uShip.w, -uShip.w, uShip.z); vec2 o = vS, dd = M * R.xz; vec3 ro = vec3(o.x, vW.y, o.y), rd = vec3(dd.x, R.y, dd.y), inv = 1. / rd, t0 = (vec3(-13., -2., -76.) - ro) * inv, t1 = (vec3(13., 21., 84.) - ro) * inv, mn = min(t0, t1), mx = max(t0, t1); float tn = max(max(mn.x, mn.y), mn.z), tf = min(min(mx.x, mx.y), mx.z);
            if (tf > max(tn, 0.) && tn > 0.) { float y = ro.y + rd.y * tn; vec3 h = y < 1. ? vec3(.16, .02, .015) : y < 7. ? vec3(.012, .03, .075) : vec3(.16, .11, .09); ref = mix(ref, h * (.55 + .9 * max(dot(vec3(sign(ro.x) * uShip.z, 0., 0.), uSun), 0.)), .82 * exp(-tn / 60.)); } }
          float amb = dot(soft(vec3(0., 1., 0.), 6.), vec3(.333)); vec3 body = uDeep * (.45 + 1.5 * amb); float up = clamp(vH * .5 + .5, 0., 1.); float thru = pow(max(dot(-V, normalize(uSun * vec3(1., .2, 1.))), 0.), 3.); body += uLit * (.05 + .16 * up + .55 * thru * up * smoothstep(0., .25, length(s))) * (.35 * amb + dot(uSunCol, vec3(.333)) * .16 * mix(.4, 1., sh)); body += uLit * vec3(1.6, 1.5, 1.35) * wk.g * (.22 * amb + .11 * dot(uSunCol, vec3(.333)) * mix(.45, 1., sh)) * (.55 + .7 * big.g);
          vec3 Hh = normalize(uSun + V); vec2 z = -Hh.xz / Hh.y + s; float v2 = max(var, .004) ; float D = exp(-.5 * dot(z, z) / v2) / (2. * PI_ * v2); vec3 glit = uSunCol * min(D * (.02 + .98 * pow(1. - max(dot(V, Hh), 0.), 5.)) / (4. * nv * pow(Hh.y, 4.)), 18.) * sh * .8 * smoothstep(-.02, .06, uSun.y);
          body *= mix(.42, 1., sh); ref *= mix(.72, 1., sh); vec3 col = body * (1. - F) + ref * F + glit;
          float m = wk.r; float cap = smoothstep(.30, .62, a.w + b.w * .8) * .55 * smoothstep(.45, .8, big.b) * uCalm; m = max(m, cap); if (m > .01) { float l = texture2D(uFoam, q / 31.).r * .6 + texture2D(uFoam, q.yx / 9.7 + .3).r * .4; float w = fwidth(l) * .6, mm = pow(m, 1.12) * .96; float f = smoothstep(1. - mm - w, 1. - mm + .34 + w, l) * smoothstep(0., .2, m); f = max(f, smoothstep(.7, 1.02, m) * .7 * smoothstep(.15, .5, l)); float gr = texture2D(uFoam, q / 2.9).g; vec3 white = vec3(.8, .86, .9) * (.5 + .75 * gr * gr + .25 * l) * (amb * .95 + uSunCol * .2 * max(dot(Nn, uSun), 0.) * sh); col = mix(col, white, f * .93); }
          vec3 far = normalize(vec3(-V.x, .012, -V.z)); float fog = 1. - exp(-pow(r / uFar, 1.7)); col = mix(col, skyAt(far), fog); gl_FragColor = vec4(col, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    const pos: number[] = [], ix: number[] = [], seg = small ? 160 : 256, rs: number[] = [0]; let r = 0, st = small ? 2.4 : 1.5; while (r < 16000) { if (r > 150) st *= 1.12; r += st; rs.push(r); }
    rs.forEach((q) => { for (let i = 0; i < seg; i++) { const t = (i / seg) * Math.PI * 2; pos.push(Math.cos(t) * q, 0, Math.sin(t) * q); } });
    for (let j = 0; j < rs.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + ((i + 1) % seg); ix.push(a, b, a + seg, b, b + seg, a + seg); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.renderOrder = 3;
  }
  /** Draws the three patches for this moment. */
  step(r: THREE.WebGLRenderer, t: number, drift: number) {
    this.u.uTime.value = t; this.u.uDrift.value = drift % (SIZES[0] * 1000); const old = r.getRenderTarget(), auto = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    this.set.forEach((s, k) => { const w = this.mat.uniforms.w.value as Float32Array; for (let i = 0; i < N; i++) { w[i * 4] = s.a[i * 4]; w[i * 4 + 1] = s.a[i * 4 + 1]; w[i * 4 + 2] = s.a[i * 4 + 2]; w[i * 4 + 3] = (s.a[i * 4 + 3] - s.w[i] * t) % 6.2831853; } this.mat.uniforms.L.value = SIZES[k]; r.setRenderTarget(this.rt[k]); r.render(this.quad, this.cam); });
    r.setRenderTarget(old); r.shadowMap.autoUpdate = auto;
  }
}
