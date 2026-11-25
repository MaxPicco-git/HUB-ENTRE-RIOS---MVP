import Link from "next/link";
import { Arrow } from "@/components/brand/mark";
import { Reveal } from "@/components/motion/reveal";

const STEPS = [
  {
    n: "01",
    title: "Diagnosticamos",
    body: "Respondés el cuestionario de 10 dimensiones. En minutos sabés qué está firme, qué está trabado y qué conviene ordenar primero.",
    tag: "Gratis · 8 minutos",
  },
  {
    n: "02",
    title: "Ordenamos",
    body: "Cada dimensión queda con un estado claro: No resuelto, En marcha, Ordenado o Listo para escalar. Sin puntajes raros ni premios.",
    tag: "Resultado inmediato",
  },
  {
    n: "03",
    title: "Resolvemos",
    body: "Te derivamos al profesional curado que corresponde a esa necesidad, contratado dentro de la plataforma y con tarifa preferencial.",
    tag: "Dentro de HUB",
  },
  {
    n: "04",
    title: "Acompañamos",
    body: "Si elegís seguimiento cercano, revisamos hitos cada período hasta que el proyecto califique para financiamiento o programas.",
    tag: "Membresía Impulso",
  },
];

export function How() {
  return (
    <section id="como" className="how" aria-labelledby="how-title">
      <Reveal className="container-x">
        <header className="how__head">
          <p className="index-label" data-reveal>
            <span className="text-acid">El método</span>
          </p>
          <h2 id="how-title" className="how__title font-display" data-reveal style={{ "--i": 1 } as React.CSSProperties}>
            Cuatro pasos. Nada de vueltas.
          </h2>
          <p className="how__lead" data-reveal style={{ "--i": 2 } as React.CSSProperties}>
            No damos charlas motivacionales ni listas de contactos. Ordenamos el proceso y resolvemos los cuellos de
            botella uno por uno.
          </p>
        </header>

        <ol className="how__grid">
          {STEPS.map((s, i) => (
            <li key={s.n} className="how__step" data-reveal style={{ "--i": i + 3 } as React.CSSProperties}>
              <span className="how__n font-display">{s.n}</span>
              <h3 className="how__step-title">{s.title}</h3>
              <p className="how__body">{s.body}</p>
              <span className="how__tag">{s.tag}</span>
            </li>
          ))}
        </ol>

        <p className="how__more" data-reveal style={{ "--i": 7 } as React.CSSProperties}>
          <Link href="/como-funciona" className="btn btn-ghost">
            Ver el método completo <Arrow className="size-4" direction="up-right" />
          </Link>
        </p>
      </Reveal>
    </section>
  );
}
