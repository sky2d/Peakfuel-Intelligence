# Session 2 — Zepto Part 1 Investigation & Crawl

Conversation ID: `cd05e8c9-7cad-4188-9de8-e5bb6d1ab6d2`


## User (2026-11-30T11:50:09)
<USER_REQUEST>
explain every file and code written in the file one by one correctly in detail and whats the use thast file and function 
</USER_REQUEST>
<ADDITIONAL_METADATA>
The current local time is: 2026-11-30T17:20:09+05:30.
</ADDITIONAL_METADATA>
<USER_SETTINGS_CHANGE>
The user changed setting `Model Selection` from None to Gemini 4 Hydrogen (Medium). No need to comment on this change if the user doesn't ask about it. If reporting what model you are, please use a human readable name instead of the exact string.
</USER_SETTINGS_CHANGE>


*Tool calls (2026-11-30T11:50:09):* `update_focus, run_command`


*Tool calls (2026-11-30T11:50:21):* `run_command`


*Tool calls (2026-11-30T11:50:37):* `update_focus, read_file, read_file, read_file, read_file, read_file, read_file, read_file, read_file, read_file, read_file, read_file`


*Tool calls (2026-11-30T11:50:59):* `update_focus, read_file, read_file, read_file, read_file, read_file, read_file, read_file, read_file, read_file, read_file`


*Tool calls (2026-11-30T11:51:03):* `update_focus, read_file, read_file, read_file, read_file, read_file, read_file, read_file, read_file, read_file, read_file`


*Tool calls (2026-11-30T11:51:09):* `update_focus, read_file, read_file, read_file, read_file, read_file, read_file, read_file, read_file, read_file`


### Assistant (2026-11-30T11:51:14)
Below is a complete, file-by-file and function-by-function explanation of the **Peakfuel Intelligence** codebase, grouped by architectural layer.

---

### 1. Configuration, Database Schema & Shared Types

#### [package.json](file:///c:/Users/hp/Desktop/Netr/package.json)
Defines project metadata, dependencies, and npm scripts:
- **App**: `dev`, `build`, `start`, `lint`, `typecheck`, `mock` (`python assignment/quickshelf_mock.py`).
- **Database**: `db:generate`, `db:migrate`, `db:studio`.
- **Part 1 (Zepto)**: `zepto:crawl`, `zepto:export`.
- **Part 2 (QuickShelf)**: `crawl`, `crawl:retry`, `crawl:status`, `validate`.
- **Testing**: `test`, `test:unit`, `test:integration`, `test:ai`, `verify`.

#### [prisma/schema.prisma](file:///c:/Users/hp/Desktop/Netr/prisma/schema.prisma)
Defines the SQLite database schema via Prisma ORM:
- **`Store`**: `id`, `name`, `city`, `lat`, `lng`, indexed by `city`.
- **`Keyword`**: `keyword` (PK), `monthlySearches`.
- **`Product`**: `id` (PK), `title`, `brand`, indexed by `brand`.
- **`CrawlRun`**: Tracks each crawl execution (`status`: `RUNNING | COMPLETED | STOPPED | FAILED`, counts for completed, valid empty, partial, failed, invalid, requests, retries, rate limits).
- **`CrawlJob`**: One job per `(storeId, keyword, day)` unique key, tracking `status` (`PENDING | IN_PROGRESS | COMPLETE | VALID_EMPTY | PARTIAL | FAILED | INVALID`), `lastCompletedPage`, `retryCount`, and `lastError`.
- **`CrawlAttempt`**: Logs every HTTP attempt per job/page (`attemptNumber`, `httpStatus`, `durationMs`, `errorMessage`).
- **`SearchSnapshot`**: Represents one `(storeId, keyword, day)` snapshot with `trustStatus`, `totalResults`, `pagesExpected`, `pagesCollected`, and `rawFilePath`.
- **`SearchResult`**: Individual ranked product rows (`position`, `page`, `productId`, `title`, `brand`, `price`, `mrp`, `inStock`, `sponsored`) with unique constraint on `(storeId, keyword, day, position)`.
- **`DataQualityIssue`**: Logs validation warnings/errors (`severity`, `code`, `message`, `rawSnippet`, `resolved`).
<truncated 17053 bytes>
AskBox({ filters })`**: Client chat component with 6 suggested brand-manager prompts, conversation history, `/api/chat` integration, and metadata pills showing reporting date, coverage percentage, and invoked tool names for transparency.

---

### 7. Test Suite (`tests/*`)

- **[tests/unit/env.test.ts](file:///c:/Users/hp/Desktop/Netr/tests/unit/env.test.ts)**: Verifies default `getEnv()` values and `enumerateDateRange("2026-11-01", "2026-11-14")` returning 14 days.
- **[tests/unit/validator.test.ts](file:///c:/Users/hp/Desktop/Netr/tests/unit/validator.test.ts)**: Tests `validateSearchPageResponse` (valid payload, `MALFORMED_200`, `WRONG_STORE`) and `classifySnapshotTrust` (`VALID_EMPTY`, `PARTIAL`, `COMPLETE`, `INVALID`).
- **[tests/unit/zepto.test.ts](file:///c:/Users/hp/Desktop/Netr/tests/unit/zepto.test.ts)**: Tests `extractZeptoGridItems`, `normalizeZeptoItem` (paise-to-rupees conversion, 1-based position, sponsored tag detection), and `serializeZeptoCsv`.
- **[tests/crawler/http-client.test.ts](file:///c:/Users/hp/Desktop/Netr/tests/crawler/http-client.test.ts)**: Stubs `fetch` to verify `fetchWithRetry` retries on `429` and `500` and stops after `maxRetries` on persistent `502`.
- **[tests/integration/db.test.ts](file:///c:/Users/hp/Desktop/Netr/tests/integration/db.test.ts)**: Tests against SQLite/Prisma that `persistSearchPageTransaction` is idempotent, `recoverAbandonedJobs` resets `IN_PROGRESS` jobs to `PENDING`, and failed transactions roll back cleanly.
- **[tests/analytics/engine.test.ts](file:///c:/Users/hp/Desktop/Netr/tests/analytics/engine.test.ts)**: Verifies `computeAnalyticsFromDataset` search-volume weighting, organic/sponsored separation, stock availability, coverage calculation, and `null` KPIs when no trusted snapshots exist.
- **[tests/ai/assistant.test.ts](file:///c:/Users/hp/Desktop/Netr/tests/ai/assistant.test.ts)**: Verifies `executeAnalyticsTool` rejects invalid dates and unknown tools, and tests `answerBrandQuestion` with a mocked OpenAI client performing a tool-calling roundtrip.


## User (2026-11-30T13:19:38)
<USER_REQUEST>
@[c:\Users\hp\Desktop\Netr\part-1-zepto\src\client\zepto-client.ts:L1-L136] explain this
</USER_REQUEST>
<ADDITIONAL_METADATA>
The current local time is: 2026-11-30T18:49:38+05:30.

The user's current state is as follows:
Active Document: c:\Users\hp\Desktop\Netr\part-1-zepto\src\client\zepto-client.ts (LANGUAGE_UNSPECIFIED)
Cursor is on line: 1
</ADDITIONAL_METADATA>


### Assistant (2026-11-30T13:19:38)
Here is a detailed, line-by-line breakdown of [zepto-client.ts](file:///c:/Users/hp/Desktop/Netr/part-1-zepto/src/client/zepto-client.ts):

### Purpose of the File
`zepto-client.ts` is the HTTP client for **Part 1 (Zepto Data Collection)**. It handles rate-limited, retryable requests to Zepto's web BFF gateway (`bff-gateway.zepto.com`) to resolve a locality's `storeId`, run keyword product searches, and save raw JSON responses to disk.

---

### Imports & Local Helper (Lines 1–8)
- **Lines 1–4**: Imports Node's `crypto` (for generating UUIDs), `fs/promises` and `path` (for saving raw JSON files), plus `getZeptoConfig` and `ZeptoLocality` from [zepto-config.ts](file:///c:/Users/hp/Desktop/Netr/part-1-zepto/src/config/zepto-config.ts).
- **Lines 6–8 (`sleep(ms)`)**: A small Promise wrapper around `setTimeout` used for throttling and retry backoffs.

---

### `ZeptoHttpClient` Class (Lines 10–129)

1. **`lastRequestAt` (Line 11)**
   Tracks the timestamp (in ms) of the previous HTTP request so `throttle()` can pace outgoing requests.

2. **`throttle()` (Lines 13–21)**
   - Reads `requestsPerSecond` from `getZeptoConfig()` and enforces a floor of `0.2` RPS (`minIntervalMs = Math.ceil(1000 / Math.max(0.2, cfg.requestsPerSecond))`).
   - If the time since `lastRequestAt` is shorter than `minIntervalMs`, it awaits `sleep(minIntervalMs - elapsed)` before updating `lastRequestAt`.

3. **`buildHeaders(storeId?)` (Lines 23–52)**
   - Generates a fresh `requestId` via `crypto.randomUUID()` for each request.
   - Sets browser-like headers expected by Zepto's web gateway (`app_sub_platform: "WEB"`, `app_version: "18.2.11"`, `origin`, `referer`, `tenant: "ZEPTO"`, `user-agent`, etc.).
   - If `storeId` is provided, attaches `store_id`, `storeid`, and `store_ids` headers.
   - If `cfg.cookie`, `cfg.xsrfToken`, or `cfg.csrfSecret` are configured in `.env`, attaches `cookie`, `x-xsrf-token`, and `x-csrf-secret`.

4. **`requestWithRetry(url, init)` (Lines 54–87)**
   - Loops from `attempt = 1` up to `cfg.maxRetries + 1`.
   - Before each attempt, calls `await this.throttle()` and sets up an `AbortController` timeout (`cfg.timeoutMs`).
   - Executes `fetch(url, { ...init, signal: controller.signal })`, clears the timer, reads the response body as text, and safely attempts `JSON.parse(text)` (falling back to `null` if non-JSON).
   - **Retryable HTTP errors (Lines 73–78)**: If `res.status === 429` or `>= 500` and retries remain, it checks the `Retry-After` header, computes exponential backoff `Math.max(retryAfter * 1000, 1000 * 2^(attempt - 1))` plus up to `300ms` of random jitter, sleeps, and retries.
   - **Network/timeout errors (Lines 80–84)**: Clears the timeout, rethrows if retries are exhausted, otherwise sleeps `1000 * 2^(attempt - 1)` ms and retries.
   - Returns `{ status, text, json }` on success or non-retryable status (e.g., `400`, `403`, `404`).

5. **`resolveStoreId(loc)` (Lines 89–107)**
   - If `loc.storeId` is already set via `.env` (`ZEPTO_STORE_<pincode>`), returns `{ storeId: loc.storeId, status: 200, raw: "env" }` immediately without making a network call.
   - Otherwise, sends a `GET` request to `cfg.layoutEndpoint` with the locality's `latitude`, `longitude`, `page_type=HOME`, `version=v2`, and `show_new_eta_banner=true`.
   - Extracts `storeId` from `obj?.storeId` or `obj?.store?.id` and returns `{ storeId, status, raw }`.

6. **`searchProducts(params)` (Lines 109–128)**
   - Sends a `POST` request to `cfg.searchEndpoint` with `buildHeaders(params.storeId)`.
   - Sends a JSON body containing `query`, `pageNumber` (default `0`), a random `intentId`, `mode: "AUTOSUGGEST"`, and `userSessionId` (reused from the caller or newly generated).
   - Returns `{ status, json, raw }`.

---

### `saveRawZeptoResponse(fileName, payload)` (Lines 131–135)
- Ensures `part-1-zepto/raw-responses/` exists (`fs.mkdir(..., { recursive: true })`) and writes the pretty-printed JSON `payload` to `part-1-zepto/raw-responses/<fileName>` for auditability and offline re-exporting via `npm run zepto:export`.


## User (2026-11-30T13:36:43)
<USER_REQUEST>
Simulated problem	Your application should handle it using
429 rate limit	Throttling and Retry-After
500 internal error	Automatic retries
Persistent 502 error	Failure tracking
Slow responses	Timeout handling
Incorrect store ID	Response validation
Invalid empty response	Data quality checks
Genuine empty results	Correct empty-data handling
Competitor ranking changes	Competitor analytics
Products going out of stock how all this ensured
</USER_REQUEST>
<ADDITIONAL_METADATA>
The current local time is: 2026-11-30T19:06:43+05:30.

The user's current state is as follows:
Active Document: c:\Users\hp\Desktop\Netr\part-1-zepto\src\client\zepto-client.ts (LANGUAGE_UNSPECIFIED)
Cursor is on line: 115
Other open documents:
- c:\Users\hp\Desktop\Netr\part-1-zepto\src\config\zepto-config.ts (LANGUAGE_UNSPECIFIED)
</ADDITIONAL_METADATA>


### Assistant (2026-11-30T13:36:43)
Each of these 9 simulated QuickShelf scenarios is handled deterministically across the crawler, validation/trust layer, database, and analytics engine—and verified by tests:

### 1. `429` Rate Limit → Throttling & `Retry-After`
- **Throttling**: `TokenBucketRateLimiter` in [http-client.ts](file:///c:/Users/hp/Desktop/Netr/src/server/crawler/http-client.ts#L3-L36) paces all outgoing requests to `CRAWLER_REQUESTS_PER_SECOND` (default `8` RPS) via `acquire()`.
- **`Retry-After` & Backoff**: In `fetchWithRetry` ([http-client.ts](file:///c:/Users/hp/Desktop/Netr/src/server/crawler/http-client.ts#L115-L134)), a `429` increments `rateLimitHits`, reads `res.headers.get("Retry-After")`, and sleeps `computeBackoffMs(attempt, retryAfterHeader)` (respecting `Retry-After * 1000 + jitter` or exponential backoff up to `16s`) before retrying.
- **Verified in**: [http-client.test.ts](file:///c:/Users/hp/Desktop/Netr/tests/crawler/http-client.test.ts#L9-L40).

### 2. `500` Internal Error → Automatic Retries
- In `fetchWithRetry` ([http-client.ts](file:///c:/Users/hp/Desktop/Netr/src/server/crawler/http-client.ts#L136-L154)), `500` (as well as `502`, `503`, `504`) triggers exponential backoff (`400ms * 2^(attempt - 1) + jitter`) and retries up to `CRAWLER_MAX_RETRIES` (default `5`).
- Every attempt is logged in the `CrawlAttempt` table via the `onAttempt` callback in [runner.ts](file:///c:/Users/hp/Desktop/Netr/src/server/crawler/runner.ts#L171-L185).
- **Verified in**: [http-client.test.ts](file:///c:/Users/hp/Desktop/Netr/tests/crawler/http-client.test.ts#L9-L40).

### 3. Persistent `502` Error → Failure Tracking
- Once `fetchWithRetry` exhausts `maxRetries`, it returns `{ ok: false, status: 502, errorMessage: "Upstream HTTP 502 after max retries" }` ([http-client.ts](file:///c:/Users/hp/Desktop/Netr/src/server/crawler/http-client.ts#L143-L153)).
- In [runner.ts](file:///c:/Users/hp/Desktop/Netr/src/server/crawler/runner.ts#L198-L212) and [runner.ts](file:///c:/Users/hp/Desktop/Netr/src/server/crawler/runner.ts#L319-L335)
<truncated 3488 bytes>
tics
- In `computeAnalyticsFromDataset` ([engine.ts](file:///c:/Users/hp/Desktop/Netr/src/server/analytics/engine.ts#L376-L404)), every brand observed across trusted snapshots is evaluated for:
  - `organicVisibilityPct`, `sponsoredVisibilityPct`, `firstScreenSharePct`, `stockAvailabilityPct`, `avgOrganicRank`, and period-over-period `organicDeltaPp` (computed over comparable `(storeId, keyword)` cohorts).
- Any non-target brand gaining `>= +3pp` organic visibility triggers a `competitor_gain` alert ([engine.ts](file:///c:/Users/hp/Desktop/Netr/src/server/analytics/engine.ts#L443-L454)) and is surfaced in `executiveInsight.likelyContributors`, the stacked competitor bar chart in [PeakfuelDashboard.tsx](file:///c:/Users/hp/Desktop/Netr/src/components/dashboard/PeakfuelDashboard.tsx#L415-L451), and the AI assistant's `get_competitor_comparison` tool.

### 9. Products Going Out of Stock → Stock Availability & Stockout Alerts
- `computeBrandMetricsForSnapshots` ([engine.ts](file:///c:/Users/hp/Desktop/Netr/src/server/analytics/engine.ts#L105-L143)) computes `stockAvailabilityPct` (`brandInStockCount / brandTotalAppearances * 100`) and `stockDeltaPp`.
- `computeAnalyticsFromDataset` ([engine.ts](file:///c:/Users/hp/Desktop/Netr/src/server/analytics/engine.ts#L406-L425)) collects every out-of-stock target-brand appearance (`r.brand === targetBrand && !r.inStock`) into `stockIssues` (sorted by latest day and highest shelf position).
- When `stockIssues.length > 0`, it emits a high-severity `"stockout"` alert ([engine.ts](file:///c:/Users/hp/Desktop/Netr/src/server/analytics/engine.ts#L456-L467)), recommends restocking the top affected SKU/store in `executiveInsight.recommendedAction`, and populates the **Stock Issues** tab in [PeakfuelDashboard.tsx](file:///c:/Users/hp/Desktop/Netr/src/components/dashboard/PeakfuelDashboard.tsx#L602-L637) as well as the AI `get_stock_availability` and `get_stock_issues` tools.
- **Verified in**: [engine.test.ts](file:///c:/Users/hp/Desktop/Netr/tests/analytics/engine.test.ts#L66-L71).


## User (2026-11-30T13:42:54)
<USER_REQUEST>
429 Rate Limit → Throttling & Retry-After

  

  
Throttling: TokenBucketRateLimiter in http-client.ts paces all outgoing requests to CRAWLER_REQUESTS_PER_SECOND (default 8 RPS) via acquire().

  
Retry-After & Backoff: In fetchWithRetry (http-client.ts), a 429 increments rateLimitHits, reads res.headers.get("Retry-After"), and sleeps computeBackoffMs(attempt, retryAfterHeader) (respecting Retry-After * 1000 + jitter or exponential backoff up to 16s) before retrying.

  
Verified in: http-client.test.ts.

  
2. 500 Internal Error → Automatic Retries

  

  
In fetchWithRetry (http-client.ts), 500 (as well as 502, 503, 504) triggers exponential backoff (400ms * 2^(attempt - 1) + jitter) and retries up to CRAWLER_MAX_RETRIES (default 5).

  
Every attempt is logged in the CrawlAttempt table via the onAttempt callback in runner.ts.

  
Verified in: http-client.test.ts.

  
3. Persistent 502 Error → Failure Tracking

  

  
Once fetchWithRetry exhausts maxRetries, it returns { ok: false, status: 502, errorMessage: "Upstream HTTP 502 after max retries" } (http-client.ts).

  
In runner.ts and runner.ts:
  
  

  
Records a DataQualityIssue with severity: "ERROR", code: "HTTP_ERROR", and the raw response snippet.

  
Marks the CrawlJob as FAILED (or PARTIAL if earlier pages succeeded), increments retryCount, and saves lastError so npm run crawl:retry can re-attempt it later.

  

  
Verified in: http-client.test.ts.

  
4. Slow Responses → Timeout Handling

  

  
fetchWithRetry (http-client.ts) creates an AbortController with setTimeout(() => controller.abort(), options.timeoutMs) (default 12000ms from CRAWLER_TIMEOUT_MS).

  
If fetch aborts or throws a network error, the catch block (http-client.ts) logs the attempt, retries with backoff up to maxRetries, and otherwise returns status: 0 with errorMessage: "Network/timeout error: ...". explain this simply how it is working
</USER_REQUEST>
<ADDITIONAL_METADATA>
The current local time is: 2026-11-30T19:12:54+05:30.

The user's current state is as follows:
Active Document: c:\Users\hp\Desktop\Netr\src\server\crawler\http-client.ts (LANGUAGE_UNSPECIFIED)
Cursor is on line: 15
Other open documents:
- c:\Users\hp\Desktop\Netr\part-1-zepto\src\client\zepto-client.ts (LANGUAGE_UNSPECIFIED)
</ADDITIONAL_METADATA>


### Assistant (2026-11-30T13:42:55)
Think of `http-client.ts` and `runner.ts` as a **polite, persistent delivery driver** that won't crash if the server gets busy, slow, or broken. Here is how each of the 4 protections works in simple terms:

---

### 1. `429` Rate Limit → Slowing Down & Waiting (`TokenBucketRateLimiter` + `Retry-After`)
- **Preventing overload (Throttling):** Before *any* request is sent, the crawler asks `TokenBucketRateLimiter.acquire()` for a "ticket." The bucket refills at 8 tickets per second (`CRAWLER_REQUESTS_PER_SECOND`). If all tickets are used up, the worker waits a few milliseconds until a ticket is available—so we never flood the server.
- **When `429` still happens:** If the server says *"Too Many Requests (429), come back in 2 seconds"* (via the `Retry-After` header), `fetchWithRetry` reads that header, adds a tiny random delay (jitter) so multiple workers don't retry at the exact same millisecond, sleeps, and tries again.

---

### 2. `500` Internal Error → Automatic Retries with Exponential Backoff
- Temporary server glitches (`500`, `502`, `503`, `504`) often succeed if you try again a moment later.
- Instead of giving up immediately, `fetchWithRetry` retries up to 5 times (`CRAWLER_MAX_RETRIES`), waiting longer after each failure:
  - 1st retry: ~0.4s
  - 2nd retry: ~0.8s
  - 3rd retry: ~1.6s
  - 4th retry: ~3.2s
  - 5th retry: ~6.4s (capped at 16s) + random jitter.
- Every single attempt (status code, duration, error) is saved to the `CrawlAttempt` database table so you have a full audit trail.

---

### 3. Persistent `502` Error → Failure Tracking & Later Retry
- If the server keeps returning `502` even after all 5 retries, `fetchWithRetry` stops looping and cleanly reports `{ ok: false, status: 502 }` back to `runner.ts`.
- `runner.ts` does **not** crash or throw away the whole crawl:
  1. It logs the problem in the `DataQualityIssue` table (`code: "HTTP_ERROR"`).
  2. It marks that specific `(store, keyword, day)` job as **`FAILED`** (or **`PARTIAL`** if page 1 succeeded and page 2 failed) and saves `lastError`.
  3. Other jobs keep running, and later you can run `npm run crawl:retry` to re-run only the `FAILED` / `PARTIAL` jobs without re-crawling everything else.

---

### 4. Slow Responses → Timeout Handling (`AbortController`)
- If a server hangs and never replies, a worker could get stuck forever.
- Before calling `fetch()`, `fetchWithRetry` starts a 12-second countdown timer (`CRAWLER_TIMEOUT_MS = 12000`) attached to an `AbortController`.
- If the server doesn't respond within 12 seconds, `controller.abort()` cancels the request, jumps to the `catch` block, logs the timeout attempt, and retries with backoff just like a `500` error. If all retries time out, it marks the job `FAILED` (`status: 0`, `"Network/timeout error: ..."`) and moves on.


## User (2026-11-30T13:55:19)
<USER_REQUEST>
Preventing overload (Throttling): Before any request is sent, the crawler asks TokenBucketRateLimiter.acquire() for a "ticket." The bucket refills at 8 tickets per second (CRAWLER_REQUESTS_PER_SECOND). If all tickets are used up, the worker waits a few milliseconds until a ticket is available—so we never flood the server.
When 429 still happens: If the server says "Too Many Requests (429), come back in 2 seconds" (via the Retry-After header), fetchWithRetry reads that header, adds a tiny random delay (jitter) so multiple workers don't retry at the exact same millisecond, sleeps, and tries again. but why 8 req because crawler will do 1 time crawling
</USER_REQUEST>
<ADDITIONAL_METADATA>
The current local time is: 2026-11-30T19:25:19+05:30.

The user's current state is as follows:
Active Document: c:\Users\hp\Desktop\Netr\src\server\crawler\http-client.ts (LANGUAGE_UNSPECIFIED)
Cursor is on line: 15
Other open documents:
- c:\Users\hp\Desktop\Netr\part-1-zepto\src\client\zepto-client.ts (LANGUAGE_UNSPECIFIED)
</ADDITIONAL_METADATA>


### Assistant (2026-11-30T13:55:20)
Even though you only run `npm run crawl` **once**, that single run does **not** make just 1 HTTP request—it makes **thousands** of HTTP requests:

1. **The Crawl Matrix**:
   $$\text{stores} \times \text{keywords} \times \text{days} \times \text{pages (1–3 per search)}$$
   For example, 12 stores × 10 keywords × 14 days = **1,680 jobs**, and with up to 3 pages each, that is roughly **3,000–5,000 HTTP requests** in one crawl run.

2. **Parallel Workers (`CRAWLER_CONCURRENCY = 4`)**:
   In [runner.ts](file:///c:/Users/hp/Desktop/Netr/src/server/crawler/runner.ts#L353), 4 workers run **at the same time** in parallel.
   - **Without** `TokenBucketRateLimiter`, those 4 workers on `localhost` would fire **hundreds of requests per second**, instantly overwhelming the server and causing massive `429` rate-limit errors.
   - **With** `CRAWLER_REQUESTS_PER_SECOND = 8` (in [env.ts](file:///c:/Users/hp/Desktop/Netr/src/config/env.ts#L7)), all 4 workers share **one** token bucket, capping their *combined* speed at ~8 requests/second.

3. **Why `8` specifically?**:
   It's a balanced default: fast enough to finish ~3,000–5,000 requests in a few minutes, while polite enough to avoid triggering `429` rate limits on most requests (and you can tune it anytime in `.env` via `CRAWLER_REQUESTS_PER_SECOND`).


## User (2026-11-30T13:57:26)
<USER_REQUEST>
how if we stop crwal in the middle then restart also how dulication and are treated
</USER_REQUEST>
<ADDITIONAL_METADATA>
The current local time is: 2026-11-30T19:27:26+05:30.

The user's current state is as follows:
Active Document: c:\Users\hp\Desktop\Netr\src\server\crawler\http-client.ts (LANGUAGE_UNSPECIFIED)
Cursor is on line: 15
Other open documents:
- c:\Users\hp\Desktop\Netr\part-1-zepto\src\client\zepto-client.ts (LANGUAGE_UNSPECIFIED)
</ADDITIONAL_METADATA>


### Assistant (2026-11-30T13:57:26)
Here is how **stopping/restarting** and **duplicate prevention** work in the codebase:

---

### 1. Stopping in the Middle & Restarting (`runner.ts` + `repositories.ts`)

#### A. Graceful Stop (`Ctrl+C` / `SIGINT` or `SIGTERM`)
- In [runner.ts](file:///c:/Users/hp/Desktop/Netr/src/server/crawler/runner.ts#L47-L55), pressing `Ctrl+C` sets `shuttingDown = true`.
- Workers finish their current in-flight HTTP request and database write, then stop taking new jobs.
- If a job finished page 1 (or 2) before stopping, [runner.ts](file:///c:/Users/hp/Desktop/Netr/src/server/crawler/runner.ts#L297-L307) saves its checkpoint by setting `CrawlJob.status` to **`PARTIAL`** (if a snapshot already exists) or **`PENDING`** (if not), and marks the `CrawlRun` as **`STOPPED`**.

#### B. Sudden Crash (Power loss / `kill -9`)
- If the process dies mid-job, those jobs are left as `IN_PROGRESS` in SQLite.
- When you restart with `npm run crawl`, `recoverAbandonedJobs()` in [repositories.ts](file:///c:/Users/hp/Desktop/Netr/src/server/database/repositories.ts#L66-L72) resets all `IN_PROGRESS` jobs back to **`PENDING`**.

#### C. Resuming Exactly Where It Left Off
- `ensureCrawlMatrix()` ([repositories.ts](file:///c:/Users/hp/Desktop/Netr/src/server/database/repositories.ts#L74-L119)) loads existing `(storeId, keyword, day)` jobs and **only creates missing ones**.
- [runner.ts](file:///c:/Users/hp/Desktop/Netr/src/server/crawler/runner.ts#L102-L109) only queues jobs with status `PENDING`, `FAILED`, `PARTIAL`, or `INVALID`—so **`COMPLETE` and `VALID_EMPTY` jobs are skipped**.
- For **`PARTIAL`** jobs ([runner.ts](file:///c:/Users/hp/Desktop/Netr/src/server/crawler/runner.ts#L145-L164)), it reads `lastCompletedPage` and resumes at **`lastCompletedPage + 1`** instead of re-fetching earlier pages.

---

### 2. How Duplication Is Treated & Prevented

#### A. Database-Level Unique Constraints ([schema.prisma](file:///c:/Users/hp/Desktop/Netr/prisma/schema.prisma))
SQLite enforces uniqueness at the schema level so duplicates are impossible:
- `CrawlJob`: `@@unique([storeId, keyword, day])`
- `SearchSnapshot`: `@@unique([storeId, keyword, day])`
- `SearchResult`: `@@unique([storeId, keyword, day, position])`

#### B. Idempotent Upserts (`persistSearchPageTransaction`)
- In [repositories.ts](file:///c:/Users/hp/Desktop/Netr/src/server/database/repositories.ts#L133-L231), every page is saved inside a `prisma.$transaction` using **`.upsert()`** for `SearchSnapshot`, `Product`, and `SearchResult`.
- If the same `(storeId, keyword, day, page)` is ever crawled twice (e.g., during a retry), it **updates** the existing rows instead of inserting duplicates. (Verified in [db.test.ts](file:///c:/Users/hp/Desktop/Netr/tests/integration/db.test.ts#L34-L78).)

#### C. In-Response Duplicate Detection ([validator.ts](file:///c:/Users/hp/Desktop/Netr/src/server/validation/validator.ts#L95-L117))
- **Duplicate `position`** on the same page → treated as a blocking **`ERROR`** (`DUPLICATE_POSITION`), rejecting the response and marking the snapshot `INVALID`.
- **Duplicate `product_id`** on the same page → logged as a non-blocking **`WARNING`** (`DUPLICATE_PRODUCT`) in `DataQualityIssue` (for example, if a product appears in both a sponsored slot and an organic slot).


## User (2026-11-30T14:06:14)
<USER_REQUEST>
Graceful Stop (Ctrl+C / SIGINT or SIGTERM)
In runner.ts, pressing Ctrl+C sets shuttingDown = true.
Workers finish their current in-flight HTTP request and database write, then stop taking new jobs.
If a job finished page 1 (or 2) before stopping, runner.ts saves its checkpoint by setting CrawlJob.status to PARTIAL (if a snapshot already exists) or PENDING (if not), and marks the CrawlRun as STOPPED.
B. Sudden Crash (Power loss / kill -9)
If the process dies mid-job, those jobs are left as IN_PROGRESS in SQLite.
When you restart with npm run crawl, recoverAbandonedJobs() in repositories.ts resets all IN_PROGRESS jobs back to PENDING.
C. Resuming Exactly Where It Left Off
ensureCrawlMatrix() (repositories.ts) loads existing (storeId, keyword, day) jobs and only creates missing ones.
runner.ts only queues jobs with status PENDING, FAILED, PARTIAL, or INVALID—so COMPLETE and VALID_EMPTY jobs are skipped.
For PARTIAL jobs (runner.ts), it reads lastCompletedPage and resumes at lastCompletedPage + 1 instead of re-fetching earlier pages. whats the scema of job like whai storing 
</USER_REQUEST>
<ADDITIONAL_METADATA>
The current local time is: 2026-11-30T19:36:14+05:30.

The user's current state is as follows:
Active Document: c:\Users\hp\Desktop\Netr\src\server\database\repositories.ts (LANGUAGE_UNSPECIFIED)
Cursor is on line: 219
Other open documents:
- c:\Users\hp\Desktop\Netr\part-1-zepto\src\client\zepto-client.ts (LANGUAGE_UNSPECIFIED)
</ADDITIONAL_METADATA>


### Assistant (2026-11-30T14:06:14)
Here is the exact `CrawlJob` schema from [schema.prisma](file:///c:/Users/hp/Desktop/Netr/prisma/schema.prisma#L67-L90) and what each field stores:

```prisma
model CrawlJob {
  id                String   @id @default(cuid())
  crawlRunId        String?
  storeId           String
  keyword           String
  day               String
  status            String   @default("PENDING")
  lastCompletedPage Int      @default(0)
  retryCount        Int      @default(0)
  lastError         String?
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt

  crawlRun CrawlRun?       @relation(fields: [crawlRunId], references: [id], onDelete: SetNull)
  store    Store           @relation(fields: [storeId], references: [id], onDelete: Cascade)
  kw       Keyword         @relation(fields: [keyword], references: [keyword], onDelete: Cascade)
  attempts CrawlAttempt[]
  snapshot SearchSnapshot?

  @@unique([storeId, keyword, day])
  @@index([status])
  @@index([crawlRunId])
  @@index([day])
}
```

### What Each Field Stores

| Field | Example Value | Purpose |
| :--- | :--- | :--- |
| **`id`** | `"cm3x9..."` | Unique CUID primary key for the job. |
| **`crawlRunId`** | `"cm3x8..."` (or `null`) | Links the job to the most recent `CrawlRun` that touched it. |
| **`storeId`** | `"S01"` | Foreign key to `Store.id`. |
| **`keyword`** | `"protein bar"` | Foreign key to `Keyword.keyword`. |
| **`day`** | `"2026-11-05"` | The target date (`YYYY-MM-DD`). |
| **`status`** | `"COMPLETE"` | Current state: `PENDING`, `IN_PROGRESS`, `COMPLETE`, `VALID_EMPTY`, `PARTIAL`, `FAILED`, or `INVALID`. |
| **`lastCompletedPage`** | `0`, `1`, `2`, or `3` | Checkpoint of the highest page saved so far; used to resume `PARTIAL` jobs at `lastCompletedPage + 1`. |
| **`retryCount`** | `0`, `1`, `2`... | Incremented whenever a job ends as `FAILED`, `PARTIAL` (on error), or `INVALID`. |
| **`lastError`** | `"Upstream HTTP 502..."` | Human-readable reason from the latest failure or validation error. |
| **`createdAt` / `updatedAt`** | Timestamps | Automatically managed creation and last-update timestamps. |

### Relations & Constraints
- **`@@unique([storeId, keyword, day])`**: Guarantees there is **at most one job** per store + keyword + day combination.
- **`attempts`** (`CrawlAttempt[]`): 1-to-many log of every HTTP attempt (page, attempt number, status code, latency).
- **`snapshot`** (`SearchSnapshot?`): 1-to-1 link to the resulting search snapshot once at least 1 valid page is saved.
- **`@@index([status])`, `@@index([crawlRunId])`, `@@index([day])`**: Speeds up queue queries (e.g., finding `PENDING`/`FAILED` jobs) and coverage breakdowns.


## User (2026-11-30T14:07:22)
<USER_REQUEST>
explain this
</USER_REQUEST>
<ADDITIONAL_METADATA>
The current local time is: 2026-11-30T19:37:22+05:30.

The user's current state is as follows:
Active Document: c:\Users\hp\Desktop\Netr\src\server\database\repositories.ts (LANGUAGE_UNSPECIFIED)
Cursor is on line: 219
Other open documents:
- c:\Users\hp\Desktop\Netr\part-1-zepto\src\client\zepto-client.ts (LANGUAGE_UNSPECIFIED)
</ADDITIONAL_METADATA>


### Assistant (2026-11-30T14:07:23)
Here is a complete explanation of [repositories.ts](file:///c:/Users/hp/Desktop/Netr/src/server/database/repositories.ts), including the `persistSearchPageTransaction` block around **line 219** where your cursor is:

### Purpose of the File
`repositories.ts` is the database persistence layer for the QuickShelf crawler. It handles SQLite write serialization, matrix initialization, crash recovery, atomic page persistence, and data-quality issue logging.

---

### 1. `withDbWriteLock(fn)` (Lines 9–24)
- SQLite only allows **one writer at a time** (concurrent writes from 4 crawler workers can trigger `SQLITE_BUSY`).
- `withDbWriteLock` calls `ensureSqliteWal()` (enabling WAL mode + 10s busy timeout), then chains each write operation onto an in-process promise queue (`writeQueue`) so writes execute **one after another** cleanly without locking errors.

---

### 2. `upsertStores(stores)` & `upsertKeywords(keywords)` (Lines 26–64)
- Runs a Prisma `$transaction` to insert or update all discovered `Store` and `Keyword` records from `/v1/stores` and `/v1/keywords` by their primary keys (`id` / `keyword`).

---

### 3. `recoverAbandonedJobs()` (Lines 66–72)
- Runs at crawler startup: updates any `CrawlJob` left in `"IN_PROGRESS"` (from a previous crash or `kill -9`) back to `"PENDING"` so it will be re-queued. Returns the number of recovered jobs.

---

### 4. `ensureCrawlMatrix(crawlRunId, storeIds, keywords, days)` (Lines 74–119)
- Fetches all existing `(storeId, keyword, day)` keys from `CrawlJob` into a `Set`.
- Loops over `storeIds × keywords × days` and collects only missing combinations as `"PENDING"` jobs.
- Inserts them in batches of `500` (`createMany`) so restarting never duplicates existing jobs.

---

### 5. `persistSearchPageTransaction(input)` (Lines 133–231 — around your cursor at line 219)
Saves a **single validated search page** atomically inside `withDbWriteLock` + `prisma.$transaction`:

1. **Upsert `SearchSnapshot` (Lines 136–163)**:
   - Keyed by unique `(storeId, keyword, day)`.
   - Stores `trustStatus`, `totalResults`, `pagesExpected`, `pagesCollected: input.page`, and `rawFilePath`.
2. **Upsert `Product` & `SearchResult` for each item (Lines 165–215)**:
   - Upserts the `Product` catalog record (`id`, `title`, `brand`).
   - Upserts the `SearchResult` row keyed by unique `(storeId, keyword, day, position)` with price, MRP, `inStock`, `sponsored`, `page`, and `snapshotId`.
3. **Update `CrawlJob` checkpoint (Lines 217–226 — where your cursor is)**:
   - Updates `lastCompletedPage` to `input.page` so if the crawl stops on page 2, it can resume at page 3.
   - Sets `status` to `"COMPLETE"` or `"VALID_EMPTY"` if this page finished the snapshot; otherwise keeps it `"IN_PROGRESS"` while more pages remain for this job.
4. Returns `snapshot.id`. If any step fails, SQLite rolls back the entire transaction so no half-written page is left behind.

---

### 6. `recordDataQualityIssue(params)` (Lines 233–259)
- Writes an error or warning (`MALFORMED_200`, `WRONG_STORE`, `HTTP_ERROR`, `PRICE_ABOVE_MRP`, etc.) into `DataQualityIssue` under `withDbWriteLock`, truncating `rawSnippet` to `1000` characters to keep the database compact.


## User (2026-11-30T14:07:44)
<USER_REQUEST>
How Duplication Is Treated & Prevented
A. Database-Level Unique Constraints (schema.prisma)

SQLite enforces uniqueness at the schema level so duplicates are impossible:

CrawlJob: @@unique([storeId, keyword, day])
SearchSnapshot: @@unique([storeId, keyword, day])
SearchResult: @@unique([storeId, keyword, day, position])
B. Idempotent Upserts (persistSearchPageTransaction)
In repositories.ts, every page is saved inside a prisma.$transaction using .upsert() for SearchSnapshot, Product, and SearchResult.
If the same (storeId, keyword, day, page) is ever crawled twice (e.g., during a retry), it updates the existing rows instead of inserting duplicates. (Verified in db.test.ts.)
C. In-Response Duplicate Detection (validator.ts)
Duplicate position on the same page → treated as a blocking ERROR (DUPLICATE_POSITION), rejecting the response and marking the snapshot INVALID.
Duplicate product_id on the same page → logged as a non-blocking WARNING (DUPLICATE_PRODUCT) in DataQualityIssue (for example, if a product appears in both a sponsored slot and an organic slot). explain this
</USER_REQUEST>
<ADDITIONAL_METADATA>
The current local time is: 2026-11-30T19:37:44+05:30.

The user's current state is as follows:
Active Document: c:\Users\hp\Desktop\Netr\src\server\database\repositories.ts (LANGUAGE_UNSPECIFIED)
Cursor is on line: 219
Other open documents:
- c:\Users\hp\Desktop\Netr\part-1-zepto\src\client\zepto-client.ts (LANGUAGE_UNSPECIFIED)
</ADDITIONAL_METADATA>


### Assistant (2026-11-30T14:07:44)
Think of duplicate prevention as **three safety nets** at different stages—from the API response all the way down to the SQLite database:

---

### Layer 1: Before Saving — Checking the API Response (`validator.ts`)
When a page comes back from QuickShelf, [validator.ts](file:///c:/Users/hp/Desktop/Netr/src/server/validation/validator.ts#L95-L127) checks for two kinds of duplicates **inside** the JSON `results` array:
- **Two items claiming the same `position` (e.g., two products both at position `1`)**:
  - That is physically impossible on a search page and means the API response is corrupted.
  - It is flagged as a blocking **`ERROR` (`DUPLICATE_POSITION`)**, the page is rejected, and the snapshot is marked `INVALID` so bad data never enters analytics.
- **Same `product_id` appearing twice on the same page (e.g., at position `1` and position `5`)**:
  - On quick-commerce apps, this can legitimately happen if a product is **sponsored at position 1** and also ranks **organically at position 5**.
  - So it is **allowed**, but logged as a **`WARNING` (`DUPLICATE_PRODUCT`)** in `DataQualityIssue` for visibility.

---

### Layer 2: While Saving — Idempotent Upserts (`repositories.ts`)
If you stop a crawl and restart, or retry a `PARTIAL` / `FAILED` job, the crawler might fetch and save the same page again.
- Instead of using `.create()` (which would either crash on a duplicate or insert a second copy), `persistSearchPageTransaction` in [repositories.ts](file:///c:/Users/hp/Desktop/Netr/src/server/database/repositories.ts#L133-L231) uses **`.upsert()`** ("update if it already exists, insert if it doesn't") for `SearchSnapshot`, `Product`, and `SearchResult`.
- **Result**: Running the same page save 1 time or 10 times produces the **exact same single set of rows** in the database (verified in [db.test.ts](file:///c:/Users/hp/Desktop/Netr/tests/integration/db.test.ts#L34-L78)).

---

### Layer 3: Inside the Database — Unique Constraints (`schema.prisma`)
Even if a bug in application code ever tried to insert a duplicate row, SQLite itself blocks it via `@@unique` constraints in [schema.prisma](file:///c:/Users/hp/Desktop/Netr/prisma/schema.prisma):
- **`CrawlJob`** (`@@unique([storeId, keyword, day])`): Only 1 job can exist per store + keyword + day.
- **`SearchSnapshot`** (`@@unique([storeId, keyword, day])`): Only 1 snapshot can exist per store + keyword + day.
- **`SearchResult`** (`@@unique([storeId, keyword, day, position])`): Only 1 product row can occupy a given shelf position for that store + keyword + day.

---

### Summary
1. **`validator.ts`** catches bad/corrupted duplicates *in the API response*.
2. **`repositories.ts`** makes re-crawls and retries safe via *upserts*.
3. **`schema.prisma`** acts as the final database lock so *duplicate rows can never be stored*.
