import { Reveal } from "@/components/motion/reveal";
import { SectionHead } from "./section-head";

const ACTORS = [
  { name: "Emprendimientos", body: "Proyectos desde la idea hasta la expansión.", glyph: "seed" },
  { name: "Empresas", body: "Demanda, proveedores, alianzas y capacidad instalada.", glyph: "block" },
  { name: "Profesionales", body: "Contadores, abogados, ingenieros, diseñadores, especialistas.", glyph: "nodes" },
  { name: "Instituciones", body: "Universidades, cámaras, municipios y agencias.", glyph: "columns" },
  { name: "Oportunidades", body: "Convocatorias, rondas de negocio, ferias y concursos.", glyph: "spark" },
  { name: "Financiamiento", body: "Créditos, programas públicos e inversión privada.", glyph: "stack" },
  { name: "Tecnología", body: "Herramientas digitales para producir y vender mejor.", glyph: "grid" },
  { name: "Inteligencia artificial", body: "Diagnóstico, recomendaciones y, a futuro, matching.", glyph: "orbit" },
] as const;

function Glyph({ kind }: { kind: (typeof ACTORS)[number]["glyph"] }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.3 } as const;
  return (
    <svg viewBox="0 0 40 40" className="eco__glyph" aria-hidden="true">
      {kind === "seed" && (
        <>
          <circle cx="20" cy="26" r="6" {...common} />
          <path d="M20 20V8m0 0 5 5m-5-5-5 5" {...common} />
        </>
      )}
      {kind === "block" && (
        <>
          <rect x="8" y="14" width="24" height="18" {...common} />
          <path d="M14 14V8h12v6M8 22h24" {...common} />
        </>
      )}
      {kind === "nodes" && (
        <>
          <circle cx="10" cy="12" r="3" {...common} />
          <circle cx="30" cy="12" r="3" {...common} />
          <circle cx="20" cy="30" r="3" {...common} />
          <path d="M12.5 13.5 18 28M27.5 13.5 22 28M13 12h14" {...common} />
        </>
      )}
      {kind === "columns" && <path d="M6 32h28M8 16h24M20 6 32 16H8zM12 16v16m8-16v16m8-16v16" {...common} />}
      {kind === "spark" && <path d="M20 6v8m0 12v8M6 20h8m12 0h8M11 11l5 5m8 8 5 5m0-18-5 5m-8 8-5 5" {...common} />}
      {kind === "stack" && (
        <>
          <ellipse cx="20" cy="12" rx="11" ry="4" {...common} />
          <path d="M9 12v8c0 2.2 4.9 4 11 4s11-1.8 11-4v-8M9 20v8c0 2.2 4.9 4 11 4s11-1.8 11-4v-8" {...common} />
        </>
      )}
      {kind === "grid" && <path d="M8 8h24v24H8zM16 8v24M24 8v24M8 16h24M8 24h24" {...common} />}
      {kind === "orbit" && (
        <>
          <circle cx="20" cy="20" r="4" fill="currentColor" />
          <ellipse cx="20" cy="20" rx="14" ry="6" {...common} />
          <ellipse cx="20" cy="20" rx="14" ry="6" transform="rotate(60 20 20)" {...common} />
          <ellipse cx="20" cy="20" rx="14" ry="6" transform="rotate(-60 20 20)" {...common} />
        </>
      )}
    </svg>
  );
}

export function Ecosystem() {
  return (
    <section id="ecosistema" className="eco" aria-labelledby="eco-title">
      <Reveal className="container-x">
        <SectionHead
          index="HER—05"
          kicker="Ecosistema"
          id="eco-title"
          title={
            <>
              Todo lo que un proyecto necesita ya existe en la provincia. <span className="text-text-faint">Lo integramos.</span>
            </>
          }
          lead="HUB ENTRE RÍOS no compite con quienes ya trabajan por el desarrollo productivo: los suma a una misma trama."
        />
        <ul className="eco__grid">
          {ACTORS.map((a, i) => (
            <li key={a.name} className="eco__cell" data-ai={a.glyph === "orbit"}>
              <span className="eco__cell-top">
                <span className="index-label">{String(i + 1).padStart(2, "0")}</span>
                <Glyph kind={a.glyph} />
              </span>
              <h3 className="eco__name">{a.name}</h3>
              <p className="eco__body">{a.body}</p>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
