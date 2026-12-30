import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ServicePage } from "@/components/pages/Service";
import { isLang, tr } from "@/lib/i18n";
import { meta } from "@/lib/meta";
import { service, services } from "@/lib/services";
type Props = { params: Promise<{ lang: string; id: string }> };
export const generateStaticParams = () => services.map((s) => ({ id: s.id }));
export async function generateMetadata({ params }: Props): Promise<Metadata> { const p = await params, lang = isLang(p.lang), t = tr(lang), s = service(p.id); return s ? meta(lang, `/services/${s.id}`, t(s.name), t(s.intro)) : {}; }
export default async function Page({ params }: Props) { const { id } = await params; if (!service(id)) notFound(); return <ServicePage id={id} />; }
