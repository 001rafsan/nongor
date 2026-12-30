import * as THREE from "three";
import { copy, CRANE, loadBox, loadCrane, loadShip } from "../fleet";
import { loadTex } from "../mesh";
import { curve, flight, ss } from "../path";
import { Sea } from "../sea";
import { loadSky } from "../sky";
import type { Frame, Place } from "./types";
/** One box in the evening sun, high over the water. Time line: 0 it hangs there, 1 the doors open, 2 what is inside, 3 the long side. */
export async function boxPlace(r: THREE.WebGLRenderer, small: boolean): Promise<Place> {
  const [sky, box, crane, ship, foam, wake] = await Promise.all([loadSky(r, "gold"), loadBox(), loadCrane(), loadShip(), loadTex("foam", { repeat: true, aniso: 4 }), loadTex("wake")]);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 1, 0.2, 24000), sea = new Sea(sky, foam, wake, true); scene.environment = sky.env; sea.u.uWakeOn.value = 0; sea.u.uShipOn.value = 0; sea.mesh.receiveShadow = false; sea.mesh.position.y = -34;
  const far = copy(ship); far.position.set(-330, -34, -560); far.rotation.y = 1.15; far.traverse((o) => { o.castShadow = o.receiveShadow = false; }); scene.add(sky.mesh, sea.mesh, far);
  const hang = new THREE.Group(), sp = copy(crane.spreader); sp.position.y = 2.896; hang.add(box.group, sp); box.group.position.y = 0; scene.add(hang);
  const rope = new THREE.CylinderGeometry(0.02, 0.02, 60, 7), rm = new THREE.MeshStandardMaterial({ color: 0x3a3b3e, metalness: 0.6, roughness: 0.45 }); CRANE.ROPES.forEach(([x, y, z]) => [-0.33, 0.33].forEach((e) => { const c = new THREE.Mesh(rope, rm); c.position.set(x, 2.896 + z + 30, -y + e); hang.add(c); }));
  const sun = new THREE.DirectionalLight(new THREE.Color(1, 0.7, 0.42), 5.6), S = sun.shadow; sun.castShadow = true; S.mapSize.setScalar(small ? 1024 : 2048); S.camera.left = S.camera.bottom = -7.6; S.camera.right = S.camera.top = 7.6; S.camera.near = 1; S.camera.far = 60; S.bias = -0.0003; S.normalBias = 0.012; S.radius = 1.8; sun.position.copy(sky.sun).multiplyScalar(30).add(new THREE.Vector3(0, 1.6, 0)); sun.target.position.set(0, 1.6, 0); scene.add(sun, sun.target);
  const glow = new THREE.PointLight(0xffcf96, 0, 16, 1.5); glow.position.set(-0.5, 2.3, 8.6); box.group.add(glow);
  const fly = flight([
    [0, -9.6, 0.1, 17.4, -0.2, 2.3, 0.2, 36, 0.17, 0.02], [1, -4.6, 2.1, 14.6, 0.1, 1.75, 4, 33, 0.05, 0], [1.6, -2.3, 1.8, 11.8, 0.05, 1.55, 4, 32, 0.1, 0], [2, 0.3, 1.75, 9.9, 0, 1.45, 0, 36, 0.13, 0], [2.35, 1.2, 1.9, 10.6, 0, 1.45, 0, 36, 0.11, 0], [3, 15.6, 2.6, 6.6, 0, 1.9, -0.4, 42, 0, 0.09]],
    [[0, -13.5, 0.2, 24, 0, 1.5, 0, 38, 0, 0.13], [1, -6.6, 2.1, 20, 0, 1.5, 4, 36, 0, 0.14], [1.6, -3.2, 1.8, 16.4, 0, 1.55, 4, 34, 0, 0.14], [2, 0.4, 1.75, 14.4, 0, 1.45, 0, 34, 0, 0.13], [2.35, 1.5, 1.9, 15, 0, 1.45, 0, 34, 0, 0.13], [3, 23, 3, 11, 0, 1.6, 0, 44, 0, 0.1]]);
  const turn = curve([[0, -0.1], [1, 0.02], [2, 0], [3, 0.1]]), P: Record<string, THREE.Vector3> = {};
  // where the labels point, in the box's own measures
  const AT: Record<string, [number, number, number]> = { cast: [-1.14, 2.84, 6.0], lock: [0.36, 1.28, 6.18], seal: [-0.02, 2.3, 6.08], num: [0.62, 2.2, 6.12], cargo: [-0.35, 1.5, 5.62], floor: [-0.3, 0.17, 5.9], side: [1.22, 2.55, 0.3], rail: [1.2, 0.1, -2.4], grip: [1.0, 3.32, 5.9], leafIn: [-1.13, 1.45, 6.13], leafOut: [-1.68, 1.45, 6.93] }; for (const k in AT) P[k] = new THREE.Vector3();
  return {
    scene, camera, exposure: 0.95,
    before(rr, f) { sea.step(rr, f.t, f.t * 1.2); },
    frame(f: Frame) {
      const p = f.p; fly(camera, p, f.w, f.h, { x: f.lean.x * 1.6, y: f.lean.y * 1.6 }); hang.rotation.set(0.006 * Math.sin(f.t * 0.8), turn(p)[0] + 0.022 * Math.sin(f.t * 0.37), 0.008 * Math.sin(f.t * 0.66 + 1)); hang.position.set(0.05 * Math.sin(f.t * 0.41), 0.04 * Math.sin(f.t * 0.7), 0);
      const o = ss(0.55, 1.35, p) * (1 - ss(2.5, 2.9, p)); box.open(o * 2.18, ss(1.2, 1.9, p) * (1 - ss(2.5, 2.9, p)) * 2.12); glow.intensity = 46 * ss(1.1, 1.9, p) * (1 - ss(2.4, 2.8, p)); hang.updateMatrixWorld(); for (const k in AT) P[k].set(...AT[k]).applyMatrix4(hang.matrixWorld);
    },
    marks: () => P,
  };
}
