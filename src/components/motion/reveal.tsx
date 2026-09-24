"use client";

import { useEffect, useRef, type ElementType, type ComponentPropsWithoutRef } from "react";

type RevealProps<T extends ElementType> = {
  as?: T;
  /** Margen inferior del viewport para disparar (0.15 = 15% antes del borde). */
  threshold?: number;
  once?: boolean;
} & ComponentPropsWithoutRef<T>;

/**
 * Marca el contenedor con [data-in] al entrar en pantalla.
 * Los hijos con [data-reveal] animan vía CSS (sin JS por frame).
 */
export function Reveal<T extends ElementType = "div">({ as, threshold = 0.15, once = true, ...props }: RevealProps<T>) {
  const ref = useRef<HTMLElement>(null);
  const Tag = (as ?? "div") as ElementType;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          el.setAttribute("data-in", "");
          if (once) observer.disconnect();
        } else if (!once) {
          el.removeAttribute("data-in");
        }
      },
      { rootMargin: `0px 0px -${Math.round(threshold * 100)}% 0px` },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, once]);

  return <Tag ref={ref} {...props} />;
}
