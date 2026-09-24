import { createDatabase } from "@/server/db/client";

createDatabase({ migrate: true })
  .then(() => {
    console.log("✓ Migraciones aplicadas");
    process.exit(0);
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
