"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "./scroll";

/**
 * Campo de puntos (WebGL2, un solo shader a pantalla completa).
 * - Grilla de puntos de tamaño constante con textura sutil por punto.
 * - Los puntos cercanos al cursor se elevan (gaussiana).
 * - Puntos de acento (verde ácido / púrpura) sobre la misma retícula.
 * - Anillos concéntricos que emanan desde el "portal" del hero y se apagan al scrollear.
 * Se detiene si la pestaña está oculta; con reduced-motion dibuja un único fotograma.
 */

const VERT = `#version 300 es
in vec2 a;
void main(){ gl_Position = vec4(a, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 u_res;
uniform float u_dpr;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_mouseOn;
uniform float u_scroll;
uniform vec2 u_origin;
uniform float u_rings;
out vec4 o;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

void main(){
  vec2 px = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);
  float sp = 28.0 * u_dpr;
  vec2 offset = vec2(0.0, mod(u_scroll * u_dpr * 0.35, sp));
  vec2 g = px + offset;
  vec2 cell = floor(g / sp);
  vec2 local = mod(g, sp) - sp * 0.5;
  float d = length(local);

  vec3 base = vec3(0.105);
  float rnd = hash(cell);

  // Elevación por cursor
  float lift = 0.0;
  if (u_mouseOn > 0.0) {
    float md = length(px - u_mouse) / u_dpr;
    lift = exp(-(md * md) / (2.0 * 120.0 * 120.0)) * u_mouseOn;
  }

  float radius = (1.05 + lift * 0.9) * u_dpr;
  float dotMask = 1.0 - smoothstep(radius - 0.6 * u_dpr, radius + 0.6 * u_dpr, d);
  vec3 dotCol = vec3(0.19 + 0.07 * rnd + lift * 0.35);

  // Acentos: ~1.6% de los puntos
  float accent = step(0.984, hash(cell + 17.0));
  float which = step(0.5, hash(cell + 3.0));
  vec3 acid = vec3(0.772, 1.0, 0.231);
  vec3 volt = vec3(0.541, 0.239, 1.0);
  float twinkle = 0.65 + 0.35 * sin(u_time * 0.9 + rnd * 40.0);
  vec3 accentCol = mix(volt, acid, which) * (0.55 + 0.45 * twinkle);
  dotCol = mix(dotCol, accentCol, accent);

  // Anillos desde el portal
  float ring = 0.0;
  if (u_rings > 0.001) {
    float rd = length(px - u_origin) / u_dpr;
    float wave = fract(rd / 180.0 - u_time * 0.05);
    ring = smoothstep(0.0, 0.02, wave) * (1.0 - smoothstep(0.02, 0.06, wave));
    ring *= exp(-rd / 700.0) * u_rings;
  }

  vec3 col = base + dotCol * dotMask * (0.9 + accent * 0.4) + vec3(0.3, 0.45, 0.12) * ring * 0.15;
  o = vec4(col, 1.0);
}`;

export function FieldCanvas({ originSelector }: { originSelector?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl || gl.isContextLost()) {
      canvas.dataset.fallback = "true";
      return;
    }

    const compile = (type: number, src: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      return shader;
    };
    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      canvas.dataset.fallback = "true";
      return;
    }
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = (name: string) => gl.getUniformLocation(program, name);
    const uRes = u("u_res"), uDpr = u("u_dpr"), uTime = u("u_time"), uMouse = u("u_mouse"), uMouseOn = u("u_mouseOn");
    const uScroll = u("u_scroll"), uOrigin = u("u_origin"), uRings = u("u_rings");

    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, coarse ? 1.25 : 1.5);

    let mouseX = -9999, mouseY = -9999, mouseOn = 0, mouseTarget = 0;
    let raf = 0, running = true, lastFrame = 0;
    const origin = { x: 0, y: 0 };

    const resize = () => {
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const target = originSelector ? document.querySelector(originSelector) : null;
      if (target) {
        const r = target.getBoundingClientRect();
        origin.x = (r.left + r.width / 2) * dpr;
        origin.y = (r.top + window.scrollY + r.height / 2) * dpr;
      } else {
        origin.x = canvas.width * 0.7;
        origin.y = canvas.height * 0.45;
      }
    };

    const draw = (time: number) => {
      mouseOn += (mouseTarget - mouseOn) * 0.08;
      const scroll = window.scrollY;
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uDpr, dpr);
      gl.uniform1f(uTime, reduced ? 0 : time / 1000);
      gl.uniform2f(uMouse, mouseX * dpr, mouseY * dpr);
      gl.uniform1f(uMouseOn, mouseOn);
      gl.uniform1f(uScroll, scroll);
      gl.uniform2f(uOrigin, origin.x, origin.y - scroll * dpr);
      gl.uniform1f(uRings, Math.max(0, 1 - scroll / (window.innerHeight * 0.9)));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const loop = (time: number) => {
      raf = requestAnimationFrame(loop);
      if (!running) return;
      // ~40 fps alcanza para un fondo ambiental y reduce consumo.
      if (time - lastFrame < 24) return;
      lastFrame = time;
      draw(time);
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      mouseX = e.clientX;
      mouseY = e.clientY;
      mouseTarget = 1;
    };
    const onLeave = () => (mouseTarget = 0);
    const onVisibility = () => (running = document.visibilityState === "visible");

    const onLost = () => {
      canvas.dataset.fallback = "true";
      running = false;
    };
    const onResize = () => {
      resize();
      draw(performance.now());
    };
    // Con movimiento reducido el fondo es estático: solo se repinta al scrollear (desplaza la retícula).
    const onStaticScroll = () => draw(0);

    canvas.addEventListener("webglcontextlost", onLost);
    resize();
    // Primer fotograma inmediato: no esperamos al primer rAF para pintar el fondo.
    draw(reduced ? 0 : performance.now());
    window.addEventListener("resize", onResize);
    if (reduced) {
      window.addEventListener("scroll", onStaticScroll, { passive: true });
    } else {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
      document.addEventListener("visibilitychange", onVisibility);
      raf = requestAnimationFrame(loop);
    }
    canvas.dataset.ready = "true";

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("webglcontextlost", onLost);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onStaticScroll);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      // No forzamos loseContext(): el mismo canvas puede volver a montarse (Strict Mode / navegación).
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, [originSelector, reduced]);

  return <canvas ref={ref} aria-hidden="true" className="field-canvas" />;
}
