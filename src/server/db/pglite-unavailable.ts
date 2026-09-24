/**
 * Sustituto de PGlite para el build de Cloudflare.
 * PGlite (Postgres embebido en un archivo) solo existe para desarrollo local en Node;
 * en Workers la base es Supabase/Neon vía Hyperdrive, así que nunca se ejecuta este código.
 */
const unavailable = () => {
  throw new Error("PGlite no está disponible en Cloudflare. Configurá HYPERDRIVE o DATABASE_URL.");
};

export class PGlite {
  constructor() {
    unavailable();
  }
}
export const drizzle = unavailable;
export const migrate = unavailable;
