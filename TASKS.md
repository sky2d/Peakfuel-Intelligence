# TASKS.md — Phase-Based Implementation Roadmap

> Statuses: `NOT STARTED` | `IN PROGRESS` | `BLOCKED` | `COMPLETED`
> Priorities: `P0` (Mandatory Assignment Requirement) | `P1` (Important Quality/UX) | `P2` (Optional Enhancement)

---

## Phase 0 — Requirement Analysis & Architecture
- **T0.1** (`P0`, `COMPLETED`): Inspect workspace, read `brief.docx`, `BACKGROUND.md`, `QUICKSHELF_API.md`, `quickshelf_mock.py`.
  - *Acceptance Criteria*: All requirements, API contracts, and domain rules extracted.
- **T0.2** (`P0`, `IN PROGRESS`): Create mandatory root docs (`AGENTS.md`, `REQUIREMENTS.md`, `ARCHITECTURE.md`, `TASKS.md`, `TODO.md`, `DECISIONS.md`, `TESTING.md`, `CHANGELOG.md`, `README.md`, `.env.example`, `.gitignore`) and `docs/` structure.
  - *Acceptance Criteria*: All files exist, are mutually consistent, and contain valid Mermaid diagrams in `ARCHITECTURE.md`.

## Phase 1 — Project Initialization
- **T1.1** (`P0`, `NOT STARTED`, deps: `T0.2`): Initialize Next.js (App Router, TypeScript strict), Tailwind CSS, Lucide React, Recharts, Zod, OpenAI SDK, Vitest, ESLint, Prettier.
  - *Acceptance Criteria*: `npm run typecheck`, `npm run lint`, and `npm test` run cleanly.
- **T1.2** (`P0`, `NOT STARTED`, deps: `T1.1`): Initialize SQLite + Prisma ORM and verify QuickShelf mock server `/health`.
  - *Acceptance Criteria*: `npx prisma generate` succeeds; `python assignment/quickshelf_mock.py` responds `200 OK` on `/health`.

## Phase 2 — Part 1: Zepto API Discovery & Collection
- **T2.1** (`P0`, `NOT STARTED`, deps: `T1.1`): Investigate Zepto public web/API search & location endpoints; document session/header requirements or blockers.
  - *Acceptance Criteria*: Observed HTTP endpoints verified or exact manual browser input requested if blocked.
- **T2.2** (`P0`, `NOT STARTED`, deps: `T2.1`): Implement `part-1-zepto/` HTTP client, rate limiter, retries, raw response saver, and normalizer.
  - *Acceptance Criteria*: Code executes direct HTTP requests for all 30 locality × keyword pairs.
- **T2.3** (`P0`, `NOT STARTED`, deps: `T2.2`): Export normalized CSV with exact required columns, verify sampled records, and write `docs/zepto-methodology.md`.
  - *Acceptance Criteria*: CSV has all 11 required columns; `sponsored` is `yes`/`no`; raw responses saved; methodology written.

## Phase 3 — QuickShelf Database & Storage
- **T3.1** (`P0`, `NOT STARTED`, deps: `T1.2`): Design and migrate Prisma schema (`Store`, `Keyword`, `Product`, `CrawlRun`, `CrawlJob`, `CrawlAttempt`, `SearchSnapshot`, `SearchResult`, `DataQualityIssue`).
  - *Acceptance Criteria*: `npx prisma migrate dev` succeeds; unique constraints enforce `(storeId, keyword, day)` and `(storeId, keyword, day, position)`.
- **T3.2** (`P0`, `NOT STARTED`, deps: `T3.1`): Implement transactional repository layer with idempotent upserts and checkpoint/recovery helpers.
  - *Acceptance Criteria*: Duplicate writes do not create duplicate rows; failed transactions roll back cleanly.

## Phase 4 — Resumable QuickShelf Crawler
- **T4.1** (`P0`, `NOT STARTED`, deps: `T3.2`): Implement dynamic discovery (`/v1/stores`, `/v1/keywords`), token-bucket rate limiter, bounded retry with `Retry-After` & exponential backoff + jitter, and request timeouts.
  - *Acceptance Criteria*: Handles 429, 500, 502, timeouts without crashing or infinite loops.
- **T4.2** (`P0`, `NOT STARTED`, deps: `T4.1`): Implement Zod response validation, raw response archival (`data/raw/`), page-level checkpointing, graceful shutdown, and abandoned job recovery.
  - *Acceptance Criteria*: Killing and restarting `npm run crawl` resumes pending/failed jobs without duplicating completed snapshots.
- **T4.3** (`P0`, `NOT STARTED`, deps: `T4.2`): Add CLI scripts (`scripts/crawl.ts`, `scripts/retry-failed.ts`, `scripts/validate.ts`, `scripts/export.ts`) with structured terminal progress.
  - *Acceptance Criteria*: `npm run crawl`, `npm run crawl:retry`, `npm run crawl:status` work end-to-end against mock server.

## Phase 5 — Data Quality & Trust Layer
- **T5.1** (`P0`, `NOT STARTED`, deps: `T3.2`): Implement response-level, snapshot-level, and dataset-level validators with trust states (`COMPLETE`, `VALID_EMPTY`, `PARTIAL`, `FAILED`, `INVALID`, `PENDING`).
  - *Acceptance Criteria*: Malformed HTTP 200s, wrong-store responses, and incomplete pagination are flagged in `DataQualityIssue` and excluded from trusted analytics.
- **T5.2** (`P0`, `NOT STARTED`, deps: `T5.1`): Implement dataset coverage calculator (by date, city, store, keyword).
  - *Acceptance Criteria*: Coverage metrics accurately distinguish measured, valid-empty, failed, and missing snapshots.

## Phase 6 — Deterministic Analytics Engine
- **T6.1** (`P0`, `NOT STARTED`, deps: `T5.2`): Implement core analytics functions in `src/server/analytics/` (organic/sponsored first-screen 1–8 visibility, search-volume-weighted aggregation, share of shelf, stock availability, competitor comparison, period-over-period delta, alerts).
  - *Acceptance Criteria*: All functions operate on trusted snapshots only, handle zero denominators safely, and attach coverage metadata.
- **T6.2** (`P0`, `NOT STARTED`, deps: `T6.1`): Write deterministic fixture-based unit tests verifying every formula.
  - *Acceptance Criteria*: All analytics unit tests pass with independently calculated expected values.

## Phase 7 — Next.js Dashboard ("Peakfuel Intelligence")
- **T7.1** (`P0`, `NOT STARTED`, deps: `T6.1`): Implement Next.js API routes (`/api/health`, `/api/coverage`, `/api/analytics`).
  - *Acceptance Criteria*: API routes validate query params with Zod and return typed JSON with coverage context.
- **T7.2** (`P0`, `NOT STARTED`, deps: `T7.1`): Build responsive SaaS dashboard UI (Header, 30-second Executive Insight, Filters, KPI cards, Recharts trend/keyword/competitor charts, Actionable Alerts, Store/Keyword drill-down, Coverage indicator, skeleton/empty/error states).
  - *Acceptance Criteria*: Default reporting date comes from latest dataset snapshot; filters update all views; no fake/hardcoded KPI numbers.

## Phase 8 — Grounded AI Assistant
- **T8.1** (`P0`, `NOT STARTED`, deps: `T6.1`): Implement typed AI analytics tools (`get_visibility_summary`, `get_visibility_trend`, `get_keyword_performance`, `get_store_performance`, `get_city_performance`, `get_competitor_comparison`, `get_stock_availability`, `get_stock_issues`, `get_data_coverage`, `get_performance_alerts`).
  - *Acceptance Criteria*: Tools validate arguments with Zod, invoke deterministic analytics, and return coverage + dates.
- **T8.2** (`P0`, `NOT STARTED`, deps: `T8.1`): Implement `/api/chat` route with OpenAI-compatible tool calling (and graceful fallback/error handling when key is absent) + Dashboard Ask-Box UI with suggested questions.
  - *Acceptance Criteria*: Answers cite verified numbers, disclose coverage/missing data, and never run arbitrary SQL.
- **T8.3** (`P0`, `NOT STARTED`, deps: `T8.2`): Build AI evaluation suite (`tests/ai/`) testing tool selection, numeric accuracy, missing data, prompt injection, and hallucination resistance.
  - *Acceptance Criteria*: Mocked AI integration tests pass; live eval run if `OPENAI_API_KEY` is configured.

## Phase 9 — Testing, Reliability & Performance
- **T9.1** (`P0`, `NOT STARTED`, deps: `T4.3, T6.2, T7.2, T8.3`): Execute full test suite (crawler resilience, DB constraints, analytics, AI, API routes), `typecheck`, `lint`, and `next build`.
  - *Acceptance Criteria*: `npm run verify` passes; all results documented in `TESTING.md`.

## Phase 10 — Scalability & Production Readiness
- **T10.1** (`P0`, `NOT STARTED`, deps: `T9.1`): Calculate and document 40 stores × 150 keywords × 4 crawls/day scaling math, PostgreSQL migration path, queue/worker architecture, object storage, and observability in `ARCHITECTURE.md` and `README.md`.
  - *Acceptance Criteria*: Explicit math and clear separation of current vs. future architecture.

## Phase 11 — Documentation & Final Submission
- **T11.1** (`P0`, `NOT STARTED`, deps: `T10.1`): Finalize `README.md`, `CHANGELOG.md`, `docs/ai-logs/`, and clean-clone verification.
  - *Acceptance Criteria*: Evaluator can clone, install, run mock, crawl, validate, test, and start dashboard using README instructions; no secrets committed.
