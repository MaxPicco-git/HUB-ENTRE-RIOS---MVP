"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Arrow } from "@/components/brand/mark";
import { track } from "@/lib/analytics";

/**
 * Hero comercial: va al grano. Promesa, a quién le sirve y qué hacer ahora.
 * El sujeto rota para cubrir los cuatro públicos sin diluir el mensaje.
 */
const AUDIENCES = [
  { from: "tu emprendimiento", to: "con los profesionales que necesita" },
  { from: "tu negocio", to: "con emprendimientos que lo potencian" },
  { from: "tu profesión", to: "con proyectos que te contratan" },
  { from: "tu idea", to: "con quien ya hizo el camino" },
];

export function SalesHero() {
  const [i, setI] = useState(0);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % AUDIENCES.length), 3200);
    return () => window.clearInterval(id);
  }, []);

  const current = AUDIENCES[i]!;

  return (
    <section className="sales-hero" aria-labelledby="sales-hero-title">
      <div className="container-x sales-hero__inner">
        <p className="sales-hero__eyebrow">
          <span className="sales-hero__dot" aria-hidden="true" />
          Entre Ríos · Plataforma de desarrollo productivo
        </p>

        <h1 id="sales-hero-title" className="sales-hero__title font-display">
          <span className="sales-hero__static">Conectamos</span>
          <span className="sales-hero__line">
            <span className="sales-hero__slot sales-hero__slot--acid" key={`a-${i}`}>
              {current.from}
            </span>
          </span>
          <span className="sales-hero__line">
            <span className="sales-hero__slot" key={`b-${i}`}>
              {current.to}
            </span>
          </span>
        </h1>

        <p className="sales-hero__lead">
          No conectamos personas: <strong>hacemos que los proyectos sucedan.</strong> Diagnosticamos en qué está trabado
          tu proyecto, te decimos qué ordenar primero y te conectamos con el profesional que lo resuelve.
        </p>

        <div className="sales-hero__actions">
          <Link
            href="/comenzar?perfil=proyecto"
            className="btn btn-primary btn-lg"
            onClick={() => track("cta_click", { cta_id: "diagnostico_gratis", location: "hero" })}
          >
            Hacé tu diagnóstico gratis <Arrow className="size-4" />
          </Link>
          <Link
            href="#publicos"
            className="btn btn-ghost btn-lg"
            onClick={() => track("cta_click", { cta_id: "ver_caminos", location: "hero" })}
          >
            Ver qué me conviene
          </Link>
        </div>

        <ul className="sales-hero__proof">
          <li>10 dimensiones evaluadas</li>
          <li>Resultado en 8 minutos</li>
          <li>Sin costo y sin tarjeta</li>
          <li>Profesionales con tarifa preferencial</li>
        </ul>
      </div>
    </section>
  );
}
