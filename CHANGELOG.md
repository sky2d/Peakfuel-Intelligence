# CHANGELOG.md

## [0.1.0] - 2026-11-30
### Phase 0 — Requirement Analysis & Architecture
- Extracted requirements from `brief.docx`, `BACKGROUND.md`, `QUICKSHELF_API.md`, and `quickshelf_mock.py`.
- Created `AGENTS.md`, `REQUIREMENTS.md`, `ARCHITECTURE.md`, `TASKS.md`, `TODO.md`, `DECISIONS.md`, `TESTING.md`, `README.md`, `.env.example`, `.gitignore`.

### Phase 1 & 3 — Initialization & Persistence
- Initialized Next.js 15 (App Router, TypeScript strict), Tailwind CSS, Recharts, Lucide, Zod, OpenAI SDK, Vitest, ESLint, Prettier.
- Created Prisma schema (`Store`, `Keyword`, `Product`, `CrawlRun`, `CrawlJob`, `CrawlAttempt`, `SearchSnapshot`, `SearchResult`, `DataQualityIssue`) and ran initial SQLite migration.
- Added SQLite WAL mode + `withDbWriteLock` serialization to prevent concurrent write-lock timeouts.

### Phase 2 — Part 1 Zepto Crawler
- Implemented `part-1-zepto/` HTTP crawler, rate throttler, retry logic, Zod normalizer, and 11-column CSV exporter.
- Documented endpoint probes and session-cookie blocker in `docs/zepto-methodology.md`.

### Phase 4 & 5 — Resumable QuickShelf Crawler & Data Quality
- Implemented dynamic discovery, token-bucket rate limiting, `Retry-After` + exponential backoff, Zod validation, raw JSON archival, and page-level checkpointing/recovery.
- Implemented trust classification (`COMPLETE`, `VALID_EMPTY`, `PARTIAL`, `FAILED`, `INVALID`, `PENDING`) and coverage reporting.

### Phase 6, 7 & 8 — Analytics, Dashboard & AI Assistant
- Built deterministic analytics engine (`src/server/analytics/engine.ts`) with organic/sponsored separation, search-volume weighting, cohort-matched period deltas, stock issues, and alerts.
- Built Next.js API routes (`/api/health`, `/api/coverage`, `/api/analytics`, `/api/chat`) and responsive `PeakfuelDashboard` + `AskBox` UI.
- Implemented 10 typed AI tools with Zod validation and mocked evaluation tests.
