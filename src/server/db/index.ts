import "server-only";
import { cache } from "react";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

const globalForDb = globalThis as unknown as { __hubDb?: Promise<Database> };

/** Cloudflare Workers se identifica con este user agent. */
const isCloudflareWorker = typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";

/** En Workers: una conexión por request (memoizada dentro del mismo render/acción). */
const getWorkerDb = cache(async (): Promise<Database> => {
  const { createWorkerDatabase } = await import("./worker");
  return createWorkerDatabase();
});

/**
 * - Cloudflare Workers → Postgres vía Hyperdrive (o DATABASE_URL), conexión por request.
 * - Node con DATABASE_URL → Postgres real, conexión única por proceso.
 * - Node sin DATABASE_URL → PGlite en ./.data/pglite (desarrollo local, cero instalación).
 */
export function getDb(): Promise<Database> {
  if (isCloudflareWorker) return getWorkerDb();
  globalForDb.__hubDb ??= import("./client").then((m) => m.createDatabase());
  return globalForDb.__hubDb;
}

export { schema };
