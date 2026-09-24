"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Arrow } from "@/components/brand/mark";
import { track } from "@/lib/analytics";

type Cta = { href: string; label: string; id: string };

/**
 * Par de CTAs con marcador selector: un guion que salta, con estela, hacia el botón activo.
 * Jerarquía clara: primario (verde) + secundario (neutro).
 */
export function CtaPair({
  primary = { href: "/comenzar?perfil=proyecto", label: "Presentar mi proyecto", id: "presentar_proyecto" },
  secondary = { href: "/comenzar", label: "Formar parte de la red", id: "formar_parte" },
  location,
  className = "",
}: {
  primary?: Cta;
  secondary?: Cta;
  location: string;
  className?: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const refs = useRef<(HTMLAnchorElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [marker, setMarker] = useState({ x: 0, w: 0, ready: false });

  const measure = useCallback((index: number) => {
    const el = refs.current[index];
    const box = wrap.current;
    if (!el || !box) return;
    const a = el.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    setMarker({ x: a.left - b.left + a.width * 0.2, w: a.width * 0.6, ready: true });
  }, []);

  useEffect(() => {
    measure(active);
    const observer = new ResizeObserver(() => measure(active));
    if (wrap.current) observer.observe(wrap.current);
    return () => observer.disconnect();
  }, [active, measure]);

  const items = [primary, secondary];

  return (
    <div ref={wrap} className={`cta-pair ${className}`} onPointerLeave={() => setActive(0)}>
      {items.map((cta, i) => (
        <Link
          key={cta.id}
          href={cta.href}
          ref={(el) => {
            refs.current[i] = el;
          }}
          className={`btn ${i === 0 ? "btn-primary" : "btn-ghost"}`}
          onPointerEnter={() => setActive(i)}
          onFocus={() => setActive(i)}
          onClick={() => track("cta_click", { cta_id: cta.id, location })}
        >
          {cta.label}
          {i === 0 ? <Arrow className="size-4" /> : null}
        </Link>
      ))}
      <span
        aria-hidden="true"
        className="cta-pair__marker"
        data-ready={marker.ready}
        data-tone={active === 0 ? "acid" : "volt"}
        style={{ transform: `translateX(${marker.x}px)`, width: marker.w }}
      />
      <span
        aria-hidden="true"
        className="cta-pair__trail"
        data-ready={marker.ready}
        data-tone={active === 0 ? "acid" : "volt"}
        style={{ transform: `translateX(${marker.x}px)`, width: marker.w }}
      />
    </div>
  );
}
