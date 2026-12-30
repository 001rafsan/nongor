import * as THREE from "three";
import { loadMesh, loadTex, type Piece } from "./mesh";
import { AO_END, paint, shared, type Look } from "./paint";
import crane from "@/art/crane.json"; import plane from "@/art/plane.json"; import ship from "@/art/ship.json"; import truck from "@/art/truck.json"; import boxInfo from "@/art/container.json";
const once = <T,>(f: () => Promise<T>) => { let p: Promise<T> | undefined; return () => (p ??= f()); };
export const grunge = once(async () => { shared.grunge.value = await loadTex("grunge", { repeat: true, aniso: 4 }); });
type Looks = Record<string, Look>;
function assemble(ps: Piece[], looks: Looks, cast = true) {
  const mats = new Map<string, THREE.Material>(), out: Record<string, THREE.Group> = {};
  for (const p of ps) {
    const key = looks[`${p.part}.${p.mat}`] ? `${p.part}.${p.mat}` : p.mat, l = looks[key]; if (!l) { console.warn("no look for", key); continue; }
    if (!mats.has(key)) mats.set(key, paint(l)); const g = (out[p.part] ??= new THREE.Group()), m = new THREE.Mesh(p.geo, mats.get(key)); m.castShadow = cast && !l.opacity; m.receiveShadow = true; m.name = p.mat; g.add(m);
  }
  return out;
}
/** Copies a group; geometry and materials stay shared. */
export const copy = (g: THREE.Group) => g.clone();
const NAVY: [number, number, number] = [0.012, 0.042, 0.115], ORANGE: [number, number, number] = [0.68, 0.075, 0.01];
export const COLORS = { orange: ORANGE, navy: NAVY, white: [0.72, 0.73, 0.72], maroon: [0.26, 0.026, 0.024], sky: [0.02, 0.15, 0.4], teal: [0.01, 0.15, 0.14], grey: [0.36, 0.38, 0.39], ochre: [0.78, 0.4, 0.03], green: [0.03, 0.17, 0.05] } as Record<string, [number, number, number]>;
// ------------------------------------------------------------------ the boxes of the stacks
export type Box = { x: number; y: number; z: number; c: keyof typeof COLORS | string; mark: number; below: number; turn?: boolean };
const L = 12.192, W = 2.438, H = 2.896;
function boxGeo() {
  const g = new THREE.BufferGeometry(), P: number[] = [], NN: number[] = [], T: number[] = [], U: number[] = [], F: number[] = [], I: number[] = [], A = [2048, 1536];
  const face = (o: number[], t: number[], b: number[], n: number[], w: number, h: number, r: number[], id: number) => { const k = P.length / 3; for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(...[0, 1, 2].map((q) => o[q] + t[q] * (i - 0.5) * w + b[q] * (j - 0.5) * h)); NN.push(...n); T.push(...t); U.push((r[0] + i * r[2]) / A[0], (r[1] + (1 - j) * r[3]) / A[1]); F.push(id, i, 1 - j); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  face([W / 2, H / 2, 0], [0, 0, -1], [0, 1, 0], [1, 0, 0], L, H, [0, 0, 2048, 487], 0); face([-W / 2, H / 2, 0], [0, 0, 1], [0, 1, 0], [-1, 0, 0], L, H, [0, 0, 2048, 487], 0);
  face([0, H / 2, L / 2], [1, 0, 0], [0, 1, 0], [0, 0, 1], W, H, [0, 897, 410, 487], 1); face([0, H / 2, -L / 2], [-1, 0, 0], [0, 1, 0], [0, 0, -1], W, H, [410, 897, 410, 487], 2); face([0, H, 0], [0, 0, -1], [-1, 0, 0], [0, 1, 0], L, W, [0, 487, 2048, 410], 3); face([0, 0, 0], [0, 0, -1], [1, 0, 0], [0, -1, 0], L, W, [0, 487, 2048, 410], 3);
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(NN, 3)); g.setAttribute("tan", new THREE.Float32BufferAttribute(T, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setAttribute("face", new THREE.Float32BufferAttribute(F, 3)); g.setIndex(I); return g;
}
const boxMat = once(async () => {
  const [, c, n, d] = await Promise.all([grunge(), loadTex("box-color", { aniso: 8 }), loadTex("box-normal", { aniso: 8 }), loadTex("marks", { aniso: 4 })]);
  const m = new THREE.MeshStandardMaterial({ roughness: 0.5 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { bC: { value: c }, bN: { value: n }, bD: { value: d }, uGr: shared.grunge });
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\nattribute vec3 tan, face; attribute vec4 info; varying vec2 vU; varying vec3 vF, vT, vBt; varying vec4 vI; varying float vY; varying vec3 vWp;`).replace("#include <begin_vertex>", `#include <begin_vertex>\nvU = uv; vF = face; vI = info; vY = position.y; vec3 tq = mat3(instanceMatrix) * tan, nq = mat3(instanceMatrix) * normal; vT = normalize(normalMatrix * tq); vBt = normalize(normalMatrix * cross(nq, tq)); vWp = (instanceMatrix * vec4(position, 1.)).xyz;`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec2 vU; varying vec3 vF, vT, vBt, vWp; varying vec4 vI; varying float vY; uniform sampler2D bC, bN, bD, uGr; vec3 nm_; float dirt_; float vAo;`)
      .replace("#include <color_fragment>", `vec3 bc = texture2D(bC, vU).rgb; nm_ = texture2D(bN, vU).rgb; bc *= bc; vec3 pc = vColor.rgb; vec2 gq = vF.x < .5 ? vec2(vF.y * 1.9, vF.z * .5) : vF.yz * .5; vec3 g1 = texture2D(uGr, gq + vI.w * vec2(7.31, 3.17)).rgb, g2 = texture2D(uGr, gq * 3.7 + vI.w * 5.1).rgb; dirt_ = g1.r * .55 + g2.r * .45; pc = mix(pc, vec3(dot(pc, vec3(.35, .5, .15))) * 1.15 + .02, (.1 * g1.r + .09 * vI.w)); pc *= .8 + .42 * dirt_;
        if (vF.x < .5) { float k = floor(vI.x + .5); vec2 cell = vec2(mod(k, 2.), floor(k / 2.)); vec2 dq = clamp(vF.yz, .003, .997); float ink = texture2DGradEXT(bD, (cell + dq * vec2(1., .949)) * vec2(.5, .25), dFdx(vF.yz) * vec2(.5, .2373), dFdy(vF.yz) * vec2(.5, .2373)).r; float lum = dot(vColor.rgb, vec3(.3, .55, .15)); vec3 ik = lum > .45 ? (vI.x > 6.5 ? vec3(.03, .16, .4) : vec3(.72, .1, .02)) : vec3(.78); pc = mix(pc, ik, ink * (.93 - .55 * smoothstep(.55, .8, g2.r))); }
        float run = texture2D(uGr, vec2(gq.x * 1.4 + vI.w * 3., gq.y * 1.2)).b * smoothstep(.45, .75, g1.r) * step(vF.x, 2.5); pc = mix(pc, vec3(.13, .045, .018), run * .55); diffuseColor.rgb = mix(bc * .9, bc * pc, smoothstep(.3, .7, nm_.b));
        float dep = vF.x > 2.5 ? 0. : vI.y + (${H.toFixed(3)} - vY); vAo = vF.x > .5 && vF.x < 2.5 ? mix(.2, 1., exp(-dep * vI.z)) : mix(.62, 1., exp(-dep * .05)); vAo *= vF.x > 2.5 ? 1. : .82 + .18 * smoothstep(0., .25, vY) * smoothstep(0., .12, ${H.toFixed(3)} - vY + .02);`)
      .replace("#include <roughnessmap_fragment>", `float roughnessFactor = clamp(mix(.38, .46 + (dirt_ - .5) * .5, smoothstep(.3, .7, nm_.b)), .1, 1.);`)
      .replace("#include <normal_fragment_maps>", `vec2 nq_ = nm_.rg * 2. - 1.; normal = normalize(vT * nq_.x + vBt * nq_.y + normal * sqrt(max(1. - dot(nq_, nq_), .05)));`)
      .replace("#include <aomap_fragment>", AO_END).replace(/texture2DGradEXT/g, "textureGrad");
  };
  return m;
});
export const stacks = async (list: Box[]) => {
  const m = await boxMat(), g = boxGeo(), info = new Float32Array(list.length * 4), me = new THREE.InstancedMesh(g, m, list.length), M = new THREE.Matrix4(), R = new THREE.Matrix4().makeRotationY(Math.PI), c = new THREE.Color(); let s = 5; const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  list.forEach((b, i) => { M.makeTranslation(b.x, b.y, b.z); if (b.turn) M.multiply(R); me.setMatrixAt(i, M); me.setColorAt(i, c.setRGB(...(COLORS[b.c] ?? COLORS.grey))); info.set([b.mark, b.below, 0.16, rnd()], i * 4); });
  g.setAttribute("info", new THREE.InstancedBufferAttribute(info, 4)); me.castShadow = me.receiveShadow = true; me.computeBoundingSphere(); return me;
};
const KINDS: [string, number, number][] = [["orange", 0, 22], ["orange", 1, 6], ["navy", 0, 12], ["navy", 1, 5], ["white", 7, 8], ["white", 0, 4], ["maroon", 3, 9], ["sky", 2, 10], ["teal", 5, 8], ["grey", 4, 6], ["ochre", 6, 5], ["green", 4, 3]];
export const pick = (r: number) => { let q = r * KINDS.reduce((a, k) => a + k[2], 0); for (const k of KINDS) if ((q -= k[2]) <= 0) return k; return KINDS[0]; };
function cargo(): Box[] {
  let s = 90210; const rnd = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646, out: Box[] = [], tiers = [4, 5, 5, 5, 5, 4, 3, 2];
  ship.BAYS.forEach(([y, n], b) => { for (let r = 0; r < n; r++) { const e = Math.min(r, n - 1 - r), t = Math.max(1, tiers[b] - (rnd() < 0.3 ? 1 : 0) - (e === 0 && rnd() < 0.35 ? 1 : 0)); for (let i = 0; i < t; i++) { const k = pick(rnd()); out.push({ x: (r - (n - 1) / 2) * ship.ROW, y: ship.HATCH + 0.07 + i * (H + 0.016), z: -y, c: k[0], mark: k[1], below: (t - 1 - i) * H, turn: rnd() < 0.5 }); } } });
  return out;
}
// ------------------------------------------------------------------ ship: 0 = water line
export const loadShip = once(async () => {
  const [ps] = await Promise.all([loadMesh("ship"), grunge()]), W_: [number, number, number] = [0.78, 0.79, 0.77];
  const g = assemble(ps, { hull: { color: [0.01, 0.034, 0.1], rough: 0.36, dirt: 0.2, rust: 0.5, scale: 0.05, warp: 0.05, plates: [9.6, 2.5] }, boot: { color: [0.3, 0.024, 0.016], rough: 0.5, dirt: 0.3, rust: 0.35, scale: 0.06, warp: 0.05, plates: [9.6, 2.5] }, deck: { color: [0.25, 0.05, 0.026], rough: 0.72, dirt: 0.35, scale: 0.09, plates: [6, 2.4] }, white: { color: W_, rough: 0.42, dirt: 0.07, rust: 0.4, scale: 0.13 }, rail: { color: W_, rough: 0.5, dirt: 0.05 }, glass: { color: [0.012, 0.022, 0.03], metal: 0.1, rough: 0.06, dirt: 0 }, steel: { color: [0.3, 0.31, 0.32], metal: 0.55, rough: 0.48, dirt: 0.2, rust: 0.3, scale: 0.3 }, hatch: { color: [0.22, 0.046, 0.026], rough: 0.62, dirt: 0.3, rust: 0.4 }, dark: { color: [0.03, 0.031, 0.034], rough: 0.6, dirt: 0.2 }, orange: { color: [0.88, 0.17, 0.02], rough: 0.34, dirt: 0.08, scale: 0.3 }, mark: { color: [0.82, 0.82, 0.8], rough: 0.5, dirt: 0.16, rust: 0.25 }, rope: { color: [0.5, 0.42, 0.28], rough: 0.95, scale: 0.6 }, logo: { color: ORANGE, rough: 0.4 }, lash: { color: [0.4, 0.41, 0.42], metal: 0.6, rough: 0.45 }, green: { color: [0.02, 0.2, 0.085], rough: 0.5, dirt: 0.12, scale: 0.2 } });
  const s = new THREE.Group(), body = g.main; body.position.y = -8; body.children.forEach((m) => { if (["lash", "rail"].includes(m.name)) m.castShadow = m.name === "rail"; }); body.add(await stacks(cargo())); s.add(body); return s;
});
// ------------------------------------------------------------------ plane: nose to -z
export const loadPlane = once(async () => {
  const [ps, skin] = await Promise.all([loadMesh("plane"), loadTex("skin", { aniso: 8 }), grunge()]);
  const g = assemble(ps, { body: { color: [0.8, 0.81, 0.82], rough: 0.26, dirt: 0.035, scale: 0.05, skin: { tex: skin, half: 0 } }, wing: { color: [0.52, 0.54, 0.57], rough: 0.36, metal: 0.15, dirt: 0.07, scale: 0.08, skin: { tex: skin, half: 1 } }, fin: { color: ORANGE, rough: 0.26, dirt: 0.05, scale: 0.08 }, pod: { color: NAVY, rough: 0.24, dirt: 0.06 }, chrome: { color: [0.8, 0.81, 0.83], metal: 1, rough: 0.17, dirt: 0.05 }, hot: { color: [0.32, 0.27, 0.23], metal: 1, rough: 0.36, dirt: 0.25, scale: 0.5 }, dark: { color: [0.02, 0.022, 0.026], rough: 0.6 }, glass: { color: [0.008, 0.012, 0.018], metal: 0.2, rough: 0.05, dirt: 0 }, name: { color: NAVY, rough: 0.28, dirt: 0.04 }, mark: { color: [0.85, 0.85, 0.84], rough: 0.3 }, red: { color: [0.8, 0.02, 0.01], glow: [2.5, 0.05, 0.02] }, green: { color: [0, 0.5, 0.15], glow: [0.02, 2, 0.5] }, belly: { color: [0.44, 0.46, 0.49], rough: 0.38, dirt: 0.14 }, fan: { color: [0.13, 0.135, 0.15], metal: 0.75, rough: 0.34 } });
  const p = new THREE.Group(); p.add(g.main); plane.ENG.forEach(([x, y, z], i) => { const f = copy(g.fan); f.name = "fan" + i; f.position.set(x, z, -(y + 0.95)); p.add(f); }); p.rotation.order = "YXZ"; return p;
});
export const spin = (p: THREE.Group, a: number) => { for (let i = 0; i < 2; i++) { const f = p.getObjectByName("fan" + i); if (f) f.rotation.z = a; } };
// ------------------------------------------------------------------ the one box with doors that open: 0 = its underside
export type Door = { group: THREE.Group; open: (l: number, r: number) => void };
const boxLooks = async (c: [number, number, number], ink: [number, number, number]): Promise<Looks> => { const [side, door] = await Promise.all([loadTex("side", { aniso: 8 }), loadTex("door", { aniso: 8 })]); return { paint: { color: c, rough: 0.44, dirt: 0.16, rust: 0.5, scale: 0.22, decal: { tex: side, kind: "side", ink } }, "doorR.paint": { color: c, rough: 0.44, dirt: 0.14, rust: 0.35, scale: 0.3, decal: { tex: door, kind: "door", ink } }, "doorL.paint": { color: c, rough: 0.44, dirt: 0.14, rust: 0.35, scale: 0.3 }, cast: { color: c, rough: 0.55, dirt: 0.3, rust: 0.9, scale: 0.7 }, inside: { color: [0.42, 0.43, 0.41], rough: 0.65, dirt: 0.2, scale: 0.3 }, floor: { color: [0.24, 0.13, 0.06], rough: 0.65, dirt: 0.3, scale: 0.5 }, zinc: { color: [0.55, 0.56, 0.57], metal: 0.85, rough: 0.36, dirt: 0.25, rust: 0.5, scale: 1.1 }, rubber: { color: [0.018, 0.018, 0.02], rough: 0.8 }, plate: { color: [0.6, 0.6, 0.58], metal: 0.6, rough: 0.4 }, hole: { color: [0.012, 0.01, 0.009], rough: 1 }, carton: { color: [0.56, 0.33, 0.165], rough: 0.88, dirt: 0.12, scale: 0.8 }, tape: { color: [0.55, 0.4, 0.23], rough: 0.32 }, pallet: { color: [0.42, 0.28, 0.16], rough: 0.9, dirt: 0.3, scale: 1 }, sign: { color: [0.9, 0.3, 0.03], rough: 0.4 } }; };
const doorBox = async (c: [number, number, number], ink: [number, number, number]): Promise<Door> => {
  const [ps, looks, pic] = await Promise.all([loadMesh("container"), boxLooks(c, ink), loadTex("plate", { srgb: true, aniso: 4 }), grunge()]), g = assemble(ps, looks), b = new THREE.Group(); b.add(g.shell, g.cargo, g.doorL, g.doorR);
  const at = (k: "doorL_" | "doorR_") => { const [x, y, z] = boxInfo.PIV[k]; return new THREE.Vector3(x, z, -y); }; g.doorL.position.copy(at("doorL_")); g.doorR.position.copy(at("doorR_"));
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.158), new THREE.MeshStandardMaterial({ map: pic, metalness: 0.5, roughness: 0.42, side: THREE.DoubleSide })); (pl.geometry.attributes.uv.array as Float32Array).forEach((v, i, a) => { if (i % 2) a[i] = 1 - v; }); pl.position.set(0.63, 0.62, -0.02); g.doorL.add(pl);
  return { group: b, open: (l, r) => { g.doorL.rotation.y = -l; g.doorR.rotation.y = r; } };
};
export const loadBox = once(() => doorBox(ORANGE, [0.84, 0.84, 0.82])); export const loadBlueBox = once(() => doorBox([0.02, 0.085, 0.24], [0.84, 0.84, 0.82]));
// ------------------------------------------------------------------ crane, trolley, spreader
export const loadCrane = once(async () => { const [ps] = await Promise.all([loadMesh("crane"), grunge()]); return assemble(ps, { red: { color: [0.6, 0.055, 0.02], rough: 0.42, dirt: 0.16, rust: 0.4, scale: 0.08 }, white: { color: [0.75, 0.76, 0.74], rough: 0.45, dirt: 0.12, rust: 0.3 }, steel: { color: [0.36, 0.37, 0.38], metal: 0.7, rough: 0.42, dirt: 0.25, rust: 0.3, scale: 0.5 }, dark: { color: [0.03, 0.031, 0.034], rough: 0.6 }, rail: { color: [0.72, 0.45, 0.04], rough: 0.5 }, glass: { color: [0.01, 0.02, 0.03], metal: 0.1, rough: 0.06, dirt: 0 }, mark: { color: [0.86, 0.86, 0.84], rough: 0.5 }, yellow: { color: [0.84, 0.44, 0.015], rough: 0.44, dirt: 0.22, rust: 0.7, scale: 0.35 }, black: { color: [0.02, 0.02, 0.022], rough: 0.55, dirt: 0.3, scale: 0.4 }, lamp: { color: [1, 0.95, 0.85], glow: [14, 12.5, 10] }, green: { color: [0.03, 0.25, 0.12], rough: 0.5 } }); });
export const CRANE = crane;
// ------------------------------------------------------------------ truck and trailer: front axle at 0, forward = -z
export type Truck = { group: THREE.Group; wheels: THREE.Object3D[]; mats: Record<string, THREE.MeshStandardMaterial> };
export const loadTruck = once(async (): Promise<Truck> => {
  const [ps] = await Promise.all([loadMesh("truck"), grunge()]), g = assemble(ps, { cab: { color: [0.84, 0.85, 0.86], rough: 0.2, dirt: 0.045, scale: 0.3 }, trim: { color: [0.026, 0.027, 0.03], rough: 0.5, dirt: 0.12, scale: 0.6 }, glass: { color: [0.008, 0.012, 0.016], metal: 0.15, rough: 0.04, dirt: 0 }, chrome: { color: [0.82, 0.83, 0.85], metal: 1, rough: 0.13, dirt: 0.04 }, lens: { color: [0.9, 0.95, 1], rough: 0.04, opacity: 0.22, dirt: 0 }, lamp: { color: [1, 0.96, 0.88], glow: [9, 8.4, 7.2] }, amber: { color: [1, 0.36, 0.02], glow: [1.6, 0.45, 0.02] }, red: { color: [0.75, 0.015, 0.01], glow: [1.5, 0.02, 0.01] }, frame: { color: [0.045, 0.05, 0.058], metal: 0.2, rough: 0.5, dirt: 0.25, scale: 0.6 }, tank: { color: [0.62, 0.63, 0.65], metal: 0.9, rough: 0.28, dirt: 0.12, scale: 0.6 }, tyre: { color: [0.017, 0.017, 0.018], rough: 0.88, dirt: 0.3, scale: 0.9 }, rim: { color: [0.66, 0.67, 0.69], metal: 0.85, rough: 0.3, dirt: 0.2, scale: 0.9 }, trailer: { color: NAVY, rough: 0.46, dirt: 0.25, rust: 0.4, scale: 0.3 }, plate: { color: [0.8, 0.8, 0.76], rough: 0.5 }, logo: { color: NAVY, rough: 0.35 }, accent: { color: ORANGE, rough: 0.35 }, steel: { color: [0.4, 0.41, 0.42], metal: 0.8, rough: 0.4, dirt: 0.2, scale: 0.6 }, hazard: { color: [0.85, 0.5, 0.02], rough: 0.5 } });
  const t = new THREE.Group(), wheels: THREE.Object3D[] = []; t.add(g.cab, g.trailer); [...truck.WHEELS, ...truck.TWHEELS].forEach(([x, y, z, s]) => { const w = new THREE.Group(), i = copy(g.wheel); w.position.set(x, z, -y); w.rotation.y = s > 0 ? 0 : Math.PI; w.add(i); i.userData.s = s; t.add(w); wheels.push(i); });
  const mats: Truck["mats"] = {}; t.traverse((o) => { if (o instanceof THREE.Mesh) mats[o.name] = o.material; }); return { group: t, wheels, mats };
});
/** The box stands here on the trailer. */
export const BED = { y: 1.24, z: 8.116 };
export const roll = (t: Truck, d: number) => t.wheels.forEach((w) => { w.rotation.x = (-d / 0.51) * w.userData.s; });
