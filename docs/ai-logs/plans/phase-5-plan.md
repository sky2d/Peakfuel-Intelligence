# Phase 5 Plan & Code Walkthrough — Data Quality & Trust Layer

## Objective
Ensure no malformed, partial, or misattributed API response ever enters trusted analytics, distinguish genuine empty searches (`VALID_EMPTY`) from collection failures, and expose exact coverage breakdowns (`COMPLETE`, `VALID_EMPTY`, `PARTIAL`, `FAILED`, `INVALID`, `PENDING`) to both the dashboard and AI assistant.

---

## File-by-File Code Walkthrough

### 1. [validator.ts](file:///c:/Users/hp/Desktop/Netr/src/server/validation/validator.ts) — Response & Snapshot Validation
- **`validateSearchPageResponse(rawJson, expected)`**:
  1. **Schema Check (`SearchResponseSchema`)**: Verifies required fields (`store_id`, `keyword`, `day`, `page`, `total`, `has_next`, `results`) and item types (`price`, `mrp`, `in_stock`, `sponsored`, `position`). Malformed `200`s missing `total` fail with `MALFORMED_200`.
  2. **Identity Check**: Verifies `data.store_id === expected.storeId` (`WRONG_STORE`), `keyword` (`WRONG_KEYWORD`), `day` (`WRONG_DAY`), and `page` (`WRONG_PAGE`).
  3. **Consistency & Anomaly Checks**:
     - `total > 0` with empty `results` → blocking `ERROR` (`EMPTY_RESULTS_WITH_NONZERO_TOTAL`).
     - Duplicate `position` on the same page → blocking `ERROR` (`DUPLICATE_POSITION`).
     - Duplicate `product_id` on the same page → `WARNING` (`DUPLICATE_PRODUCT`).
     - `price > mrp` → `WARNING` (`PRICE_ABOVE_MRP`).
- **`computeExpectedPages(total)`**:
  - Returns `1` when `total <= 0`, otherwise `min(3, ceil(total / 8))`.
- **`classifySnapshotTrust({ total, pagesCollected, hasBlockingErrors })`**:
  - `hasBlockingErrors === true` → `INVALID`
  - `total === 0 && pagesCollected >= 1` → `VALID_EMPTY`
  - `pagesCollected >= computeExpectedPages(total)` → `COMPLETE`
  - `pagesCollected > 0` → `PARTIAL`
  - Otherwise → `PENDING`

### 2. [coverage.ts](file:///c:/Users/hp/Desktop/Netr/src/server/validation/coverage.ts) — Dataset-Level Coverage
- **`getDatasetCoverage(filters?)`**:
  - Queries `CrawlJob` joined with `Store` and `SearchSnapshot` (supporting `startDate`, `endDate`, `city`, `storeId`, `keyword`).
  - Counts `trusted = COMPLETE + VALID_EMPTY` vs. `PARTIAL`, `FAILED`, `INVALID`, `PENDING`, plus `unresolvedIssuesCount` from `DataQualityIssue`.
  - Computes `coveragePct = (trusted / expected) * 100` overall and grouped `byDay`, `byCity`, `byStore`, and `byKeyword`.

### 3. [validate.ts](file:///c:/Users/hp/Desktop/Netr/scripts/validate.ts) & [coverage/route.ts](file:///c:/Users/hp/Desktop/Netr/src/app/api/coverage/route.ts)
- `npm run validate` prints the full trust & per-day coverage summary to the terminal.
- `GET /api/coverage` exposes the same `getDatasetCoverage()` JSON to the frontend.

---

## Verification Plan for Phase 5
1. **Unit Tests ([validator.test.ts](file:///c:/Users/hp/Desktop/Netr/tests/unit/validator.test.ts))**: Verify malformed `200`, `WRONG_STORE`, `VALID_EMPTY`, `PARTIAL`, `COMPLETE`, and `INVALID` classification.
2. **Dataset Verification (`npm run validate`)**: Confirm our `2,016`-job dataset reports `1,763` trusted (`87.5%`), `53` partial (`2026-11-09`), and `200` invalid (`254` unresolved `DataQualityIssue` rows).
3. **API Check**: Start `npm run dev` (or verify `/api/coverage` unit/route behavior) and confirm coverage JSON matches `npm run validate`.
