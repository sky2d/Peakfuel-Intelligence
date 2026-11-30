# Part 1 — Zepto Data Collection Methodology

## 1. Target Brand Selection
We selected **The Whole Truth** because its product catalog spans multiple high-priority tracked keywords (`protein bar`, `peanut butter`, `dark chocolate`, `muesli`, and `cold coffee`), making it ideal for cross-category visibility and competitive analysis across Bengaluru localities while preserving all competing brands in the exported CSV.

## 2. Endpoint Discovery & Delivery Location Configuration
Via Chrome DevTools Network inspection on `https://www.zepto.com`:
- **Search Endpoint**: `POST https://bff-gateway.zepto.com/user-search-service/api/v3/search`
- **Request Payload**:
  `{ "query": "<keyword>", "pageNumber": 0, "intentId": "<uuid>", "mode": "AUTOSUGGEST", "userSessionId": "<uuid>" }`
- **Observed Dark-Store IDs** (`store_id` / `storeid` / `store_ids` headers):
  - Koramangala 5th Block, Bengaluru — 560095: `796c71f3-568e-4d6d-8767-87285ad4f23a`
  - Whitefield, ITPL Main Road, Bengaluru — 560066: `1a2ba310-07de-4a70-946c-b54f2a487646`
  - Yelahanka New Town, Bengaluru — 560064: `99949ff5-2335-4704-bbdf-b8f86a90c811`
- **Observed Response Schema (`PRODUCT_GRID`)**:
  - `productResponse.product.name`, `productResponse.product.brand`
  - `productResponse.discountedSellingPrice` / `sellingPrice` (in paise, divided by 100 for INR)
  - `productResponse.outOfStock` (`yes`/`no` for `in stock`)
  - `productResponse.availableQuantity` (integer for `units available`)
  - `productResponse.meta.tags` / `tagsV2` (`SPONSORED` tag → `yes`/`no` for `sponsored`)

## 3. Collection Architecture & Reliability
- Built a standalone Node.js/TypeScript HTTP client (`part-1-zepto/`) covering all 30 combinations (3 localities × 10 keywords) with rate throttling (`ZEPTO_RPS=1.5`), bounded retries (`Retry-After` + exponential backoff + jitter), request timeouts, raw JSON archival (`part-1-zepto/raw-responses/`), and Zod normalization (`part-1-zepto/src/validation/zepto-schema.ts`).

## 4. Rate Limits, Anti-Bot Blocker & Limitations
- **Observed Blocker**: When `npm run zepto:crawl` executed direct HTTP `POST` requests to `https://bff-gateway.zepto.com/user-search-service/api/v3/search` using valid browser `cookie`, `x-xsrf-token`, `x-csrf-secret`, and `store_id` headers, all requests returned **HTTP 429** due to CloudFront / AWS WAF (`aws-waf-token`) and per-request `request-signature` validation.
- **Compliance**: Per engineering and anti-bot guidelines, we did not attempt to reverse-engineer or bypass AWS WAF or `request-signature` checks, and we did not fabricate CSV rows for the blocked requests.
- **Verified Sample**: A real captured browser response (`part-1-zepto/raw-responses/sample_protien_bar.json`) was used to verify the normalizer and CSV schema (`tests/unit/zepto.test.ts`).
