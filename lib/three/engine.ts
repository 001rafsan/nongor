import * as THREE from "three";
import { flight } from "./path";
import type { Frame, Place } from "./sets/types";
export type Name = "sea" | "box" | "port";
/** A part of a page that shows a place. `drive` moves it by something else than scrolling. `at` turns its own progress (0 when its top reaches the top of the window, 1 at its end) into the time line of the place. */
export type Stage = { el: HTMLElement; name: Name; at: (p: number) => number; seen?: (p: number, t: number, proj: Project | null) => void; fly?: ReturnType<typeof flight>; drive?: () => number };
export type Project = (id: string) => { x: number; y: number; on: boolean } | null;
const LOAD: Record<Name, (r: THREE.WebGLRenderer, small: boolean) => Promise<Place>> = { sea: async (r, s) => (await import("./sets/sea")).seaPlace(r, s), box: async (r, s) => (await import("./sets/box")).boxPlace(r, s), port: async (r, s) => (await import("./sets/port")).portPlace(r, s) };
export class Engine {
  stages = new Set<Stage>(); places: Partial<Record<Name, Place>> = {}; r: THREE.WebGLRenderer; ratio: number; private top: number; small: boolean; still: boolean; dead = false; onReady?: (n: Name) => void; hold: number | null = null; stats = { ms: 0, name: "" };
  private asked: Partial<Record<Name, Promise<void>>> = {}; private raf = 0; private last = 0; private clock = 0; private soft = new Map<Stage, number>(); private mouse = { x: 0, y: 0 }; private lean = { x: 0, y: 0 }; private slow: number[] = []; private drawn = ""; private jobs: (() => void)[] = []; private busy = 0; private rises = 0; private v = new THREE.Vector3();
  constructor(private canvas: HTMLCanvasElement, still: boolean) {
    this.still = still; this.small = matchMedia("(pointer: coarse)").matches && Math.min(innerWidth, innerHeight) < 820;
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", alpha: false }); this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap; this.r.setClearColor(0x0a2036); this.r.info.autoReset = true;
    this.ratio = this.top = Math.min(devicePixelRatio || 1, this.small ? 1.25 : 1.5); this.size(); addEventListener("resize", this.size); addEventListener("pointermove", this.move, { passive: true }); this.raf = requestAnimationFrame(this.tick);
  }
  size = () => { const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight; this.r.setPixelRatio(this.ratio); this.r.setSize(w, h, false); this.drawn = ""; };
  private move = (e: PointerEvent) => { if (e.pointerType === "mouse") { this.mouse.x = (e.clientX / innerWidth) * 2 - 1; this.mouse.y = 1 - (e.clientY / innerHeight) * 2; } };
  want(n: Name) { return (this.asked[n] ??= (this.busy++, LOAD[n](this.r, this.small)).then(async (p) => { if (this.dead) return; p.camera.aspect = innerWidth / innerHeight; p.frame({ t: 0, dt: 0, p: 0, w: innerWidth, h: innerHeight, lean: this.lean, calm: this.still }); await this.r.compileAsync(p.scene, p.camera); if (p.mirror) { this.r.setRenderTarget(p.mirror.to); const c = this.r.compileAsync(p.scene, p.camera); this.r.setRenderTarget(null); await c; } await this.warm(p); if (this.dead) return; this.places[n] = p; this.drawn = ""; this.onReady?.(n); }).finally(() => { this.busy--; this.slow = []; })); }
  /** Sends textures, shapes and shaders to the graphics card a little at a time, on one hidden pixel, so that the first real picture of a place does not stall. */
  private warm(p: Place) {
    const tex = new Set<THREE.Texture>(), one = new Map<string, THREE.Mesh>(), lights: THREE.Object3D[] = [], keep = (v: unknown) => { const t = v as THREE.Texture | null; if (t?.isTexture && !t.isRenderTargetTexture && t.image) tex.add(t); };
    p.scene.traverse((o) => { if ((o as THREE.Light).isLight) lights.push(o); const m = o as THREE.Mesh; if (!m.material || !m.geometry) return; for (const x of [m.material].flat()) { Object.values(x).forEach(keep); Object.values((x as THREE.ShaderMaterial).uniforms ?? {}).forEach((u) => keep(u?.value)); } one.set(m.geometry.uuid + [m.material].flat().map((x) => x.uuid).join(), m); });
    const L = 7, all = [...one.values()], { r } = this;
    const draw = (set: THREE.Mesh[]) => {
      const mask = p.camera.layers.mask, was: [THREE.Object3D, boolean, boolean][] = []; p.camera.layers.set(L); lights.forEach((l) => l.layers.enable(L)); for (const m of set) { m.layers.enable(L); for (let o: THREE.Object3D | null = m; o; o = o.parent) { was.push([o, o.visible, o.frustumCulled]); o.visible = true; } m.frustumCulled = false; }
      r.setScissorTest(true); r.setScissor(0, 0, 1, 1); r.render(p.scene, p.camera); r.setScissorTest(false); if (p.mirror) { const { to, not } = p.mirror, on = not.map((o) => o.visible); not.forEach((o) => (o.visible = false)); r.setRenderTarget(to); r.render(p.scene, p.camera); r.setRenderTarget(null); not.forEach((o, i) => (o.visible = on[i])); }
      p.camera.layers.mask = mask; lights.forEach((l) => l.layers.disable(L)); set.forEach((m) => m.layers.disable(L)); was.reverse().forEach(([o, v, f]) => { o.visible = v; o.frustumCulled = f; }); this.drawn = "";
    };
    return new Promise<void>((ok) => { tex.forEach((t) => this.jobs.push(() => r.initTexture(t))); for (let i = 0; i < all.length; i += 2) this.jobs.push(() => draw(all.slice(i, i + 2))); this.jobs.push(ok); });
  }
  private tick = (now: number) => {
    if (this.dead) return; this.raf = requestAnimationFrame(this.tick); const dt = Math.min(0.1, (now - this.last) / 1000 || 0.016); this.last = now; if (document.hidden) return; for (let i = Object.keys(this.places).length ? 1 : 4; i-- && this.jobs.length; ) this.jobs.shift()!();
    let best: Stage | null = null, area = 0, top = 0, bot = 0; const H = this.canvas.clientHeight, W = this.canvas.clientWidth;
    for (const s of this.stages) { const b = s.el.getBoundingClientRect(), a = Math.max(0, b.top), z = Math.min(H, b.bottom); if (z - a > area) { area = z - a; best = s; top = a; bot = z; } }
    if (!best) { this.stats.name = ""; return; } const b = best.el.getBoundingClientRect(), room = b.height - H, goal = best.drive ? best.drive() : room > 4 ? Math.min(1, Math.max(0, -b.top / room)) : Math.min(1, Math.max(0, -b.top / b.height));
    let p = this.soft.get(best); p = p === undefined || this.still ? goal : p + (goal - p) * (1 - Math.exp(-dt * (best.drive ? 1.7 : 7.5))); if (Math.abs(goal - p) < 1e-5) p = goal; this.soft.set(best, p); const t = best.at(p), place = this.places[best.name];
    for (const s of this.stages) if (s !== best) this.soft.delete(s);
    if (!place) { best.seen?.(p, t, null); return; } if (!this.still) this.clock += dt; const T = this.hold ?? (this.still ? 12 : this.clock + 12), key = `${best.name}|${t.toFixed(5)}|${T.toFixed(3)}|${top}|${bot}`; if (key === this.drawn) return; this.drawn = key;
    const k = 1 - Math.exp(-dt * 3); this.lean.x += ((this.still ? 0 : this.mouse.x) - this.lean.x) * k; this.lean.y += ((this.still ? 0 : this.mouse.y) - this.lean.y) * k;
    const f: Frame = { t: T, dt, p: t, w: W, h: H, lean: this.lean, calm: this.still }; place.frame(f); best.fly?.(place.camera, p, W, H, this.lean); this.r.setScissorTest(false); place.before?.(this.r, f); this.r.toneMappingExposure = place.exposure;
    if (bot - top < H - 2) { this.r.setScissorTest(true); this.r.setScissor(0, H - bot, W, bot - top); } this.r.render(place.scene, place.camera); this.stats.name = best.name;
    const M = place.marks?.(); best.seen?.(p, t, (id) => { const q = M?.[id]; if (!q) return null; this.v.copy(q).project(place.camera); return { x: (this.v.x * 0.5 + 0.5) * W, y: (0.5 - this.v.y * 0.5) * H, on: this.v.z < 1 && Math.abs(this.v.x) < 1.05 && Math.abs(this.v.y) < 1.05 }; });
    // If pictures come too slowly the picture gets a little coarser, never the scene poorer.
    if (!this.still && !this.hold && !this.busy) { this.slow.push(dt * 1000); if (this.slow.length >= 45) { const m = this.slow.sort((a, b) => a - b)[22]; this.stats.ms = m; this.slow = []; if (m > 25 && this.ratio > 0.62) { this.ratio = Math.max(0.62, this.ratio * (m > 40 ? 0.75 : 0.88)); this.size(); } else if (m < 18 && this.ratio < this.top && this.rises < 3) { this.rises++; this.ratio = Math.min(this.top, this.ratio * 1.12); this.size(); } } }
  };
  stop() { this.dead = true; cancelAnimationFrame(this.raf); removeEventListener("resize", this.size); removeEventListener("pointermove", this.move); this.r.dispose(); }
}
