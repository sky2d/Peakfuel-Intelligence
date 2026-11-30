# Phase 3 Plan — QuickShelf Database & Storage

## Objective
Provide a normalized, ACID-transactional persistence layer in SQLite + Prisma ORM (designed for 1-line PostgreSQL migration) that stores discovered QuickShelf entities, crawl checkpoints, raw/normalized search snapshots, and data quality issues without duplicates or partial-write corruption.

---

## What Phase 3 Implements

### 1. Normalized Prisma Schema ([schema.prisma](file:///c:/Users/hp/Desktop/Netr/prisma/schema.prisma))
9 core entities with foreign keys, indexes, and natural unique constraints:
- **`Store`**: `id` (`store_id`), `name`, `city`, `lat`, `lng`
- **`Keyword`**: `keyword` (PK), `monthlySearches`
- **`Product`**: `id` (`product_id`), `title`, `brand`
- **`CrawlRun`**: tracks run-level counters (`totalExpected`, `completedCount`, `validEmptyCount`, `partialCount`, `failedCount`, `invalidCount`, `requestsCount`, `retriesCount`, `rateLimitCount`)
- **`CrawlJob`**: `@@unique([storeId, keyword, day])`, `status` (`PENDING` | `IN_PROGRESS` | `COMPLETE` | `VALID_EMPTY` | `PARTIAL` | `FAILED` | `INVALID`), `lastCompletedPage`, `retryCount`, `lastError`
- **`CrawlAttempt`**: per-page HTTP attempt log (`page`, `attemptNumber`, `httpStatus`, `durationMs`, `errorMessage`)
- **`SearchSnapshot`**: `@@unique([storeId, keyword, day])`, `trustStatus`, `totalResults`, `pagesExpected`, `pagesCollected`, `rawFilePath`
- **`SearchResult`**: `@@unique([storeId, keyword, day, position])`, `page`, `productId`, `title`, `brand`, `price`, `mrp`, `inStock`, `sponsored`
- **`DataQualityIssue`**: `snapshotId?`, `storeId`, `keyword`, `day`, `page?`, `severity`, `code`, `message`, `rawSnippet`, `resolved`

### 2. SQLite Concurrency & WAL Configuration ([prisma.ts](file:///c:/Users/hp/Desktop/Netr/src/server/database/prisma.ts))
- Singleton `PrismaClient` instance.
- `ensureSqliteWal()` enables `PRAGMA journal_mode = WAL;` and `PRAGMA busy_timeout = 10000;` on SQLite (safely no-ops on PostgreSQL).

### 3. Transactional Repository Layer ([repositories.ts](file:///c:/Users/hp/Desktop/Netr/src/server/database/repositories.ts))
- **`withDbWriteLock()`**: in-process async mutex serializing SQLite write transactions so concurrent crawler workers never trigger `P1008` socket/lock timeouts.
- **`upsertStores()` / `upsertKeywords()`**: idempotent batch upserts on discovery.
- **`ensureCrawlMatrix()`**: generates missing `store × keyword × day` `CrawlJob` rows without overwriting completed jobs.
- **`recoverAbandonedJobs()`**: resets `IN_PROGRESS` jobs to `PENDING` on startup after an unexpected crash/kill.
- **`persistSearchPageTransaction()`**: atomically upserts `SearchSnapshot`, `Product`s, `SearchResult`s, and updates `CrawlJob.lastCompletedPage` inside a single `prisma.$transaction`.
- **`recordDataQualityIssue()`**: persists response/snapshot anomalies for auditability.

---

## Verification Plan for Phase 3
1. **Schema & Migration Check**: Verify `prisma/migrations/` is in sync (`npx prisma migrate status`).
2. **Database Integration Tests** ([db.test.ts](file:///c:/Users/hp/Desktop/Netr/tests/integration/db.test.ts)):
   - Expand `db.test.ts` to test:
     - Natural unique constraint enforcement (`storeId + keyword + day` and `storeId + keyword + day + position`)
     - Idempotent re-upserts (re-writing the same snapshot/page produces 0 duplicate rows)
     - Transaction rollback on error (no partial `SearchResult` rows left behind)
     - `recoverAbandonedJobs()` resetting `IN_PROGRESS` → `PENDING`
3. **Run**: `npm run test:integration` and confirm all tests pass.
