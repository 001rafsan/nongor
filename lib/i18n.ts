import { bn } from "./bn";
export type Lang = "en" | "bn";
export const langs: Lang[] = ["en", "bn"];
export const isLang = (s: string): Lang => (s === "bn" ? "bn" : "en");
/** The same page in one language: English without a prefix, Bangla under /bn. */
export const local = (lang: Lang, href: string) => (lang === "bn" && href.startsWith("/") ? ("/bn" + href).replace(/^\/bn\/(?=$|[?#])/, "/bn") : href);
export const bare = (path: string) => path.replace(/^\/(en|bn)(?=\/|$)/, "").replace(/\/+$/, "") || "/";
const D = "০১২৩৪৫৬৭৮৯";
export const digits = (lang: Lang, s: string | number) => (lang === "bn" ? String(s).replace(/\d/g, (d) => D[+d]) : String(s));
export type T = (s: string, v?: Record<string, string | number>) => string;
/** Looks a sentence up by its English text. {name} parts are filled in, numbers in the digits of the language. */
export const tr = (lang: Lang): T => (s, v) => { let o = lang === "bn" ? bn[s] ?? s : s; if (v) for (const k in v) o = o.replaceAll(`{${k}}`, digits(lang, v[k])); return o; };
export const num = (lang: Lang, n: number, dp = 0) => digits(lang, n.toLocaleString("en-IN", { minimumFractionDigits: dp, maximumFractionDigits: dp }));
