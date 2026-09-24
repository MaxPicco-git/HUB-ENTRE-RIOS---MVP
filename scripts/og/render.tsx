// Regenera la imagen para redes sociales (src/app/opengraph-image.png).
// Se genera como PNG estático para no depender de archivos del disco en Cloudflare Workers.
// Uso: npx tsx scripts/og/render.tsx
import { writeFile } from "node:fs/promises";
import OpengraphImage from "./og-image";

const res = await OpengraphImage();
await writeFile("src/app/opengraph-image.png", Buffer.from(await res.arrayBuffer()));
console.log("✓ src/app/opengraph-image.png");
