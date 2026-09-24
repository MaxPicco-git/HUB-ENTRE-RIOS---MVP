import path from "node:path";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import * as schema from "./schema";
import type { Database } from "./index";

const MIGRATIONS_FOLDER = path.join(process.cwd(), "drizzle");

function isAlive(pid: number) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

/**
 * PGlite es un Postgres de un solo proceso: si dos procesos abren la misma carpeta
 * (por ejemplo `npm run dev` y `npm run db:seed`), la base se corrompe.
 * Este candado lo impide con un mensaje claro.
 */
function acquireLocalLock(dataDir: string) {
  const lockFile = `${dataDir}.lock`;
  if (existsSync(lockFile)) {
    const pid = Number(readFileSync(lockFile, "utf8"));
    if (pid && pid !== process.pid && isAlive(pid)) {
      throw new Error(
        `La base local (${dataDir}) está en uso por otro proceso (pid ${pid}). ` +
          "Detené `npm run dev` antes de ejecutar scripts de base de datos, o usá DATABASE_URL con un Postgres real.",
      );
    }
  }
  writeFileSync(lockFile, String(process.pid));
  const release = () => {
    try {
      if (existsSync(lockFile) && Number(readFileSync(lockFile, "utf8")) === process.pid) rmSync(lockFile);
    } catch {}
  };
  process.once("exit", release);
  return release;
}

/** Crea la conexión y aplica migraciones pendientes. Compartido por la app y los scripts. */
export async function createDatabase(options: { migrate?: boolean } = {}): Promise<Database> {
  const shouldMigrate = options.migrate ?? true;
  const url = process.env.DATABASE_URL;

  if (url) {
    const { default: postgres } = await import("postgres");
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const sqlClient = postgres(url, { max: 10, prepare: false });
    const db = drizzle(sqlClient, { schema, casing: "snake_case" });
    if (shouldMigrate && process.env.DB_AUTO_MIGRATE !== "false") {
      const { migrate } = await import("drizzle-orm/postgres-js/migrator");
      await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
    }
    return db as unknown as Database;
  }

  const dataDir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pglite");
  mkdirSync(path.dirname(dataDir), { recursive: true });
  const release = acquireLocalLock(dataDir);

  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const client = new PGlite(dataDir);

  // Cierre ordenado: evita dejar la base a medio escribir al detener el proceso.
  const shutdown = async (signal: NodeJS.Signals) => {
    try {
      await client.close();
    } finally {
      release();
      process.kill(process.pid, signal);
    }
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);

  const db = drizzle(client, { schema, casing: "snake_case" });
  if (shouldMigrate) {
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  }
  return db as unknown as Database;
}
