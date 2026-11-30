import "dotenv/config";
import fs from "node:fs/promises";
import path from "node:path";
import { prisma } from "@/server/database/prisma";

async function main() {
  const results = await prisma.searchResult.findMany({
    where: { snapshot: { trustStatus: { in: ["COMPLETE", "VALID_EMPTY"] } } },
    orderBy: [{ day: "asc" }, { storeId: "asc" }, { keyword: "asc" }, { position: "asc" }],
  });

  const outDir = path.resolve(process.cwd(), "data");
  await fs.mkdir(outDir, { recursive: true });
  const outPath = path.join(outDir, "quickshelf-trusted-export.json");
  await fs.writeFile(outPath, JSON.stringify({ count: results.length, results }, null, 2), "utf8");
  console.log(`Exported ${results.length} trusted search results to ${outPath}`);
}

main()
  .catch((err) => {
    console.error("[export] Fatal error:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
