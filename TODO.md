# TODO.md — Live Execution Checklist

## Phase 0 — Requirement Analysis & Architecture
- [x] Read `Founding Engineer take-home — brief.docx`, `BACKGROUND.md`, `QUICKSHELF_API.md`, `quickshelf_mock.py`
- [x] Create `AGENTS.md`, `REQUIREMENTS.md`, `TASKS.md`, `TODO.md`, `DECISIONS.md`
- [x] Create `ARCHITECTURE.md` (with Mermaid diagrams), `TESTING.md`, `CHANGELOG.md`, `README.md`
- [x] Create `.env.example`, `.gitignore`, and `docs/` subdirectories

## Phase 1 — Project Initialization
- [x] Initialize Next.js (App Router, TypeScript strict) + Tailwind CSS
- [x] Install dependencies (`@prisma/client`, `prisma`, `zod`, `lucide-react`, `recharts`, `openai`, `tsx`, `vitest`, `prettier`, `eslint`)
- [x] Configure `tsconfig.json`, `vitest.config.ts`, `prettier`, `eslint.config.mjs`, `npm` scripts
- [x] Initialize SQLite + Prisma and verify `quickshelf_mock.py` `/health`

## Phase 2 — Part 1: Zepto API Discovery & Collection
- [x] Implement `part-1-zepto/` crawler, throttling, retries, raw response archival, Zod normalizer, and CSV exporter
- [x] Export verified real sample CSV (`part-1-zepto/output/zepto_search_results.csv`, 30 rows from `sample_protien_bar.json`)
- [x] Document endpoints, 3 dark-store IDs, and `429` AWS WAF / `request-signature` blocker in `docs/zepto-methodology.md`
- [ ] **BLOCKED (External WAF)**: Automated direct HTTP crawl of remaining 29 combinations returned `429` due to `aws-waf-token` + per-request `request-signature` (documented in methodology; not bypassed)

## Phase 3 — QuickShelf Database & Storage
- [x] Write `prisma/schema.prisma` and run initial migration
- [x] Implement transactional DB repositories, WAL mode, `withDbWriteLock`, & idempotent upserts

## Phase 4 — Resumable QuickShelf Crawler
- [x] Implement HTTP client (token bucket, 429 `Retry-After`, backoff+jitter, timeouts)
- [x] Implement Zod response validation & raw response archival
- [x] Implement resumable crawl runner, graceful shutdown, and abandoned job recovery
- [x] Complete full 2,016-job QuickShelf crawl (`1,763` trusted / `87.5%`, `53` partial, `200` invalid)

## Phase 5 — Data Quality & Trust Layer
- [x] Implement response, snapshot, and dataset validators
- [x] Implement coverage calculator & `scripts/validate.ts`

## Phase 6 — Deterministic Analytics Engine
- [x] Implement visibility, stock, competitor, period-delta, and alert functions
- [x] Write and pass fixture-based analytics unit tests

## Phase 7 — Next.js Dashboard ("Peakfuel Intelligence")
- [x] Implement `/api/health`, `/api/coverage`, `/api/analytics`
- [x] Build dashboard UI components & integrate Recharts + filters + states

## Phase 8 — Grounded AI Assistant
- [x] Implement 10 typed analytics tools & `/api/chat` route
- [x] Build Ask-Box UI with suggested questions & coverage/evidence display
- [x] Write and pass AI tool validation & mocked evaluation tests (live eval pending `OPENAI_API_KEY`)

## Phase 9, 10 & 11 — Verification, Scalability & Final Submission
- [x] Pass `typecheck`, `lint`, and all 15 Vitest unit/integration/AI tests
- [x] Complete scaling calculations & production architecture docs in `ARCHITECTURE.md` and `README.md`
- [x] Finalize `TESTING.md`, `CHANGELOG.md`, and `docs/ai-logs/session-summary.md`
