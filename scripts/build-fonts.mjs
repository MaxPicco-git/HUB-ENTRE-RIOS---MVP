// Convierte las TTF de Coolvetica (Book y ExtraLight) a WOFF2 para web.
// Uso: npm run fonts -- <carpeta-con-ttf>
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import wawoff2 from "wawoff2";

const source = process.argv[2] ?? path.join(process.env.LOCALAPPDATA ?? "", "Microsoft/Windows/Fonts");
const faces = [
  ["CoolveticaBk-Regular.ttf", "coolvetica-book.woff2"],
  ["CoolveticaEl-Regular.ttf", "coolvetica-extralight.woff2"],
];

for (const [ttf, out] of faces) {
  const input = await readFile(path.join(source, ttf));
  const woff2 = await wawoff2.compress(input);
  await writeFile(path.join("src/app/fonts", out), woff2);
  await writeFile(path.join("src/app/fonts", out.replace(".woff2", ".ttf")), input); // TTF para la imagen Open Graph
  console.log(`${ttf} → src/app/fonts/${out} (${(woff2.length / 1024).toFixed(1)} KB)`);
}
