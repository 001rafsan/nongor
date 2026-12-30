import type { Metadata } from "next";
import { isLang, local, tr, type Lang } from "./i18n";
/** Title, description and the address of the same page in the other language. */
export const meta = (lang: Lang, path: string, title: string | null, description?: string): Metadata => ({ ...(title ? { title } : {}), ...(description ? { description } : {}), alternates: { canonical: local(lang, path), languages: { en: path, bn: local("bn", path), "x-default": path } } });
export type LangProps = { params: Promise<{ lang: string }> };
export const pageMeta = (path: string, title: string | null, description?: string) => async ({ params }: LangProps): Promise<Metadata> => { const lang = isLang((await params).lang), t = tr(lang); return meta(lang, path, title && t(title), description && t(description)); };
