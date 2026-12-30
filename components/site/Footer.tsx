"use client";
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/components/ui/Link";
import { useLang } from "@/components/ui/Lang";
import { services } from "@/lib/services";
import { site } from "@/lib/site";
import { Mark } from "./Mark";
export function Footer() {
  const { t, d } = useLang();
  return (
    <footer className="foot" data-dark>
      <div className="wrap foot-top"><h2>{t("Something to send?")}</h2><Link href="/quote" className="btn btn-hot btn-big">{t("Get a price")}<ArrowUpRight /></Link></div>
      <div className="wrap foot-grid">
        <div className="foot-who"><Link href="/" className="brand"><Mark /><span>{t("Nongor")}</span></Link><p>{t("Export and import from Chattogram")}</p><p>{t(site.street)}<br /><a href={`mailto:${site.mail}`}>{site.mail}</a><br />{d(site.phone)}</p></div>
        <nav aria-label={t("Services")}><h3>{t("Services")}</h3>{services.map((s) => <Link key={s.id} href={`/services/${s.id}`}>{t(s.name)}</Link>)}</nav>
        <nav aria-label={t("Tools")}><h3>{t("Tools")}</h3><Link href="/quote">{t("Get a price")}</Link><Link href="/size">{t("Will it fit?")}</Link><Link href="/track">{t("Track")}</Link><Link href="/guide">{t("Papers you need")}</Link><Link href="/contact">{t("Contact")}</Link></nav>
      </div>
      <p className="wrap foot-note">{t("This is a design sample. The company name, phone, prices and shipments are made up. Sky and ground photos: Poly Haven. Map: Natural Earth.")}</p>
      <div className="foot-word" aria-hidden>NONGOR</div>
    </footer>
  );
}
