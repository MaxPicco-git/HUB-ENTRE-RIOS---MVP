"use client";

import { useCallback, useRef, useState } from "react";
import { segment, usePrefersReducedMotion, useScrollProgress } from "@/components/motion/scroll";

const STEPS = [
  {
    verb: "Detectamos",
    title: "Qué necesita realmente el proyecto",
    body: "Partimos de información estructurada: etapa, propuesta, negocio, dificultades y objetivo. Así aparecen necesidades que muchas veces no están a la vista.",
  },
  {
    verb: "Diagnosticamos",
    title: "Dónde está parado y qué priorizar",
    body: "Un diagnóstico inicial evalúa diez dimensiones y señala fortalezas, riesgos y próximos pasos. Después, el equipo del HUB lo revisa.",
  },
  {
    verb: "Conectamos",
    title: "Con los recursos adecuados",
    body: "Profesionales, empresas, instituciones, financiamiento y conocimiento. No una lista de contactos: las conexiones que el proyecto necesita ahora.",
  },
  {
    verb: "Potenciamos",
    title: "Para que el proyecto avance",
    body: "Acompañamiento y seguimiento orientados a un resultado. Cada avance queda registrado y alimenta el siguiente paso.",
  },
];

const NEEDS = ["Marca", "Modelo de negocio", "Contador", "Abogado", "Ingeniería", "Financiamiento", "Marketing", "Ventas", "Exportación"];
const BARS = [7.5, 6.5, 6, 7, 5, 4.5, 6, 5.5, 3.5, 7];

export function SystemSequence() {
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);

  const onProgress = useCallback((p: number) => {
    const t = segment(p, 0.05, 0.95);
    rail.current?.style.setProperty("--rail", String(t));
    const index = Math.min(STEPS.length - 1, Math.floor(t * STEPS.length));
    if (index !== activeRef.current) {
      activeRef.current = index;
      setActive(index);
    }
  }, []);

  useScrollProgress(ref, onProgress, "sticky", !reduced, 1);

  return (
    <section ref={ref} id="sistema" className="system" data-reduced={reduced} aria-labelledby="system-title">
      <div className="system__stage">
        <div className="container-x system__grid">
          <header className="system__head">
            <p className="index-label">
              <span className="text-acid">HER—03</span> · El sistema
            </p>
            <h2 id="system-title" className="system__title font-display">
              Un sistema, no un directorio.
            </h2>
          </header>

          <div className="system__steps">
            <div ref={rail} className="system__rail" aria-hidden="true">
              <span className="system__rail-fill" />
              <span className="system__rail-head" />
            </div>
            <ol className="system__list">
            {STEPS.map((s, i) => (
              <li key={s.verb} className="system__step" data-active={reduced || i === active} data-done={i < active} aria-current={!reduced && i === active ? "step" : undefined}>
                <span className="system__step-index index-label">0{i + 1}</span>
                <div>
                  <h3 className="system__verb font-display">{s.verb}</h3>
                  <div className="system__detail">
                    <div>
                      <p className="system__step-title">{s.title}</p>
                      <p className="system__step-body">{s.body}</p>
                    </div>
                  </div>
                </div>
              </li>
            ))}
            </ol>
          </div>

          <div className="system__screen crosshairs" aria-hidden="true">
            <div className="system__screen-bar">
              <span className="index-label">fig. 0{active + 1}</span>
              <span className="index-label">{STEPS[active]?.verb}</span>
            </div>

            <div className="system__panel" data-show={active === 0}>
              <p className="system__quote">“Quiero crear una fábrica de alimentos.”</p>
              <ul className="system__needs">
                {NEEDS.map((n, i) => (
                  <li key={n} style={{ "--i": i } as React.CSSProperties}>
                    {n}
                  </li>
                ))}
              </ul>
            </div>

            <div className="system__panel" data-show={active === 1}>
              <div className="system__score">
                <svg viewBox="0 0 120 120" className="system__ring">
                  <circle cx="60" cy="60" r="52" className="system__ring-track" />
                  <circle cx="60" cy="60" r="52" className="system__ring-fill" pathLength={100} />
                </svg>
                <div className="system__score-value">
                  <span className="font-display">64</span>
                  <span className="index-label">/100</span>
                </div>
              </div>
              <ul className="system__bars">
                {BARS.map((b, i) => (
                  <li key={i} style={{ "--v": b / 10, "--i": i } as React.CSSProperties} />
                ))}
              </ul>
              <p className="system__band">Potencial de crecimiento</p>
            </div>

            <div className="system__panel" data-show={active === 2}>
              <svg viewBox="0 0 200 140" className="system__net">
                {[
                  [30, 28, "Contadora"],
                  [170, 26, "Comex"],
                  [22, 112, "Crédito"],
                  [178, 110, "Marca"],
                  [100, 128, "Proveedor"],
                ].map(([x, y, label], i) => (
                  <g key={String(label)} className="system__net-link" style={{ "--i": i } as React.CSSProperties}>
                    <line x1="100" y1="70" x2={x} y2={y} pathLength={1} />
                    <circle cx={x} cy={y} r="4" />
                    <text x={x} y={Number(y) + (Number(y) > 70 ? -9 : 14)} textAnchor="middle">
                      {label}
                    </text>
                  </g>
                ))}
                <circle cx="100" cy="70" r="11" className="system__net-core" />
              </svg>
            </div>

            <div className="system__panel" data-show={active === 3}>
              <svg viewBox="0 0 200 120" className="system__growth">
                <path d="M10 104 C 50 100, 60 80, 90 74 S 140 40, 190 14" pathLength={1} />
                {[
                  [10, 104],
                  [90, 74],
                  [140, 44],
                  [190, 14],
                ].map(([x, y], i) => (
                  <circle key={i} cx={x} cy={y} r="3.5" style={{ "--i": i } as React.CSSProperties} />
                ))}
              </svg>
              <ul className="system__milestones">
                <li>Mes 1 · Marca registrada</li>
                <li>Mes 3 · Habilitaciones</li>
                <li>Mes 6 · Primera exportación</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
