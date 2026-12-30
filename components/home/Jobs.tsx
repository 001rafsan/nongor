"use client";
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/components/ui/Link";
import { useLang } from "@/components/ui/Lang";
import { base } from "@/lib/base";
import { services } from "@/lib/services";
export function Jobs({ page }: { page?: boolean }) {
  const { t } = useLang(), H = page ? "h1" : "h2";
  return (
    <section className={page ? "paper" : "paper sec"} style={page ? { paddingTop: 128, paddingBottom: 96 } : undefined}><div className="wrap">
      <div className="sec-head"><H className="t-lg">{t("Six jobs. One phone number.")}</H><p className="lead mute">{t("Use us for the whole way or for one part of it. The person who books your box is also the one who picks up when you call.")}</p></div>
      <div className="jobs">{services.map((s, i) => <Link key={s.id} href={`/services/${s.id}`} className="job rise"><div className="job-pic"><img src={`${base}/world/pic-${s.id}.webp`} alt="" width={i < 2 ? 1120 : 800} height={i < 2 ? 630 : 600} decoding="async" fetchPriority={page ? undefined : "low"} /></div><div className="job-text"><h3>{t(s.name)}</h3><ArrowUpRight /><p>{t(s.line)}</p></div></Link>)}</div>
    </div></section>
  );
}
