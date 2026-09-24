/**
 * Preferencia de movimiento.
 * La experiencia animada está activa por defecto (muchos equipos Windows desactivan
 * "efectos de animación" y eso apagaba todo el sitio). Quien lo necesite elige
 * "Reducido" desde el pie del sitio y la preferencia queda guardada.
 */
export type MotionPreference = "full" | "reduce";
export const MOTION_KEY = "hub_motion";
export const MOTION_EVENT = "hub-motion-change";

export function getMotionPreference(): MotionPreference {
  try {
    return window.localStorage.getItem(MOTION_KEY) === "reduce" ? "reduce" : "full";
  } catch {
    return "full";
  }
}

export function isReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return getMotionPreference() === "reduce";
}

export function setMotionPreference(value: MotionPreference) {
  try {
    window.localStorage.setItem(MOTION_KEY, value);
  } catch {}
  if (value === "reduce") document.documentElement.dataset.motion = "reduce";
  else delete document.documentElement.dataset.motion;
  window.dispatchEvent(new Event(MOTION_EVENT));
}

/** Script inline: aplica la preferencia antes del primer pintado. */
export const MOTION_BOOTSTRAP = `try{if(localStorage.getItem("${MOTION_KEY}")==="reduce")document.documentElement.dataset.motion="reduce"}catch(e){}`;
