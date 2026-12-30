import * as THREE from "three";
/** Materials that look used: clouds of dirt, rust that runs down, contact shade from the models. All of them share one picture. */
export type Look = { color: [number, number, number]; metal?: number; rough?: number; dirt?: number; rust?: number; scale?: number; warp?: number; plates?: [number, number]; glow?: [number, number, number]; opacity?: number; side?: THREE.Side; skin?: { tex: THREE.Texture; half: 0 | 1 }; decal?: { tex: THREE.Texture; kind: "side" | "door"; ink: [number, number, number] }; env?: number };
export const shared = { grunge: { value: null as THREE.Texture | null } };
export const AO_END = `
  reflectedLight.indirectDiffuse *= vAo; reflectedLight.directDiffuse *= mix(1., vAo, .35); reflectedLight.directSpecular *= mix(1., vAo, .5);
  reflectedLight.indirectSpecular *= clamp(pow(clamp(dot(geometryNormal, geometryViewDir), 0., 1.) + vAo, exp2(-16. * material.roughness - 1.)) - 1. + vAo, 0., 1.);`;
export function paint(l: Look) {
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(...l.color), metalness: l.metal ?? 0, roughness: l.rough ?? 0.5, side: l.side ?? THREE.FrontSide, envMapIntensity: l.env ?? 1 });
  if (l.glow) { m.emissive.setRGB(...l.glow); } if (l.opacity) { m.transparent = true; m.opacity = l.opacity; m.depthWrite = false; }
  const u = { uGr: shared.grunge, uW: { value: new THREE.Vector4(l.dirt ?? 0.12, l.rust ?? 0, l.scale ?? 0.12, l.warp ?? 0) }, uPl: { value: new THREE.Vector2(...(l.plates ?? [0, 0])) }, uSkin: { value: l.skin?.tex ?? null }, uDecal: { value: l.decal?.tex ?? null }, uInk: { value: new THREE.Color(...(l.decal?.ink ?? [1, 1, 1])) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nattribute vec4 ao; varying float vAo; varying vec3 vOP, vON; ${l.skin ? "attribute vec2 uv; varying vec2 vSk;".replace("attribute vec2 uv; ", "") : ""}`).replace("#include <begin_vertex>", `#include <begin_vertex>\nvAo = ao.x; vOP = position; vON = normal; ${l.skin ? "vSk = uv;" : ""}`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying float vAo; varying vec3 vOP, vON; uniform sampler2D uGr; uniform vec4 uW; uniform vec2 uPl; ${l.skin ? "varying vec2 vSk; uniform sampler2D uSkin;" : ""} ${l.decal ? "uniform sampler2D uDecal; uniform vec3 uInk;" : ""}\nfloat dirt_, run_;`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        vec3 an = abs(vON); vec2 pu = an.y > max(an.x, an.z) ? vOP.xz : (an.x > an.z ? vOP.zy : vOP.xy); vec3 g1 = texture2D(uGr, pu * uW.z).rgb, g2 = texture2D(uGr, pu.yx * uW.z * 4.3 + .37).rgb; dirt_ = g1.r * .6 + g2.r * .4; run_ = texture2D(uGr, vec2(pu.x * uW.z * 2.1, -pu.y * uW.z * .9)).b * smoothstep(.42, .72, g1.r) * (1. - smoothstep(.5, .8, an.y)) * uW.y;
        ${l.skin ? `diffuseColor.rgb *= texture2D(uSkin, vec2(clamp(vSk.x, .001, .999) * .5 + ${l.skin.half ? ".5" : "0."}, vSk.y)).r;` : ""}
        ${l.decal?.kind === "side" ? `if (an.x > .25) { vec2 d = vec2((vOP.x > 0. ? -vOP.z : vOP.z) / 8.4 + .5, .5 - (vOP.y - 1.5) / 2.1); if (all(greaterThan(d, vec2(0.))) && all(lessThan(d, vec2(1.)))) diffuseColor.rgb = mix(diffuseColor.rgb, uInk, texture2D(uDecal, d).r * (.96 - .5 * smoothstep(.55, .8, g2.r))); }` : ""}
        ${l.decal?.kind === "door" ? `if (vON.z > .2) { vec2 d = vec2((vOP.x + .97) / .9, 1. - (vOP.y - 1.42) / .9); if (all(greaterThan(d, vec2(0.))) && all(lessThan(d, vec2(1.)))) diffuseColor.rgb = mix(diffuseColor.rgb, uInk, texture2D(uDecal, d).r * .95); }` : ""}
        diffuseColor.rgb *= 1. + (dirt_ - .5) * 2. * uW.x; diffuseColor.rgb *= 1. + (g2.g - .5) * .16 * step(.001, uW.x);
        ${l.plates ? `{ vec2 f = fwidth(pu) / uPl, a = abs(fract(pu / uPl + vec2(step(.5, fract(pu.y / uPl.y * .5)) * .5, 0.)) - .5); vec2 ln = smoothstep(.5 - .012 / uPl * 2. - f * 1.2, vec2(.5), a) * clamp(.03 / uPl / f, 0., 1.); diffuseColor.rgb *= 1. - .22 * max(ln.x, ln.y); }` : ""}
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.15, .05, .018), run_);`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (dirt_ - .5) * uW.x * 1.3 + run_ * .4, .03, 1.);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\nif (uW.w > 0.) normal = normalize(normal + (texture2D(uGr, pu * .045).rgb - .5) * uW.w + (g2 - .5) * uW.w * .25);`)
      .replace("#include <aomap_fragment>", AO_END);
  };
  m.customProgramCacheKey = () => [!!l.skin, l.skin?.half, l.decal?.kind, !!l.plates].join();
  return m;
}
