import type { Metadata, Viewport } from "next";
import "../globals.css";
import { Shell } from "@/components/site/Shell";
import { LangProvider } from "@/components/ui/Lang";
import { base } from "@/lib/base";
import { isLang, langs, tr } from "@/lib/i18n";
import type { LangProps } from "@/lib/meta";
import { site } from "@/lib/site";
export const generateStaticParams = () => langs.map((lang) => ({ lang }));
export async function generateMetadata({ params }: LangProps): Promise<Metadata> {
  const lang = isLang((await params).lang), t = tr(lang), name = t(site.name);
  return { metadataBase: new URL(site.url), title: { default: `${name}: ${t(site.tag)}`, template: `%s | ${name}` }, description: t("We ship, clear and deliver between Bangladesh and twelve ports, by sea, air and road."), icons: { icon: `${base}/icon.svg` }, openGraph: { type: "website", siteName: name, locale: lang === "bn" ? "bn_BD" : "en_GB", images: [{ url: "/world/share.jpg", width: 1200, height: 630 }] } };
}
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b2239" };
export default async function Layout({ children, params }: LangProps & { children: React.ReactNode }) {
  const lang = isLang((await params).lang);
  return <html lang={lang}><body><LangProvider lang={lang}><Shell>{children}</Shell></LangProvider></body></html>;
}
