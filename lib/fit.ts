/** Real inside sizes in centimetres, loads in kilos. */
export type Kind = { id: string; name: string; l: number; w: number; h: number; m3: number; kg: number };
export const KINDS: Kind[] = [{ id: "20", name: "20 ft", l: 590, w: 235, h: 239, m3: 33.2, kg: 28200 }, { id: "40", name: "40 ft", l: 1203, w: 235, h: 239, m3: 67.7, kg: 26700 }, { id: "40hc", name: "40 ft high cube", l: 1203, w: 235, h: 270, m3: 76.4, kg: 28680 }];
export type Goods = { l: number; w: number; h: number; kg: number; n: number };
/** How many equal cartons go in, standing upright, turned the better way round. */
export function pack(k: Kind, g: Goods) { const a = [g.l, g.w], q = [a, [g.w, g.l]].map(([x, y]) => ({ along: Math.floor(k.l / x), across: Math.floor(k.w / y), up: Math.floor(k.h / g.h) })).map((o) => ({ ...o, all: o.along * o.across * o.up })).sort((x, y) => y.all - x.all)[0]; return { ...q, all: Math.min(q.all, Math.floor(k.kg / Math.max(0.01, g.kg))), space: q.all }; }
export function plan(g: Goods) {
  const m3 = (g.l * g.w * g.h * g.n) / 1e6, kg = g.kg * g.n, air = Math.max(kg, (g.l * g.w * g.h * g.n) / 6000), kinds = KINDS.map((k) => { const p = pack(k, g); return { k, p, boxes: p.all ? Math.ceil(g.n / p.all) : Infinity }; });
  const share = m3 < 13 && kg < 8000, best = share ? null : [...kinds].sort((a, b) => a.boxes - b.boxes || a.k.m3 - b.k.m3)[0]; return { m3, kg, air, share, best, kinds, ton: Math.max(m3, kg / 1000, 1) };
}
/** Sample prices in US dollars, only so that the page can show how it works. */
export const sample = (far: number, r: ReturnType<typeof plan>) => ({ sea: r.share ? Math.round((38 + 34 * far) * r.ton + 95) : Math.round((r.best!.k.id === "20" ? 620 : 1080) * far * (r.best!.boxes === Infinity ? 1 : r.best!.boxes) + 240), air: Math.round(Math.max(45, r.air) * (1.5 + 1.15 * far) + 60) });
