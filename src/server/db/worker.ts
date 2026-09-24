import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import * as schema from "./schema";
import type { Database } from "./index";

type HubCloudflareEnv = { HYPERDRIVE?: { connectionString: string }; DATABASE_URL?: string; DB_POOL_MAX?: string };

/**
 * Conexión para Cloudflare Workers.
 * En Workers una conexión no puede reutilizarse entre requests: se crea una por request.
 * Con Hyperdrive (recomendado) esto es barato, porque Hyperdrive mantiene el pool real contra Supabase/Neon.
 * Las migraciones NO corren acá (no hay sistema de archivos): se aplican con `npm run db:migrate`.
 */
export function createWorkerDatabase(): Database {
  const { env } = getCloudflareContext();
  const bindings = env as unknown as HubCloudflareEnv;
  const url = bindings.HYPERDRIVE?.connectionString ?? bindings.DATABASE_URL ?? process.env.DATABASE_URL;
  if (!url) throw new Error("Falta la conexión a la base: configurá el binding HYPERDRIVE o la variable DATABASE_URL en Cloudflare.");
  const max = Number(bindings.DB_POOL_MAX ?? 5) || 5;
  const client = postgres(url, { max, prepare: false, fetch_types: false });
  return drizzle(client, { schema, casing: "snake_case" }) as unknown as Database;
}
