import type * as THREE from "three";
export type Frame = { t: number; dt: number; p: number; w: number; h: number; lean: { x: number; y: number }; calm: boolean };
/** One place with its own light: the open sea, the box against the evening sky, the port at dusk. */
export type Place = { scene: THREE.Scene; camera: THREE.PerspectiveCamera; before?: (r: THREE.WebGLRenderer, f: Frame) => void; frame: (f: Frame) => void; marks?: () => Record<string, THREE.Vector3>; exposure: number; mirror?: { to: THREE.WebGLRenderTarget; not: THREE.Object3D[] } };
