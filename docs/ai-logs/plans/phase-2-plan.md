# Phase 2 Implementation Plan — Part 1: Real-World Zepto Data Collection

## Objective
Collect real-world Zepto search results across **3 Bengaluru localities × 10 keywords (30 combinations)** using direct HTTP requests (no browser automation), normalize into the exact 11-column CSV, preserve raw JSON responses, and document the methodology in [zepto-methodology.md](file:///c:/Users/hp/Desktop/Netr/docs/zepto-methodology.md).

---

## Target Scope
- **Selected Target Brand**: `The Whole Truth` (appears across multiple tracked categories: `protein bar`, `peanut butter`, `dark chocolate`, `muesli`, `cold coffee`; all competitor brands are preserved in the CSV).
- **Localities (3)**:
  1. `Koramangala 5th Block, Bengaluru — 560095` (`12.9352, 77.6245`)
  2. `Whitefield, ITPL Main Road, Bengaluru — 560066` (`12.9850, 77.7362`)
  3. `Yelahanka New Town, Bengaluru — 560064` (`13.1007, 77.5963`)
- **Keywords (10)**: `protein bar`, `peanut butter`, `greek yogurt`, `cold coffee`, `energy drink`, `dark chocolate`, `muesli`, `ice cream`, `chips`, `paneer`
- **Required CSV Columns**:
  `locality, keyword, position, product, brand, sponsored, price, in stock, units available, store_id, crawled_at`

---

## Step-by-Step Plan

### Step 2.1 — Endpoint & Session Discovery (Verification Required)
- **What we already observed**:
  - `GET https://api.zepto.co.in/api/v1/config/layout/?latitude=12.9352&longitude=77.6245&page_type=HOME&version=v2&show_new_eta_banner=true` returned JSON (`platform is required` without `platform=WEB`, and `429` without a live browser session cookie).
  - `POST https://api.zepto.co.in/api/v3/search` returned `404`.
  - Automated Chrome inspection (`chrome_devtools` MCP) could not attach because `DevToolsActivePort` is not enabled.
- **How to unblock**:
  1. Open `https://www.zeptonow.com` in Chrome with DevTools (`F12` → **Network** → filter **Fetch/XHR**).
  2. Set delivery location to `Koramangala 5th Block, 560095` and copy the location/layout request URL + `storeId` response field.
  3. Search `"protein bar"` and copy the exact search request URL, method, request body, and non-secret headers (plus `Cookie` into `.env` as `ZEPTO_COOKIE`, never committed).

### Step 2.2 — Update HTTP Client & Schema Mapping
- Update [zepto-config.ts](file:///c:/Users/hp/Desktop/Netr/part-1-zepto/src/config/zepto-config.ts) and [zepto-client.ts](file:///c:/Users/hp/Desktop/Netr/part-1-zepto/src/client/zepto-client.ts) with the verified endpoint URLs, headers, and pagination parameters (if Zepto returns >1 page).
- Verify response JSON paths in [zepto-schema.ts](file:///c:/Users/hp/Desktop/Netr/part-1-zepto/src/validation/zepto-schema.ts) against an actual saved raw response:
  - `product`, `brand`, `sponsored` (`yes`/`no`), `price`, `in stock` (`yes`/`no`), `units available` (keep `""` if not exposed by Zepto), `store_id`, `crawled_at`.

### Step 2.3 — Throttled Collection Across All 30 Combinations
- Run `npm run zepto:crawl` with conservative throttling (`ZEPTO_RPS=1.5`), bounded retries (`Retry-After` + exponential backoff + jitter), and raw JSON archival to `part-1-zepto/raw-responses/`.
- Verify all 30 locality × keyword raw JSON files are saved and non-empty.

### Step 2.4 — CSV Export & Data Accuracy Verification
- Export `part-1-zepto/output/zepto_search_results.csv` via [csv-exporter.ts](file:///c:/Users/hp/Desktop/Netr/part-1-zepto/src/export/csv-exporter.ts).
- Cross-check 3–5 sampled CSV rows directly against their raw JSON responses (title, brand, price, sponsored flag, store_id).
- Run `npm run test:unit` (including [zepto.test.ts](file:///c:/Users/hp/Desktop/Netr/tests/unit/zepto.test.ts)).

### Step 2.5 — Finalize Methodology Document
- Update [zepto-methodology.md](file:///c:/Users/hp/Desktop/Netr/docs/zepto-methodology.md) (half-page) covering:
  - Endpoints identified & how delivery location was configured
  - Session management, rate limits, and errors encountered
  - Accuracy verification results & what could not be collected (e.g., `units available` if omitted by Zepto) and why.

---

## Exit Criteria
- [ ] All 30 locality × keyword combinations collected by code (or any blocked ones explicitly documented)
- [ ] Raw JSON responses saved in `part-1-zepto/raw-responses/`
- [ ] `part-1-zepto/output/zepto_search_results.csv` generated with exact 11 columns and verified against raw responses
- [ ] `docs/zepto-methodology.md` finalized
