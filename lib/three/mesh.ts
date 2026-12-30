import * as THREE from "three";
import { base } from "../base";
/** Reads the packed models written by art/pack.py. */
export type Piece = { part: string; mat: string; geo: THREE.BufferGeometry };
type Head = { part: string; mat: string; v: number; i: number; lo: number[]; sz: number[]; p: number; n: number; a: number; uv?: number; ul?: number[]; us?: number[]; ix: number; iy: number };
export async function loadMesh(name: string): Promise<Piece[]> {
  const r = await fetch(`${base}/world/${name}.mesh`); if (!r.ok) throw new Error(name);
  const buf = await new Response(r.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(), n = new DataView(buf).getUint32(0, true), head: Head[] = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), b = new Uint8Array(buf, 4 + n);
  /** One column of whole numbers; `sum` turns the stored differences back into values. */
  const col = (at: number, count: number, k: number, c: number, sum = true) => { const o = new Uint16Array(count), lo = at + c * count, hi = lo + count * k; let s = 0; for (let i = 0; i < count; i++) { const d = b[lo + i] | (b[hi + i] << 8); s = sum ? (s + d) & 65535 : d; o[i] = s; } return o; };
  return head.map((h) => {
    const g = new THREE.BufferGeometry(), P = new Float32Array(h.v * 3), N = new Int16Array(h.v * 4), A = new Uint8Array(h.v * 4);
    for (let c = 0; c < 3; c++) { const q = col(h.p, h.v, 3, c), s = h.sz[c] / 65535; for (let i = 0; i < h.v; i++) P[i * 3 + c] = h.lo[c] + q[i] * s; }
    const nx = col(h.n, h.v, 2, 0), ny = col(h.n, h.v, 2, 1), ao = col(h.a, h.v, 1, 0);
    for (let i = 0; i < h.v; i++) {
      let x = (nx[i] / 4094) * 2 - 1, y = (ny[i] / 4094) * 2 - 1; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const t = x; x = (1 - Math.abs(y)) * (t >= 0 ? 1 : -1); y = (1 - Math.abs(t)) * (y >= 0 ? 1 : -1); }
      const l = 32767 / Math.hypot(x, y, z); N[i * 4] = x * l; N[i * 4 + 1] = y * l; N[i * 4 + 2] = z * l; A[i * 4] = ao[i];
    }
    g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 4, true)); g.setAttribute("ao", new THREE.BufferAttribute(A, 4, true));
    if (h.uv !== undefined) { const U = new Float32Array(h.v * 2); for (let c = 0; c < 2; c++) { const q = col(h.uv, h.v, 2, c); for (let i = 0; i < h.v; i++) U[i * 2 + c] = h.ul![c] + (q[i] / 65535) * h.us![c]; } g.setAttribute("uv", new THREE.BufferAttribute(U, 2)); }
    const lo = col(h.ix, h.i, 1, 0, false), hi = h.iy < 0 ? null : col(h.iy, h.i, 1, 0, false), I = h.v > 65535 ? new Uint32Array(h.i) : new Uint16Array(h.i); let s = 0;
    for (let i = 0; i < h.i; i++) { const z = lo[i] + (hi ? hi[i] * 65536 : 0); s += z & 1 ? -(z + 1) / 2 : z / 2; I[i] = s; }
    g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return { part: h.part, mat: h.mat, geo: g };
  });
}
const bitmaps = new THREE.ImageBitmapLoader(); bitmaps.setOptions({ premultiplyAlpha: "none", colorSpaceConversion: "none", imageOrientation: "none" });
/** A picture as a texture. The first row of the file is v = 0. */
export function loadTex(name: string, o: { srgb?: boolean; repeat?: boolean; mips?: boolean; aniso?: number } = {}) {
  return new Promise<THREE.Texture>((ok, no) => bitmaps.load(`${base}/world/${name}.webp`, (im) => {
    const t = new THREE.Texture(im as unknown as HTMLImageElement); t.flipY = false; t.colorSpace = o.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = o.repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.generateMipmaps = o.mips !== false; t.minFilter = o.mips === false ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = o.aniso ?? 1; t.needsUpdate = true; ok(t);
  }, undefined, no));
}
