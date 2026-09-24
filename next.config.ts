import type { NextConfig } from "next";

const isCloudflare = process.env.NEXT_TARGET === "cloudflare";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

// Áreas privadas: sin indexar ni cachear. La autorización real vive en el servidor (requireUser / assertRole).
const privateHeaders = [
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
  { key: "Cache-Control", value: "private, no-store" },
];

const PGLITE_STUB = "./src/server/db/pglite-unavailable.ts";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // En Node local, PGlite (Postgres en WASM) se carga en runtime sin empaquetar.
  // En Cloudflare se reemplaza por un sustituto: la base es Supabase/Neon.
  serverExternalPackages: isCloudflare ? [] : ["@electric-sql/pglite"],
  turbopack: isCloudflare
    ? {
        resolveAlias: {
          "@electric-sql/pglite": PGLITE_STUB,
          "drizzle-orm/pglite": PGLITE_STUB,
          "drizzle-orm/pglite/migrator": PGLITE_STUB,
        },
      }
    : undefined,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/admin/:path*", headers: privateHeaders },
      { source: "/panel/:path*", headers: privateHeaders },
    ];
  },
};

export default nextConfig;
