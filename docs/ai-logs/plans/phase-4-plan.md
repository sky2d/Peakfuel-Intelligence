# Phase 4 Plan & Code Walkthrough — Resumable QuickShelf Crawler

## Objective
Build a reliable, resumable standalone Node.js/TypeScript crawler that discovers stores and keywords dynamically from QuickShelf, fetches all 14 days (`2026-11-01` to `2026-11-14`) with pagination (`1–3` pages), handles real-world HTTP failures (`429`, `500`, `502`, timeouts, malformed `200`s, moved stores), and resumes cleanly after interruption without duplicating data.

---

## File-by-File Code Walkthrough

### 1. [http-client.ts](file:///c:/Users/hp/Desktop/Netr/src/server/crawler/http-client.ts) — Rate Limiting & Bounded Retries
- **`TokenBucketRateLimiter`**:
  - Maintains `tokens`, `capacity`, and `refillRatePerSec` (`CRAWLER_REQUESTS_PER_SECOND`, default `8`).
  - Chains `acquire()` calls sequentially through `this.queue` so concurrent workers share one global rate limit without race conditions.
- **`computeBackoffMs(attempt, retryAfterHeader)`**:
  - Computes exponential backoff `min(16000, 400 * 2^(attempt-1))` + random `0..300ms` jitter.
  - If `Retry-After` header is present on HTTP `429`, waits at least `Retry-After * 1000 + jitterMs`.
- **`fetchWithRetry(path, options)`**:
  - Loops up to `maxRetries + 1` attempts (`CRAWLER_MAX_RETRIES`, default `5`).
  - Enforces per-request timeout (`CRAWLER_TIMEOUT_MS`, default `12000`) via `AbortController`.
  - Calls `onAttempt()` after every attempt to record `CrawlAttempt` rows (`page`, `attemptNumber`, `httpStatus`, `durationMs`, `errorMessage`).
  - Retries `429`, `500`, `502`, `503`, `504`, and network/timeout errors; returns structured `HttpFetchResult` without throwing.

### 2. [runner.ts](file:///c:/Users/hp/Desktop/Netr/src/server/crawler/runner.ts) — Matrix Planning, Checkpointing & Resume
- **Startup & Signal Handling**:
  - Registers `SIGINT` and `SIGTERM` handlers setting `shuttingDown = true` so workers finish in-flight transactions before exiting.
  - Calls `recoverAbandonedJobs()` to reset any `IN_PROGRESS` jobs (left by an unexpected `SIGKILL` or crash) back to `PENDING`.
- **Dynamic Discovery & Matrix Generation**:
  - Calls `GET /v1/stores` and `GET /v1/keywords`, validates with `StoresResponseSchema` and `KeywordsResponseSchema`, and upserts `Store` and `Keyword` rows.
  - Creates a `CrawlRun` row and calls `ensureCrawlMatrix()` to populate missing `store × keyword × day` `CrawlJob` rows (`12 × 12 × 14 = 2016`).
- **Worker Pool (`processNextJob`)**:
  - Spawns `CRAWLER_CONCURRENCY` (`4`) async workers pulling from the `PENDING` / `FAILED` / `PARTIAL` / `INVALID` queue (skipping `COMPLETE` and `VALID_EMPTY`).
  - **Page-level resume**: If a job was `PARTIAL` with `lastCompletedPage > 0`, it resumes from `lastCompletedPage + 1` using the stored `totalResults`.
  - **Raw archival & validation**: Saves every raw response to `data/raw/<store>_<kw>_<day>_p<page>.json`, validates via `validateSearchPageResponse()`, checks cross-page `total` consistency, and persists via `persistSearchPageTransaction()`.
  - **Failure classification**: Marks malformed `200`s / wrong-store responses as `INVALID`, partial pagination failures as `PARTIAL`, and unstarted HTTP failures as `FAILED` while logging `DataQualityIssue` rows.

### 3. CLI Entry Points
- [crawl.ts](file:///c:/Users/hp/Desktop/Netr/scripts/crawl.ts): `npm run crawl` executes `runQuickShelfCrawl({ retryFailedOnly: false })`; `npm run crawl:status` prints `getDatasetCoverage()`.
- [retry-failed.ts](file:///c:/Users/hp/Desktop/Netr/scripts/retry-failed.ts): `npm run crawl:retry` re-attempts `FAILED`, `PARTIAL`, `INVALID`, and `PENDING` jobs.

---

## Verification Plan for Phase 4
1. **Unit/Resilience Tests**: `tests/crawler/http-client.test.ts` (429 + `Retry-After`, 500 recovery, bounded 502 failure).
2. **Live Status & Retry Verification**:
   - Run `npm run crawl:status` to inspect current `2016`-job matrix state (`1763` trusted, `53` partial, `200` invalid).
   - Run `npm run crawl:retry` against the running mock server to confirm previously `COMPLETE` / `VALID_EMPTY` jobs are skipped while `PARTIAL`/`INVALID` jobs are re-attempted cleanly without duplicating `SearchResult` rows.
