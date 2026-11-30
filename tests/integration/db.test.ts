import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/server/database/prisma";
import {
  persistSearchPageTransaction,
  recoverAbandonedJobs,
} from "@/server/database/repositories";

const TEST_STORE_ID = "TEST_S99";
const TEST_KEYWORD = "__test_kw_phase3__";
const TEST_DAY = "2026-11-30";

describe("Phase 3 — Database & Storage Integration", () => {
  beforeAll(async () => {
    await prisma.store.upsert({
      where: { id: TEST_STORE_ID },
      create: { id: TEST_STORE_ID, name: "Test Store", city: "TestCity", lat: 12.9, lng: 77.6 },
      update: {},
    });
    await prisma.keyword.upsert({
      where: { keyword: TEST_KEYWORD },
      create: { keyword: TEST_KEYWORD, monthlySearches: 1000 },
      update: {},
    });
  });

  afterAll(async () => {
    await prisma.crawlJob.deleteMany({ where: { storeId: TEST_STORE_ID, keyword: TEST_KEYWORD } });
    await prisma.searchSnapshot.deleteMany({ where: { storeId: TEST_STORE_ID, keyword: TEST_KEYWORD } });
    await prisma.product.deleteMany({ where: { id: { startsWith: "TEST_P" } } });
    await prisma.store.deleteMany({ where: { id: TEST_STORE_ID } });
    await prisma.keyword.deleteMany({ where: { keyword: TEST_KEYWORD } });
  });

  it("enforces idempotent upserts without creating duplicate snapshots or results", async () => {
    const job = await prisma.crawlJob.create({
      data: { storeId: TEST_STORE_ID, keyword: TEST_KEYWORD, day: TEST_DAY, status: "IN_PROGRESS" },
    });

    const payload = {
      crawlJobId: job.id,
      storeId: TEST_STORE_ID,
      keyword: TEST_KEYWORD,
      day: TEST_DAY,
      page: 1,
      rawFilePath: "data/raw/test.json",
      trustStatus: "COMPLETE" as const,
      pagesExpected: 1,
      response: {
        store_id: TEST_STORE_ID,
        keyword: TEST_KEYWORD,
        day: TEST_DAY,
        page: 1,
        total: 1,
        has_next: false,
        results: [
          {
            position: 1,
            product_id: "TEST_P01",
            title: "Test Protein Bar",
            brand: "Peakfuel",
            price: 90,
            mrp: 100,
            in_stock: true,
            sponsored: false,
          },
        ],
      },
    };

    const snapId1 = await persistSearchPageTransaction(payload);
    const snapId2 = await persistSearchPageTransaction(payload);

    expect(snapId1).toBe(snapId2);
    const resultsCount = await prisma.searchResult.count({
      where: { storeId: TEST_STORE_ID, keyword: TEST_KEYWORD, day: TEST_DAY },
    });
    expect(resultsCount).toBe(1);
  });

  it("recovers abandoned IN_PROGRESS jobs back to PENDING", async () => {
    const day2 = "2026-11-29";
    const job = await prisma.crawlJob.create({
      data: { storeId: TEST_STORE_ID, keyword: TEST_KEYWORD, day: day2, status: "IN_PROGRESS" },
    });

    const recovered = await recoverAbandonedJobs();
    expect(recovered).toBeGreaterThanOrEqual(1);

    const updated = await prisma.crawlJob.findUnique({ where: { id: job.id } });
    expect(updated?.status).toBe("PENDING");
  });

  it("rolls back transaction on error leaving no partial rows", async () => {
    await expect(
      prisma.$transaction(async (tx) => {
        await tx.product.create({
          data: { id: "TEST_P_ROLLBACK", title: "Rollback Item", brand: "Peakfuel" },
        });
        throw new Error("Simulated transaction failure");
      }),
    ).rejects.toThrow("Simulated transaction failure");

    const found = await prisma.product.findUnique({ where: { id: "TEST_P_ROLLBACK" } });
    expect(found).toBeNull();
  });
});
