// Ejecuta el CLI de OpenNext para Cloudflare con el build apuntado a Workers.
// Uso: node scripts/cloudflare.mjs build | preview | deploy
import { spawnSync } from "node:child_process";

const command = process.argv[2] ?? "build";
const env = { ...process.env, NEXT_TARGET: "cloudflare" };
const run = (args) => {
  const result = spawnSync("npx", ["opennextjs-cloudflare", ...args], { stdio: "inherit", env, shell: true });
  if (result.status !== 0) process.exit(result.status ?? 1);
};

run(["build"]);
if (command !== "build") run([command]);
