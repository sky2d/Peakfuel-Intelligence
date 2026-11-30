import fs from "node:fs/promises";
import path from "node:path";
import { getEnv } from "@/config/env";
import { enumerateDateRange } from "@/lib/utils";
import { prisma } from "@/server/database/prisma";
import {
  ensureCrawlMatrix,
  persistSearchPageTransaction,
  recordDataQualityIssue,
  recoverAbandonedJobs,
  upsertKeywords,
  upsertStores,
  withDbWriteLock,
} from "@/server/database/repositories";
import { fetchWithRetry, TokenBucketRateLimiter } from "@/server/crawler/http-client";
import {
  classifySnapshotTrust,
  computeExpectedPages,
  validateSearchPageResponse,
} from "@/server/validation/validator";
import { KeywordsResponseSchema, StoresResponseSchema } from "@/types/quickshelf";

export interface CrawlRunnerOptions {
  retryFailedOnly?: boolean;
  rawDir?: string;
}

export interface CrawlProgressStats {
  totalExpected: number;
  completed: number;
  validEmpty: number;
  partial: number;
  failed: number;
  invalid: number;
  pending: number;
  requests: number;
  retries: number;
  rateLimits: number;
  invalidResponses: number;
}

export async function runQuickShelfCrawl(options: CrawlRunnerOptions = {}): Promise<CrawlProgressStats> {
  const env = getEnv();
  const rawDir = options.rawDir ?? path.resolve(process.cwd(), "data", "raw");
  await fs.mkdir(rawDir, { recursive: true });

  let shuttingDown = false;
  const onSignal = (sig: string) => {
    if (!shuttingDown) {
      shuttingDown = true;
      console.log(`\n[Crawler] Received ${sig}. Finishing in-flight tasks and saving checkpoints...`);
    }
  };
  process.on("SIGINT", () => onSignal("SIGINT"));
  process.on("SIGTERM", () => onSignal("SIGTERM"));

  const rateLimiter = new TokenBucketRateLimiter(env.CRAWLER_REQUESTS_PER_SECOND);
  const clientOpts = {
    baseUrl: env.QUICKSHELF_BASE_URL,
    timeoutMs: env.CRAWLER_TIMEOUT_MS,
    maxRetries: env.CRAWLER_MAX_RETRIES,
    rateLimiter,
  };

  // 1. Recover abandoned IN_PROGRESS jobs from previous unexpected exits
  const recovered = await recoverAbandonedJobs();
  if (recovered > 0) {
    console.log(`[Crawler] Recovered ${recovered} abandoned IN_PROGRESS jobs -> PENDING.`);
  }

  // 2. Discover stores & keywords dynamically
  const storesRes = await fetchWithRetry("/v1/stores", clientOpts);
  if (!storesRes.ok || !storesRes.json) {
    throw new Error(`Failed to fetch /v1/stores: ${storesRes.errorMessage ?? storesRes.status}`);
  }
  const stores = StoresResponseSchema.parse(storesRes.json).stores;
  await upsertStores(stores);

  const kwRes = await fetchWithRetry("/v1/keywords", clientOpts);
  if (!kwRes.ok || !kwRes.json) {
    throw new Error(`Failed to fetch /v1/keywords: ${kwRes.errorMessage ?? kwRes.status}`);
  }
  const keywords = KeywordsResponseSchema.parse(kwRes.json).keywords;
  await upsertKeywords(keywords);

  const days = enumerateDateRange(env.CRAWL_START_DATE, env.CRAWL_END_DATE);

  const crawlRun = await prisma.crawlRun.create({
    data: {
      status: "RUNNING",
      totalExpected: stores.length * keywords.length * days.length,
    },
  });

  await ensureCrawlMatrix(
    crawlRun.id,
    stores.map((s) => s.store_id),
    keywords.map((k) => k.keyword),
    days,
  );

  const targetStatuses = options.retryFailedOnly
    ? ["FAILED", "PARTIAL", "INVALID", "PENDING"]
    : ["PENDING", "FAILED", "PARTIAL", "INVALID"];

  const jobs = await prisma.crawlJob.findMany({
    where: { status: { in: targetStatuses } },
    orderBy: [{ day: "asc" }, { storeId: "asc" }, { keyword: "asc" }],
  });

  const stats: CrawlProgressStats = {
    totalExpected: stores.length * keywords.length * days.length,
    completed: await prisma.crawlJob.count({ where: { status: "COMPLETE" } }),
    validEmpty: await prisma.crawlJob.count({ where: { status: "VALID_EMPTY" } }),
    partial: await prisma.crawlJob.count({ where: { status: "PARTIAL" } }),
    failed: await prisma.crawlJob.count({ where: { status: "FAILED" } }),
    invalid: await prisma.crawlJob.count({ where: { status: "INVALID" } }),
    pending: jobs.length,
    requests: 2,
    retries: 0,
    rateLimits: 0,
    invalidResponses: 0,
  };

  console.log(
    `[Crawler] Discovered ${stores.length} stores, ${keywords.length} keywords, ${days.length} days (${stats.totalExpected} total). Queueing ${jobs.length} jobs (concurrency=${env.CRAWLER_CONCURRENCY}, rps=${env.CRAWLER_REQUESTS_PER_SECOND}).`,
  );

  const startedAt = Date.now();
  let cursor = 0;

  async function processNextJob(): Promise<void> {
    while (!shuttingDown) {
      const idx = cursor++;
      const job = jobs[idx];
      if (!job) return;

      await withDbWriteLock(() =>
        prisma.crawlJob.update({
          where: { id: job.id },
          data: { status: "IN_PROGRESS", crawlRunId: crawlRun.id },
        }),
      );

      const startPage = job.status === "PARTIAL" && job.lastCompletedPage > 0 ? job.lastCompletedPage + 1 : 1;
      let currentPage = startPage;
      let expectedPages = 1;
      let totalResults = 0;
      let jobFailed = false;
      let jobInvalid = false;
      let lastError: string | null = null;

      // If resuming partial, read existing snapshot total
      if (startPage > 1) {
        const existingSnap = await prisma.searchSnapshot.findUnique({
          where: { storeId_keyword_day: { storeId: job.storeId, keyword: job.keyword, day: job.day } },
        });
        if (existingSnap?.totalResults != null) {
          totalResults = existingSnap.totalResults;
          expectedPages = computeExpectedPages(totalResults);
        } else {
          currentPage = 1;
        }
      }

      while (currentPage <= expectedPages && !shuttingDown) {
        const query = `/v1/search?store=${encodeURIComponent(job.storeId)}&keyword=${encodeURIComponent(job.keyword)}&day=${encodeURIComponent(job.day)}&page=${currentPage}`;

        const res = await fetchWithRetry(query, {
          ...clientOpts,
          onAttempt: async (info) => {
            stats.requests += 1;
            await withDbWriteLock(() =>
              prisma.crawlAttempt.create({
                data: {
                  crawlJobId: job.id,
                  page: currentPage,
                  attemptNumber: info.attempt,
                  httpStatus: info.status,
                  durationMs: info.durationMs,
                  errorMessage: info.errorMessage ?? null,
                },
              }),
            );
          },
        });

        stats.retries += res.retries;
        stats.rateLimits += res.rateLimitHits;

        const safeKw = job.keyword.replace(/[^a-z0-9_-]/gi, "_");
        const rawFileName = `${job.storeId}_${safeKw}_${job.day}_p${currentPage}.json`;
        const rawFilePath = path.join(rawDir, rawFileName);
        if (res.bodyText) {
          await fs.writeFile(rawFilePath, res.bodyText, "utf8");
        }

        if (!res.ok || res.json === null) {
          jobFailed = true;
          lastError = res.errorMessage ?? `HTTP ${res.status}`;
          await recordDataQualityIssue({
            storeId: job.storeId,
            keyword: job.keyword,
            day: job.day,
            page: currentPage,
            severity: "ERROR",
            code: "HTTP_ERROR",
            message: lastError,
            rawSnippet: res.bodyText,
          });
          break;
        }

        const validation = validateSearchPageResponse(res.json, {
          storeId: job.storeId,
          keyword: job.keyword,
          day: job.day,
          page: currentPage,
        });

        if (!validation.valid || !validation.parsed) {
          jobInvalid = true;
          stats.invalidResponses += 1;
          lastError = validation.issues[0]?.message ?? "Invalid response payload";
          for (const issue of validation.issues) {
            await recordDataQualityIssue({
              storeId: job.storeId,
              keyword: job.keyword,
              day: job.day,
              page: issue.page,
              severity: issue.severity,
              code: issue.code,
              message: issue.message,
              rawSnippet: issue.rawSnippet,
            });
          }
          break;
        }

        const parsed = validation.parsed;
        if (currentPage === 1) {
          totalResults = parsed.total;
          expectedPages = computeExpectedPages(totalResults);
        } else if (parsed.total !== totalResults) {
          jobInvalid = true;
          stats.invalidResponses += 1;
          lastError = `Inconsistent total across pages: page 1 had ${totalResults}, page ${currentPage} had ${parsed.total}`;
          await recordDataQualityIssue({
            storeId: job.storeId,
            keyword: job.keyword,
            day: job.day,
            page: currentPage,
            severity: "ERROR",
            code: "INCONSISTENT_TOTAL",
            message: lastError,
          });
          break;
        }

        const trustStatus = classifySnapshotTrust({
          total: totalResults,
          pagesCollected: currentPage,
          hasBlockingErrors: false,
        });

        const snapshotId = await persistSearchPageTransaction({
          crawlJobId: job.id,
          storeId: job.storeId,
          keyword: job.keyword,
          day: job.day,
          page: currentPage,
          response: parsed,
          rawFilePath: path.relative(process.cwd(), rawFilePath),
          trustStatus,
          pagesExpected: expectedPages,
        });

        for (const warn of validation.issues) {
          await recordDataQualityIssue({
            snapshotId,
            storeId: job.storeId,
            keyword: job.keyword,
            day: job.day,
            page: warn.page,
            severity: warn.severity,
            code: warn.code,
            message: warn.message,
          });
        }

        if (totalResults === 0 || !parsed.has_next) {
          break;
        }
        currentPage += 1;
      }

      if (shuttingDown && !jobFailed && !jobInvalid && currentPage <= expectedPages) {
        // Leave as PARTIAL or PENDING so next resume continues cleanly
        const existingSnap = await prisma.searchSnapshot.findUnique({
          where: { storeId_keyword_day: { storeId: job.storeId, keyword: job.keyword, day: job.day } },
        });
        await prisma.crawlJob.update({
          where: { id: job.id },
          data: { status: existingSnap ? "PARTIAL" : "PENDING" },
        });
        return;
      }

      if (jobInvalid) {
        stats.invalid += 1;
        await prisma.crawlJob.update({
          where: { id: job.id },
          data: { status: "INVALID", retryCount: { increment: 1 }, lastError },
        });
        await prisma.searchSnapshot.updateMany({
          where: { storeId: job.storeId, keyword: job.keyword, day: job.day },
          data: { trustStatus: "INVALID" },
        });
      } else if (jobFailed) {
        const existingSnap = await prisma.searchSnapshot.findUnique({
          where: { storeId_keyword_day: { storeId: job.storeId, keyword: job.keyword, day: job.day } },
        });
        const nextStatus = existingSnap && existingSnap.pagesCollected > 0 ? "PARTIAL" : "FAILED";
        if (nextStatus === "PARTIAL") stats.partial += 1;
        else stats.failed += 1;
        await prisma.crawlJob.update({
          where: { id: job.id },
          data: { status: nextStatus, retryCount: { increment: 1 }, lastError },
        });
        if (existingSnap) {
          await prisma.searchSnapshot.update({
            where: { id: existingSnap.id },
            data: { trustStatus: nextStatus },
          });
        }
      } else {
        if (totalResults === 0) stats.validEmpty += 1;
        else stats.completed += 1;
      }

      stats.pending = Math.max(0, stats.pending - 1);
      const done = stats.completed + stats.validEmpty;
      if ((done + stats.failed + stats.invalid + stats.partial) % 25 === 0 || stats.pending === 0) {
        const cov = stats.totalExpected > 0 ? ((done / stats.totalExpected) * 100).toFixed(1) : "0.0";
        const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1);
        console.log(
          `[Progress] ${done}/${stats.totalExpected} trusted (${cov}%) | validEmpty=${stats.validEmpty} partial=${stats.partial} failed=${stats.failed} invalid=${stats.invalid} pending=${stats.pending} | req=${stats.requests} retries=${stats.retries} 429s=${stats.rateLimits} | ${elapsed}s`,
        );
      }
    }
  }

  await Promise.all(Array.from({ length: env.CRAWLER_CONCURRENCY }, () => processNextJob()));

  await prisma.crawlRun.update({
    where: { id: crawlRun.id },
    data: {
      finishedAt: new Date(),
      status: shuttingDown ? "STOPPED" : "COMPLETED",
      completedCount: stats.completed,
      validEmptyCount: stats.validEmpty,
      partialCount: stats.partial,
      failedCount: stats.failed,
      invalidCount: stats.invalid,
      requestsCount: stats.requests,
      retriesCount: stats.retries,
      rateLimitCount: stats.rateLimits,
    },
  });

  return stats;
}
