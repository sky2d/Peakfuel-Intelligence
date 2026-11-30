# Part 1 — Zepto Data Collection

Standalone Node.js/TypeScript HTTP crawler targeting Zepto's API endpoints across 3 Bengaluru localities and 10 keywords (30 combinations).

## Target Brand
- **The Whole Truth** (chosen because its catalog spans multiple tracked keywords: `protein bar`, `peanut butter`, `dark chocolate`, `muesli`, and `cold coffee`).

## Commands
```bash
npm run zepto:crawl   # Collects all 30 combinations and exports CSV
npm run zepto:export  # Re-normalizes saved raw JSON into CSV
```
