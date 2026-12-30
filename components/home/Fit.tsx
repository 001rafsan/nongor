"use client";
import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { Link } from "@/components/ui/Link";
import { Load } from "@/components/ui/Load";
import { useLang } from "@/components/ui/Lang";
import { KINDS, pack, plan, type Goods } from "@/lib/fit";
const LIMIT: Record<keyof Goods, [number, number]> = { l: [5, 580], w: [5, 230], h: [5, 230], kg: [0.1, 5000], n: [1, 100000] };
const EXAMPLES: [string, Goods][] = [["Knit T-shirts", { l: 60, w: 40, h: 40, kg: 14, n: 580 }], ["Tableware", { l: 45, w: 35, h: 30, kg: 19, n: 900 }], ["A few samples", { l: 50, w: 40, h: 35, kg: 11, n: 40 }]];
/** Bangla digits are fine too. */
export const figure = (s: string) => parseFloat(s.replace(/[০-৯]/g, (c) => String("০১২৩৪৫৬৭৮৯".indexOf(c))).replace(/,/g, ""));
export function useGoods(first: Goods) {
  const [raw, setRaw] = useState(() => Object.fromEntries(Object.entries(first).map(([k, v]) => [k, String(v)])) as Record<keyof Goods, string>), g = {} as Goods, bad: (keyof Goods)[] = [];
  for (const k of Object.keys(LIMIT) as (keyof Goods)[]) { const v = figure(raw[k]), [a, b] = LIMIT[k]; if (!(v >= a && v <= b)) bad.push(k); g[k] = Math.min(b, Math.max(a, v || first[k])); } g.n = Math.round(g.n);
  return { raw, set: (k: keyof Goods, v: string) => setRaw((r) => ({ ...r, [k]: v })), all: (x: Goods) => setRaw(Object.fromEntries(Object.entries(x).map(([k, v]) => [k, String(v)])) as Record<keyof Goods, string>), g, bad };
}
export function GoodsFields({ s }: { s: ReturnType<typeof useGoods> }) {
  const { t, n } = useLang(), F = ({ k, name }: { k: keyof Goods; name: string }) => <label className="f"><span>{name}</span><input className="in num" inputMode="decimal" value={s.raw[k]} onChange={(e) => s.set(k, e.target.value)} aria-invalid={s.bad.includes(k)} aria-describedby={s.bad.includes(k) ? "fit-bad" : undefined} /></label>;
  const b = s.bad[0], names: Record<keyof Goods, string> = { l: "Length", w: "Width", h: "Height", kg: "Weight", n: "Number of cartons" };
  return <><div className="fit-3">{F({ k: "l", name: t("Length, cm") })}{F({ k: "w", name: t("Width, cm") })}{F({ k: "h", name: t("Height, cm") })}</div><div className="fit-2">{F({ k: "kg", name: t("One carton, kg") })}{F({ k: "n", name: t("How many") })}</div>{b && <p id="fit-bad" className="bad" role="alert">{t("{what}: a number from {a} to {b}, please.", { what: t(names[b]), a: n(LIMIT[b][0], LIMIT[b][0] < 1 ? 1 : 0), b: n(LIMIT[b][1]) })}</p>}</>;
}
export function Fit({ page }: { page?: boolean }) {
  const { t, n } = useLang(), s = useGoods(EXAMPLES[0][1]), { g } = s, r = plan(g), kind = r.best?.k ?? KINDS[0], p = pack(kind, g), boxes = r.best?.boxes ?? 1, none = !Number.isFinite(boxes), last = none ? 0 : g.n - (boxes - 1) * p.all, H = page ? "h1" : "h2", full = Math.min(100, Math.round((r.m3 / (boxes * kind.m3)) * 100));
  return (
    <section className="mist sec" style={page ? { paddingTop: 128 } : undefined}><div className="wrap">
      <div className="sec-head"><H className="t-lg">{t("Will it fit in one box?")}</H><p className="lead mute">{t("Type in one carton and how many you have. The drawing loads them the way our people do, from the closed end to the doors.")}</p></div>
      <div className="fit">
        <div className="fit-in"><div className="f"><span className="f-l">{t("Start from an example")}</span><div className="fit-go">{EXAMPLES.map(([name, x]) => <button key={name} type="button" className="btn btn-line" style={{ minHeight: 44, padding: "6px 14px" }} onClick={() => s.all(x)}>{t(name)}</button>)}</div></div><GoodsFields s={s} /><div className="fit-go"><Link href={`/quote?l=${g.l}&w=${g.w}&h=${g.h}&kg=${g.kg}&n=${g.n}`} className="btn btn-hot">{t("Price for these cartons")}<ArrowUpRight /></Link></div></div>
        <div className="fit-out">
          <div className="fit-draw"><Load kind={kind} p={p} n={none ? 0 : boxes > 1 ? p.all : g.n} l={g.l} w={g.w} h={g.h} label={t("Cartons inside a {kind} box", { kind: t(kind.name) })} /></div>
          <div className="fit-say" aria-live="polite"><h3 className="t-md">{none ? t("These are too big for a normal box.") : r.share ? t("You only need part of a box.") : boxes === 1 ? t("Yes: one {kind} box.", { kind: t(kind.name) }) : t("You need {n} boxes, {kind}.", { n: n(boxes), kind: t(kind.name) })}</h3>
            <p>{none ? t("Open-top and flat boxes take machines and other large pieces. Ask us for one.") : r.share ? t("Your cartons can share a box with other cargo, and you pay for {m} m³.", { m: n(Math.max(1, r.m3), 1) }) : boxes === 1 ? t("There is room for {n} more cartons of this size.", { n: n(Math.max(0, p.all - g.n)) }) : t("Each takes {a} cartons. The last one has {b}.", { a: n(p.all), b: n(last) })}</p></div>
          <dl className="fit-facts num"><div><dt>{t("Volume")}</dt><dd>{n(r.m3, 1)} {t("m³")}</dd></div><div><dt>{t("Weight")}</dt><dd>{n(r.kg / 1000, 1)} {t("t")}</dd></div><div><dt>{t("Space used")}</dt><dd>{none ? "–" : `${n(full)}%`}</dd></div><div><dt>{t("Paid weight by air")}</dt><dd>{n(r.air / 1000, 1)} {t("t")}</dd></div></dl>
        </div>
      </div>
    </div></section>
  );
}
