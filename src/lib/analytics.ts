/**
 * Analítica de conversión.
 * - Eventos first-party (sin datos personales) → /api/events
 * - Proveedores de terceros (GTM → Meta, GA4, LinkedIn, TikTok) solo con consentimiento → dataLayer
 */
export const ANALYTICS_EVENTS = [
  "page_view",
  "cta_click",
  "user_type_selected",
  "form_started",
  "form_step_completed",
  "form_abandoned",
  "project_submitted",
  "diagnostic_generated",
  "registration_completed",
] as const;
export type AnalyticsEvent = (typeof ANALYTICS_EVENTS)[number];

type Props = Record<string, string | number | boolean | null | undefined>;

const ANON_KEY = "hub_anon";
const ATTR_KEY = "hub_attr";
export const CONSENT_KEY = "hub_consent";

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

function safeStorage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function getAnonymousId(): string {
  const storage = safeStorage();
  let id = storage?.getItem(ANON_KEY);
  if (!id) {
    id = crypto.randomUUID();
    storage?.setItem(ANON_KEY, id);
  }
  return id;
}

/** Primer contacto (first-touch) + última campaña. Se guarda en el lead al convertir. */
export function captureAttribution() {
  const storage = safeStorage();
  if (!storage) return;
  const params = new URLSearchParams(window.location.search);
  const utm: Record<string, string> = {};
  for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "ref"]) {
    const value = params.get(key);
    if (value) utm[key] = value.slice(0, 120);
  }
  const existing = getAttribution();
  if (!existing.landing) {
    storage.setItem(
      ATTR_KEY,
      JSON.stringify({
        ...utm,
        landing: window.location.pathname,
        referrer: document.referrer ? new URL(document.referrer).hostname : "directo",
        first_seen: new Date().toISOString(),
      }),
    );
  } else if (Object.keys(utm).length) {
    const last: Record<string, string> = {};
    for (const [k, v] of Object.entries(utm)) last[`last_${k}`] = v;
    storage.setItem(ATTR_KEY, JSON.stringify({ ...existing, ...last }));
  }
}

export function getAttribution(): Record<string, string> {
  try {
    return JSON.parse(safeStorage()?.getItem(ATTR_KEY) ?? "{}") as Record<string, string>;
  } catch {
    return {};
  }
}

export function hasThirdPartyConsent() {
  return safeStorage()?.getItem(CONSENT_KEY) === "all";
}

export function track(name: AnalyticsEvent, props: Props = {}) {
  if (typeof window === "undefined") return;

  if (hasThirdPartyConsent()) {
    window.dataLayer ??= [];
    window.dataLayer.push({ event: name, ...props });
  }

  const body = JSON.stringify({
    name,
    props,
    path: window.location.pathname,
    anonymousId: getAnonymousId(),
    attribution: getAttribution(),
  });
  try {
    const blob = new Blob([body], { type: "application/json" });
    if (!navigator.sendBeacon?.("/api/events", blob)) {
      void fetch("/api/events", { method: "POST", body, keepalive: true, headers: { "content-type": "application/json" } });
    }
  } catch {
    // La analítica nunca debe romper la experiencia.
  }
}
