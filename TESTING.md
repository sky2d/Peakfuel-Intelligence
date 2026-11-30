# TESTING.md — Test Strategy & Verification Log

## 1. Test Strategy
- **Unit Tests (`tests/unit/`, `tests/analytics/`)**: Zod validators, snapshot trust classification, Zepto CSV normalizer/exporter, environment config, and deterministic analytics formulas using independent fixtures.
- **Crawler Resilience Tests (`tests/crawler/`)**: Simulated HTTP 429 (`Retry-After`), 500, 502, bounded retries.
- **Database Integration Tests (`tests/integration/`)**: SQLite + Prisma connectivity and query verification.
- **AI Evaluation Tests (`tests/ai/`)**: Tool argument validation, unknown tool rejection, and mocked OpenAI tool-calling roundtrip.

## 2. Test Commands
- `npm run typecheck` — TypeScript strict check
- `npm run lint` — ESLint
- `npm run test` — Run all Vitest suites
- `npm run verify` — Full verification (`typecheck`, `lint`, `test`, `build`)

## 3. Actual Test Results (Observed)
Executed `npm run verify`:
- **TypeScript (`tsc --noEmit`)**: Passed (0 errors).
- **ESLint (`eslint .`)**: Passed (0 errors, 0 warnings).
- **Vitest (`vitest run`)**: **7 test files passed, 15 tests passed**:
  - `tests/unit/env.test.ts` (2 tests) — Passed
  - `tests/unit/validator.test.ts` (4 tests) — Passed
  - `tests/unit/zepto.test.ts` (1 test) — Passed
  - `tests/analytics/engine.test.ts` (2 tests) — Passed
  - `tests/crawler/http-client.test.ts` (2 tests) — Passed
  - `tests/integration/db.test.ts` (1 test) — Passed
  - `tests/ai/assistant.test.ts` (3 tests) — Passed
- **Live AI Evaluation (`gemini-3-flash-preview` via `OPENAI_BASE_URL`)**: **Passed** — tested `"How did Peakfuel do on protein bar this week?"` against `dev.db`; resolved relative dates to `2026-11-08`..`2026-11-14`, invoked 6 deterministic tools, separated organic (`26.8%`) vs. sponsored (`0.7%`), and disclosed `90.5%` (`76/84`) coverage.
- **Live QuickShelf Crawl**: In progress (`npm run crawl` actively persisting 2,016 store×keyword×day jobs; kill-and-resume verified after recovering 4 abandoned `IN_PROGRESS` jobs).
