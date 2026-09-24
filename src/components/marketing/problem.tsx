"use client";

import { useCallback, useRef } from "react";
import { easeInOut, lerp, segment, usePrefersReducedMotion, useScrollProgress } from "@/components/motion/scroll";

const JOURNEY = ["Un curso en un lado.", "Un contador en otro.", "Un abogado.", "Un diseñador.", "Un programador.", "Un crédito.", "Un mentor."];
const EXISTS = ["El conocimiento existe.", "Los profesionales existen.", "Los fondos existen.", "Las empresas existen.", "Las oportunidades existen."];

const round = (n: number) => Math.round(n * 100) / 100;

// Nodos dispersos → alineados en retícula (integración)
const NODES = Array.from({ length: 16 }, (_, i) => {
  const seed = Math.sin(i * 91.7) * 10000;
  const r1 = seed - Math.floor(seed);
  const r2 = Math.sin(i * 12.3) * 0.5 + 0.5;
  return {
    from: { x: round(8 + r1 * 84), y: round(8 + r2 * 84) },
    to: { x: 20 + (i % 4) * 20, y: 20 + Math.floor(i / 4) * 20 },
    label: ["Curso", "Contador", "Abogado", "Diseño", "Software", "Crédito", "Mentor", "Proveedor", "Mercado", "Talento", "Datos", "IA", "Marca", "Socios", "Ventas", "Export."][i]!,
  };
});

export function Problem() {
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const lines = useRef<(HTMLElement | null)[]>([]);
  const nodes = useRef<(SVGGElement | null)[]>([]);
  const links = useRef<SVGGElement>(null);
  const verdict = useRef<HTMLParagraphElement>(null);

  const onProgress = useCallback((p: number) => {
    const all = lines.current;
    all.forEach((el, i) => {
      if (!el) return;
      const start = 0.08 + (i / all.length) * 0.6;
      const t = segment(p, start, start + 0.08);
      el.style.opacity = String(0.14 + t * 0.86);
    });
    const merge = easeInOut(segment(p, 0.55, 0.85));
    nodes.current.forEach((g, i) => {
      const n = NODES[i];
      if (!g || !n) return;
      g.setAttribute("transform", `translate(${lerp(n.from.x, n.to.x, merge)} ${lerp(n.from.y, n.to.y, merge)})`);
      g.style.setProperty("--merge", String(merge));
    });
    links.current?.style.setProperty("opacity", String(segment(p, 0.78, 0.9)));
    if (verdict.current) {
      const v = segment(p, 0.8, 0.9);
      verdict.current.style.opacity = String(v);
      verdict.current.style.transform = `translateY(${(1 - v) * 16}px)`;
    }
  }, []);

  useScrollProgress(ref, onProgress, "sticky", !reduced, 1);

  let lineIndex = 0;
  const register = (el: HTMLElement | null, i: number) => {
    lines.current[i] = el;
  };

  return (
    <section ref={ref} className="problem" data-reduced={reduced} aria-labelledby="problem-title">
      <div className="problem__stage">
        <div className="container-x problem__grid">
          <div className="problem__text">
            <p className="index-label">
              <span className="text-acid">HER—02</span> · El problema
            </p>
            <h2 id="problem-title" className="problem__title font-display">
              Hacer crecer un proyecto hoy es recorrer decenas de lugares distintos.
            </h2>
            <p className="problem__journey" aria-label={JOURNEY.join(" ")}>
              {JOURNEY.map((line) => {
                const i = lineIndex++;
                return (
                  <span key={line} ref={(el) => register(el, i)} aria-hidden="true">
                    {line}{" "}
                  </span>
                );
              })}
            </p>
            <p className="problem__cost">En el camino se pierde tiempo, se pierde dinero y muchas veces se abandona.</p>
          </div>

          <div className="problem__visual">
            <svg viewBox="0 0 100 100" className="problem__svg" role="img" aria-label="Recursos dispersos que se integran en una trama.">
              <g ref={links} className="problem__links" opacity="0">
                {[20, 40, 60, 80].map((v) => (
                  <g key={v}>
                    <line x1="20" x2="80" y1={v} y2={v} />
                    <line y1="20" y2="80" x1={v} x2={v} />
                  </g>
                ))}
                <line x1="20" y1="20" x2="80" y2="80" />
                <line x1="80" y1="20" x2="20" y2="80" />
              </g>
              {NODES.map((n, i) => (
                <g
                  key={n.label}
                  ref={(el) => {
                    nodes.current[i] = el;
                  }}
                  transform={`translate(${reduced ? n.to.x : n.from.x} ${reduced ? n.to.y : n.from.y})`}
                  className="problem__node"
                >
                  <circle r="1.6" />
                  <text y="-3.2" textAnchor="middle">
                    {n.label}
                  </text>
                </g>
              ))}
            </svg>
            <ul className="problem__exists">
              {EXISTS.map((line) => {
                const i = lineIndex++;
                return (
                  <li key={line} ref={(el) => register(el, i)}>
                    {line}
                  </li>
                );
              })}
            </ul>
            <p ref={verdict} className="problem__verdict font-display">
              Pero nadie los <span className="text-acid">integra</span>.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
