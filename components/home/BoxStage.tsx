"use client";
import { useLang } from "@/components/ui/Lang";
import { useRef } from "react";
import { Part, Pin, Stage, useMoment } from "@/components/ui/Stage";
/** The chapter of the customs tariff (HS) each kind of goods is under. */
const GOODS: [string, string][] = [["Knitwear", "61"], ["Woven clothes", "62"], ["Home textiles", "63"], ["Jute yarn and cloth", "53"], ["Shoes", "64"], ["Shrimp and fish", "03"], ["Ceramic tableware", "69"], ["Medicine", "30"]];
/** Written on the inside of the open door: it stays there whatever the shape of the window. */
function Door() {
  const { t, d } = useLang(), el = useRef<HTMLDivElement>(null);
  useMoment((m, proj) => { if (m < 1.6 || m > 2.5) return; const a = proj?.("leafOut"), b = proj?.("leafIn"); if (!a || !b) return; const w = b.x - a.x, l = Math.max(18, a.x + w * 0.09); el.current!.style.setProperty("--x", `${l.toFixed(1)}px`); el.current!.style.setProperty("--w", `${(b.x - w * 0.08 - l).toFixed(1)}px`); });
  return <div ref={el} className="goods"><h2>{t("What leaves Bangladesh")}</h2><ul>{GOODS.map(([n, c]) => <li key={c}><span>{t(n)}</span><span className="num">HS {d(c)}</span></li>)}</ul><p>{t("HS is the customs code. We find the right one for you.")}</p></div>;
}
export function BoxStage() {
  const { t } = useLang();
  return (
    <Stage name="box" vh={420} line={[[0, 0], [0.12, 0.12], [0.36, 0.86], [0.6, 2], [0.74, 2.2], [0.94, 3], [1, 3]]} label={t("A container hanging from a crane over the sea")}>
      <Part show={[-1, -0.9, 0.2, 0.46]} className="born-shade"><div /></Part>
      <Part show={[-1, -0.9, 0.2, 0.46]} className="born"><h2 className="t-lg">{t("Born in Gazipur, bound for Hamburg.")}</h2><p className="lead">{t("One steel box carries your work from the factory gate to a shop on the other side of the world. Nobody opens it on the way.")}</p></Part>
      <Pin id="cast" show={[0.5, 1.02]} dx={-150} dy={-64} title={t("Corner casting")} text={t("All the crane ever holds.")} />
      <Pin id="num" show={[0.5, 1.02]} dx={130} dy={-70} title={t("Box number")} text={t("The last figure proves the others.")} />
      <Pin id="seal" show={[0.5, 1.02]} dx={130} dy={96} title={t("Seal")} text={t("If this number changes, somebody opened it.")} />
      <Part show={[1.72, 1.96, 2.24, 2.42]} className="shade"><Door /></Part>
      <Part show={[2.6, 2.85, 9, 9]} className="size-shade"><div /></Part>
      <Part show={[2.66, 2.92, 9, 9]} className="sizes"><h2 className="t-md">{t("The 40 ft box, in real numbers")}</h2><dl>{([["Length", "12.19 m"], ["Height", "2.59 m"], ["Room inside", "67.7 m³"], ["Cargo it can carry", "26.7 t"]] as const).map(([a, b]) => <div key={a}><dt>{t(a)}</dt><dd className="num">{t(b)}</dd></div>)}</dl></Part>
    </Stage>
  );
}
