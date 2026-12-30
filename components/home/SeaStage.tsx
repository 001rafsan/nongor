"use client";
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/components/ui/Link";
import { useLang } from "@/components/ui/Lang";
import { Part, Pin, Stage } from "@/components/ui/Stage";
import { PORTS } from "@/lib/ports";
import { HeroCard } from "./HeroCard";
const LINE: [number, number][] = [[0, 0], [0.3, 0.98], [0.44, 1.16], [0.7, 2], [0.88, 2.45], [1, 2.75]];
export function SeaStage() {
  const { t } = useLang();
  return (
    <Stage name="sea" vh={440} line={LINE} label={t("A container ship at sea")}>
      <Part show={[0, 0, 0.1, 0.36]} first className="shade"><div className="part hero-shade" /></Part>
      <Part show={[0, 0, 0.1, 0.36]} first className="hero-words"><h1 className="t-xl"><span>{t("Goods out.")}</span><span>{t("Goods in.")}</span></h1><p className="lead">{t("We ship, clear and deliver between Bangladesh and twelve ports, by sea, air and road.")}</p></Part>
      <Part show={[0, 0, 0.1, 0.36]} first className="hero-card"><HeroCard /></Part>
      <Part show={[0.72, 0.95, 1.18, 1.42]} className="two"><div className="shade" />
        <div className="two-air"><h2>{t("Air")}</h2><p>{t("For samples, late orders and fresh goods.")}</p><dl><div><dt>{t("Time")}</dt><dd>{t("{a} to {b} days", { a: 1, b: 5 })}</dd></div><div><dt>{t("From")}</dt><dd>{t("45 kg")}</dd></div></dl></div>
        <div className="two-sea"><h2>{t("Sea")}</h2><p>{t("For everything that can wait and costs less that way.")}</p><dl><div><dt>{t("Time")}</dt><dd>{t("{a} to {b} days", { a: 5, b: 45 })}</dd></div><div><dt>{t("From")}</dt><dd>{t("1 m³")}</dd></div></dl></div>
      </Part>
      <Part show={[1.72, 2, 9, 9]} className="shade"><div className="part way-shade" /></Part>
      {PORTS.filter((p) => p.label).map((p) => <Pin key={p.id} id={p.id} show={[2, 9]} dx={0} dy={p.id === "sha" ? -34 : 30} title={t(p.name)} text={t("{a} to {b} days", { a: p.sea[0], b: p.sea[1] })} small />)}
      <Pin id="ctg" show={[1.95, 9]} dx={-12} dy={34} title={t("Chattogram")} small />
      <Part show={[1.78, 2.05, 9, 9]} className="way"><h2 className="t-lg">{t("Twelve ports, both ways.")}</h2><p className="lead">{t("Times are by sea from Chattogram, quay to quay. What goes out on Monday can bring your raw materials back on the same line.")}</p><Link href="/quote" className="more">{t("All ports and prices")}<ArrowUpRight /></Link></Part>
    </Stage>
  );
}
