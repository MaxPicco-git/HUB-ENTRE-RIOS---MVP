import { Arrow } from "@/components/brand/mark";
import { Reveal } from "@/components/motion/reveal";
import { TrackedLink } from "@/components/marketing/tracked-link";

/** Cierre comercial: una sola acción, sin alternativas que distraigan. */
export function Closer() {
  return (
    <section className="closer" aria-labelledby="closer-title">
      <Reveal className="container-x closer__inner">
        <div className="closer__rings" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
        <h2 id="closer-title" className="closer__title font-display" data-reveal>
          En 8 minutos sabés exactamente qué te está frenando.
        </h2>
        <p className="closer__lead" data-reveal style={{ "--i": 1 } as React.CSSProperties}>
          El diagnóstico es gratis, no pide tarjeta y te deja un informe con las 10 dimensiones de tu proyecto ordenadas
          por prioridad. Después decidís.
        </p>
        <div data-reveal style={{ "--i": 2 } as React.CSSProperties}>
          <TrackedLink href="/comenzar?perfil=proyecto" ctaId="cierre_diagnostico" location="cierre" className="btn btn-primary btn-lg">
            Hacé tu diagnóstico gratis <Arrow className="size-4" />
          </TrackedLink>
        </div>
        <ul className="closer__facts" data-reveal style={{ "--i": 3 } as React.CSSProperties}>
          <li>Sin costo</li>
          <li>Sin tarjeta</li>
          <li>Guardado automático</li>
          <li>Tus datos no se comparten</li>
        </ul>
      </Reveal>
    </section>
  );
}
