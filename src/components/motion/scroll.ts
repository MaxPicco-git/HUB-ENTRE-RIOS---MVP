"use client";

import { useEffect, useLayoutEffect, useState, type RefObject } from "react";
import { ScrollTrigger } from "@/lib/gsap";
import { isReducedMotion, MOTION_EVENT } from "@/lib/motion-preference";

export type ProgressMode = "sticky" | "through";

/**
 * Progreso de scroll (0..1) de un bloque, vía ScrollTrigger (sincronizado con Lenis).
 * Escribe `--p` en el elemento y llama a `onProgress(progress, velocidadPorFrame)`.
 *
 * `tail`: altos de viewport reservados al final del bloque (la sección se "sostiene"
 * mientras la siguiente la cubre). El progreso llega a 1 antes de ese tramo.
 */
export function useScrollProgress(
  ref: RefObject<HTMLElement | null>,
  onProgress?: (progress: number, velocity: number) => void,
  mode: ProgressMode = "sticky",
  enabled = true,
  tail = 0,
) {
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    const emit = (p: number, v: number) => {
      el.style.setProperty("--p", p.toFixed(4));
      onProgress?.(p, v);
    };
    const trigger = ScrollTrigger.create({
      trigger: el,
      start: mode === "sticky" ? "top top" : "top bottom",
      end: mode === "sticky" ? () => `+=${Math.max(1, el.offsetHeight - window.innerHeight * (1 + tail))}` : "bottom top",
      invalidateOnRefresh: true,
      onUpdate: (self) => emit(self.progress, self.getVelocity() / 60),
      onRefresh: (self) => emit(self.progress, 0),
    });
    emit(trigger.progress, 0);
    return () => trigger.kill();
  }, [ref, onProgress, mode, enabled, tail]);
}

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useIsomorphicLayoutEffect(() => {
    const update = () => setReduced(isReducedMotion());
    update();
    window.addEventListener(MOTION_EVENT, update);
    return () => window.removeEventListener(MOTION_EVENT, update);
  }, []);
  return reduced;
}

export const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export const clamp01 = (n: number) => Math.min(Math.max(n, 0), 1);
/** Remapea p del rango [a,b] a [0,1]. */
export const segment = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
