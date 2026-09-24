import Link from "next/link";
import { Reveal } from "@/components/motion/reveal";
import { Wordmark } from "@/components/brand/mark";
import { CtaPair } from "./cta-pair";
import { SITE } from "@/lib/site";
import { MotionToggle } from "@/components/motion/motion-toggle";

export function FinalCta() {
  return (
    <section className="final" aria-labelledby="final-title">
      <Reveal className="container-x final__inner">
        <div className="final__rings" aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
        <p className="index-label" data-reveal>
          <span className="text-acid">HER—07</span> · Empezá
        </p>
        <h2 id="final-title" className="final__title font-display">
          Tu proyecto puede empezar a moverse <span className="text-acid">hoy</span>.
        </h2>
        <p className="final__lead" data-reveal style={{ "--i": 2 } as React.CSSProperties}>
          Contanos en qué estás. En unos minutos vas a tener un diagnóstico inicial y el equipo del HUB va a conocer tu proyecto.
        </p>
        <div data-reveal style={{ "--i": 3 } as React.CSSProperties}>
          <CtaPair location="final" secondary={{ href: "/comenzar", label: "Formar parte de HUB ENTRE RÍOS", id: "formar_parte" }} className="final__ctas" />
        </div>
        <ul className="final__facts" data-reveal style={{ "--i": 4 } as React.CSSProperties}>
          <li>Unos 8 minutos</li>
          <li>Sin costo</li>
          <li>Guardado automático</li>
          <li>Tus datos no se comparten sin tu consentimiento</li>
        </ul>
      </Reveal>
    </section>
  );
}

export function SiteFooter() {
  return (
    <footer className="footer">
      <div className="container-x footer__top">
        <MotionToggle />
        <p className="footer__credit">
          Página creada por <strong>Maximo Piccoli</strong>
        </p>
      </div>
      <div className="container-x footer__grid">
        <div className="footer__brand">
          <Wordmark />
          <p className="footer__tagline">{SITE.tagline}</p>
        </div>
        <nav aria-label="Pie de página" className="footer__nav">
          <ul>
            <li>
              <Link href="/comenzar?perfil=proyecto">Presentar proyecto</Link>
            </li>
            <li>
              <Link href="/comenzar">Formar parte de la red</Link>
            </li>
            <li>
              <Link href="/ingresar">Ingresar</Link>
            </li>
            <li>
              <Link href="/privacidad">Privacidad</Link>
            </li>
          </ul>
        </nav>
        <div className="footer__meta">
          <p className="index-label">Entre Ríos, Argentina · {SITE.coordinates}</p>
          <p className="index-label">© {new Date().getFullYear()} HUB ENTRE RÍOS</p>
        </div>
      </div>
      <p className="footer__motto font-display" aria-hidden="true">
        Hacemos que los proyectos sucedan.
      </p>
    </footer>
  );
}
