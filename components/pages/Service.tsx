"use client";
import { ArrowUpRight, Plus } from "lucide-react";
import { useLang } from "@/components/ui/Lang";
import { Link } from "@/components/ui/Link";
import { Part, Stage } from "@/components/ui/Stage";
import { base } from "@/lib/base";
import { service, services } from "@/lib/services";
export function ServicePage({ id }: { id: string }) {
  const { t } = useLang(), s = service(id)!;
  return <>
    <Stage key={id} name={s.name3} vh={170} line={[[0, s.t], [1, s.t]]} eye={{ wide: s.wide, tall: s.tall }} label={t(s.name)}>
      <Part show={[-9, -8, 9, 10]} first className="svc-shade"><div /></Part>
      <div className="part svc"><h1 className="t-xl">{t(s.name)}</h1><p className="lead">{t(s.line)}</p></div>
    </Stage>
    <section className="paper sec"><div className="wrap"><div className="svc-top"><div><p className="t-md" style={{ fontWeight: 600, lineHeight: 1.3, letterSpacing: "-.015em" }}>{t(s.intro)}</p><div className="fit-go" style={{ marginTop: 28 }}><Link href={id === "air" ? "/quote?by=air" : "/quote"} className="btn btn-hot btn-big">{t("Get a price")}<ArrowUpRight /></Link><Link href="/contact" className="btn btn-line btn-big">{t("Ask a question")}</Link></div></div><dl className="svc-facts">{s.facts.map(([a, b]) => <div key={a}><dt>{t(a)}</dt><dd>{t(b)}</dd></div>)}</dl></div></div></section>
    <section className="mist sec"><div className="wrap"><h2 className="t-lg">{t("How it goes")}</h2><ol className="go">{s.steps.map(([a, b]) => <li key={a} className="rise"><h3>{t(a)}</h3><p>{t(b)}</p></li>)}</ol></div></section>
    <section className="paper sec"><div className="wrap svc-top"><div><h2 className="t-md">{t("Good to know")}</h2><div className="faq" style={{ display: "block", marginTop: 24 }}>{s.ask.map(([a, b]) => <details key={a} open><summary>{t(a)}<Plus /></summary><p>{t(b)}</p></details>)}</div></div><div><h2 className="t-md">{t("Papers for this")}</h2><ul className="papers" style={{ marginTop: 24 }}>{s.papers.map((p) => <li key={p} style={{ gridTemplateColumns: "1fr" }}><b>{t(p)}</b></li>)}</ul><Link href="/guide" className="more">{t("All papers, step by step")}<ArrowUpRight /></Link></div></div></section>
    <section className="mist sec"><div className="wrap"><h2 className="t-md" style={{ marginBottom: 24 }}>{t("The other five")}</h2><div className="others">{services.filter((x) => x.id !== id).map((x) => <Link key={x.id} href={`/services/${x.id}`}><img src={`${base}/world/pic-${x.id}.webp`} alt="" width={800} height={600} loading="lazy" />{t(x.name)}</Link>)}</div></div></section>
  </>;
}
