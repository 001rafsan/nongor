"use client";
import { Search } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { cx } from "@/lib/util";
import { useLang } from "@/components/ui/Lang";
import { Pin, Side } from "@/components/ui/Stage";
import { PORTS } from "@/lib/ports";
import { check, clean, shipments, type Shipment } from "@/lib/track";
const EYE = { wide: [[0, -110, 300, 220, -150, 0, -250, 44, 0.25, 0.04], [0.5, -10, 170, 250, 0, 0, -230, 46, 0.25, 0], [1, 60, 190, 80, 64, 0, -200, 46, 0.25, 0.02]], tall: [[0, -170, 600, 230, -172, 0, -290, 60, 0, 0.2], [0.5, -10, 250, 300, 0, 0, -230, 48, 0, 0.22], [1, 60, 260, 130, 64, 0, -200, 48, 0, 0.22]] };
export function Track() {
  const { t, d } = useLang(), [no, setNo] = useState(""), [got, setGot] = useState<Shipment | null>(null), [say, setSay] = useState<string | null>(null);
  const find = (raw: string) => { const c = clean(raw), s = shipments.find((x) => x.no === c) ?? null; setNo(c); setGot(s); setSay(s ? null : check(c) ? "The number is right, but there is no such box on this sample site. Try one of the two below." : "That is not a valid container number. It has four letters and seven figures."); const u = new URL(location.href); if (s) u.searchParams.set("no", c); else u.searchParams.delete("no"); history.replaceState(history.state, "", u); };
  useEffect(() => { const q = new URLSearchParams(location.search).get("no"); if (q) find(q); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);
  return (
    <Side name="sea" moment={2.3} to={!got ? 0.5 : got === shipments[0] ? 0 : 1} eye={EYE} label={t("The routes from Chattogram drawn on the sea")} over={<>{PORTS.filter((p) => p.label || p.id === "cmb").map((p) => <Pin key={p.id} id={p.id} show={[-1, 9]} dx={0} dy={p.id === "sha" || p.id === "ham" ? -30 : 28} title={t(p.name)} text={got?.pin === p.id ? t("Your box is here") : undefined} small />)}<Pin id="ctg" show={[-1, 9]} dx={-12} dy={-30} title={t("Chattogram")} text={got?.pin === "ctg" ? t("Your box is here") : undefined} small /></>}>
      <h1 className="t-lg">{t("Where is my box?")}</h1><p className="lead mute" style={{ marginTop: 14 }}>{t("The number is on the door: four letters and seven figures.")}</p>
      <form className="form" onSubmit={(e: FormEvent) => { e.preventDefault(); find(no); }} noValidate><label className="f"><span>{t("Container number")}</span><input className="in num" style={{ fontSize: "1.3rem", minHeight: 60 }} value={no} onChange={(e) => { setNo(e.target.value); setSay(null); }} placeholder="ABCU1234567" autoCapitalize="characters" autoComplete="off" spellCheck={false} aria-invalid={!!say} aria-describedby="t-say" /></label><p id="t-say" className="bad" role="alert" hidden={!say}>{say && t(say)}</p><button className="btn btn-hot btn-big"><Search className="still" />{t("Find it")}</button></form>
      <div style={{ marginTop: 22 }}><p className="mute">{t("Two samples to try:")}</p><div className="fit-go" style={{ marginTop: 8 }}>{shipments.map((s) => <button key={s.no} className="btn btn-line num" aria-pressed={got === s} onClick={() => find(s.no)}>{s.no}</button>)}</div></div>
      <div aria-live="polite">{got && <div className="trip"><h2 className="t-md">{t(got.from)} → {t(got.to)}</h2><dl className="trip-top" style={{ marginTop: 18 }}>{([["Cargo", t(got.what)], ["Box", t(got.box)], ["Ship", got.vessel], ["Expected", d(t(got.eta))]] as const).map(([a, b]) => <div key={a}><dt>{t(a)}</dt><dd>{b}</dd></div>)}</dl><ol className="line">{got.steps.map((s, i) => <li key={i} className={cx(i <= got.done && "done", i === got.done && "now")} aria-current={i === got.done ? "step" : undefined}><time className="num">{t(s.at)}</time><div><b>{t(s.what)}</b><span>{t(s.where)}{i > got.done ? `, ${t("planned")}` : ""}</span></div></li>)}</ol></div>}</div>
    </Side>
  );
}
