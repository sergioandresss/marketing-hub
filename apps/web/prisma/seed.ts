import { ensureDemoData } from "../src/lib/seed";

async function main() {
  await ensureDemoData();
  console.log("Seed de desarrollo completado.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => process.exit(0));
