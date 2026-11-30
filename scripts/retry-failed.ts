import "dotenv/config";
import { runQuickShelfCrawl } from "@/server/crawler/runner";
import { prisma } from "@/server/database/prisma";

async function main() {
  console.log("[crawl:retry] Retrying FAILED, PARTIAL, INVALID, and PENDING jobs...");
  const stats = await runQuickShelfCrawl({ retryFailedOnly: true });
  console.log("\n=== Retry Finished ===");
  console.log(JSON.stringify(stats, null, 2));
}

main()
  .catch((err) => {
    console.error("[crawl:retry] Fatal error:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
