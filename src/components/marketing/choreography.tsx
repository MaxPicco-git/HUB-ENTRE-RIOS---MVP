"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger, SplitText } from "@/lib/gsap";
import { getLenis, scrollToElement } from "@/components/motion/smooth-scroll";
import { usePrefersReducedMotion } from "@/components/motion/scroll";

export type SceneMeta = { id: string; index: string; label: string };

/**
 * Coreografía de la Home (GSAP + ScrollTrigger, sincronizado con Lenis):
 * - saltos de página entre escenas (la nueva cubre a la anterior, que se hunde)
 * - número de página que rueda en cada salto + paginador lateral
 * - intro del hero y scrubbing de títulos, tarjetas, pantallas y detalles
 */
export function HomeChoreography({ scenes }: { scenes: SceneMeta[] }) {
  const reduced = usePrefersReducedMotion();
  const [active, setActive] = useState(0);
  const jump = useRef<HTMLDivElement>(null);
  const railFill = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLSpanElement>(null);

  // Paginador: siempre activo (también con movimiento reducido).
  useEffect(() => {
    const triggers = scenes.map((s, i) => {
      const el = document.getElementById(`escena-${s.id}`);
      return el
        ? ScrollTrigger.create({
            trigger: el,
            start: "top 55%",
            end: "bottom 55%",
            onToggle: (self) => self.isActive && setActive(i),
          })
        : null;
    });
    const progress = ScrollTrigger.create({
      trigger: document.documentElement,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        if (railFill.current) railFill.current.style.transform = `scaleY(${self.progress})`;
        if (bar.current) bar.current.style.transform = `scaleX(${self.progress})`;
      },
    });
    return () => {
      triggers.forEach((t) => t?.kill());
      progress.kill();
    };
  }, [scenes]);

  useEffect(() => {
    if (reduced) return;

    const ctx = gsap.context(() => {
      const wrappers = gsap.utils.toArray<HTMLElement>(".scene");

      /* ── 1. Saltos de página ─────────────────────────────── */
      const hideJump = () => {
        if (jump.current) jump.current.style.opacity = "0";
      };
      wrappers.forEach((scene, i) => {
        if (!scene.classList.contains("scene--cover")) return;
        const prev = wrappers[i - 1];
        const holdSelector = prev?.dataset.holdTarget;
        const hold = prev && holdSelector ? prev.querySelector<HTMLElement>(holdSelector) : null;
        const edge = scene.querySelector(":scope > .scene__edge");
        const from = scenes[i - 1];
        const to = scenes[i];

        const tl = gsap.timeline({
          defaults: { ease: "none", duration: 1 },
          scrollTrigger: {
            trigger: scene,
            start: "top bottom",
            end: "top top",
            scrub: true,
            onUpdate: (self) => {
              const el = jump.current;
              if (!el || !from || !to) return;
              if (el.dataset.for !== to.id) {
                el.dataset.for = to.id;
                el.querySelector(".jump__from")!.textContent = from.index;
                el.querySelector(".jump__to")!.textContent = to.index;
                el.querySelector(".jump__text")!.textContent = to.label;
              }
              const t = self.progress;
              // El número vive solo en la primera mitad del salto: se va antes de que llegue el contenido.
              const eased = gsap.parseEase("power2.inOut")(gsap.utils.clamp(0, 1, (t - 0.08) / 0.34));
              el.style.setProperty("--t", eased.toFixed(4));
              const w = gsap.utils.clamp(0, 1, t / 0.55);
              el.style.opacity = t >= 0.55 ? "0" : String(Math.pow(Math.sin(Math.PI * w), 1.6));
            },
            onLeave: () => {
              hideJump();
              gsap.set(scene, { clipPath: "none" });
              if (hold) gsap.set(hold, { visibility: "hidden" });
            },
            onEnterBack: () => {
              if (hold) gsap.set(hold, { visibility: "visible" });
            },
            onLeaveBack: hideJump,
          },
        });

        tl.fromTo(
          scene,
          { clipPath: "inset(0% 6% 0% 6% round 48px 48px 0px 0px)" },
          { clipPath: "inset(0% 0% 0% 0% round 0px 0px 0px 0px)", ease: "power2.out" },
          0,
        );
        if (hold) {
          tl.fromTo(
            hold,
            { scale: 1, yPercent: 0, rotationX: 0, opacity: 1 },
            { scale: 0.84, yPercent: -8, rotationX: 12, opacity: 0, transformPerspective: 1600, transformOrigin: "50% 100%" },
            0,
          );
        }
        if (edge) tl.fromTo(edge, { opacity: 1 }, { opacity: 0, ease: "power3.in", duration: 0.8 }, 0.2);
      });

      /* ── 2. Intro del hero (al cargar) ───────────────────── */
      gsap.from([".hero__index", ".hero__lead", ".hero__ctas", ".hero__trust"], {
        y: 28,
        opacity: 0,
        duration: 1.1,
        ease: "expo.out",
        stagger: 0.09,
        delay: 0.55,
      });
      gsap.from(".portal__squircle", { scale: 0.55, rotate: -14, opacity: 0, duration: 1.8, ease: "expo.out", delay: 0.3 });
      gsap.from(".portal__frame", { clipPath: "inset(50% 50% 50% 50%)", duration: 1.4, ease: "expo.inOut", delay: 0.15 });
      gsap.from(".site-nav", { yPercent: -100, opacity: 0, duration: 1, ease: "expo.out", delay: 0.2 });

      /* ── 4. Scrubbing por sección ────────────────────────── */
      const scene = (id: string) => document.getElementById(`escena-${id}`);

      // Caminos: tarjetas que se levantan en 3D
      const paths = scene("caminos");
      if (paths) {
        gsap.from(".path-card", {
          yPercent: 45,
          rotationX: -38,
          opacity: 0,
          transformPerspective: 1200,
          transformOrigin: "50% 0%",
          stagger: 0.08,
          ease: "none",
          scrollTrigger: { trigger: paths, start: "top 85%", end: "top 15%", scrub: 1 },
        });
      }

      // Problema: la trama gira y se asienta
      const problem = scene("problema");
      if (problem) {
        gsap.from(".problem__svg", {
          rotate: -35,
          scale: 0.6,
          opacity: 0,
          ease: "none",
          scrollTrigger: { trigger: problem, start: "top 70%", end: "top top", scrub: 1 },
        });
        gsap.from(".problem__journey", {
          x: -80,
          ease: "none",
          scrollTrigger: { trigger: problem, start: "top 60%", end: "top top", scrub: 1 },
        });
      }

      // Sistema: la pantalla se inclina hacia la cámara y los pasos entran desde el costado
      const system = scene("sistema");
      if (system) {
        gsap.from(".system__screen", {
          rotationX: 38,
          yPercent: 30,
          scale: 0.8,
          opacity: 0,
          transformPerspective: 1800,
          transformOrigin: "50% 100%",
          ease: "none",
          scrollTrigger: { trigger: system, start: "top 65%", end: "top top", scrub: 1 },
        });
        gsap.from(".system__step", {
          x: -90,
          stagger: 0.1,
          ease: "none",
          scrollTrigger: { trigger: system, start: "top 55%", end: "top top", scrub: 1 },
        });
      }

      // Ecosistema: celdas que caen en la retícula
      const eco = scene("ecosistema");
      if (eco) {
        gsap.from(".eco__cell", {
          y: 120,
          opacity: 0,
          stagger: { amount: 0.35, from: "start" },
          ease: "none",
          scrollTrigger: { trigger: eco, start: "top 75%", end: "top 5%", scrub: 1 },
        });
      }

      // Visión: las tarjetas giran hacia el frente al entrar
      const vision = scene("vision");
      if (vision) {
        gsap.from(".vision__card", {
          rotationY: -55,
          x: 220,
          opacity: 0,
          transformPerspective: 1400,
          transformOrigin: "0% 50%",
          stagger: 0.06,
          ease: "none",
          scrollTrigger: { trigger: vision, start: "top 60%", end: "top top", scrub: 1 },
        });
      }

      // CTA final: anillos que se abren y botones que llegan
      const final = scene("empezar");
      if (final) {
        gsap.fromTo(
          ".final__rings",
          { scale: 0.35, rotate: -30 },
          { scale: 1.25, rotate: 0, ease: "none", scrollTrigger: { trigger: final, start: "top bottom", end: "bottom top", scrub: true } },
        );
      }

      // Pie: el lema sube y se asienta centrado
      gsap.fromTo(
        ".footer__motto",
        { yPercent: 60, opacity: 0, letterSpacing: "0.08em" },
        { yPercent: 0, opacity: 1, letterSpacing: "-0.035em", ease: "none", scrollTrigger: { trigger: ".footer", start: "top bottom", end: "bottom bottom", scrub: 1 } },
      );

      /* ── 5. Inclinación por velocidad (tarjetas de visión) ─── */
      const cards = gsap.utils.toArray<HTMLElement>(".vision__card");
      const skewTo = cards.length ? gsap.quickTo(cards, "skewX", { duration: 0.6, ease: "power3" }) : null;
      const tick = () => {
        const lenis = getLenis();
        if (skewTo) skewTo(gsap.utils.clamp(-14, 14, -(lenis?.velocity ?? 0) * 0.4));
      };
      gsap.ticker.add(tick);
      return () => gsap.ticker.remove(tick);
    });


    /* ── 3. Títulos partidos en líneas (una sola vez, con las fuentes ya cargadas).
       Sin autoSplit: con text-wrap: balance entraba en un ciclo de re-split. */
    let cancelled = false;
    const heroTitle = document.querySelector<HTMLElement>(".hero__title");
    if (heroTitle) gsap.set(heroTitle, { autoAlpha: 0 });
    const splitTitles = () =>
      ctx.add(() => {
        if (heroTitle) {
          heroTitle.classList.add("is-split");
          const hero = SplitText.create(heroTitle, { type: "words,lines", mask: "lines", linesClass: "split-line" });
          gsap.set(heroTitle, { autoAlpha: 1 });
          gsap.from(hero.words, { yPercent: 115, rotate: 4, duration: 1.3, ease: "expo.out", stagger: 0.045, delay: 0.05 });
        }
        gsap.utils.toArray<HTMLElement>(".section-head__title, .problem__title, .system__title, .vision__title, .final__title").forEach((title) => {
          const trigger = title.closest<HTMLElement>(".scene") ?? title;
          title.classList.add("is-split");
          const split = SplitText.create(title, { type: "words,lines", mask: "lines", linesClass: "split-line" });
          gsap.from(split.lines, {
            yPercent: 110,
            rotate: 3,
            transformOrigin: "0% 100%",
            stagger: 0.12,
            ease: "none",
            scrollTrigger: { trigger, start: "top 75%", end: "top 5%", scrub: 1 },
          });
        });
        ScrollTrigger.refresh();
      });
    (document.fonts?.ready ?? Promise.resolve()).then(() => {
      if (!cancelled) splitTitles();
    });

    const refresh = window.setTimeout(() => ScrollTrigger.refresh(), 120);
    return () => {
      cancelled = true;
      window.clearTimeout(refresh);
      ctx.revert();
    };
  }, [reduced, scenes]);

  const go = (id: string) => {
    const el = document.getElementById(`escena-${id}`);
    if (el) scrollToElement(el, 1.8);
  };

  return (
    <>
      <div className="page-progress" aria-hidden="true">
        <span ref={bar} />
      </div>

      <nav className="pager" aria-label="Secciones de la página">
        <span className="pager__rail" aria-hidden="true">
          <span ref={railFill} className="pager__fill" />
        </span>
        <ol>
          {scenes.map((s, i) => (
            <li key={s.id}>
              <button type="button" className="pager__item" aria-current={active === i ? "true" : undefined} onClick={() => go(s.id)}>
                <span className="pager__num">{s.index}</span>
                <span className="pager__label">{s.label}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      {!reduced ? (
        <div ref={jump} className="jump" aria-hidden="true">
          <span className="jump__digits">
            <span className="jump__from">00</span>
            <span className="jump__to">01</span>
          </span>
          <span className="jump__line" />
          <span className="jump__label">
            <span className="text-acid">HER</span>
            <span className="jump__text" />
          </span>
        </div>
      ) : null}
    </>
  );
}
