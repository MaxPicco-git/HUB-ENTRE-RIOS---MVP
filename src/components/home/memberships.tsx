import { Arrow, Check } from "@/components/brand/mark";
import { Reveal } from "@/components/motion/reveal";
import { TrackedLink } from "@/components/marketing/tracked-link";

const PLANS = [
  {
    id: "base",
    name: "Membresía Base",
    sub: "Orden y Comunidad",
    price: "A definir",
    period: "por mes",
    forWho: "Para ideas o proyectos en etapa inicial que necesitan claridad, estructura y comunidad.",
    perks: [
      "Diagnóstico inicial de 10 dimensiones",
      "Biblioteca de recursos, guías y plantillas",
      "Formación inicial para construir fundamentos",
      "Comunidad y encuentros del ecosistema",
      "Camino preparado para pasar a seguimiento",
    ],
    cta: "Empezar con la Base",
    note: "Cancelás antes del próximo ciclo, sin explicaciones.",
    featured: false,
  },
  {
    id: "impulso",
    name: "Membresía Impulso",
    sub: "Seguimiento Cercano",
    price: "A definir",
    period: "por mes · mínimo 6 meses",
    forWho: "Para proyectos en marcha que buscan salir del estancamiento y calificar a financiamiento.",
    perks: [
      "Todo lo de la Membresía Base",
      "Seguimiento periódico con hitos definidos",
      "Asesorías personales para destrabar decisiones",
      "Capacitaciones avanzadas a menor costo",
      "Preparación para calificar a financiamiento",
      "Profesionales de la red con tarifa preferencial",
    ],
    cta: "Quiero seguimiento cercano",
    note: "Pide 6 meses porque los resultados reales necesitan ese tiempo.",
    featured: true,
  },
] as const;

export function Memberships() {
  return (
    <section id="membresias" className="plans" aria-labelledby="plans-title">
      <Reveal className="container-x">
        <header className="plans__head">
          <p className="index-label" data-reveal>
            <span className="text-acid">Membresías</span>
          </p>
          <h2 id="plans-title" className="plans__title font-display" data-reveal style={{ "--i": 1 } as React.CSSProperties}>
            Dos formas de entrar, según dónde estés parado.
          </h2>
          <p className="plans__lead" data-reveal style={{ "--i": 2 } as React.CSSProperties}>
            ¿Necesitás resolver algo puntual y nada más? No hace falta membresía:{" "}
            <a href="#profesionales">contratás un profesional dentro de la plataforma</a>.
          </p>
        </header>

        <div className="plans__grid">
          {PLANS.map((p, i) => (
            <article
              key={p.id}
              className={`plan ${p.featured ? "plan--featured" : ""}`}
              data-reveal
              style={{ "--i": i + 3 } as React.CSSProperties}
            >
              {p.featured ? <span className="plan__badge">La más elegida para destrabar</span> : null}
              <header className="plan__head">
                <h3 className="plan__name">{p.name}</h3>
                <p className="plan__sub">{p.sub}</p>
              </header>
              <p className="plan__price">
                <span className="font-display">{p.price}</span>
                <span className="plan__period">{p.period}</span>
              </p>
              <p className="plan__for">{p.forWho}</p>
              <ul className="plan__perks">
                {p.perks.map((perk) => (
                  <li key={perk}>
                    <Check className="plan__check" />
                    {perk}
                  </li>
                ))}
              </ul>
              <TrackedLink
                href="/comenzar?perfil=proyecto"
                ctaId={`plan_${p.id}`}
                location="membresias"
                className={`btn ${p.featured ? "btn-primary" : "btn-ghost"} plan__cta`}
              >
                {p.cta} <Arrow className="size-4" />
              </TrackedLink>
              <p className="plan__note">{p.note}</p>
            </article>
          ))}
        </div>

        <p className="plans__foot" data-reveal style={{ "--i": 5 } as React.CSSProperties}>
          Antes de pagar nada hacés el diagnóstico gratis. Recién ahí sabés cuál de las dos te sirve.
        </p>
      </Reveal>
    </section>
  );
}
