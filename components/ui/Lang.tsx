"use client";
import { usePathname } from "next/navigation";
import { createContext, useContext, useMemo, type ReactNode } from "react";
import { bare, digits, num, tr, type Lang, type T } from "@/lib/i18n";
type V = { lang: Lang; t: T; d: (s: string | number) => string; n: (n: number, dp?: number) => string };
const make = (lang: Lang): V => ({ lang, t: tr(lang), d: (s) => digits(lang, s), n: (n, dp) => num(lang, n, dp) });
const Ctx = createContext<V>(make("en"));
export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) { return <Ctx.Provider value={useMemo(() => make(lang), [lang])}>{children}</Ctx.Provider>; }
export const useLang = () => useContext(Ctx);
export const usePath = () => bare(usePathname());
