"use client";
import { useEffect, useRef, useState } from "react";
import { usePath } from "@/components/ui/Lang";
import { calm, cx } from "@/lib/util";
import { world } from "@/lib/world";
import type { Name } from "@/lib/three/engine";
import { Mark } from "./Mark";
/** Two container doors. They are shut while the first scene loads, and close and open again between pages. */
let shut: ((go: () => void) => void) | null = null;
export const through = (go: () => void) => (shut && !calm() ? shut(go) : go());
const still = (n: string) => `${process.env.NEXT_PUBLIC_BASE ?? ""}/world/still-${n}.webp`;
/** Under about 3 megabits, as far as the browser can tell. */
const slowLine = () => { const c = (navigator as { connection?: { downlink?: number; saveData?: boolean } }).connection; return !!c && (!!c.saveData || (c.downlink ?? 10) < 3); };
/** Calls back when the first 3D place of the page can be shown. If that takes too long, a still picture stands in for it. */
function whenReady(least: number, patience: number, done: () => void) {
  const n = document.querySelector<HTMLElement>("[data-stage]")?.dataset.stage as Name | undefined, root = document.documentElement, t0 = performance.now(); let over = false, timer = 0, off = () => {}, slow = 0; delete root.dataset.wait;
  const finish = () => { if (over) return; over = true; off(); clearTimeout(slow); timer = window.setTimeout(done, Math.max(0, least - (performance.now() - t0))); }, see = () => { if (!n || world.broken() || world.has(n)) finish(); };
  off = world.on(see); slow = window.setTimeout(() => { const im = new Image(); im.fetchPriority = "high"; im.onload = im.onerror = () => { if (over || !n) return; root.dataset.wait = n; const end = world.on(() => { if (!world.has(n) && !world.broken()) return; end(); if (root.dataset.wait !== n) return; root.dataset.wait = "off"; setTimeout(() => { if (root.dataset.wait === "off") delete root.dataset.wait; }, 1100); }); finish(); }; im.src = still(n ?? "sea"); }, Math.max(0, patience)); see();
  return () => { over = true; off(); clearTimeout(slow); clearTimeout(timer); };
}
export function Doors() {
  const [open, setOpen] = useState(false), first = useRef(true), path = usePath();
  useEffect(() => { shut = (go) => { setOpen(false); setTimeout(go, 430); }; return () => { shut = null; }; }, []);
  useEffect(() => { const start = first.current; first.current = false; return whenReady(start ? 500 : 140, slowLine() ? 0 : start ? 3000 - performance.now() : 2500, () => setOpen(true)); }, [path]);
  return <div className={cx("doors", open && "doors-open")} aria-hidden><div className="door door-l"><i /><i /></div><div className="door door-r"><i /><i /></div><Mark className="doors-mark" /></div>;
}
