import "server-only";
import { headers } from "next/headers";

type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();

/**
 * Rate limit en memoria (ventana fija) por instancia.
 * Suficiente para el MVP; en producción multi-instancia reemplazar por Redis/Upstash
 * manteniendo esta misma firma.
 */
export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfterMs: number } {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 5000) {
      for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
    }
    return { ok: true, retryAfterMs: 0 };
  }
  bucket.count += 1;
  return { ok: bucket.count <= limit, retryAfterMs: bucket.resetAt - now };
}

export async function clientKey(): Promise<string> {
  const h = await headers();
  // En Cloudflare la IP real del visitante llega en cf-connecting-ip.
  const forwarded = h.get("cf-connecting-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || h.get("x-real-ip") || "local";
}

/** Chequeo anti-spam: honeypot vacío y tiempo humano mínimo de completado. */
export function looksLikeBot(input: { website2?: string; elapsedMs?: number }, minMs: number) {
  if (input.website2) return true;
  if (typeof input.elapsedMs === "number" && input.elapsedMs < minMs) return true;
  return false;
}

/** Para route handlers: rechaza POST de otros orígenes (CSRF). Las server actions ya lo validan. */
export async function isSameOrigin(): Promise<boolean> {
  const h = await headers();
  const origin = h.get("origin");
  if (!origin) return true;
  const host = h.get("x-forwarded-host") ?? h.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
