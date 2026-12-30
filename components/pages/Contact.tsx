"use client";
import { ArrowUpRight, Mail } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useLang } from "@/components/ui/Lang";
import { Side } from "@/components/ui/Stage";
import { site } from "@/lib/site";
const EYE = { wide: [[0, 24, 2, 18.4, -0.2, 5.6, 6.6, 46, 0.25, 0], [0.5, 20.4, 2.1, 17, 3.6, 3, 7.2, 40, 0.25, 0], [1, 40, 3.2, 18.6, 17, 2.7, 7.8, 40, 0.25, 0]], tall: [[0, 30, 2.2, 21, 0.4, 6.4, 7, 50, 0, 0.18], [0.5, 24, 2.6, 18.4, 3.4, 3, 7.4, 44, 0, 0.22], [1, 46, 3.6, 19.4, 17, 2.7, 7.8, 44, 0, 0.22]] };
export function Contact() {
  const { t, d } = useLang(), [who, setWho] = useState(""), [mail, setMail] = useState(""), [what, setWhat] = useState(""), [tried, setTried] = useState(false), [done, setDone] = useState(false), okMail = /^\S+@\S+\.\S+$/.test(mail) || mail.replace(/\D/g, "").length >= 9, filled = [who.trim(), okMail, what.trim().length > 3].filter(Boolean).length;
  const send = (e: FormEvent) => { e.preventDefault(); setTried(true); if (filled < 3) { requestAnimationFrame(() => document.querySelector<HTMLElement>('.form [aria-invalid="true"]')?.focus()); return; } setDone(true); };
  return (
    <Side name="port" moment={[0.1, 2]} to={done ? 1 : filled / 6} eye={EYE} label={t("A crane lowers a container onto a truck while you fill in the form")}>
      <h1 className="t-lg">{t("Talk to us")}</h1><p className="lead mute" style={{ marginTop: 14 }}>{t("Write in Bangla or English. Tell us what it is, how much, and when it has to be there.")}</p>
      <dl className="reach">{([["Office", t(site.street)], ["Phone", d(site.phone)], ["E-mail", <a key="m" href={`mailto:${site.mail}`}>{site.mail}</a>], ["Open", t("Saturday to Thursday, 9 am to 8 pm")]] as const).map(([a, b]) => <div key={a}><dt>{t(a)}</dt><dd>{b}</dd></div>)}</dl>
      {done ? <div className="form" role="status"><h2 className="t-md">{t("Your message is ready")}</h2><p>{t("This is a sample site without a mailbox, so nothing has been sent. You can send it from your own e-mail.")}</p><div className="fit-go"><a className="btn btn-navy" href={`mailto:${site.mail}?subject=${encodeURIComponent(who)}&body=${encodeURIComponent(`${what}\n\n${who}\n${mail}`)}`}><Mail className="still" />{t("Open in e-mail")}</a><button className="more" onClick={() => setDone(false)}>{t("Change something")}</button></div></div> : (
        <form className="form" onSubmit={send} noValidate><div className="form-2"><label className="f"><span>{t("Your name")}</span><input className="in" autoComplete="name" value={who} onChange={(e) => setWho(e.target.value)} aria-invalid={tried && !who.trim()} />{tried && !who.trim() && <span className="bad" role="alert">{t("Please write your name.")}</span>}</label><label className="f"><span>{t("E-mail or phone")}</span><input className="in" value={mail} onChange={(e) => setMail(e.target.value)} aria-invalid={tried && !okMail} />{tried && !okMail && <span className="bad" role="alert">{t("An e-mail address or a phone number, please.")}</span>}</label></div><label className="f"><span>{t("Your message")}</span><textarea className="in" value={what} onChange={(e) => setWhat(e.target.value)} aria-invalid={tried && what.trim().length <= 3} />{tried && what.trim().length <= 3 && <span className="bad" role="alert">{t("A few words about the goods, please.")}</span>}</label><button className="btn btn-hot btn-big">{t("Prepare my message")}<ArrowUpRight /></button></form>)}
    </Side>
  );
}
