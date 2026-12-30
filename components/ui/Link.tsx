"use client";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps, MouseEvent } from "react";
import { through } from "@/components/site/Doors";
import { local } from "@/lib/i18n";
import { useLang, usePath } from "./Lang";
export function useGo() { const { lang } = useLang(), r = useRouter(), path = usePath(); return (href: string) => { const to = local(lang, href); if (href.split(/[?#]/)[0] === path) r.push(to); else { r.prefetch(to); through(() => r.push(to)); } }; }
/** A link in the language of the page. Going to another page closes the container doors first. */
export function Link({ href, onClick, ...p }: Omit<ComponentProps<typeof NextLink>, "href"> & { href: string }) {
  const { lang } = useLang(), path = usePath(), go = useGo();
  const click = (e: MouseEvent<HTMLAnchorElement>) => { onClick?.(e); if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !href.startsWith("/") || href.split(/[?#]/)[0] === path) return; e.preventDefault(); go(href); };
  return <NextLink href={local(lang, href)} onClick={click} {...p} />;
}
