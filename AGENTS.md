# AGENTS.md — Engineering Instructions for AI Coding Agents

## 1. Project Objectives
Build **Peakfuel Intelligence**, a production-quality quick-commerce intelligence platform for the Netr Founding Engineer Take-Home Assignment, consisting of:
- **Part 1 — Real-world Zepto Data Collection**: A standalone Node.js/TypeScript HTTP crawler collecting search results across 3 Bengaluru localities and 10 keywords (30 combinations) directly from Zepto's observed API endpoints, exporting a normalized CSV and raw responses, plus a half-page methodology (`docs/zepto-methodology.md`).
- **Part 2 — QuickShelf Intelligence Platform**: An end-to-end pipeline:
  `QuickShelf API → Resumable Crawler → Persistent Storage (SQLite + Prisma) → Data Quality & Trust Layer → Deterministic Analytics Engine → Next.js Dashboard → Grounded AI Assistant`.

## 2. Source-of-Truth Documents
1. `assignment/Founding Engineer take-home — brief.docx` (Primary source of truth)
2. `assignment/BACKGROUND.md` (Domain & business context)
3. `assignment/QUICKSHELF_API.md` (API contract)
4. `assignment/quickshelf_mock.py` (External mock server — **NEVER modify or import**)

If any conflict arises between prompt instructions and the official brief, follow the official brief and record the conflict in `DECISIONS.md`.

## 3. Approved Technology Stack
- **Frontend**: Next.js (App Router), TypeScript (strict), React, Tailwind CSS, Shadcn UI, Lucide React, Recharts
- **Backend**: Node.js, Next.js Route Handlers, standalone Node.js/TS crawler (`tsx`), `fetch` / `axios`, `zod`
- **Database**: SQLite + Prisma ORM (designed for straightforward PostgreSQL migration)
- **AI**: OpenAI-compatible API (`openai` SDK), structured tool calling, env-based `OPENAI_API_KEY` and `OPENAI_MODEL`, deterministic analytics functions
- **Testing & Tooling**: Vitest, ESLint, Prettier, TSX, Git, npm

Do NOT introduce Redis, Kafka, Kubernetes, microservices, vector databases, authentication systems, or unapproved infrastructure.

## 4. Mandatory Rules for Every Agent
- Read `AGENTS.md` before making changes.
- Read `ARCHITECTURE.md`, `TASKS.md`, and `TODO.md` before starting work.
- Inspect existing code before creating new files.
- Never fabricate API responses, real-world data, or test results.
- Never modify the provided mock server (`assignment/quickshelf_mock.py`) or decode its hidden configuration.
- Never hardcode secrets, API keys, cookies, or tokens.
- Never silently swallow errors.
- Never treat missing or failed data as zero.
- Never allow unvalidated data into trusted analytics.
- Never mark incomplete tasks as completed.
- Never overwrite working implementations without justification.
- Reuse existing code instead of duplicating logic.
- Make small, understandable, testable changes.
- Update relevant documentation (`TASKS.md`, `TODO.md`, `CHANGELOG.md`, `DECISIONS.md`, `ARCHITECTURE.md`) after implementation.
- Run relevant tests after changes (`npm run typecheck`, `npm run lint`, `npm test`).
- Report failures and blockers transparently.
- Prefer deterministic business calculations over LLM-generated calculations.
- Keep the application runnable throughout development.

## 5. Repository & Coding Conventions
- **TypeScript**: `strict: true`, `noUncheckedIndexedAccess: true` where practical, explicit return types on exported server/analytics functions.
- **Validation**: All external API responses and AI tool arguments must be validated with `zod`.
- **Database**: Use Prisma transactions for multi-step snapshot writes; enforce unique constraints on natural identities (`storeId + keyword + day`, `storeId + keyword + day + position`).
- **Analytics**: All business metrics live in `src/server/analytics/` and are shared identically by the Dashboard API routes and AI Assistant tools.
- **Git**: Conventional commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`). Never commit `.env`, `*.db`, `node_modules`, or raw secrets.

## 6. Definition of Done
A task is complete only when:
1. It is implemented cleanly and satisfies the official requirement.
2. Error handling and edge cases (missing data, zero denominators, timeouts) are covered.
3. Relevant tests exist and have actually been executed and passed.
4. `TASKS.md`, `TODO.md`, and `TESTING.md` (and `ARCHITECTURE.md` / `DECISIONS.md` if applicable) are updated.
5. Known limitations are documented.
