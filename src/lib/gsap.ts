"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, SplitText);
  // En mobile la barra de direcciones cambia el alto: no recalcular todo por eso.
  ScrollTrigger.config({ ignoreMobileResize: true });
  // Solo en desarrollo: acceso desde la consola para depurar la coreografía.
  if (process.env.NODE_ENV === "development") Object.assign(window, { __hubMotion: { gsap, ScrollTrigger } });
}

export { gsap, ScrollTrigger, SplitText };
