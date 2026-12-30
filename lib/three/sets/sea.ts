import * as THREE from "three";
import { base } from "@/lib/base";
import { PORTS } from "@/lib/ports";
import { loadPlane, loadShip, spin } from "../fleet";
import { loadTex } from "../mesh";
import { curve, flight, ss } from "../path";
import { Sea } from "../sea";
import { loadSky } from "../sky";
import type { Frame, Place } from "./types";
/** Open water by day. Time line: 0 the ship from the bow, 1 straight from above with the plane over her, 2 from behind with the routes on the water, 3 a little further. */
export const SPEED = 8.5;
const MAP = { deg: 4.3, lon: 91.8, lat: 22.3, z: -235 };
export const onMap = (lon: number, lat: number) => new THREE.Vector3((((lon - MAP.lon + 540) % 360) - 180 < -215 ? lon - MAP.lon + 360 : ((lon - MAP.lon + 540) % 360) - 180) * MAP.deg, 2.2, MAP.z - (lat - MAP.lat) * MAP.deg * 1.12);
export async function seaPlace(r: THREE.WebGLRenderer, small: boolean): Promise<Place> {
  const [sky, ship, plane, foam, wake, land] = await Promise.all([loadSky(r, "day"), loadShip(), loadPlane(), loadTex("foam", { repeat: true, aniso: small ? 2 : 6 }), loadTex("wake", { aniso: 2 }), fetch(`${base}/world/land.bin`).then((x) => x.arrayBuffer())]);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 1, 24000), sea = new Sea(sky, foam, wake, small); scene.environment = sky.env; scene.add(sky.mesh, sea.mesh, ship, plane);
  const sun = new THREE.DirectionalLight(new THREE.Color(1, 0.9, 0.74), 5); sun.castShadow = true; const S = sun.shadow; S.mapSize.setScalar(small ? 2048 : 4096); S.camera.near = 10; S.camera.far = 620; S.bias = -0.0004; S.normalBias = 0.14; S.radius = 1.6; scene.add(sun, sun.target); const elev = sky.sun.y, flat = new THREE.Vector2(sky.sun.x, sky.sun.z).normalize();
  // ---- the map: a dot for every bit of land, lying on the water
  const L = new Uint16Array(land), n = L.length / 2, off = new Float32Array(n * 3), v = new THREE.Vector3(); for (let i = 0; i < n; i++) { v.copy(onMap((L[i * 2] / 65535) * 360 - 180, 90 - (L[i * 2 + 1] / 65535) * 180)); off.set([v.x, v.z, Math.hypot(v.x, v.z - MAP.z)], i * 3); }
  const dg = new THREE.InstancedBufferGeometry(), hex: number[] = []; for (let i = 0; i < 6; i++) hex.push(Math.cos((i * Math.PI) / 3), 0, -Math.sin((i * Math.PI) / 3)); dg.setAttribute("position", new THREE.Float32BufferAttribute(hex, 3)); dg.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]); dg.setAttribute("off", new THREE.InstancedBufferAttribute(off, 3));
  const show = { value: 0 }, clock = { value: 0 };
  const dots = new THREE.Mesh(dg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { show, clock }, vertexShader: `attribute vec3 off; uniform float show, clock; varying float a; void main(){ float d = off.z, w = smoothstep(d - 60., d + 40., show * 1100.); a = w * (.72 + .28 * sin(clock * 1.4 - d * .03)); float s = 1.75 * w * (1. + .8 * exp(-pow((show * 1100. - d) / 60., 2.))); vec4 p = viewMatrix * vec4(off.x + position.x * s, 2.2, off.y + position.z * s, 1.); a *= 1. - smoothstep(900., 1700., -p.z); gl_Position = projectionMatrix * p; }`, fragmentShader: `varying float a; void main(){ gl_FragColor = vec4(.82, .95, 1., min(1., a * 1.15));
    #include <colorspace_fragment>
    }` })); dots.frustumCulled = false; dots.renderOrder = 6; scene.add(dots);
  // ---- routes: light that runs from Chattogram to the ports
  const home = onMap(MAP.lon, MAP.lat), pts: Record<string, THREE.Vector3> = { ctg: home }, arcs = new THREE.Group(); scene.add(arcs);
  PORTS.forEach((p, i) => {
    const e = onMap(p.lon, p.lat), m = home.clone().lerp(e, 0.5); pts[p.id] = e; const D = home.distanceTo(e); m.y = 14 + D * 0.24; const c = new THREE.QuadraticBezierCurve3(home, m, e), g = new THREE.TubeGeometry(c, 60, 0.62, 5);
    const a = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { show, clock, at: { value: (D / 1100) * 0.6 + 0.12 }, k: { value: i * 0.37 } }, vertexShader: `varying float u; void main(){ u = uv.x; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`, fragmentShader: `varying float u; uniform float show, clock, at, k; void main(){ float g = smoothstep(at, at + .45, show); if (u > g) discard; float f = fract(clock * .16 + k) * 1.5; float h = exp(-pow((u - f) / .05, 2.)) + .55 * smoothstep(f - .34, f, u) * step(u, f); gl_FragColor = vec4(mix(vec3(1., .78, .5), vec3(1., .97, .9), h), (.42 + .58 * min(h, 1.)) * smoothstep(0., .03, g - u + .001));\n    #include <colorspace_fragment>\n    }` })); a.frustumCulled = false; a.renderOrder = 7; arcs.add(a);
  });
  const ringG = new THREE.RingGeometry(0, 1, 40); ringG.rotateX(-Math.PI / 2);
  [home, ...PORTS.map((p) => pts[p.id])].forEach((p, i) => { const q = new THREE.Mesh(ringG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { show, clock, d: { value: p.distanceTo(home) }, k: { value: i * 0.7 } }, vertexShader: `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, fragmentShader: `varying vec2 q; uniform float show, clock, d, k; void main(){ float r = length(q), f = fract(clock * .35 + k), a = smoothstep(.17, .13, r) * 1.6 + (1. - f) * smoothstep(.06, 0., abs(r - f)) + exp(-r * r * 14.) * .5; gl_FragColor = vec4(vec3(1., .86, .66) * a, 1.) * smoothstep(d / 1100. + .1, d / 1100. + .3, show); }` })); q.position.copy(p).setY(2.6); q.scale.setScalar(i ? 11 : 17); q.renderOrder = 7; scene.add(q); });
  // ---- moves
  const fly = flight([
    [0, -60, 20, -146, 0, 4, -34, 40, 0.1, 0.12], [0.45, -96, 96, -150, 2, 0, -12, 38, 0.04, 0], [1, 0, 330, 6, 0, 0, -4, 39, 0, 0], [1.35, 0, 318, 14, 0, 0, -8, 39, 0, 0], [2, -46, 92, 268, 8, 0, -250, 39, 0, -0.06], [2.6, -30, 96, 282, 8, 0, -262, 39, 0, -0.06], [3, 30, 88, 300, 6, 6, -300, 39, 0, -0.06]],
    [[0, -74, 24, -300, 4, 12, -20, 40, 0, 0.02], [0.45, -90, 130, -190, 2, 0, -12, 44, 0, -0.06], [1, 0, 440, 6, 0, 0, -4, 46, 0, 0], [1.35, 0, 425, 14, 0, 0, -8, 46, 0, 0], [2, -30, 150, 300, 6, 0, -200, 52, 0, 0.16], [2.6, -20, 154, 312, 6, 0, -210, 52, 0, 0.16], [3, 20, 140, 330, 6, 6, -260, 52, 0, 0.16]]);
  //                       x     y    z     yaw   roll
  const wing = curve([[0, -520, 150, 420, -0.5, 0.1], [0.4, -330, 120, 330, -0.42, 0.16], [0.82, -70, 84, 120, -0.18, 0.12], [1.1, 0, 82, 8, 0, 0], [1.32, 4, 84, -26, 0, 0], [1.7, 26, 105, -210, -0.05, -0.06], [2.1, 60, 118, -330, -0.1, -0.05], [2.6, 78, 122, -390, -0.1, -0.03], [3, 120, 135, -560, -0.16, -0.1]]);
  const high = curve([[0, Math.asin(elev)], [0.5, 0.75], [1, 1.08], [1.35, 1.02], [2, 0.7], [3, 0.55]]);
  return {
    scene, camera, exposure: 0.92,
    before(rr, f) { sea.step(rr, f.t, f.t * SPEED); },
    frame(f: Frame) {
      const p = f.p; fly(camera, p, f.w, f.h, f.lean); clock.value = f.t; show.value = ss(1.45, 2.25, p) * 1.05; dots.visible = arcs.visible = show.value > 0.002;
      ship.position.y = 0.28 * Math.sin(f.t * 0.62); ship.rotation.set(0.0052 * Math.sin(f.t * 0.55 + 0.6), 0, 0.011 * Math.sin(f.t * 0.43));
      const [x, y, z, yaw, rl] = wing(p); plane.position.set(x + Math.sin(f.t * 0.31) * 1.4, y + Math.sin(f.t * 0.47) * 1.1, z + Math.sin(f.t * 0.23) * 3); plane.rotation.set(0.035, yaw, rl + Math.sin(f.t * 0.37) * 0.012); spin(plane, f.t * 34);
      const e = high(p)[0]; sky.sun.set(Math.cos(e) * flat.x, Math.sin(e), Math.cos(e) * flat.y); const top = ss(0.3, 0.8, p) * (1 - ss(1.5, 1.9, p)), R = 104 + top * 40; if (Math.abs(S.camera.right - R) > 0.4) { S.camera.left = S.camera.bottom = -R; S.camera.right = S.camera.top = R; S.camera.updateProjectionMatrix(); }
      sun.target.position.set(0, 0, 0); sun.position.copy(sky.sun).multiplyScalar(320);
    },
    marks: () => pts,
  };
}
