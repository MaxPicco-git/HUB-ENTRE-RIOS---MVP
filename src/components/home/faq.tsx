import Link from "next/link";
import { Arrow } from "@/components/brand/mark";
import { Reveal } from "@/components/motion/reveal";

const FAQS = [
  {
    q: "¿Qué incluye la membresía?",
    a: "La Membresía Base incluye el diagnóstico de 10 dimensiones, biblioteca de recursos y plantillas, formación inicial y acceso a la comunidad. La Membresía Impulso suma seguimiento periódico con hitos, asesorías personales, capacitaciones avanzadas a menor costo, preparación para calificar a financiamiento y tarifa preferencial con los profesionales de la red.",
  },
  {
    q: "¿Cuánto cuesta?",
    a: "Los montos definitivos y los medios de pago se publican antes del lanzamiento. El diagnóstico inicial de 10 dimensiones es gratuito y no pide tarjeta: hacelo primero y después decidís si te sirve alguna membresía.",
  },
  {
    q: "¿Puedo cancelar cuando quiera?",
    a: "La Membresía Base se gestiona o cancela antes del próximo ciclo. La Membresía Impulso exige un compromiso mínimo de 6 meses, porque el acompañamiento sostenido y los hitos reales necesitan tiempo para dar resultados. Si solo necesitás resolver algo puntual sin ese plazo, contratás un servicio específico en la rama de Profesionales.",
  },
  {
    q: "¿Cómo accedo a la comunidad una vez que me suscribo?",
    a: "El acceso se activa apenas se confirma la suscripción: entrás a la plataforma y a los canales de comunidad, con el enlace al diagnóstico inicial listo para completar.",
  },
  {
    q: "¿Es solo para mujeres?",
    a: "No. Está abierta a emprendedores, emprendedoras, proyectos, empresas, profesionales, inversores e instituciones de Entre Ríos.",
  },
  {
    q: "¿Necesito mucho tiempo disponible para aprovecharla?",
    a: "Con 30 a 60 minutos semanales ya podés participar activamente: leer conversaciones, usar un recurso o asistir a un evento. Cuanto más ponés, más recibís, pero incluso una participación mínima genera valor.",
  },
  {
    q: "¿Tengo que contratar a los profesionales dentro de la plataforma?",
    a: "Sí, y conviene: contratando dentro de HUB ENTRE RÍOS accedés a tarifas preferenciales, alcances claros por escrito y el respaldo del ecosistema si algo no sale como se acordó.",
  },
  {
    q: "¿Qué pasa si mi proyecto todavía es una idea?",
    a: "Es el mejor momento para ordenarlo. La Membresía Base está pensada justamente para ideas y etapas iniciales: evita que gastes tiempo y plata en el orden equivocado.",
  },
];

/** FAQ con el detalle fino. Acá vive la letra chica, para que el resto de la página respire. */
export function Faq() {
  return (
    <section id="faq" className="faq" aria-labelledby="faq-title">
      <Reveal className="container-x faq__inner">
        <header className="faq__head">
          <p className="index-label" data-reveal>
            <span className="text-acid">Preguntas</span>
          </p>
          <h2 id="faq-title" className="faq__title font-display" data-reveal style={{ "--i": 1 } as React.CSSProperties}>
            Todo lo que querés saber antes de unirte.
          </h2>
        </header>

        <div className="faq__list">
          {FAQS.map((f, i) => (
            <details key={f.q} className="faq__item" data-reveal style={{ "--i": Math.min(i + 2, 6) } as React.CSSProperties}>
              <summary>
                <span>{f.q}</span>
                <span className="faq__sign" aria-hidden="true" />
              </summary>
              <div className="faq__answer">
                <p>{f.a}</p>
              </div>
            </details>
          ))}
        </div>

        <p className="faq__more" data-reveal style={{ "--i": 7 } as React.CSSProperties}>
          ¿Querés ver el método en detalle?{" "}
          <Link href="/como-funciona" className="faq__link">
            Recorré cómo funciona <Arrow className="size-3.5" direction="up-right" />
          </Link>
        </p>
      </Reveal>
    </section>
  );
}
