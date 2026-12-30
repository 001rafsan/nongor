"use client";
import { useEffect, useRef } from "react";
import { Engine, type Name } from "@/lib/three/engine";
import { flight } from "@/lib/three/path";
/** A bare page to look at one place at one moment: /lab?s=sea&p=1.2&t=20 */
export function Lab() {
  const c = useRef<HTMLCanvasElement>(null), d = useRef<HTMLDivElement>(null);
  useEffect(() => { const q = new URLSearchParams(location.search), n = (q.get("s") ?? "sea") as Name, e = new Engine(c.current!, false); if (q.get("t")) e.hold = +q.get("t")!; const st = { p: +(q.get("p") ?? 0), fly: undefined as ReturnType<typeof flight> | undefined }; e.stages.add({ el: d.current!, name: n, at: () => st.p, get fly() { return st.fly; } }); Object.assign(window, { lab: e, labp: (p: number, eye?: number[], hold?: number) => { st.p = p; if (hold) e.hold = hold; st.fly = eye && flight([[0, ...eye], [1, ...eye]], [[0, ...eye], [1, ...eye]]); } }); void e.want(n).catch((x) => console.error("PLACE", x)); return () => e.stop(); }, []);
  return <div ref={d} style={{ height: "100vh", position: "relative", zIndex: 99 }}><canvas ref={c} style={{ position: "fixed", inset: 0, width: "100%", height: "100%" }} /></div>;
}
