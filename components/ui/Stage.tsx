"use client";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { Name, Project } from "@/lib/three/engine";
import { flight, ss } from "@/lib/three/path";
import { cx } from "@/lib/util";
import { world } from "@/lib/world";
type Seen = (t: number, proj: Project | null, p: number) => void;
const Ctx = createContext<Set<Seen>>(new Set());
/** Calls back with the moment on the time line, for every picture. */
export function useMoment(f: Seen) { const set = useContext(Ctx), r = useRef(f); useEffect(() => { r.current = f; }); useEffect(() => { const g: Seen = (...a) => r.current(...a); set.add(g); return () => { set.delete(g); }; }, [set]); }
/** A window onto a 3D place. `vh` is how long you scroll through it, `line` the time line: [progress, moment] pairs. */
export function Stage({ name, vh = 100, line = [[0, 0], [1, 0]], eye, id, label, className, children }: { name: Name; vh?: number; line?: [number, number][]; eye?: { wide: number[][]; tall: number[][] }; id?: string; label: string; className?: string; children?: ReactNode }) {
  const el = useRef<HTMLElement>(null), set = useMemo(() => new Set<Seen>(), []), [dead, setDead] = useState(false);
  useEffect(() => {
    const at = (p: number) => { for (let i = 1; i < line.length; i++) if (p <= line[i][0]) { const [a, x] = line[i - 1], [b, y] = line[i]; return x + ((y - x) * (p - a)) / (b - a || 1); } return line[line.length - 1][1]; };
    const off = world.on(() => setDead(world.broken())), rm = world.add({ el: el.current!, name, at, fly: eye && flight(eye.wide, eye.tall), seen: (p, t, proj) => set.forEach((f) => f(t, proj, p)) }); return () => { off(); rm(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name]);
  return <Ctx.Provider value={set}><section ref={el} id={id} data-stage={name} aria-label={label} className={cx("stage", dead && "stage-flat", className)} style={{ height: `${vh}svh`, "--still": `url(${process.env.NEXT_PUBLIC_BASE ?? ""}/world/still-${name}.webp)` } as CSSProperties}><div className={cx("stage-in", vh <= 100 && "stage-one")}>{children}</div></section></Ctx.Provider>;
}
/** A page split in two: words on paper on the left, a 3D place on the right that `to` (0 to 1) moves. */
export function Side({ name, moment = 0, to = 0, eye, label, over, children }: { name: Name; moment?: number | [number, number]; to?: number; eye?: { wide: number[][]; tall: number[][] }; label: string; over?: ReactNode; children: ReactNode }) {
  const el = useRef<HTMLDivElement>(null), set = useMemo(() => new Set<Seen>(), []), goal = useRef(to), [dead, setDead] = useState(false); useEffect(() => { goal.current = to; }, [to]);
  useEffect(() => { const [a, b] = typeof moment === "number" ? [moment, moment] : moment, off = world.on(() => setDead(world.broken())), rm = world.add({ el: el.current!, name, at: (p) => a + (b - a) * p, drive: () => goal.current, fly: eye && flight(eye.wide, eye.tall), seen: (p, t, proj) => set.forEach((f) => f(p, proj, t)) }); return () => { off(); rm(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name]);
  return <Ctx.Provider value={set}><div ref={el} className={cx("side", dead && "stage-flat")} data-stage={name} style={{ "--still": `url(${process.env.NEXT_PUBLIC_BASE ?? ""}/world/still-${name}.webp)` } as CSSProperties}><div className="side-paper">{children}</div><div className="side-view" role="img" aria-label={label}><div className="side-over">{over}</div></div></div></Ctx.Provider>;
}
/** Words that come and go: `show` = [starts to appear, there, starts to leave, gone] on the time line. */
export function Part({ show, first, className, children }: { show: [number, number, number, number]; first?: boolean; className?: string; children: ReactNode }) {
  const el = useRef<HTMLDivElement>(null), was = useRef(-1);
  useMoment((t) => { const [a, b, c, d] = show, i = a === b ? 1 : ss(a, b, t), o = c === d ? 0 : ss(c, d, t), v = i * (1 - o), e = el.current; if (!e || Math.abs(v - was.current) < 0.002) return; was.current = v; e.style.opacity = v.toFixed(3); e.style.transform = `translate3d(0,${((1 - i) * 34 - o * 34).toFixed(1)}px,0)`; e.style.visibility = v < 0.01 ? "hidden" : "visible"; e.inert = v < 0.5; });
  return <div ref={el} className={cx("part", className)} style={first ? undefined : { opacity: 0, visibility: "hidden" }}>{children}</div>;
}
/** A label tied to a point of the 3D scene, with a line that bends once. dx, dy: where the words stand, in pixels from the point. */
export function Pin({ id, show, dx, dy, title, text, small }: { id: string; show: [number, number]; dx: number; dy: number; title: string; text?: string; small?: boolean }) {
  const el = useRef<HTMLDivElement>(null), on = useRef(false), wide = useRef(0);
  useMoment((t, proj) => { const e = el.current; if (!e) return; const q = proj?.(id), o = e.parentElement!.getBoundingClientRect(), v = !!q && q.on && q.x > o.left + 6 && q.x < o.right - 6 && t >= show[0] && t <= show[1]; if (v !== on.current) { on.current = v; e.classList.toggle("on", v); } if (q) e.style.transform = `translate3d(${(q.x - o.left).toFixed(1)}px,${(q.y - o.top).toFixed(1)}px,0)`; if (q && v) { const b = e.lastElementChild as HTMLElement, w = (wide.current ||= b.offsetWidth), x = q.x + (dx < 0 ? dx - w : dx); b.style.marginLeft = `${(Math.max(o.left + 10, Math.min(o.right - 10 - w, x)) - x).toFixed(1)}px`; } });
  const l = dx < 0, lean = Math.min(Math.abs(dx), Math.abs(dy)), w = Math.abs(dx), h = Math.abs(dy);
  return <div ref={el} className={cx("pin", l && "pin-l", small && "pin-s")} aria-hidden={small || undefined}><i />{!small && <svg width={w} height={h || 1} style={{ left: l ? -w : 0, top: dy < 0 ? -h : 0 }}><path d={(() => { const y0 = dy < 0 ? h : 0, y1 = dy < 0 ? 0 : h, x0 = l ? w : 0, s = l ? -1 : 1; return `M${x0} ${y0}L${x0 + s * lean} ${y1}L${x0 + s * w} ${y1}`; })()} pathLength={1} /></svg>}<div style={{ left: dx, top: dy }}><b>{title}</b>{text && <span>{text}</span>}</div></div>;
}
