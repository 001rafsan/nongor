import * as THREE from "three";
import { base } from "../base";
import { loadTex } from "./mesh";
import day from "@/art/sky-day.json"; import gold from "@/art/sky-gold.json"; import dusk from "@/art/sky-dusk.json";
export type Hour = "day" | "gold" | "dusk";
const DATA = { day, gold, dusk };
/** How each hour looks: how far the photo is turned, how bright it is, and the colour and strength of the sun. */
export const HOURS: Record<Hour, { yaw: number; gain: number; env: number; sun: [number, number, number]; power: number; el?: number; haze: number; grade: [number, number, number, number] }> = {
  day: { yaw: 2.95, gain: 1.15, env: 0.8, sun: [1, 0.9, 0.74], power: 5, el: 0.6, haze: 1, grade: [0.93, 1.02, 1.08, 1.3] },
  gold: { yaw: 2.05, gain: 1.9, env: 1.7, sun: [1, 0.66, 0.36], power: 5.6, el: 0.2, haze: 1.2, grade: [1.27, 1, 0.74, 1.32] },
  dusk: { yaw: 0.5, gain: 0.17, env: 0.2, sun: [0.6, 0.66, 1], power: 0.35, el: 0.55, haze: 1, grade: [0.8, 0.95, 1.2, 1.1] },
};
export type Sky = { hour: Hour; sun: THREE.Vector3; env: THREE.Texture; glow: THREE.DataTexture; u: Record<string, THREE.IUniform>; mesh: THREE.Mesh };
/** Shared by the sky and the sea: the light that comes from one direction. */
export const SKY_GLSL = /* glsl */ `
uniform sampler2D uGlow; uniform vec3 uSun, uSunCol; uniform float uGain, uYaw;
const float PI_ = 3.14159265;
uniform vec4 uGrade; vec3 grade(vec3 c){ float l = dot(c, vec3(.3, .55, .15)); return max(mix(vec3(l), c, uGrade.w), 0.) * uGrade.rgb; }
vec3 soft(vec3 d, float lod){ vec2 q = vec2(atan(d.z, d.x) / (2. * PI_) + .5, .5 - asin(clamp(d.y, -1., 1.)) / PI_); return textureLod(uGlow, q, lod).rgb; }
`;
async function glowTex(hour: Hour) {
  const im = await createImageBitmap(await (await fetch(`${base}/world/env-${hour}.webp`)).blob(), { colorSpaceConversion: "none" }), w = im.width, h = im.height, c = new OffscreenCanvas(w, h), x = c.getContext("2d", { willReadFrequently: true })!; x.drawImage(im, 0, 0);
  const s = x.getImageData(0, 0, w, h).data, o = new Uint16Array(w * h * 4), H = HOURS[hour], shift = Math.round((H.yaw / (2 * Math.PI)) * w), f = THREE.DataUtils.toHalfFloat;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = (j * w + ((i - shift) % w + w) % w) * 4, b = (j * w + i) * 4; for (let k = 0; k < 3; k++) o[b + k] = f((s[a + k] / 255) ** 2 * 14 * H.env); o[b + 3] = f(1); }
  const t = new THREE.DataTexture(o, w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export async function loadSky(r: THREE.WebGLRenderer, hour: Hour): Promise<Sky> {
  const H = HOURS[hour], D = DATA[hour], [pic, glow] = await Promise.all([loadTex(`sky-${hour}`, { mips: false }), glowTex(hour)]); pic.wrapS = THREE.RepeatWrapping;
  const az = D.az + H.yaw, el = H.el ?? D.el, sun = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
  const flip = new THREE.DataTexture(flipRows(glow), glow.image.width, glow.image.height, THREE.RGBAFormat, THREE.HalfFloatType); flip.mapping = THREE.EquirectangularReflectionMapping; flip.minFilter = flip.magFilter = THREE.LinearFilter; flip.needsUpdate = true;
  const gen = new THREE.PMREMGenerator(r), env = gen.fromEquirectangular(flip).texture; gen.dispose(); flip.dispose();
  const u = { uPic: { value: pic }, uGlow: { value: glow }, uSun: { value: sun }, uSunCol: { value: new THREE.Color(...H.sun).multiplyScalar(H.power) }, uGain: { value: H.gain }, uYaw: { value: H.yaw }, uReal: { value: new THREE.Vector3(Math.cos(D.el) * Math.cos(az), Math.sin(D.el), Math.cos(D.el) * Math.sin(az)) }, uInv: { value: new THREE.Matrix4() }, uTime: { value: 0 }, uGrade: { value: new THREE.Vector4(...H.grade) } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, depthWrite: false, depthFunc: THREE.LessEqualDepth,
    vertexShader: `uniform mat4 uInv; varying vec3 vD; void main(){ vec4 a = uInv * vec4(position.xy, 1., 1.); vD = a.xyz / a.w - cameraPosition; gl_Position = vec4(position.xy, 1., 1.); }`,
    fragmentShader: `${SKY_GLSL} uniform sampler2D uPic; uniform vec3 uReal; varying vec3 vD;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ vec3 d = normalize(vD); float e = asin(clamp(d.y, 0., 1.)) / (PI_ * .25); float q = atan(d.z, d.x) / (2. * PI_) + .5 - uYaw / (2. * PI_);
        vec3 c = textureLod(uPic, vec2(q, 1. - min(e, .998)), 0.).rgb; c = grade(c * c * 3.) * uGain; c = mix(c, soft(d, 2.) * uGain / 0.72 * 0.8, smoothstep(.86, 1., e));
        float s = max(dot(d, uReal), 0.); c += uSunCol * (pow(s, 900.) * .9 + pow(s, 60.) * .05 + pow(s, 9.) * .016);
        c += (hash(gl_FragCoord.xy) - .5) * .006 * (c + .1); gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5;
  mesh.onBeforeRender = (_r, _s, cam) => { u.uInv.value.copy((cam as THREE.PerspectiveCamera).projectionMatrixInverse).premultiply(cam.matrixWorld); };
  return { hour, sun, env, glow, u, mesh };
}
/** three.js wants the bottom row first when it builds the blurred surroundings. */
function flipRows(t: THREE.DataTexture) { const { width: w, height: h, data } = t.image as unknown as { width: number; height: number; data: Uint16Array }, o = new Uint16Array(data.length), n = w * 4; for (let j = 0; j < h; j++) o.set(data.subarray(j * n, j * n + n), (h - 1 - j) * n); return o; }
