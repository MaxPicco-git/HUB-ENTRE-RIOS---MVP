import { Arrow } from "@/components/brand/mark";
import { Reveal } from "@/components/motion/reveal";
import { TrackedLink } from "@/components/marketing/tracked-link";

const AREAS = [
  "Contabilidad",
  "Legal y marcas",
  "Diseño",
  "Desarrollo web",
  "Marketing",
  "Ventas",
  "Comercio exterior",
  "Finanzas",
  "Gestión",
  "Producción",
];

const FILTERS = [
  { t: "Validación de idoneidad", b: "Título, matrícula o habilitación, más experiencia comprobable con proyectos reales." },
  { t: "Alineación con el método", b: "Entregables claros, tiempos acordados y condiciones preferenciales dentro de la plataforma." },
  { t: "Control de desempeño", b: "Revisión periódica y feedback de los proyectos atendidos. Quien no sostiene el estándar, sale." },
];

export function Professionals() {
  return (
    <section id="profesionales" className="pros" aria-labelledby="pros-title">
      <div className="pros__split">
        <Reveal className="pros__left">
          <div className="pros__left-inner">
            <p className="index-label" data-reveal>
              <span className="text-acid">Red de profesionales</span>
            </p>
            <h2 id="pros-title" className="pros__title font-display" data-reveal style={{ "--i": 1 } as React.CSSProperties}>
              ¿Necesitás resolver algo puntual? No hace falta membresía.
            </h2>
            <p className="pros__lead" data-reveal style={{ "--i": 2 } as React.CSSProperties}>
              Contratás al especialista dentro de HUB ENTRE RÍOS y pagás menos que por fuera, con alcance definido y
              respaldo del ecosistema. Sin seguimiento obligatorio de 6 meses.
            </p>
            <ul className="pros__areas" data-reveal style={{ "--i": 3 } as React.CSSProperties}>
              {AREAS.map((a) => (
                <li key={a} className="chip">
                  {a}
                </li>
              ))}
            </ul>
            <div className="pros__actions" data-reveal style={{ "--i": 4 } as React.CSSProperties}>
              <TrackedLink href="/comenzar?perfil=proyecto" ctaId="buscar_profesional" location="profesionales" className="btn btn-primary">
                Buscar un profesional <Arrow className="size-4" />
              </TrackedLink>
              <TrackedLink href="/comenzar?perfil=profesional" ctaId="postularme_pro" location="profesionales" className="btn btn-ghost">
                Soy profesional, quiero postularme
              </TrackedLink>
            </div>
          </div>
        </Reveal>

        <Reveal className="pros__right">
          <div className="pros__right-inner">
            <p className="pros__filter-kicker" data-reveal>
              Acá no entra cualquiera
            </p>
            <ul className="pros__filters">
              {FILTERS.map((f, i) => (
                <li key={f.t} data-reveal style={{ "--i": i + 1 } as React.CSSProperties}>
                  <h3>{f.t}</h3>
                  <p>{f.b}</p>
                </li>
              ))}
            </ul>
            <p className="pros__levels" data-reveal style={{ "--i": 4 } as React.CSSProperties}>
              Dos niveles: <strong>Profesionales Verificados</strong> para servicios puntuales y{" "}
              <strong>Asesores de Seguimiento</strong> para acompañar proyectos en marcha.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
