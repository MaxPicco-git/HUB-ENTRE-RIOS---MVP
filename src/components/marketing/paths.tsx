import { Arrow } from "@/components/brand/mark";
import { Reveal } from "@/components/motion/reveal";
import { TrackedLink } from "./tracked-link";
import { SectionHead } from "./section-head";

const PATHS = [
  {
    type: "proyecto",
    title: "Tengo un proyecto",
    body: "Tengo una idea o un negocio y quiero hacerlo crecer.",
    action: "Presentar mi proyecto",
    meta: "8 minutos · diagnóstico inicial",
    tone: "acid",
  },
  {
    type: "empresa",
    title: "Soy empresa",
    body: "Busco proveedores, talento, tecnología, alianzas u oportunidades.",
    action: "Sumar mi empresa",
    meta: "2 minutos",
    tone: "volt",
  },
  {
    type: "profesional",
    title: "Soy profesional",
    body: "Quiero ofrecer mis conocimientos y servicios a proyectos reales.",
    action: "Sumarme a la red",
    meta: "2 minutos",
    tone: "volt",
  },
  {
    type: "inversor",
    title: "Soy inversor",
    body: "Busco proyectos preparados y oportunidades de inversión.",
    action: "Ver cómo participar",
    meta: "2 minutos",
    tone: "volt",
  },
  {
    type: "institucion",
    title: "Soy institución",
    body: "Quiero colaborar con el desarrollo productivo de la provincia.",
    action: "Proponer una alianza",
    meta: "2 minutos",
    tone: "volt",
  },
] as const;

export function Paths() {
  return (
    <section id="caminos" className="paths" aria-labelledby="paths-title">
      <Reveal className="container-x">
        <SectionHead
          index="HER—01"
          kicker="Identificación"
          id="paths-title"
          title={
            <>
              Cada perfil tiene <span className="text-text-faint">su camino.</span>
            </>
          }
          lead="Elegí el tuyo. Te pedimos solo lo necesario para entender quién sos, qué buscás y qué podés aportar."
        />

        <ul className="paths__grid">
          {PATHS.map((p, i) => (
            <li key={p.type} className={`paths__item ${i === 0 ? "paths__item--primary" : ""}`}>
              <TrackedLink
                href={`/comenzar?perfil=${p.type}`}
                ctaId={`camino_${p.type}`}
                location="caminos"
                className="path-card crosshairs"
                data-tone={p.tone}
              >
                <span className="path-card__fill" aria-hidden="true" />
                <span className="path-card__top">
                  <span className="index-label">0{i + 1}</span>
                  <span className="path-card__meta">{p.meta}</span>
                </span>
                <span className="path-card__title font-display">{p.title}</span>
                <span className="path-card__body">{p.body}</span>
                <span className="path-card__action">
                  {p.action}
                  <span className="path-card__arrow">
                    <Arrow className="size-4" />
                  </span>
                </span>
              </TrackedLink>
            </li>
          ))}
        </ul>
      </Reveal>
    </section>
  );
}
