"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { usePrefersReducedMotion } from "./scroll";

let instance: Lenis | null = null;
export const getLenis = () => instance;

const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);

/** Desplaza suave a un elemento (con Lenis si está activo). */
export function scrollToElement(target: Element, duration = 1.6) {
  if (instance) instance.scrollTo(target as HTMLElement, { duration, easing: easeOutQuart });
  else target.scrollIntoView({ behavior: "smooth" });
}

/**
 * Scroll inercial (Lenis) sincronizado con el reloj de GSAP:
 * un único rAF para Lenis, ScrollTrigger y todas las animaciones.
 */
export function SmoothScroll() {
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    let refreshTimer = 0;
    const scheduleRefresh = () => {
      window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 180);
    };
    // Cambios de alto del contenido (fuentes, secciones que se miden) → recalcular triggers.
    const ro = new ResizeObserver(scheduleRefresh);
    ro.observe(document.body);
    document.fonts?.ready.then(() => ScrollTrigger.refresh());

    if (reduced) {
      return () => {
        ro.disconnect();
        window.clearTimeout(refreshTimer);
      };
    }

    const lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 1 });
    instance = lenis;
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    // Anclas internas (/#caminos) con desplazamiento suave.
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey) return;
      const anchor = (event.target as Element | null)?.closest?.("a[href*='#']") as HTMLAnchorElement | null;
      if (!anchor) return;
      const url = new URL(anchor.href);
      if (url.pathname !== window.location.pathname || !url.hash) return;
      const target = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (!target) return;
      event.preventDefault();
      scrollToElement(target, 1.8);
      history.replaceState(null, "", url.hash);
    };
    document.addEventListener("click", onClick);

    return () => {
      document.removeEventListener("click", onClick);
      gsap.ticker.remove(tick);
      lenis.destroy();
      instance = null;
      ro.disconnect();
      window.clearTimeout(refreshTimer);
    };
  }, [reduced]);

  return null;
}
