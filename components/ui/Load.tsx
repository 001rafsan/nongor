"use client";
import type { Kind, pack } from "@/lib/fit";
type P = [number, number, number];
const X = [0.9, -0.2], Y = [-0.56, -0.235];
const at = ([x, y, z]: P) => `${(x * X[0] + y * Y[0]).toFixed(1)} ${(x * X[1] + y * Y[1] - z * 0.98).toFixed(1)}`;
const poly = (...p: P[]) => "M" + p.map(at).join("L") + "Z";
/** The cartons in the box, seen from the doors. Loaded from the closed end, row by row. */
export function Load({ kind, p, n, l, w, h, label }: { kind: Kind; p: ReturnType<typeof pack>; n: number; l: number; w: number; h: number; label: string }) {
  // The better way round was chosen by pack(): find out which side lies along the box.
  const turned = Math.floor(kind.l / l) !== p.along || Math.floor(kind.w / w) !== p.across, dx = turned ? w : l, dy = turned ? l : w, inside = Math.min(n, p.all), slab = p.across * p.up || 1, full = Math.floor(inside / slab), rest = inside - full * slab, cols = Math.floor(rest / Math.max(1, p.up)), bit = rest - cols * p.up;
  const L = kind.l, W = kind.w, H = kind.h, y1 = p.across * dy, blocks: { x0: number; x1: number; y0: number; y1: number; z1: number }[] = [];
  if (full) blocks.push({ x0: L - full * dx, x1: L, y0: 0, y1, z1: p.up * h }); const x1 = L - full * dx, x0 = x1 - dx; if (cols) blocks.push({ x0, x1, y0: y1 - cols * dy, y1, z1: p.up * h }); if (bit) blocks.push({ x0, x1, y0: y1 - (cols + 1) * dy, y1: y1 - cols * dy, z1: bit * h });
  const grid = (b: (typeof blocks)[number]) => { const s: string[] = [], line = (a: P, c: P) => s.push(`M${at(a)}L${at(c)}`); for (let x = b.x0; x <= b.x1 + 1; x += dx) { line([x, b.y0, 0], [x, b.y0, b.z1]); line([x, b.y0, b.z1], [x, b.y1, b.z1]); } for (let y = b.y0; y <= b.y1 + 1; y += dy) { line([b.x0, y, 0], [b.x0, y, b.z1]); line([b.x0, y, b.z1], [b.x1, y, b.z1]); } for (let z = 0; z <= b.z1 + 1; z += h) { line([b.x0, b.y0, z], [b.x1, b.y0, z]); line([b.x0, b.y0, z], [b.x0, b.y1, z]); } return s.join(""); };
  const left = W * Y[0] - 14, right = L * X[0] + 14, top = L * X[1] + W * Y[1] - H * 0.98 - 14;
  return (
    <svg viewBox={`${left} ${top} ${right - left} ${16 - top}`} role="img" aria-label={label}>
      <path d={poly([0, 0, 0], [L, 0, 0], [L, W, 0], [0, W, 0])} fill="#6b4a33" /><path d={poly([0, W, 0], [L, W, 0], [L, W, H], [0, W, H])} fill="#b3441f" /><path d={poly([L, 0, 0], [L, W, 0], [L, W, H], [L, 0, H])} fill="#8f3315" />
      {blocks.map((b, i) => <g key={i}><path d={poly([b.x0, b.y0, b.z1], [b.x1, b.y0, b.z1], [b.x1, b.y1, b.z1], [b.x0, b.y1, b.z1])} fill="#e8c79a" /><path d={poly([b.x0, b.y0, 0], [b.x1, b.y0, 0], [b.x1, b.y0, b.z1], [b.x0, b.y0, b.z1])} fill="#c99b66" /><path d={poly([b.x0, b.y0, 0], [b.x0, b.y1, 0], [b.x0, b.y1, b.z1], [b.x0, b.y0, b.z1])} fill="#d9b07d" /><path d={grid(b)} stroke="#7d5530" strokeWidth={L > 800 ? 1.7 : 1.1} fill="none" strokeLinecap="round" /></g>)}
      <path d={poly([0, 0, 0], [L, 0, 0], [L, 0, H], [0, 0, H]) + poly([0, 0, H], [L, 0, H], [L, W, H], [0, W, H]) + poly([0, 0, 0], [0, W, 0], [0, W, H], [0, 0, H])} fill="none" stroke="#ff8a5c" strokeWidth={L > 800 ? 5 : 3.4} strokeLinejoin="round" />
    </svg>
  );
}
