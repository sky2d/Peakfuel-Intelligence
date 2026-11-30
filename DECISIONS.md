# DECISIONS.md — Architecture Decision Record (ADR)

## ADR-001: SQLite with Prisma ORM for Local Persistence
- **Context**: Part 2 requires persistent storage for crawl state, raw/normalized search snapshots, data quality issues, and analytics queries, with easy reproducibility for evaluators.
- **Considered Alternatives**: (1) Raw JSON/SQLite via `better-sqlite3`, (2) PostgreSQL via Docker, (3) SQLite + Prisma ORM.
- **Selected Approach**: SQLite + Prisma ORM (`file:./dev.db`).
- **Reasoning**: Zero external DB setup for evaluators (`npx prisma migrate dev`), strong TypeScript types, transaction support, and straightforward migration to PostgreSQL by changing the `datasource` provider.
- **Trade-offs**: SQLite has single-writer locking under high concurrency; mitigated by keeping crawler DB writes sequential/transactional per completed snapshot.
- **Consequences**: Production scaling (40×150×4/day) will switch `datasource` to PostgreSQL.

## ADR-002: Standalone Node.js/TSX Crawler Process Sharing Prisma Layer
- **Context**: The crawler must run independently from the Next.js UI, handle long-running retries, and survive process termination (kill/restart).
- **Considered Alternatives**: (1) Next.js API route triggering background crawl, (2) Standalone Node.js CLI (`tsx scripts/crawl.ts`).
- **Selected Approach**: Standalone CLI process (`scripts/crawl.ts`, `scripts/retry-failed.ts`) sharing `src/server/` modules.
- **Reasoning**: Clean separation of concerns, predictable signal handling (`SIGINT`/`SIGTERM`), easy to test kill-and-resume directly from terminal.
- **Trade-offs**: Requires running `npm run crawl` separately from `npm run dev` (documented in `README.md`).

## ADR-003: Deterministic TypeScript Analytics Engine Shared by UI & AI
- **Context**: Both the dashboard and AI Ask-Box must report accurate, consistent metrics and never invent numbers or treat missing data as zero.
- **Considered Alternatives**: (1) LLM writing SQL queries, (2) Separate aggregation logic in React and AI prompts, (3) Shared deterministic analytics module in `src/server/analytics/`.
- **Selected Approach**: Shared deterministic TypeScript analytics module invoked by both Next.js API routes and AI tool handlers.
- **Reasoning**: Guarantees identical numbers across UI and AI, eliminates SQL injection / hallucinated math, and enforces trust-state filtering (`COMPLETE` / `VALID_EMPTY` only) in one place.
- **Trade-offs**: Adding new ad-hoc metrics requires adding a typed analytics function and AI tool.

## ADR-004: First-Screen Visibility Definition (Positions 1–8) & Organic/Sponsored Separation
- **Context**: `BACKGROUND.md` states first-screen is positions 1–8 and organic vs. sponsored visibility must be kept separate.
- **Selected Approach**: Compute organic first-screen visibility and sponsored first-screen visibility as distinct metrics, weighted by `monthly_searches` when aggregating across keywords, with equal store weighting (documented assumption since store-level traffic is unavailable).
- **Consequences**: Prevents paid ad spend from masking organic rank drops.
