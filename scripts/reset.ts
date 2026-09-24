/** Borra la base LOCAL (PGlite) para empezar de cero. No actúa sobre DATABASE_URL. */
import { rm } from "node:fs/promises";
import path from "node:path";

if (process.env.DATABASE_URL) {
  console.error("db:reset solo funciona con la base local (PGlite). Quitá DATABASE_URL para usarlo.");
  process.exit(1);
}

const dir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pglite");
await rm(dir, { recursive: true, force: true });
await rm(`${dir}.lock`, { force: true });
console.log(`✓ Base local eliminada (${dir}). Ejecutá: npm run db:seed`);
