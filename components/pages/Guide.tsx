"use client";
import { ArrowUpRight } from "lucide-react";
import { useEffect, useState } from "react";
import { useLang } from "@/components/ui/Lang";
import { Link } from "@/components/ui/Link";
import { Pick } from "@/components/ui/Pick";
import { Side } from "@/components/ui/Stage";
import { PAPERS } from "@/lib/papers";
const KEY = "nongor-papers", EYE = { wide: [[0, -0.6, 1.8, 11.6, 0, 1.45, 0, 40, 0.25, 0], [1, 2.6, 1.7, 14.6, 0.1, 1.5, 4, 34, 0.25, 0]], tall: [[0, -0.4, 1.8, 15.4, 0, 1.45, 0, 38, 0, 0.23], [1, 3.4, 1.7, 19, 0.1, 1.5, 4, 34, 0, 0.23]] };
export function Guide() {
  const { t } = useLang(), [way, setWay] = useState<"out" | "in">("out"), [have, setHave] = useState<Record<string, boolean>>({}), list = PAPERS[way], done = list.filter((_, i) => have[way + i]).length;
  useEffect(() => { try { setHave(JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {}); } catch {} if (new URLSearchParams(location.search).get("way") === "in") setWay("in"); }, []);
  const tick = (k: string) => setHave((h) => { const x = { ...h, [k]: !h[k] }; try { localStorage.setItem(KEY, JSON.stringify(x)); } catch {} return x; });
  return (
    <Side name="box" moment={[2, 0]} to={done / list.length} eye={EYE} label={t("An open container. Its doors close as you tick off the papers.")} over={<div className="float price"><p className="t-md" style={{ fontWeight: 700 }}>{done === list.length ? t("All there. The doors are shut.") : t("{a} of {b} papers ready", { a: done, b: list.length })}</p><p style={{ marginTop: 8, color: "#d3dfe9" }}>{t(done === list.length ? "Now it can go to customs." : "The doors close a little with every paper you tick.")}</p></div>}>
      <h1 className="t-lg">{t("The papers, one by one")}</h1><p className="lead mute" style={{ marginTop: 14 }}>{t("Tick what you have. Your ticks stay in this browser and go nowhere else.")}</p>
      <div className="form"><Pick label={t("Which way?")} value={way} set={setWay} options={[["out", t("Export")], ["in", t("Import")]]} /></div>
      <div className="gauge" role="progressbar" aria-label={t("Papers ready")} aria-valuemin={0} aria-valuemax={list.length} aria-valuenow={done} style={{ marginTop: 22 }}><i style={{ transform: `scaleX(${done / list.length})` }} /></div>
      <div className="papers" style={{ marginTop: 14 }}>{list.map(([a, b, c], i) => <label key={way + i}><input type="checkbox" checked={!!have[way + i]} onChange={() => tick(way + i)} /><b>{t(a)}</b><em>{t(c)}</em><small>{t(b)}</small></label>)}</div>
      <p className="hint" style={{ marginTop: 22 }}>{t("Food, plants, medicine and electronics need more: tests, BSTI or quarantine papers. Rules change, so check with your bank and with customs before you ship.")}</p>
      <p style={{ marginTop: 18 }}><Link href="/services/customs" className="more">{t("Let us do the papers")}<ArrowUpRight /></Link></p>
    </Side>
  );
}
