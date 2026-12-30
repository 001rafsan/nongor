"use client";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Link } from "@/components/ui/Link";
import { useLang, usePath } from "@/components/ui/Lang";
import { typed } from "@/lib/base";
import { langs, local, type Lang } from "@/lib/i18n";
import { cx } from "@/lib/util";
import { through } from "./Doors";
import { Mark } from "./Mark";
export const NAV: [string, string][] = [["/services", "Services"], ["/size", "Will it fit?"], ["/track", "Track"], ["/guide", "Guide"], ["/contact", "Contact"]];
function LangSwitch() {
  const { lang, t } = useLang(), path = usePath(), r = useRouter(), names: Record<Lang, [string, string]> = { en: ["EN", "English"], bn: ["বাং", "বাংলা"] };
  return <div className="lang" role="group" aria-label={t("Language")}>{langs.map((l) => <a key={l} href={typed(local(l, path))} lang={l} hrefLang={l} aria-label={names[l][1]} aria-current={l === lang ? "true" : undefined} onClick={(e) => { if (e.button || e.metaKey || e.ctrlKey) return; e.preventDefault(); if (l !== lang) through(() => r.push(local(l, path) + location.search, { scroll: false })); }}>{names[l][0]}</a>)}</div>;
}
export function Header() {
  const { t } = useLang(), path = usePath(), [tone, setTone] = useState<"over" | "paper">(["/quote", "/track", "/guide", "/contact", "/size", "/services"].includes(path) ? "paper" : "over"), [open, setOpen] = useState(false), btn = useRef<HTMLButtonElement>(null);
  useEffect(() => { let f = 0; const see = () => { f = 0; const over = [...document.querySelectorAll(".stage, [data-dark]")].some((e) => { const b = e.getBoundingClientRect(); return b.top < 40 && b.bottom > 40; }); setTone(over ? "over" : "paper"); }, ask = () => { f ||= requestAnimationFrame(see); }; see(); addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask); return () => { removeEventListener("scroll", ask); removeEventListener("resize", ask); cancelAnimationFrame(f); }; }, [path]);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } }; addEventListener("keydown", k); document.documentElement.classList.add("locked"); return () => { removeEventListener("keydown", k); document.documentElement.classList.remove("locked"); }; }, [open]);
  const cur = (h: string) => (path === h || path.startsWith(h + "/") ? "page" : undefined);
  return (
    <header className={cx("head", tone === "paper" && !open && "head-paper", open && "head-open")}>
      <Link href="/" className="brand" aria-label={t("Nongor, home")}><Mark /><span>{t("Nongor")}</span></Link>
      <nav aria-label={t("Main")} className="nav">{NAV.map(([h, n]) => <Link key={h} href={h} aria-current={cur(h)}>{t(n)}</Link>)}</nav>
      <div className="head-end"><LangSwitch /><Link href="/quote" className="btn btn-hot head-cta">{t("Get a price")}<ArrowUpRight /></Link><button ref={btn} className="burger" aria-expanded={open} aria-controls="menu" aria-label={t(open ? "Close menu" : "Open menu")} onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button></div>
      <div id="menu" className="sheet" inert={!open}>{[["/", "Home"] as [string, string], ...NAV, ["/quote", "Get a price"] as [string, string]].map(([h, n]) => <Link key={h} href={h} aria-current={cur(h)} onClick={() => setOpen(false)}>{t(n)}</Link>)}</div>
    </header>
  );
}
