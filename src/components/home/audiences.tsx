import { Arrow } from "@/components/brand/mark";
import { Reveal } from "@/components/motion/reveal";
import { TrackedLink } from "@/components/marketing/tracked-link";

/**
 * Las cuatro puertas. Resuelve el problema de "a quién le hablamos":
 * cada visitante se reconoce en una sola tarjeta y entra por ahí.
 */
type Door = {
  id: string;
  kicker: string;
  title: string;
  body: string;
  action: string;
  href: string;
  meta: string;
  tone: "acid" | "volt";
  primary?: boolean;
};

const DOORS: Door[] = [
  {
    id: "proyecto",
    kicker: "Tengo un proyecto",
    title: "Quiero destrabarlo y hacerlo crecer",
    body: "Ya vendés o ya arrancaste, pero algo no termina de ordenarse. Te mostramos qué priorizar y te acompañamos hasta que avance.",
    action: "Empezar por el diagnóstico",
    href: "/comenzar?perfil=proyecto",
    meta: "8 min · gratis",
    tone: "acid",
    primary: true,
  },
  {
    id: "idea",
    kicker: "Tengo una idea",
    title: "Todavía no empecé y no sé por dónde",
    body: "Ordenamos las bases antes de que gastes tiempo y plata: qué validar primero, qué dejar para después.",
    action: "Ver cómo ordenarla",
    href: "/comenzar?perfil=proyecto",
    meta: "8 min · gratis",
    tone: "volt",
  },
  {
    id: "profesional",
    kicker: "Soy profesional",
    title: "Quiero sumar proyectos reales a mi cartera",
    body: "Contadores, abogados, diseñadores, desarrolladores, marketing. Entrás a la red curada y te derivamos trabajo concreto.",
    action: "Postularme a la red",
    href: "/comenzar?perfil=profesional",
    meta: "2 min",
    tone: "volt",
  },
  {
    id: "empresa",
    kicker: "Soy empresa o inversor",
    title: "Busco proveedores, talento u oportunidades",
    body: "Te conectamos con emprendimientos de la provincia ya diagnosticados y ordenados, no con una lista de contactos sueltos.",
    action: "Sumar mi empresa",
    href: "/comenzar?perfil=empresa",
    meta: "2 min",
    tone: "volt",
  },
];

export function Audiences() {
  return (
    <section id="publicos" className="doors" aria-labelledby="doors-title">
      <Reveal className="container-x">
        <header className="doors__head">
          <p className="index-label" data-reveal>
            <span className="text-acid">Elegí tu camino</span>
          </p>
          <h2 id="doors-title" className="doors__title font-display" data-reveal style={{ "--i": 1 } as React.CSSProperties}>
            ¿Con cuál de estas cuatro te sentís identificado?
          </h2>
        </header>

        <ul className="doors__grid">
          {DOORS.map((d, i) => (
            <li
              key={d.id}
              className={`doors__item ${d.primary ? "doors__item--primary" : ""}`}
              data-reveal
              style={{ "--i": i + 2 } as React.CSSProperties}
            >
              <TrackedLink
                href={d.href}
                ctaId={`puerta_${d.id}`}
                location="publicos"
                className="door crosshairs"
                data-tone={d.tone}
              >
                <span className="door__fill" aria-hidden="true" />
                <span className="door__top">
                  <span className="door__kicker">{d.kicker}</span>
                  <span className="door__meta">{d.meta}</span>
                </span>
                <span className="door__title font-display">{d.title}</span>
                <span className="door__body">{d.body}</span>
                <span className="door__action">
                  {d.action}
                  <span className="door__arrow">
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
