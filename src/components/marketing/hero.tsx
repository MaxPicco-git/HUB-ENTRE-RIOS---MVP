"use client";

import { useCallback, useEffect, useRef } from "react";
import { CtaPair } from "./cta-pair";
import { WeaveGlyph } from "./weave-glyph";
import { easeInOut, easeOut, segment, usePrefersReducedMotion, useScrollProgress } from "@/components/motion/scroll";
import { SITE } from "@/lib/site";
import { USER_TYPES } from "@/domain/catalog";

type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number };

/**
 * HERO + ZAMBULLIDA
 * Fases (p = progreso del bloque sticky):
 *   0.00–0.40  el glifo baja y sale del portal; el "blade" recorre el borde derecho con chispas;
 *              el interior del portal se enciende con una onda de puntos.
 *   0.08–0.50  el texto se retira.
 *   0.38–0.92  la escena interior se expande (clip-path) hasta cubrir la pantalla: entramos al sistema.
 */
export function Hero() {
  const reduced = usePrefersReducedMotion();
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const portal = useRef<HTMLDivElement>(null);
  const icon = useRef<HTMLDivElement>(null);
  const blade = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const sceneInner = useRef<HTMLDivElement>(null);
  const dots = useRef<HTMLCanvasElement>(null);
  const sparksCanvas = useRef<HTMLCanvasElement>(null);

  const rect = useRef({ top: 0, left: 0, width: 0, height: 0, stageW: 0, stageH: 0 });
  const sparks = useRef<Spark[]>([]);
  const sparkRaf = useRef(0);
  const lastReveal = useRef(-1);
  const revealValue = useRef(0);
  const redraw = useRef<(() => void) | null>(null);

  const measure = useCallback(() => {
    const s = stage.current?.getBoundingClientRect();
    const p = portal.current?.querySelector(".portal__window")?.getBoundingClientRect();
    if (!s || !p) return;
    rect.current = { top: p.top - s.top, left: p.left - s.left, width: p.width, height: p.height, stageW: s.width, stageH: s.height };

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let resized = false;
    for (const c of [dots.current, sparksCanvas.current]) {
      if (!c) continue;
      const box = c.getBoundingClientRect();
      const w = Math.round(box.width * dpr);
      const h = Math.round(box.height * dpr);
      // Reasignar el tamaño borra el canvas: solo se hace si realmente cambió.
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
        resized = true;
      }
    }
    if (resized) {
      lastReveal.current = -1;
      redraw.current?.();
    }
  }, []);

  /** Onda de puntos: dibuja la retícula del interior según el avance (no corre en loop). */
  const drawDots = useCallback((reveal: number) => {
    revealValue.current = reveal;
    const c = dots.current;
    if (!c || Math.abs(reveal - lastReveal.current) < 0.004) return;
    lastReveal.current = reveal;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const { width: W, height: H } = c;
    const dpr = W / Math.max(c.getBoundingClientRect().width, 1);
    const r = rect.current;
    ctx.clearRect(0, 0, W, H);
    const sp = 16 * dpr;
    for (let y = sp / 2; y < H; y += sp) {
      for (let x = sp / 2; x < W; x += sp) {
        // Coordenadas normalizadas respecto del portal: la onda nace en su esquina superior izquierda.
        const nx = (x / dpr - r.left) / Math.max(r.width, 1);
        const ny = (y / dpr - r.top) / Math.max(r.height, 1);
        const jitter = (Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
        const thresh = (nx + ny) / 2 + Math.abs(jitter) * 0.12;
        const front = reveal * 1.25 - thresh;
        if (front <= 0) continue;
        const heat = Math.exp(-front * 7);
        const size = (0.9 + heat * 1.6) * dpr;
        const alpha = 0.22 + heat * 0.78;
        ctx.fillStyle = heat > 0.35 ? `rgba(197,255,59,${alpha})` : `rgba(185,140,255,${0.18 + heat})`;
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, []);

  const runSparks = useCallback(() => {
    const c = sparksCanvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const dpr = c.width / Math.max(c.getBoundingClientRect().width, 1);
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      ctx.clearRect(0, 0, c.width, c.height);
      sparks.current = sparks.current.filter((s) => (s.life += dt) < s.max);
      for (const s of sparks.current) {
        s.vy += 520 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const t = s.life / s.max;
        const len = Math.hypot(s.vx, s.vy) * 0.018;
        const ang = Math.atan2(s.vy, s.vx);
        ctx.strokeStyle = t < 0.3 ? `rgba(244,255,214,${1 - t})` : `rgba(197,255,59,${1 - t})`;
        ctx.lineWidth = 1.4 * dpr;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(s.x * dpr, s.y * dpr);
        ctx.lineTo((s.x - Math.cos(ang) * len) * dpr, (s.y - Math.sin(ang) * len) * dpr);
        ctx.stroke();
      }
      sparkRaf.current = sparks.current.length ? requestAnimationFrame(step) : 0;
    };
    if (!sparkRaf.current) sparkRaf.current = requestAnimationFrame(step);
  }, []);

  const onProgress = useCallback(
    (p: number, velocity: number) => {
      const r = rect.current;
      if (!r.width) measure();

      // 1. Glifo que baja y blade
      const slide = easeInOut(segment(p, 0.02, 0.4));
      if (icon.current) icon.current.style.transform = `translate3d(0, ${slide * 115}%, 0) rotate(${slide * 7}deg) scale(${1 - slide * 0.06})`;
      const bladeT = segment(p, 0.02, 0.42);
      if (blade.current) {
        blade.current.style.setProperty("--blade-y", `${bladeT * 100}%`);
        blade.current.style.opacity = String(bladeT > 0 && bladeT < 1 ? 1 : 0);
        blade.current.dataset.dir = velocity < 0 ? "up" : "down";
      }
      if (portal.current) portal.current.style.setProperty("--glint", String(Math.sin(bladeT * Math.PI)));

      // Chispas: solo mientras se "corta" y proporcional a la velocidad.
      if (bladeT > 0 && bladeT < 1 && Math.abs(velocity) > 1.5 && sparksCanvas.current) {
        const box = sparksCanvas.current.getBoundingClientRect();
        const winBox = portal.current?.querySelector(".portal__window")?.getBoundingClientRect();
        if (winBox) {
          const hx = winBox.right - box.left;
          const hy = winBox.top - box.top + bladeT * winBox.height;
          const count = Math.min(Math.round(Math.abs(velocity) / 6), 5);
          for (let i = 0; i < count; i++) {
            if (Math.random() < 0.35) continue;
            sparks.current.push({
              x: hx,
              y: hy,
              vx: 60 + Math.random() * 220,
              vy: -Math.sign(velocity) * (40 + Math.random() * 180),
              life: 0,
              max: 0.45 + Math.random() * 0.5,
            });
          }
          runSparks();
        }
      }

      // 2. Onda de puntos en el interior
      drawDots(segment(p, 0.04, 0.4));

      // 3. Retirada del texto
      const out = easeOut(segment(p, 0.08, 0.5));
      if (copy.current) {
        copy.current.style.opacity = String(1 - out);
        copy.current.style.transform = `translate3d(${-out * 4}vw, ${-out * 2}vh, 0)`;
        copy.current.style.visibility = out >= 1 ? "hidden" : "visible";
      }

      // 4. Zambullida: el interior del portal se expande a pantalla completa
      const dive = easeInOut(segment(p, 0.38, 0.92));
      if (scene.current && r.width) {
        const top = r.top * (1 - dive);
        const left = r.left * (1 - dive);
        const right = (r.stageW - r.left - r.width) * (1 - dive);
        const bottom = (r.stageH - r.top - r.height) * (1 - dive);
        scene.current.style.clipPath = `inset(${top}px ${right}px ${bottom}px ${left}px round ${14 * (1 - dive)}px)`;
      }
      if (sceneInner.current) {
        const t = easeOut(segment(p, 0.55, 0.95));
        sceneInner.current.style.opacity = String(t);
        sceneInner.current.style.transform = `scale(${0.92 + t * 0.08})`;
      }
      if (portal.current) {
        const frameOut = segment(p, 0.4, 0.55);
        portal.current.style.setProperty("--frame-opacity", String(1 - frameOut));
      }
    },
    [drawDots, measure, runSparks],
  );

  useScrollProgress(section, onProgress, "sticky", !reduced, 1);

  useEffect(() => {
    redraw.current = () => drawDots(revealValue.current);
  }, [drawDots]);

  useEffect(() => {
    if (reduced) return;
    measure();
    const observer = new ResizeObserver(() => {
      measure();
      window.dispatchEvent(new Event("scroll"));
    });
    if (stage.current) observer.observe(stage.current);
    document.fonts?.ready.then(() => measure());
    const current = sparkRaf;
    return () => {
      observer.disconnect();
      cancelAnimationFrame(current.current);
    };
  }, [measure, reduced]);

  return (
    <section ref={section} className="hero" data-reduced={reduced} aria-labelledby="hero-title">
      <div ref={stage} className="hero__stage">
        <div className="hero__grid container-x">
          <div ref={copy} className="hero__copy">
            <p className="index-label hero__index">
              <span className="text-acid">HER—00</span>
              <span aria-hidden="true"> · </span>
              <span>{SITE.coordinates}</span>
            </p>
            <h1 id="hero-title" className="hero__title font-display">
              <span className="sr-only">HUB ENTRE RÍOS: </span>
              <span className="hero__title-dim">No conectamos personas.</span> <span>Hacemos que los proyectos sucedan.</span>
            </h1>
            <p className="hero__lead">
              Un entramado que conecta emprendimientos, empresas, profesionales y oportunidades de Entre Ríos para transformar
              proyectos en negocios sostenibles.
            </p>
            <CtaPair location="hero" className="hero__ctas" />
            <p className="hero__trust">
              <span className="hero__trust-dot" aria-hidden="true" />
              Diagnóstico inicial sin costo · Proyecto ganador de un programa de startups desarrollado junto a la Embajada de
              Israel en Argentina
            </p>
          </div>

          <div ref={portal} className="hero__portal" aria-hidden="true">
            <div className="portal__window" id="hero-portal">
              <div ref={icon} className="portal__icon">
                <div className="portal__squircle">
                  <WeaveGlyph className="portal__glyph" />
                </div>
              </div>
            </div>
            <div className="portal__frame crosshairs" />
            <div ref={blade} className="portal__blade" />
            <canvas ref={sparksCanvas} className="portal__sparks" />
            <p className="portal__caption index-label">
              fig. 01 — el proyecto, en el centro del entramado
            </p>
          </div>
        </div>

        {!reduced ? (
          <div ref={scene} className="hero__scene" aria-hidden="true">
            <canvas ref={dots} className="hero__scene-dots" />
            <div ref={sceneInner} className="hero__scene-inner container-x">
              <p className="index-label">
                <span className="text-acid">HER—01</span> · Identificación
              </p>
              <p className="hero__scene-title font-display">
                ¿Quién <span className="text-volt-text">sos</span>?
              </p>
              <ol className="hero__scene-list">
                {USER_TYPES.map((t, i) => (
                  <li key={t.value}>
                    <span className="index-label">0{i + 1}</span> {t.label.replace(/^(Tengo un|Soy) /, "")}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        ) : null}

        <div className="hero__cue index-label" aria-hidden="true">
          <span className="hero__cue-line" /> Scroll
        </div>
      </div>
    </section>
  );
}
