import "dotenv/config";
import { getDatasetCoverage } from "@/server/validation/coverage";
import { prisma } from "@/server/database/prisma";

async function main() {
  const cov = await getDatasetCoverage();
  console.log("=== Dataset Trust & Coverage Report ===");
  console.log(`Total Expected Snapshots : ${cov.expectedSnapshots}`);
  console.log(`Trusted (Complete+Empty) : ${cov.trustedSnapshots} (${cov.coveragePct}%)`);
  console.log(`  - COMPLETE             : ${cov.completeSnapshots}`);
  console.log(`  - VALID_EMPTY          : ${cov.validEmptySnapshots}`);
  console.log(`Untrusted / Missing:`);
  console.log(`  - PARTIAL              : ${cov.partialSnapshots}`);
  console.log(`  - FAILED               : ${cov.failedSnapshots}`);
  console.log(`  - INVALID              : ${cov.invalidSnapshots}`);
  console.log(`  - PENDING              : ${cov.pendingSnapshots}`);
  console.log(`Unresolved Quality Issues: ${cov.unresolvedIssuesCount}`);

  if (cov.byDay.length > 0) {
    console.log("\nBy Day:");
    for (const d of cov.byDay) {
      console.log(
        `  ${d.key}: ${d.trusted}/${d.expected} (${d.coveragePct}%) [partial=${d.partial}, failed=${d.failed}, invalid=${d.invalid}]`,
      );
    }
  }
}

main()
  .catch((err) => {
    console.error("[validate] Fatal error:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
