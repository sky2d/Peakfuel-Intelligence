import { ensureSqliteWal, prisma } from "@/server/database/prisma";
import type {
  QuickShelfKeyword,
  QuickShelfSearchResponse,
  QuickShelfStore,
  TrustStatus,
} from "@/types/quickshelf";

let writeQueue: Promise<void> = Promise.resolve();

export async function withDbWriteLock<T>(fn: () => Promise<T>): Promise<T> {
  await ensureSqliteWal();
  const prev = writeQueue;
  let release!: () => void;
  writeQueue = new Promise<void>((resolve) => {
    release = resolve;
  });
  await prev;
  try {
    return await fn();
  } finally {
    release();
  }
}

export async function upsertStores(stores: QuickShelfStore[]): Promise<void> {
  await prisma.$transaction(
    stores.map((s) =>
      prisma.store.upsert({
        where: { id: s.store_id },
        create: {
          id: s.store_id,
          name: s.name,
          city: s.city,
          lat: s.lat,
          lng: s.lng,
        },
        update: {
          name: s.name,
          city: s.city,
          lat: s.lat,
          lng: s.lng,
        },
      }),
    ),
  );
}

export async function upsertKeywords(keywords: QuickShelfKeyword[]): Promise<void> {
  await prisma.$transaction(
    keywords.map((k) =>
      prisma.keyword.upsert({
        where: { keyword: k.keyword },
        create: {
          keyword: k.keyword,
          monthlySearches: k.monthly_searches,
        },
        update: {
          monthlySearches: k.monthly_searches,
        },
      }),
    ),
  );
}

export async function recoverAbandonedJobs(): Promise<number> {
  const result = await prisma.crawlJob.updateMany({
    where: { status: "IN_PROGRESS" },
    data: { status: "PENDING" },
  });
  return result.count;
}

export async function ensureCrawlMatrix(
  crawlRunId: string,
  storeIds: string[],
  keywords: string[],
  days: string[],
): Promise<void> {
  const existing = await prisma.crawlJob.findMany({
    select: { storeId: true, keyword: true, day: true },
  });
  const existingSet = new Set(existing.map((e) => `${e.storeId}|${e.keyword}|${e.day}`));

  const toCreate: Array<{
    crawlRunId: string;
    storeId: string;
    keyword: string;
    day: string;
    status: string;
  }> = [];

  for (const storeId of storeIds) {
    for (const keyword of keywords) {
      for (const day of days) {
        const key = `${storeId}|${keyword}|${day}`;
        if (!existingSet.has(key)) {
          toCreate.push({
            crawlRunId,
            storeId,
            keyword,
            day,
            status: "PENDING",
          });
        }
      }
    }
  }

  if (toCreate.length > 0) {
    // SQLite supports createMany in Prisma 6
    const chunkSize = 500;
    for (let i = 0; i < toCreate.length; i += chunkSize) {
      await prisma.crawlJob.createMany({
        data: toCreate.slice(i, i + chunkSize),
      });
    }
  }
}

export interface PersistPageInput {
  crawlJobId: string;
  storeId: string;
  keyword: string;
  day: string;
  page: number;
  response: QuickShelfSearchResponse;
  rawFilePath: string;
  trustStatus: TrustStatus;
  pagesExpected: number;
}

export async function persistSearchPageTransaction(input: PersistPageInput): Promise<string> {
  return withDbWriteLock(() =>
    prisma.$transaction(async (tx) => {
    const snapshot = await tx.searchSnapshot.upsert({
      where: {
        storeId_keyword_day: {
          storeId: input.storeId,
          keyword: input.keyword,
          day: input.day,
        },
      },
      create: {
        crawlJobId: input.crawlJobId,
        storeId: input.storeId,
        keyword: input.keyword,
        day: input.day,
        trustStatus: input.trustStatus,
        totalResults: input.response.total,
        pagesExpected: input.pagesExpected,
        pagesCollected: input.page,
        rawFilePath: input.rawFilePath,
      },
      update: {
        trustStatus: input.trustStatus,
        totalResults: input.response.total,
        pagesExpected: input.pagesExpected,
        pagesCollected: input.page,
        rawFilePath: input.rawFilePath,
        crawledAt: new Date(),
      },
    });

    for (const item of input.response.results) {
      await tx.product.upsert({
        where: { id: item.product_id },
        create: {
          id: item.product_id,
          title: item.title,
          brand: item.brand,
        },
        update: {
          title: item.title,
          brand: item.brand,
        },
      });

      await tx.searchResult.upsert({
        where: {
          storeId_keyword_day_position: {
            storeId: input.storeId,
            keyword: input.keyword,
            day: input.day,
            position: item.position,
          },
        },
        create: {
          snapshotId: snapshot.id,
          storeId: input.storeId,
          keyword: input.keyword,
          day: input.day,
          position: item.position,
          page: input.page,
          productId: item.product_id,
          title: item.title,
          brand: item.brand,
          price: item.price,
          mrp: item.mrp,
          inStock: item.in_stock,
          sponsored: item.sponsored,
        },
        update: {
          snapshotId: snapshot.id,
          page: input.page,
          productId: item.product_id,
          title: item.title,
          brand: item.brand,
          price: item.price,
          mrp: item.mrp,
          inStock: item.in_stock,
          sponsored: item.sponsored,
        },
      });
    }

    await tx.crawlJob.update({
      where: { id: input.crawlJobId },
      data: {
        lastCompletedPage: input.page,
        status:
          input.trustStatus === "COMPLETE" || input.trustStatus === "VALID_EMPTY"
            ? input.trustStatus
            : "IN_PROGRESS",
      },
    });

    return snapshot.id;
  }),
  );
}

export async function recordDataQualityIssue(params: {
  snapshotId?: string;
  storeId: string;
  keyword: string;
  day: string;
  page?: number;
  severity: "ERROR" | "WARNING";
  code: string;
  message: string;
  rawSnippet?: string;
}): Promise<void> {
  await withDbWriteLock(() =>
    prisma.dataQualityIssue.create({
      data: {
        snapshotId: params.snapshotId ?? null,
        storeId: params.storeId,
        keyword: params.keyword,
        day: params.day,
        page: params.page ?? null,
        severity: params.severity,
        code: params.code,
        message: params.message,
        rawSnippet: params.rawSnippet ? params.rawSnippet.slice(0, 1000) : null,
      },
    }),
  );
}
