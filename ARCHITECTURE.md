# ARCHITECTURE.md — Peakfuel Intelligence

## 1. Project Overview
**Peakfuel Intelligence** is a two-part quick-commerce search and availability intelligence platform:
- **Part 1 (Zepto)**: Direct HTTP crawler collecting real-world search results across 3 Bengaluru localities and 10 keywords (30 combinations), exporting a normalized CSV and preserving raw responses.
- **Part 2 (QuickShelf)**: End-to-end pipeline collecting 14 days (2026-11-01 to 2026-11-14) of QuickShelf search snapshots into SQLite via Prisma, validating trust states, computing deterministic search-volume-weighted analytics, and serving a Next.js executive dashboard + grounded AI Ask-Box.

## 2. Business Objectives
Enable Peakfuel's brand manager to understand within **30 seconds** each morning:
- Yesterday's organic vs. sponsored first-screen (positions 1–8) visibility and trend direction.
- Which high-volume keywords, cities, or dark stores lost ground.
- Whether declines are associated with out-of-stock issues, sponsored spend changes, or competitor gains.
- Explicit data coverage and trust status (never presenting unmeasured/failed data as zero).

## 3. Functional Requirements
- Dynamic store and keyword discovery (`/v1/stores`, `/v1/keywords`).
- Resumable, rate-limited 14-day crawler with pagination (pages 1–3, 8 results/page).
- Multi-layer validation separating `COMPLETE`, `VALID_EMPTY`, `PARTIAL`, `FAILED`, `INVALID`, and `PENDING` snapshots.
- Deterministic analytics engine shared by dashboard APIs and AI tool calls.
- Interactive Next.js dashboard with filters (date range, city, store, keyword), KPIs, trends, alerts, and drill-downs.
- Grounded AI assistant using OpenAI-compatible tool calling.

## 4. Non-Functional Requirements
- **Reliability**: Survives HTTP 429, 500, 502, slow responses, malformed 200s, and process termination (`SIGINT`/`SIGTERM`).
- **Data Integrity**: Transactional snapshot writes; unique natural keys; unvalidated data excluded from metrics.
- **Reproducibility**: Runs from a clean clone on SQLite with zero external infrastructure; AI key optional for crawler, tests, and dashboard.

## 5. System Architecture (Current Implemented Design)
```mermaid
flowchart LR
  QS["QuickShelf Mock API (HTTP)"] --> C["Resumable Crawler (Node/TSX)"]
  C --> RAW["Raw Responses (data/raw/)"]
  C --> DB["SQLite + Prisma ORM"]
  DB --> DQ["Data Quality & Trust Layer"]
  DQ --> AE["Deterministic Analytics Engine"]
  AE --> API["Next.js App Router APIs"]
  AE --> AI["Grounded AI Assistant (Tool Calling)"]
  API --> UI["Peakfuel Intelligence Dashboard"]
  AI --> UI
```

## 6. Technology Choices & Rationale
- **Next.js App Router + TypeScript (strict)**: Unified full-stack framework with typed API routes and React UI.
- **Tailwind CSS + Lucide + Recharts**: Clean, fast, responsive enterprise analytics UI without heavy UI library lock-in.
- **SQLite + Prisma**: Zero-setup local persistence with ACID transactions and clean PostgreSQL migration path.
- **Zod**: Runtime schema validation at every boundary (QuickShelf API, Zepto API, Next.js API params, AI tool args).
- **OpenAI SDK**: Standard tool-calling interface supporting any OpenAI-compatible endpoint via `OPENAI_API_KEY` and `OPENAI_MODEL`.
- **Vitest**: Fast TypeScript-native unit, integration, and AI evaluation testing.

## 7. Repository Structure
- `assignment/`: Original unmodified take-home brief, background, API docs, and mock server.
- `part-1-zepto/`: Standalone Zepto HTTP crawler, raw responses, and exported CSV.
- `prisma/`: Prisma schema and SQLite migrations.
- `src/server/`: Crawler, database repositories, validation, analytics engine, and AI tools.
- `src/app/`: Next.js App Router pages and API routes (`/api/health`, `/api/coverage`, `/api/analytics`, `/api/chat`).
- `src/components/`: Dashboard, charts, and chatbot UI components.
- `scripts/`: CLI entry points (`crawl.ts`, `retry-failed.ts`, `validate.ts`, `export.ts`).
- `tests/`: Unit, integration, crawler, analytics, and AI evaluation tests.
- `docs/`: Methodology, AI logs, diagrams, and validation reports.

## 8. Component Responsibilities
- **Crawler (`src/server/crawler/`)**: Discovers stores/keywords, plans expected matrix, enforces rate limits & retries, checkpoints pages, archives raw JSON.
- **Database (`src/server/database/`)**: Prisma client singleton, transactional snapshot persistence, job state transitions.
- **Validation (`src/server/validation/`)**: Response, snapshot, and dataset-level checks; emits `DataQualityIssue` records and computes coverage.
- **Analytics (`src/server/analytics/`)**: Pure deterministic functions computing visibility, stock, competitor, and alert metrics over trusted snapshots only.
- **AI (`src/server/ai/`)**: 10 typed analytics tools, Zod argument validation, bounded tool-calling loop, grounded response formatting.

## 9. End-to-End Data Flow
1. Crawler calls `/v1/stores` and `/v1/keywords` and upserts `Store` and `Keyword` rows.
2. Crawler generates `CrawlJob` rows for `stores × keywords × 14 days` (marking `PENDING` or recovering `IN_PROGRESS`).
3. For each pending/failed job, crawler fetches pages 1..3, validates with Zod, saves raw JSON, and writes `SearchSnapshot` + `SearchResult` rows transactionally.
4. Validation layer classifies snapshot trust status (`COMPLETE`, `VALID_EMPTY`, `PARTIAL`, `INVALID`, `FAILED`).
5. Analytics engine queries only `COMPLETE` and `VALID_EMPTY` snapshots, attaches coverage stats, and serves `/api/analytics`, `/api/coverage`, and `/api/chat`.

## 10. Crawler Architecture
```mermaid
flowchart TD
  Start["Start / Resume Crawl"] --> Recover["Recover IN_PROGRESS Jobs -> PENDING"]
  Recover --> Discover["Fetch /v1/stores & /v1/keywords"]
  Discover --> Matrix["Ensure Store x Keyword x Day Jobs"]
  Matrix --> Queue["Filter PENDING / Retryable Jobs"]
  Queue --> Fetch["Fetch Page 1..3 via Rate-Limited Client"]
  Fetch --> Validate["Zod Schema & Identity Check"]
  Validate -->|Valid| Tx["DB Transaction: Save Snapshot, Results, Checkpoint"]
  Validate -->|Malformed 200 / Wrong Store| Issue["Log DataQualityIssue & Mark INVALID/FAILED"]
  Tx --> Next{"More Pages?"}
  Next -->|Yes| Fetch
  Next -->|No| Done["Mark Job COMPLETE or VALID_EMPTY"]
```

## 11. Rate-Limiting Strategy
- Global token-bucket rate limiter (`CRAWLER_REQUESTS_PER_SECOND`, default `8` req/s) + bounded concurrency (`CRAWLER_CONCURRENCY`, default `4`).
- Conservative initial defaults tuned below typical burst thresholds to minimize HTTP 429s while completing the matrix quickly.

## 12. Retry & Backoff Strategy
```mermaid
sequenceDiagram
  participant C as Crawler
  participant API as QuickShelf API
  C->>API: GET /v1/search?...
  alt HTTP 429
    API-->>C: 429 + Retry-After: N
    C->>C: Wait max(Retry-After, backoff) + jitter
  else HTTP 500 / 502 / Timeout
    API-->>C: 5xx or Timeout
    C->>C: Exponential backoff (base * 2^attempt) + jitter
  else HTTP 200
    API-->>C: JSON payload
    C->>C: Zod & identity validation
  end
```
- Bounded retries (`CRAWLER_MAX_RETRIES`, default `5`). Every attempt is recorded in `CrawlAttempt`.

## 13. Checkpoint & Resume Strategy
- Natural identity of a snapshot: `(storeId, keyword, day)`.
- On startup, any `CrawlJob` left in `IN_PROGRESS` (e.g., after `SIGKILL`) is reset to `PENDING` (with `lastCompletedPage` preserved).
- Completed trusted jobs (`COMPLETE`, `VALID_EMPTY`) are skipped on resume.
- `SIGINT`/`SIGTERM` triggers graceful shutdown after in-flight transactions finish.

## 14. Database Schema & 15. Entity Relationship Diagram
```mermaid
erDiagram
  Store ||--o{ CrawlJob : has
  Store ||--o{ SearchSnapshot : has
  Keyword ||--o{ CrawlJob : has
  Keyword ||--o{ SearchSnapshot : has
  CrawlRun ||--o{ CrawlJob : tracks
  CrawlJob ||--o{ CrawlAttempt : logs
  CrawlJob ||--o| SearchSnapshot : produces
  SearchSnapshot ||--o{ SearchResult : contains
  SearchSnapshot ||--o{ DataQualityIssue : flags
  Product ||--o{ SearchResult : appears_in
```
Key unique constraints:
- `SearchSnapshot`: `@@unique([storeId, keyword, day])`
- `SearchResult`: `@@unique([storeId, keyword, day, position])`
- `CrawlJob`: `@@unique([storeId, keyword, day])`

## 16. Data Quality Architecture
```mermaid
flowchart LR
  Raw["Raw HTTP 200 Payload"] --> L1["Response Validator (Zod, Types, Store/Keyword/Day/Page Identity)"]
  L1 -->|Fail| Flag1["DataQualityIssue -> INVALID"]
  L1 -->|Pass| L2["Snapshot Validator (Total Consistency, Page Completeness, Unique Positions)"]
  L2 -->|Partial| Flag2["DataQualityIssue -> PARTIAL"]
  L2 -->|Total=0 & Valid| VE["VALID_EMPTY"]
  L2 -->|All Pages Valid| OK["COMPLETE"]
  OK --> Trusted["Trusted Dataset (Analytics + AI)"]
  VE --> Trusted
```

## 17. Analytics Definitions & Formulas
- **First-Screen Positions**: Positions `1` through `8` inclusive.
- **Organic First-Screen Visibility** (for a store × keyword × day):
  $$\text{OrgVis}_{s,k,d} = \frac{\text{count}(\text{Peakfuel organic results in pos } 1..8)}{8} \times 100$$
  *(Weighted alternative/rank-decay note: we also track average organic rank and share of shelf; primary KPI is % of first-screen slots occupied by Peakfuel organic results, or binary/slot-share clearly defined).*
- **Sponsored First-Screen Visibility**:
  $$\text{SponVis}_{s,k,d} = \frac{\text{count}(\text{Peakfuel sponsored results in pos } 1..8)}{8} \times 100$$
- **Search-Volume-Weighted Aggregation** (across keywords $K$ and trusted stores $S$):
  - Equal store weighting is assumed within a keyword because store-level search traffic is unavailable.
  - Across keywords:
    $$\text{WeightedVis}_d = \frac{\sum_{k \in K_{\text{measured}}} w_k \cdot \overline{\text{Vis}}_{k,d}}{\sum_{k \in K_{\text{measured}}} w_k}$$
    where $w_k = \text{monthly\_searches}_k$.
  - **Zero-Denominator Behavior**: If $\sum w_k = 0$ or no trusted snapshots exist, return `null` (never `0`) with explicit coverage warning.
- **Brand Stock Availability**:
  $$\text{InStockRate} = \frac{\text{count}(\text{Peakfuel appearances with in\_stock = true})}{\text{count}(\text{total Peakfuel appearances})}$$
  Returns `null` if denominator is `0`.
- **Period-over-Period Comparison**: Computed strictly over the **intersection of measured `(store_id, keyword)` cohorts** between current and comparison periods, with cohort coverage disclosed.

## 18. Dashboard Architecture
Single-page executive view (`src/app/page.tsx`) with:
- Header (reporting date from latest dataset snapshot, freshness, coverage pill).
- 30-Second Executive Insight banner.
- Filter bar (Date range, City, Store, Keyword).
- 4 KPI Cards (Organic Visibility, Sponsored Visibility, Stock Availability, Data Coverage).
- Recharts visualizations (Visibility Trend, Keyword Performance, Competitor Comparison).
- Actionable Alerts & Store/Keyword Drill-down tabs.
- Integrated AI Ask-Box with suggested questions.

## 19. AI Assistant Architecture
```mermaid
sequenceDiagram
  participant U as Brand Manager
  participant API as /api/chat
  participant LLM as OpenAI-Compatible Model
  participant Tools as Deterministic Analytics Tools
  U->>API: Natural language question
  API->>LLM: Question + tool schemas + system prompt
  LLM-->>API: Tool call(s) + validated args
  API->>Tools: Execute deterministic analytics
  Tools-->>API: Verified JSON + coverage + dates
  API->>LLM: Tool results
  LLM-->>API: Grounded answer (citing figures & coverage)
  API-->>U: Answer + tool trace + coverage badge
```

## 20. API Contracts
- `GET /api/health`: DB connectivity + latest crawl run status.
- `GET /api/coverage`: Expected vs. measured/valid_empty/partial/failed/invalid counts by day, city, store, keyword.
- `GET /api/analytics`: Filtered KPIs, executive insight, trends, keyword/store/competitor breakdowns, alerts.
- `POST /api/chat`: `{ messages, filters? }` → `{ answer, toolCalls, coverage, reportingDate }`.

## 21. Error-Handling Strategy
- Never silently swallow errors. All crawler errors log to `CrawlAttempt` and `DataQualityIssue`.
- API routes validate inputs with Zod (`400` on invalid params) and return structured JSON errors (`500` / `503` on AI/DB failure).

## 22. Security & Environment Configuration
- All secrets (`OPENAI_API_KEY`) read from `.env` server-side only; never exposed to client bundles.
- `.env` is gitignored; `.env.example` provides safe defaults.

## 23. Testing Strategy
- Unit tests: validation, analytics formulas (independent fixtures), crawler retry/backoff.
- Integration tests: SQLite/Prisma constraints, resumable crawl against mock/stub HTTP server, API routes.
- AI tests: mocked tool-calling evaluation suite + optional live eval when `OPENAI_API_KEY` is set.

## 24. Scalability Considerations (Future Production: 40 Stores × 150 Keywords × 4 Crawls/Day)
- **Current**: Single-node CLI crawler, SQLite, local `data/raw/` filesystem.
- **Future Production**:
  - **Volume**: $40 \times 150 \times 4 = 24,000$ searches/day. At ~2.5 pages/search = ~60,000 page requests/day (+ ~10% retry overhead = ~66,000 requests/day).
  - **Storage**: ~60,000 JSON payloads/day (~5 KB avg = ~300 MB/day raw JSON → S3/GCS with lifecycle compression); ~500,000 `SearchResult` rows/day (~15M rows/month).
  - **Infrastructure**: PostgreSQL (monthly range partitioning on `day`), durable job queue (e.g., BullMQ/Temporal), distributed workers with Redis-backed global rate limiter, incremental/priority scheduling for high-volume keywords, Prometheus/OpenTelemetry alerting.

## 25. Known Limitations
- Store-level search traffic is not provided by QuickShelf; equal store weighting is assumed.
- Observed correlations (e.g., stockout coinciding with rank drop) do not prove causation.
- Zepto real-world data may be subject to anti-bot or session constraints documented in `docs/zepto-methodology.md`.

## 26. Architecture Trade-Offs
- Chose SQLite over PostgreSQL for zero-friction evaluator setup; trades off concurrent write throughput.
- Chose deterministic tool functions over text-to-SQL for AI safety and numeric accuracy; trades off ad-hoc query flexibility.
