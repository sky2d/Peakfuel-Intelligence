# Peakfuel Intelligence

Production-quality quick-commerce search visibility, stock availability, and competitive intelligence platform built for the **Netr Founding Engineer Take-Home Assignment**.

---

## 1. Project Overview
Peakfuel Intelligence consists of two deliverables:
1. **Part 1 (`part-1-zepto/`)**: Standalone Node.js/TypeScript HTTP crawler targeting Zepto across 3 Bengaluru localities and 10 keywords (30 combinations), with rate throttling, bounded retries, raw JSON archival, Zod normalization, and CSV export (`docs/zepto-methodology.md`).
2. **Part 2 (`src/`, `prisma/`, `scripts/`)**: End-to-end QuickShelf intelligence pipeline:
   `QuickShelf API → Resumable Crawler → SQLite/Prisma → Data Quality & Trust Layer → Deterministic Analytics Engine → Next.js Dashboard → Grounded AI Assistant`.

## 2. Prerequisites
- **Node.js** 20+ (verified on v24.14.0) & **npm** 10+ (verified on 11.9.0)
- **Python** 3.10+ (verified on 3.12.0, stdlib only for `assignment/quickshelf_mock.py`)
- **Git**

## 3. Installation
```bash
npm install
cp .env.example .env
```

## 4. Environment Variables
Configured in `.env` (validated at runtime in `src/config/env.ts`):
- `DATABASE_URL`: SQLite path (`"file:./dev.db"`)
- `QUICKSHELF_BASE_URL`: Mock server URL (`"http://127.0.0.1:8765"`)
- `CRAWLER_CONCURRENCY`: Worker concurrency (default `4`)
- `CRAWLER_REQUESTS_PER_SECOND`: Token-bucket rate limit (default `8`)
- `CRAWLER_MAX_RETRIES`: Bounded retry limit (default `5`)
- `CRAWLER_TIMEOUT_MS`: Per-request timeout (default `12000`)
- `CRAWL_START_DATE` / `CRAWL_END_DATE`: `"2026-11-01"` to `"2026-11-14"`
- `TARGET_BRAND`: `"Peakfuel"`
- `OPENAI_API_KEY` / `OPENAI_MODEL`: Optional for AI Ask-Box (not required for crawler, tests, or dashboard)
- Optional Part 1 Zepto vars: `ZEPTO_COOKIE`, `ZEPTO_LAYOUT_ENDPOINT`, `ZEPTO_SEARCH_ENDPOINT`

## 5. QuickShelf Startup
```bash
npm run mock
# Serves http://127.0.0.1:8765 (verify with GET /health)
```

## 6. Database Setup
```bash
npm run db:generate
npm run db:migrate
```

## 7. Crawler Execution
```bash
npm run crawl          # Discovers stores/keywords, crawls all 14 days
npm run crawl:status   # Prints trusted vs. untrusted coverage summary
```

## 8. Crawler Resume Instructions
If the crawler is interrupted (`Ctrl+C` or `SIGKILL`), simply run:
```bash
npm run crawl
```
On startup, `recoverAbandonedJobs()` resets any `IN_PROGRESS` jobs to `PENDING`, skips `COMPLETE`/`VALID_EMPTY` jobs, and resumes `PARTIAL` jobs from `lastCompletedPage + 1` without duplicating results.

## 9. Failed-Job Retry Instructions
```bash
npm run crawl:retry
```

## 10. Data Validation
```bash
npm run validate
```
Outputs `COMPLETE`, `VALID_EMPTY`, `PARTIAL`, `FAILED`, `INVALID`, and `PENDING` counts plus per-day coverage.

## 11. Dashboard Startup
```bash
npm run dev
# Open http://localhost:3000
```

## 12. AI Configuration
Set `OPENAI_API_KEY` and `OPENAI_MODEL` (e.g. `gpt-4o-mini`) in `.env`. Without a key, `/api/chat` returns a safe unconfigured summary from verified analytics instead of failing.

## 13. Testing Instructions
```bash
npm run test              # All Vitest suites
npm run test:unit         # Unit & analytics formula tests
npm run test:integration  # DB & crawler resilience tests
npm run test:ai           # AI tool validation & mocked roundtrip tests
npm run verify            # typecheck + lint + test + production build
```

## 14. Architecture Overview
See [`ARCHITECTURE.md`](ARCHITECTURE.md) for system, crawler, ER, validation, and AI sequence Mermaid diagrams.

## 15. Important Engineering Decisions
See [`DECISIONS.md`](DECISIONS.md):
- SQLite + Prisma with WAL mode and `withDbWriteLock` to prevent concurrent write-lock timeouts (`P1008`) while preserving a 1-line PostgreSQL migration path.
- Shared deterministic TypeScript analytics engine (`src/server/analytics/engine.ts`) consumed identically by `/api/analytics` and AI tool handlers.
- Strict separation of organic vs. sponsored first-screen (1–8) visibility and search-volume-weighted aggregation.

## 16. Known Limitations
- Store-level search traffic is not exposed by QuickShelf; equal store weighting is assumed within each keyword.
- Observed correlations (e.g., stockout coinciding with rank drop) do not prove causation.
- Part 1 live Zepto HTTP collection requires a valid browser session cookie (`ZEPTO_COOKIE`) due to `429` rate/session gating on unauthenticated requests.

## 17. Features Intentionally Excluded
- Redis, Kafka, Kubernetes, vector databases, user authentication, and arbitrary text-to-SQL for the AI assistant.

## 18. Scaling Strategy (40 Stores × 150 Keywords × 4 Crawls/Day)
- **Workload**: $40 \times 150 \times 4 = 24,000$ searches/day $\approx 60,000$ page requests/day ($\sim 66,000$ with 10% retry overhead).
- **Storage**: $\sim 300\text{ MB/day}$ raw JSON (move to S3/GCS with lifecycle compression); $\sim 500,000$ `SearchResult` rows/day ($\sim 15\text{M rows/month}$).
- **Production Changes**: Migrate Prisma `datasource` to PostgreSQL with monthly range partitioning on `day`, replace in-process worker loop with a durable job queue (BullMQ/Temporal), use Redis-backed distributed token-bucket rate limiting, and add OpenTelemetry/Prometheus alerting.

## 19. AI Contributions & Disagreements
- AI-assisted engineering was used across architecture, schema design, crawler, analytics, dashboard, and tests (`docs/ai-logs/session-summary.md`).
- During live crawler testing, concurrent SQLite writes caused Prisma `P1008` socket timeouts; we added SQLite WAL mode + `withDbWriteLock` serialization rather than introducing external DB infrastructure.

## 20. Assignment Deliverables
- Part 1: `part-1-zepto/`, `docs/zepto-methodology.md`
- Part 2: `src/`, `prisma/`, `scripts/`, `tests/`, `README.md`, `ARCHITECTURE.md`, `REQUIREMENTS.md`, `TASKS.md`, `TODO.md`, `DECISIONS.md`, `TESTING.md`, `CHANGELOG.md`, `docs/ai-logs/`

## 21. Troubleshooting
- **`P1008` SQLite timeout**: Ensure no external process holds a write lock on `prisma/dev.db`; WAL mode is enabled automatically by `ensureSqliteWal()`.
- **Mock server unreachable**: Start `npm run mock` and verify `http://127.0.0.1:8765/health`.
