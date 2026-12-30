"use client";
import { ArrowUpRight } from "lucide-react";
import { useState } from "react";
import { Link } from "@/components/ui/Link";
import { useLang } from "@/components/ui/Lang";
import { Part, Stage, useMoment } from "@/components/ui/Stage";
import { cx } from "@/lib/util";
const STEPS: [number, string, string][] = [[0, "The ship is alongside", "We file the bill of entry before she arrives, so customs can start at once."], [0.5, "The crane takes your box", "About two minutes from the ship to the truck."], [1.02, "Customs lets it go", "Duty paid, papers matched, seal checked. We stand next to the officer."], [1.5, "The truck pulls out", "You get the driver's number and the time to open your gate."]];
function Steps() {
  const { t } = useLang(), [now, setNow] = useState(0); useMoment((m) => { let i = 0; STEPS.forEach(([a], k) => { if (m >= a) i = k; }); if (i !== now) setNow(i); });
  return <><h2 className="t-md">{t("Your import, from ship to gate")}</h2><ol>{STEPS.map(([, a, b], i) => <li key={a} className={cx(i < now && "done", i === now && "now")} aria-current={i === now ? "step" : undefined}><h3>{t(a)}</h3><div><p>{t(b)}</p></div></li>)}</ol></>;
}
export function PortStage() {
  const { t } = useLang();
  return (
    <Stage name="port" vh={440} line={[[0, 0], [0.34, 0.98], [0.5, 1.4], [0.6, 1.62], [0.8, 2.3], [1, 3]]} label={t("A container is set down on a truck in the port at dusk")}>
      <Part show={[-1, -0.9, 1.86, 2.1]} className="steps"><Steps /></Part>
      <Part show={[2.3, 2.65, 9, 9]} className="gate-shade"><div /></Part>
      <Part show={[2.4, 2.75, 9, 9]} className="gate"><h2 className="t-lg">{t("Chattogram to Dhaka by morning.")}</h2><p className="lead">{t("Heavy trucks enter Dhaka at night. We plan the clearance around that, so your box does not lose a day at the city gate.")}</p><Link href="/services/road" className="btn btn-hot">{t("Road and last mile")}<ArrowUpRight /></Link></Part>
    </Stage>
  );
}
