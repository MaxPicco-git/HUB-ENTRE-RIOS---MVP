"use client";

import { useEffect, useRef } from "react";

/**
 * Escena de la Home. Permite el "salto de página":
 * - `cover`: la escena entra por encima de la anterior (como una página nueva).
 * - `hold`: el contenido se sostiene fijo al final durante 100svh mientras la siguiente lo cubre.
 * - `holdTarget`: para secciones que ya tienen un escenario sticky propio (hero, problema…),
 *   el selector del elemento que se "empuja hacia atrás" en la transición.
 */
export function Scene({
  id,
  index,
  label,
  cover = false,
  hold = false,
  holdTarget,
  z,
  children,
}: {
  id: string;
  index: string;
  label: string;
  cover?: boolean;
  hold?: boolean;
  holdTarget?: string;
  z: number;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scene = ref.current;
    const inner = scene?.querySelector<HTMLElement>(":scope > .scene__hold");
    if (!scene || !inner) return;
    // Queda pegado cuando su borde inferior toca el fondo del viewport.
    const set = () => scene.style.setProperty("--hold-top", `${Math.min(0, window.innerHeight - inner.offsetHeight)}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(inner);
    window.addEventListener("resize", set);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", set);
    };
  }, [hold]);

  const className = ["scene", cover && "scene--cover", hold && "scene--pad"].filter(Boolean).join(" ");

  return (
    <div
      ref={ref}
      id={`escena-${id}`}
      className={className}
      data-scene={index}
      data-label={label}
      data-hold-target={hold ? ":scope > .scene__hold" : holdTarget}
      style={{ "--z": z } as React.CSSProperties}
    >
      {cover ? (
        <span className="scene__edge" aria-hidden="true">
          <i />
          <i />
        </span>
      ) : null}
      {hold ? <div className="scene__hold">{children}</div> : children}
    </div>
  );
}
