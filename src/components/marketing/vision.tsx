"use client";

import { useCallback, useEffect, useRef } from "react";
import { segment, usePrefersReducedMotion, useScrollProgress } from "@/components/motion/scroll";

const STAGES = [
  { n: 0, name: "Validación", body: "Proyecto ganador de un programa de startups desarrollado junto a la Embajada de Israel en Argentina.", state: "done" },
  { n: 1, name: "Academia + Comunidad", body: "Marca, confianza y comunidad: cursos, eventos, networking y primeras certificaciones.", state: "now" },
  { n: 2, name: "Marketplace empresarial", body: "Empresas publican necesidades, emprendedores proponen y profesionales ofrecen servicios.", state: "next" },
  { n: 3, name: "PMO", body: "Cada proyecto con tablero, cronograma, objetivos, presupuesto, equipo y riesgos.", state: "next" },
  { n: 4, name: "Arquitecto de Negocios", body: "Una nueva profesión que diseña y coordina la estrategia de cada proyecto.", state: "next" },
  { n: 5, name: "Red de especialistas certificados", body: "Profesionales independientes con estándares y metodología común.", state: "next" },
  { n: 6, name: "Gestión integral de proyectos", body: "El proyecto elige su nivel de acompañamiento, del autogestionado al equipo completo.", state: "next" },
  { n: 7, name: "IA empresarial", body: "Asistentes especializados que recomiendan acciones concretas según el estado del proyecto.", state: "next" },
  { n: 8, name: "Índice de madurez empresarial", body: "Evaluación continua con hoja de ruta para avanzar de nivel.", state: "next" },
  { n: 9, name: "Networking inteligente", body: "La IA identifica perfiles, instituciones y oportunidades que aportan valor.", state: "next" },
  { n: 10, name: "Centro de financiamiento e inversión", body: "Proyectos preparados para créditos, programas, fondos e inversores.", state: "next" },
  { n: 11, name: "Observatorio económico", body: "Indicadores agregados y anonimizados sobre el desarrollo regional.", state: "next" },
] as const;

export function Vision() {
  const reduced = usePrefersReducedMotion();
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLOListElement>(null);
  const distance = useRef(0);

  const measure = useCallback(() => {
    const t = track.current;
    if (!t || !section.current) return;
    distance.current = Math.max(0, t.scrollWidth - t.clientWidth);
    // La altura del bloque sticky se ajusta al recorrido horizontal.
    section.current.style.setProperty("--track-distance", `${distance.current}px`);
  }, []);

  const onProgress = useCallback((p: number) => {
    const t = track.current;
    if (!t) return;
    t.style.transform = `translate3d(${-segment(p, 0.06, 0.94) * distance.current}px, 0, 0)`;
  }, []);

  const horizontal = !reduced;
  useScrollProgress(section, onProgress, "sticky", horizontal, 1);

  useEffect(() => {
    if (!horizontal) return;
    measure();
    const ro = new ResizeObserver(measure);
    if (track.current) ro.observe(track.current);
    return () => ro.disconnect();
  }, [horizontal, measure]);

  return (
    <section ref={section} id="vision" className="vision" data-horizontal={horizontal} aria-labelledby="vision-title">
      <div className="vision__stage">
        <div className="container-x vision__head">
          <p className="index-label">
            <span className="text-acid">HER—06</span> · Visión
          </p>
          <h2 id="vision-title" className="vision__title font-display">
            Hoy empezamos por la base. <span className="text-text-faint">Esto es hacia dónde vamos.</span>
          </h2>
          <p className="vision__note">
            Las etapas 2 a 11 son visión de largo plazo: todavía no son funcionalidades disponibles. Cada una depende de la anterior.
          </p>
        </div>
        <div className="vision__viewport">
          <ol ref={track} className="vision__track container-x">
            {STAGES.map((s) => (
              <li key={s.n} className="vision__card" data-state={s.state}>
                <span className="vision__card-top">
                  <span className="vision__num font-display">{String(s.n).padStart(2, "0")}</span>
                  <span className="badge vision__badge">{s.state === "done" ? "Completada" : s.state === "now" ? "En marcha" : "Visión"}</span>
                </span>
                <h3 className="vision__name">{s.name}</h3>
                <p className="vision__body">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
