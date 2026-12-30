import * as THREE from "three";
/** A smooth curve through [t, ...values] that never overshoots, for every camera move and object. */
export function curve(keys: number[][]) {
  const n = keys.length, k = keys[0].length - 1, x = keys.map((q) => q[0]), M = keys.map(() => new Float64Array(k));
  for (let c = 0; c < k; c++) { const y = keys.map((q) => q[c + 1]), h = x.slice(1).map((v, i) => v - x[i]), d = h.map((v, i) => (y[i + 1] - y[i]) / v); for (let i = 1; i < n - 1; i++) if (d[i - 1] * d[i] > 0) { const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; M[i][c] = (a + b) / (a / d[i - 1] + b / d[i]); } }
  const o = new Array<number>(k);
  return (t: number) => { t = Math.min(x[n - 1], Math.max(x[0], t)); let i = 0; while (i < n - 2 && t > x[i + 1]) i++; const h = x[i + 1] - x[i], s = (t - x[i]) / h, s2 = s * s, s3 = s2 * s; for (let c = 0; c < k; c++) o[c] = (2 * s3 - 3 * s2 + 1) * keys[i][c + 1] + (s3 - 2 * s2 + s) * h * M[i][c] + (3 * s2 - 2 * s3) * keys[i + 1][c + 1] + (s3 - s2) * h * M[i + 1][c]; return o; };
}
export const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Keys: [t, eye xyz, target xyz, field of view, how far the picture is pushed right and up (part of the screen)] */
export function flight(wide: number[][], tall: number[][]) {
  const W = curve(wide), T = curve(tall), at = new THREE.Vector3(), up = new THREE.Vector3();
  return (cam: THREE.PerspectiveCamera, t: number, w: number, h: number, lean: { x: number; y: number } = { x: 0, y: 0 }) => {
    const k = 1 - ss(0.72, 1.35, w / h), a = [...W(t)], b = T(t), q = a.map((v, i) => mix(v, b[i], k)), D = Math.hypot(q[1 - 1] - q[3], q[1] - q[4], q[2] - q[5]);
    cam.position.set(q[0], q[1], q[2]); at.set(q[3], q[4], q[5]); const steep = Math.abs(at.y - cam.position.y) / D; up.set(0, 1 - ss(0.6, 0.97, steep), -ss(0.5, 0.97, steep)); cam.up.copy(up.lengthSq() < 0.01 ? up.set(0, 1, 0) : up.normalize());
    cam.lookAt(at); cam.translateX(lean.x * D * 0.018); cam.translateY(lean.y * D * 0.012); cam.lookAt(at); cam.fov = q[6]; cam.aspect = w / h; cam.setViewOffset(w, h, -q[7] * w, q[8] * h, w, h); cam.updateProjectionMatrix();
  };
}
