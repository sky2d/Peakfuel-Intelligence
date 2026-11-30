import "dotenv/config";
import { runQuickShelfCrawl } from "@/server/crawler/runner";
import { getDatasetCoverage } from "@/server/validation/coverage";
import { prisma } from "@/server/database/prisma";

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--status")) {
    const cov = await getDatasetCoverage();
    console.log("=== QuickShelf Crawl Status ===");
    console.log(
      `Expected: ${cov.expectedSnapshots} | Trusted: ${cov.trustedSnapshots} (${cov.coveragePct}%)`,
    );
    console.log(
      `Complete: ${cov.completeSnapshots} | ValidEmpty: ${cov.validEmptySnapshots} | Partial: ${cov.partialSnapshots} | Failed: ${cov.failedSnapshots} | Invalid: ${cov.invalidSnapshots} | Pending: ${cov.pendingSnapshots}`,
    );
    console.log(`Unresolved Data Quality Issues: ${cov.unresolvedIssuesCount}`);
    return;
  }

  const stats = await runQuickShelfCrawl({ retryFailedOnly: false });
  console.log("\n=== Crawl Finished ===");
  console.log(JSON.stringify(stats, null, 2));
}

main()
  .catch((err) => {
    console.error("[crawl] Fatal error:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
