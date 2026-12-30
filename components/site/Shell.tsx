"use client";
import Lenis from "lenis";
import { useEffect, type ReactNode } from "react";
import { usePath, useLang } from "@/components/ui/Lang";
import { calm } from "@/lib/util";
import { Doors } from "./Doors";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { World } from "./World";
let lenis: Lenis | null = null;
export const glide = (y: number | HTMLElement) => { if (lenis) lenis.scrollTo(y, { offset: 0, duration: 1.2 }); else if (typeof y === "number") scrollTo(0, y); else y.scrollIntoView(); };
export function Shell({ children }: { children: ReactNode }) {
  const path = usePath(), { t } = useLang();
  useEffect(() => { if (calm()) return; const l = (lenis = new Lenis({ lerp: 0.12, wheelMultiplier: 1, anchors: true })); let f = 0; const go = (n: number) => { l.raf(n); f = requestAnimationFrame(go); }; f = requestAnimationFrame(go); return () => { cancelAnimationFrame(f); l.destroy(); lenis = null; }; }, []);
  useEffect(() => { if (!location.hash) lenis?.scrollTo(0, { immediate: true, force: true }); lenis?.resize(); }, [path]);
  // Blocks rise a little when they come into view.
  useEffect(() => { if (calm()) return; const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("seen"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" }); const scan = () => document.querySelectorAll(".rise:not(.seen)").forEach((e) => io.observe(e)); scan(); const m = new MutationObserver(scan); m.observe(document.getElementById("main")!, { childList: true, subtree: true }); return () => { io.disconnect(); m.disconnect(); }; }, [path]);
  return <><a href="#main" className="skip">{t("Skip to content")}</a><World /><Header /><main id="main">{children}</main><Footer /><Doors /></>;
}
