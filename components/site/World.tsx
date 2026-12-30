"use client";
import { useEffect, useRef } from "react";
import { world } from "@/lib/world";
/** The picture behind the page. */
export function World() {
  const c = useRef<HTMLCanvasElement>(null);
  useEffect(() => { void world.start(c.current!); Object.assign(window, { nongor: world }); return () => world.stop(); }, []);
  return <canvas ref={c} className="world" aria-hidden />;
}
