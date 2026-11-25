import { Reveal } from "@/components/motion/reveal";

const QUESTIONS = [
  "¿Tenés talento y un proyecto en marcha, pero no sabés bien para dónde ir?",
  "¿Te sentís trabado por falta de acceso a recursos?",
  "¿Te falta orden o respaldo profesional para crecer y calificar?",
];

/** Apertura del problema, tal como la define el plan estratégico. */
export function Pain() {
  return (
    <section className="pain" aria-labelledby="pain-title">
      <Reveal className="container-x pain__inner">
        <h2 id="pain-title" className="pain__title font-display" data-reveal>
          ¿Te ha pasado que…?
        </h2>
        <ul className="pain__list">
          {QUESTIONS.map((q, i) => (
            <li key={q} className="pain__item" data-reveal style={{ "--i": i + 1 } as React.CSSProperties}>
              <span className="pain__index">0{i + 1}</span>
              <p>{q}</p>
            </li>
          ))}
        </ul>
        <p className="pain__verdict" data-reveal style={{ "--i": 4 } as React.CSSProperties}>
          No es falta de capacidad ni de ganas. Es <strong>desorientación sobre qué priorizar</strong>, falta de acceso a
          los recursos adecuados y ausencia de orden previo para calificar a programas, convocatorias o financiamiento.
        </p>
      </Reveal>
    </section>
  );
}
