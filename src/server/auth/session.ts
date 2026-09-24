import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import type { Role } from "@/domain/catalog";

export const SESSION_COOKIE = "hub_session";
const SESSION_DAYS = 30;
const RENEW_WHEN_DAYS_LEFT = 15;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  role: Role;
};

export async function createSession(userId: string) {
  const db = await getDb();
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  const userAgent = (await headers()).get("user-agent")?.slice(0, 250) ?? null;

  await db.insert(schema.sessions).values({ id: hashToken(token), userId, expiresAt, userAgent });
  await db.update(schema.users).set({ lastLoginAt: new Date() }).where(eq(schema.users.id, userId));

  const [user] = await db.select({ role: schema.users.role }).from(schema.users).where(eq(schema.users.id, userId));
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
  // Pista NO sensible para la UI pública (mostrar "Mi panel"). No autoriza nada:
  // permite que las páginas de marketing sean estáticas y cacheables.
  store.set(PRESENCE_COOKIE, user?.role === "admin" ? "admin" : "member", {
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export const PRESENCE_COOKIE = "hub_presence";

/** Usuario de la sesión actual (memoizado por request). */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;

  const db = await getDb();
  const [row] = await db
    .select({
      sessionId: schema.sessions.id,
      expiresAt: schema.sessions.expiresAt,
      id: schema.users.id,
      email: schema.users.email,
      name: schema.users.name,
      role: schema.users.role,
      isActive: schema.users.isActive,
    })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.users.id, schema.sessions.userId))
    .where(and(eq(schema.sessions.id, hashToken(token)), gt(schema.sessions.expiresAt, new Date())))
    .limit(1);

  if (!row || !row.isActive) return null;

  // Renovación deslizante: extiende la sesión si está por vencer.
  if (row.expiresAt.getTime() - Date.now() < RENEW_WHEN_DAYS_LEFT * 86_400_000) {
    await db
      .update(schema.sessions)
      .set({ expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000) })
      .where(eq(schema.sessions.id, row.sessionId));
  }

  return { id: row.id, email: row.email, name: row.name, role: row.role };
});

export async function destroySession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) {
    const db = await getDb();
    await db.delete(schema.sessions).where(eq(schema.sessions.id, hashToken(token)));
  }
  store.delete(SESSION_COOKIE);
  store.delete(PRESENCE_COOKIE);
}

/** Guarda de servidor para páginas. Redirige si no hay sesión o el rol no alcanza. */
export async function requireUser(roles?: readonly Role[], next = "/panel"): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/ingresar?next=${encodeURIComponent(next)}`);
  if (roles && !roles.includes(user.role)) redirect(user.role === "admin" ? "/admin" : "/panel");
  return user;
}

export class AuthorizationError extends Error {
  constructor(message = "No tenés permisos para esta acción.") {
    super(message);
  }
}

/** Guarda para server actions y route handlers: lanza en lugar de redirigir. */
export async function assertRole(roles: readonly Role[]): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user || !roles.includes(user.role)) throw new AuthorizationError();
  return user;
}
