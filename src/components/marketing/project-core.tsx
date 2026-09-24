"use client";

import { useEffect, useRef, useState } from "react";
import { isReducedMotion } from "@/lib/motion-preference";
import { Reveal } from "@/components/motion/reveal";

const RESOURCES = [
  "Marca",
  "Modelo de negocio",
  "Contabilidad",
  "Legal",
  "Ingeniería",
  "Financiamiento",
  "Marketing",
  "Ventas",
  "Tecnología",
  "Exportación",
  "Proveedores",
  "Talento",
] as const;

const EXAMPLES = [
  { id: "alimentos", label: "Fábrica de alimentos", needs: ["Marca", "Modelo de negocio", "Contabilidad", "Ingeniería", "Financiamiento", "Marketing", "Ventas", "Exportación"] },
  { id: "apicola", label: "Cooperativa apícola", needs: ["Marca", "Financiamiento", "Legal", "Ventas", "Exportación", "Proveedores"] },
  { id: "agtech", label: "Startup agtech", needs: ["Modelo de negocio", "Legal", "Tecnología", "Financiamiento", "Talento", "Ventas"] },
] as const;

export function ProjectCore() {
  const [example, setExample] = useState<(typeof EXAMPLES)[number]["id"]>("alimentos");
  const current = EXAMPLES.find((e) => e.id === example)!;

  return (
    <section className="core" aria-labelledby="core-title">
      <div className="core__split">
        <Reveal className="core__left">
          <div className="core__left-inner">
            <p className="index-label" data-reveal>
              <span className="text-acid">HER—04</span> · La unidad central
            </p>
            <h2 id="core-title" className="core__title font-display" data-reveal style={{ "--i": 1 } as React.CSSProperties}>
              No giramos alrededor de personas ni empresas. <span className="text-volt-text">Giramos alrededor del proyecto.</span>
            </h2>
            <p className="core__lead" data-reveal style={{ "--i": 2 } as React.CSSProperties}>
              Cada proyecto necesita una combinación distinta de capacidades. El HUB las identifica y las organiza alrededor de él.
              Elegí un ejemplo:
            </p>
            <div className="core__tabs" role="tablist" aria-label="Ejemplos de proyectos" data-reveal style={{ "--i": 3 } as React.CSSProperties}>
              {EXAMPLES.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  role="tab"
                  id={`tab-${e.id}`}
                  aria-selected={e.id === example}
                  aria-controls="core-orbit"
                  className="chip"
                  data-checked={e.id === example}
                  onClick={() => setExample(e.id)}
                >
                  {e.label}
                </button>
              ))}
            </div>
            <p className="sr-only" aria-live="polite">
              {current.label}: necesita {current.needs.join(", ")}.
            </p>
          </div>
        </Reveal>

        <div className="core__right">
          <div id="core-orbit" role="tabpanel" aria-labelledby={`tab-${example}`} className="core__orbit">
            <div className="core__rings" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <ul className="core__resources" aria-hidden="true">
              {RESOURCES.map((r, i) => {
                const on = (current.needs as readonly string[]).includes(r);
                const angle = (i / RESOURCES.length) * Math.PI * 2 - Math.PI / 2;
                return (
                  <li
                    key={r}
                    data-on={on}
                    style={
                      {
                        "--x": `${(Math.cos(angle) * 50 + 50).toFixed(2)}%`,
                        "--y": `${(Math.sin(angle) * 50 + 50).toFixed(2)}%`,
                        "--a": `${Math.round((angle * 180) / Math.PI + 90)}deg`,
                      } as React.CSSProperties
                    }
                  >
                    <span className="core__beam" />
                    <span className="core__label">{r}</span>
                  </li>
                );
              })}
            </ul>
            <div className="core__center">
              <span className="index-label">Proyecto</span>
              <span className="core__center-name font-display">{current.label}</span>
            </div>
          </div>
          <PixelFlame />
        </div>
      </div>
    </section>
  );
}

/** Llama digital pixelada (verde → púrpura). Solo anima mientras está en pantalla. */
function PixelFlame() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduced = isReducedMotion();
    const cell = 10;
    let cols = 0, rows = 0, heat: Float32Array = new Float32Array(0), raf = 0, visible = false, last = 0;

    const resize = () => {
      cols = Math.ceil(canvas.clientWidth / cell);
      rows = Math.ceil(canvas.clientHeight / cell);
      canvas.width = cols * cell;
      canvas.height = rows * cell;
      heat = new Float32Array(cols * rows);
    };

    const step = () => {
      for (let x = 0; x < cols; x++) heat[(rows - 1) * cols + x] = Math.random() < 0.55 ? 1 : Math.random() * 0.6;
      for (let y = 0; y < rows - 1; y++) {
        for (let x = 0; x < cols; x++) {
          const below = heat[(y + 1) * cols + x]!;
          const side = heat[(y + 1) * cols + ((x + (Math.random() < 0.5 ? -1 : 1) + cols) % cols)]!;
          heat[y * cols + x] = Math.max(0, (below * 0.62 + side * 0.38) - Math.random() * 0.11);
        }
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const h = heat[y * cols + x]!;
          if (h < 0.08) continue;
          const t = Math.min(h, 1);
          const r = Math.round(138 + (197 - 138) * t);
          const g = Math.round(61 + (255 - 61) * t * t);
          const b = Math.round(255 - (255 - 59) * t);
          ctx.fillStyle = `rgba(${r},${g},${b},${0.2 + t * 0.75})`;
          ctx.fillRect(x * cell, y * cell, cell - 1, cell - 1);
        }
      }
    };

    const loop = (time: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || time - last < 70) return;
      last = time;
      step();
      draw();
    };

    resize();
    for (let i = 0; i < rows; i++) step();
    draw();
    const io = new IntersectionObserver(([entry]) => (visible = !!entry?.isIntersecting));
    io.observe(canvas);
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    if (!reduced) raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, []);

  return <canvas ref={ref} className="core__flame" aria-hidden="true" />;
}
