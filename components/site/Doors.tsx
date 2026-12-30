"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { usePath } from "@/components/ui/Lang";
import { calm, cx } from "@/lib/util";
import { world } from "@/lib/world";
import type { Name } from "@/lib/three/engine";
import { Mark } from "./Mark";
/** Two container doors. They are shut while the first scene loads, and close and open again between pages. */
let shut: ((go: () => void) => void) | null = null;
export const through = (go: () => void) => (shut && !calm() ? shut(go) : go());
export function Doors() {
  const [open, setOpen] = useState(false), [first, setFirst] = useState(true), path = usePath(), r = useRouter();
  useEffect(() => {
    let done = false; const t0 = performance.now(); const go = () => { if (done) return; done = true; setTimeout(() => { setOpen(true); setTimeout(() => setFirst(false), 900); }, Math.max(0, 500 - (performance.now() - t0))); };
    const see = () => { const n = document.querySelector<HTMLElement>("[data-stage]")?.dataset.stage as Name | undefined; if (!n || world.broken() || world.has(n)) go(); }; const off = world.on(see), late = setTimeout(go, 9000); see(); return () => { off(); clearTimeout(late); };
  }, []);
  useEffect(() => { shut = (go) => { setOpen(false); setTimeout(go, 430); }; return () => { shut = null; }; }, [r]);
  useEffect(() => { if (first) return; let off = () => {}; const see = () => { const n = document.querySelector<HTMLElement>("[data-stage]")?.dataset.stage as Name | undefined; if (!n || world.broken() || world.has(n)) { off(); setTimeout(() => setOpen(true), 140); return true; } return false; }; if (!see()) off = world.on(see); const late = setTimeout(() => setOpen(true), 6000); return () => { off(); clearTimeout(late); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);
  return <div className={cx("doors", open && "doors-open")} aria-hidden><div className="door door-l"><i /><i /></div><div className="door door-r"><i /><i /></div><Mark className="doors-mark" /></div>;
}
