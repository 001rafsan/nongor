"use client";
import { ArrowUpRight, Plane, Search, Ship } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useLang } from "@/components/ui/Lang";
import { useGo } from "@/components/ui/Link";
import { Pick } from "@/components/ui/Pick";
import { PORTS, port } from "@/lib/ports";
import { check, clean, shipments } from "@/lib/track";
export function HeroCard() {
  const { t } = useLang(), go = useGo(), [tab, setTab] = useState<"price" | "track">("price"), [to, setTo] = useState("ham"), [by, setBy] = useState<"sea" | "air">("sea"), [no, setNo] = useState(""), [bad, setBad] = useState(false), [a, b] = port(to)![by];
  const find = (e: FormEvent) => { e.preventDefault(); if (!check(clean(no))) return setBad(true); go(`/track?no=${clean(no)}`); };
  return (
    <div className="card">
      <div className="tabs">{([["price", "Get a price"], ["track", "Track a box"]] as const).map(([k, n]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => setTab(k)}>{t(n)}</button>)}</div>
      {tab === "price" ? (
        <form onSubmit={(e) => { e.preventDefault(); go(`/quote?port=${to}&by=${by}`); }}>
          <label className="f"><span>{t("From Chattogram to")}</span><select className="in" value={to} onChange={(e) => setTo(e.target.value)}>{PORTS.map((p) => <option key={p.id} value={p.id}>{t(p.name)}{p.name === p.land ? "" : `, ${t(p.land)}`}</option>)}</select></label>
          <Pick label={t("By sea or by air")} value={by} set={setBy} options={[["sea", <><Ship />{t("Sea")}</>], ["air", <><Plane />{t("Air")}</>]]} />
          <p className="days" aria-live="polite"><span className="mute">{t("Usually takes")}</span><b className="num">{t("{a} to {b} days", { a, b })}</b></p>
          <button className="btn btn-hot">{t("See a price")}<ArrowUpRight /></button>
        </form>
      ) : (
        <form onSubmit={find} noValidate>
          <label className="f"><span>{t("Container number")}</span><input className="in num" value={no} onChange={(e) => { setNo(e.target.value); setBad(false); }} placeholder="ABCU1234567" autoCapitalize="characters" autoComplete="off" spellCheck={false} aria-invalid={bad} aria-describedby="no-help" /></label>
          <p id="no-help" className={bad ? "bad" : "hint"} role={bad ? "alert" : undefined}>{t(bad ? "That is not a valid container number. It has four letters and seven figures." : "Four letters and seven figures, on the door of the box.")}</p>
          <button className="btn btn-hot"><Search className="still" />{t("Find it")}</button>
          <button type="button" className="more" onClick={() => { setNo(shipments[0].no); setBad(false); }}>{t("Try a sample:")} {shipments[0].no}</button>
        </form>
      )}
    </div>
  );
}
