"use client";
import { ArrowUpRight, Copy, Mail, Plane, Ship } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { GoodsFields, useGoods } from "@/components/home/Fit";
import { useLang } from "@/components/ui/Lang";
import { Pick } from "@/components/ui/Pick";
import { Side } from "@/components/ui/Stage";
import { plan, sample } from "@/lib/fit";
import { PORTS, port } from "@/lib/ports";
import { site } from "@/lib/site";
import { today } from "@/lib/util";
const EYE = { wide: [[0, -42, 14, -168, 4, 8, -34, 44, 0.25, 0.12], [0.5, -60, 90, -290, 20, 60, -160, 44, 0.25, 0.06], [1, 2, 113, -432, 62, 119, -346, 40, 0.25, 0.08]], tall: [[0, -50, 16, -186, 4, 10, -34, 44, 0, 0.24], [0.5, -60, 90, -300, 20, 60, -160, 46, 0, 0.24], [1, -6, 112, -452, 63, 119, -346, 40, 0, 0.27]] };
export function Quote() {
  const { t, n } = useLang(), [way, setWay] = useState<"out" | "in">("out"), [id, setId] = useState("ham"), [by, setBy] = useState<"sea" | "air">("sea"), s = useGoods({ l: 60, w: 40, h: 40, kg: 14, n: 120 }), [date, setDate] = useState(""), [who, setWho] = useState(""), [mail, setMail] = useState(""), [note, setNote] = useState(""), [tried, setTried] = useState(false), [done, setDone] = useState(false), [copied, setCopied] = useState(false), out = useRef<HTMLDivElement>(null);
  useEffect(() => { const q = new URLSearchParams(location.search), p = port(q.get("port") ?? ""); if (p) setId(p.id); if (q.get("by") === "air") setBy("air"); if (q.get("way") === "in") setWay("in"); if (q.get("n")) s.all({ l: +q.get("l")! || 60, w: +q.get("w")! || 40, h: +q.get("h")! || 40, kg: +q.get("kg")! || 14, n: +q.get("n")! || 120 }); setDate(today(14));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const p = port(id)!, r = plan(s.g), big = !r.share && r.best!.boxes === Infinity, price = sample(p.far, r), [a, b] = p[by], okMail = /^\S+@\S+\.\S+$/.test(mail) || mail.replace(/\D/g, "").length >= 9, here = t(by === "air" ? "Dhaka" : "Chattogram"), there = t(p.name);
  const kind = by === "air" ? t("{w} kg paid weight", { w: n(Math.max(45, Math.round(r.air))) }) : r.share ? t("{m} m³ in a shared box", { m: n(r.ton, 1) }) : big ? t("Special box") : `${n(r.best!.boxes)} × ${t(r.best!.k.name)}`;
  const text = [`${way === "out" ? here : there} → ${way === "out" ? there : here}`, t(by === "sea" ? "By sea" : "By air"), `${n(s.g.n)} × ${n(s.g.l)}×${n(s.g.w)}×${n(s.g.h)} cm, ${n(s.g.kg, s.g.kg % 1 ? 1 : 0)} kg`, kind, `${t("Ready on")}: ${date}`, who, mail, note].filter(Boolean).join("\n");
  const send = (e: FormEvent) => { e.preventDefault(); setTried(true); if (!who.trim() || !okMail || s.bad.length) { requestAnimationFrame(() => document.querySelector<HTMLElement>('.form [aria-invalid="true"]')?.focus()); return; } setDone(true); requestAnimationFrame(() => out.current?.focus()); };
  return (
    <Side name="sea" moment={[0, 2.2]} to={by === "air" ? 1 : 0} eye={EYE} label={t(by === "air" ? "A cargo plane above the sea" : "A container ship at sea")} over={
      <div className="float price" aria-live="polite"><p>{way === "out" ? here : there} → {way === "out" ? there : here}</p><p className="price-big">{big && by === "sea" ? t("On request") : `$${n(price[by])}`}</p><dl><div><dt>{t("Time")}</dt><dd>{t("{a} to {b} days", { a, b })}</dd></div><div><dt>{t("Goes as")}</dt><dd>{kind}</dd></div></dl><small>{t("Sample price, to show how the page works. It is not an offer.")}</small></div>}>
      <h1 className="t-lg">{t("What would it cost?")}</h1><p className="lead mute" style={{ marginTop: 14 }}>{t("The price changes while you type. Nothing is sent until you press the button.")}</p>
      {done ? <div ref={out} tabIndex={-1} className="form" style={{ outline: "none" }}><h2 className="t-md">{t("Your request is ready")}</h2><p>{t("This is a sample site without a mailbox, so nothing has been sent. Copy the text or open it in your own e-mail.")}</p><pre style={{ whiteSpace: "pre-wrap", font: "inherit", background: "var(--mist)", padding: 20, borderRadius: 6 }}>{text}</pre><div className="fit-go"><button className="btn btn-navy" onClick={() => { void navigator.clipboard?.writeText(text).then(() => setCopied(true)); }}><Copy className="still" />{t(copied ? "Copied" : "Copy the text")}</button><a className="btn btn-line" href={`mailto:${site.mail}?subject=${encodeURIComponent(t("Price request"))}&body=${encodeURIComponent(text)}`}><Mail className="still" />{t("Open in e-mail")}</a><button className="more" onClick={() => setDone(false)}>{t("Change something")}</button></div></div> : (
        <form className="form" onSubmit={send} noValidate>
          <fieldset><legend>{t("Which way?")}</legend><Pick label={t("Which way?")} value={way} set={setWay} options={[["out", t("Export")], ["in", t("Import")]]} /><label className="f"><span>{t(way === "out" ? "To" : "From")}</span><select className="in" value={id} onChange={(e) => setId(e.target.value)}>{PORTS.map((x) => <option key={x.id} value={x.id}>{t(x.name)}{x.name === x.land ? "" : `, ${t(x.land)}`}</option>)}</select></label><Pick label={t("By sea or by air")} value={by} set={setBy} options={[["sea", <><Ship />{t("Sea")}</>], ["air", <><Plane />{t("Air")}</>]]} /></fieldset>
          <fieldset><legend>{t("The cartons")}</legend><GoodsFields s={s} /><label className="f"><span>{t("Ready on")}</span><input type="date" className="in" value={date} min={today()} onChange={(e) => setDate(e.target.value)} /></label></fieldset>
          <fieldset><legend>{t("Where should the answer go?")}</legend><div className="form-2"><label className="f"><span>{t("Your name")}</span><input className="in" autoComplete="name" value={who} onChange={(e) => setWho(e.target.value)} aria-invalid={tried && !who.trim()} />{tried && !who.trim() && <span className="bad" role="alert">{t("Please write your name.")}</span>}</label><label className="f"><span>{t("E-mail or phone")}</span><input className="in" value={mail} onChange={(e) => setMail(e.target.value)} aria-invalid={tried && !okMail} />{tried && !okMail && <span className="bad" role="alert">{t("An e-mail address or a phone number, please.")}</span>}</label></div><label className="f"><span>{t("Anything we should know? (optional)")}</span><textarea className="in" value={note} onChange={(e) => setNote(e.target.value)} /></label></fieldset>
          <button className="btn btn-hot btn-big">{t("Prepare my request")}<ArrowUpRight /></button>
        </form>)}
    </Side>
  );
}
