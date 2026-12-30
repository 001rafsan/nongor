"use client";
import type { Engine, Name, Stage } from "./three/engine";
import { calm } from "./util";
/** One 3D engine for the whole site. Pages only hand in the parts of the page that look at it. */
let engine: Engine | null = null, failed = false, busy = false; const waiting = new Set<Stage>(), ready = new Set<Name>(), subs = new Set<() => void>(); const tell = () => subs.forEach((f) => f());
export const world = {
  on(f: () => void) { subs.add(f); return () => { subs.delete(f); }; }, has: (n: Name) => ready.has(n), broken: () => failed,
  async start(canvas: HTMLCanvasElement) {
    try { const c = document.createElement("canvas"); if (!c.getContext("webgl2")) throw new Error("no WebGL"); const { Engine } = await import("./three/engine"); if (!canvas.isConnected) return; engine = new Engine(canvas, calm()); engine.onReady = (n) => { ready.add(n); tell(); }; waiting.forEach((s) => engine!.stages.add(s)); this.next(); }
    catch (e) { console.warn(e); failed = true; tell(); }
  },
  stop() { engine?.stop(); engine = null; busy = false; ready.clear(); },
  /** Loads what the page needs one after the other, from the top, so that the first scene is not held up by the ones below. */
  next() { if (busy || !engine) return; const n = [...waiting].sort((a, b) => (a.el.compareDocumentPosition(b.el) & 4 ? -1 : 1)).find((s) => !ready.has(s.name))?.name; if (!n || failed) return; busy = true; setTimeout(() => void this.want(n)?.finally(() => { busy = false; this.next(); }), ready.size ? 1400 : 0); },
  want(n: Name) { return engine?.want(n).catch((e) => { console.error(e); failed = true; tell(); }); },
  add(s: Stage) { waiting.add(s); engine?.stages.add(s); this.next(); return () => { waiting.delete(s); engine?.stages.delete(s); }; },
  engine: () => engine,
};
