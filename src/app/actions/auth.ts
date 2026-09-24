"use server";

import { redirect } from "next/navigation";
import { sql } from "drizzle-orm";
import { getDb, schema } from "@/server/db";
import { verifyPassword } from "@/server/auth/password";
import { createSession, destroySession } from "@/server/auth/session";
import { clientKey, rateLimit } from "@/server/security";
import { fieldErrors, loginSchema } from "@/domain/schemas";

export type LoginState = { message?: string; errors?: Record<string, string>; email?: string };

/** Solo permite redirecciones internas (evita open redirect). */
const safeNext = (value: FormDataEntryValue | null) => {
  const next = typeof value === "string" ? value : "";
  return next.startsWith("/") && !next.startsWith("//") ? next : null;
};

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const parsed = loginSchema.safeParse({ email, password: formData.get("password") });
  if (!parsed.success) return { errors: fieldErrors(parsed.error), email };

  const ip = await clientKey();
  const byIp = rateLimit(`login:ip:${ip}`, 20, 15 * 60_000);
  const byEmail = rateLimit(`login:email:${parsed.data.email}`, 8, 15 * 60_000);
  if (!byIp.ok || !byEmail.ok) {
    return { message: "Demasiados intentos. Esperá unos minutos antes de volver a probar.", email };
  }

  const db = await getDb();
  const [user] = await db
    .select({ id: schema.users.id, passwordHash: schema.users.passwordHash, role: schema.users.role, isActive: schema.users.isActive })
    .from(schema.users)
    .where(sql`lower(${schema.users.email}) = ${parsed.data.email}`)
    .limit(1);

  const valid = await verifyPassword(parsed.data.password, user?.passwordHash);
  if (!user || !valid || !user.isActive) {
    return { message: "Email o contraseña incorrectos.", email };
  }

  await createSession(user.id);
  redirect(safeNext(formData.get("next")) ?? (user.role === "admin" ? "/admin" : "/panel"));
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}
