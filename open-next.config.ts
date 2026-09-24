import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Las páginas públicas son estáticas: se sirven desde los assets de Cloudflare sin costo de CPU.
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
});
