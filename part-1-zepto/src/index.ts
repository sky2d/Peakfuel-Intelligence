import "dotenv/config";
import crypto from "node:crypto";
import path from "node:path";
import {
  ZEPTO_KEYWORDS,
  ZEPTO_LOCALITIES,
  ZEPTO_TARGET_BRAND,
} from "./config/zepto-config";
import { saveRawZeptoResponse, ZeptoHttpClient } from "./client/zepto-client";
import {
  extractZeptoGridItems,
  normalizeZeptoItem,
  type ZeptoCsvRow,
} from "./validation/zepto-schema";
import { writeZeptoCsv } from "./export/csv-exporter";

async function main() {
  const client = new ZeptoHttpClient();
  const rows: ZeptoCsvRow[] = [];
  const failures: Array<{ locality: string; keyword: string; status: number; reason: string }> = [];
  const userSessionId = crypto.randomUUID();

  console.log(
    `[zepto:crawl] Starting collection for ${ZEPTO_LOCALITIES.length} localities × ${ZEPTO_KEYWORDS.length} keywords (target brand: ${ZEPTO_TARGET_BRAND})`,
  );

  for (const loc of ZEPTO_LOCALITIES) {
    const storeRes = await client.resolveStoreId(loc);
    if (!storeRes.storeId) {
      console.warn(
        `[zepto:crawl] Could not resolve store_id for ${loc.locality} (HTTP ${storeRes.status}). Set ZEPTO_STORE_${loc.pincode} or ZEPTO_COOKIE in .env.`,
      );
      for (const kw of ZEPTO_KEYWORDS) {
        failures.push({
          locality: loc.locality,
          keyword: kw,
          status: storeRes.status,
          reason: `Store resolution failed (HTTP ${storeRes.status})`,
        });
      }
      continue;
    }

    for (const kw of ZEPTO_KEYWORDS) {
      const crawledAt = new Date().toISOString();
      const searchRes = await client.searchProducts({
        query: kw,
        storeId: storeRes.storeId,
        pageNumber: 0,
        userSessionId,
      });

      const safeLoc = loc.pincode;
      const safeKw = kw.replace(/[^a-z0-9]+/gi, "_");
      await saveRawZeptoResponse(`${safeLoc}_${safeKw}.json`, {
        locality: loc.locality,
        keyword: kw,
        storeId: storeRes.storeId,
        crawledAt,
        status: searchRes.status,
        body: searchRes.json ?? searchRes.raw,
      });

      if (searchRes.status !== 200 || !searchRes.json) {
        failures.push({
          locality: loc.locality,
          keyword: kw,
          status: searchRes.status,
          reason: `Search HTTP ${searchRes.status}`,
        });
        continue;
      }

      const items = extractZeptoGridItems(searchRes.json);
      items.forEach((item, idx) => {
        rows.push(
          normalizeZeptoItem({
            locality: loc.locality,
            keyword: kw,
            position: idx + 1,
            storeId: storeRes.storeId!,
            crawledAt,
            raw: item,
          }),
        );
      });
    }
  }

  const outPath = path.resolve(process.cwd(), "part-1-zepto", "output", "zepto_search_results.csv");
  if (rows.length > 0) {
    await writeZeptoCsv(rows, outPath);
    console.log(`[zepto:crawl] Exported ${rows.length} rows to ${outPath}`);
  } else {
    console.warn(
      `[zepto:crawl] Collected 0 rows (${failures.length} failed combinations). See docs/zepto-methodology.md for session/store configuration.`,
    );
  }
}

main().catch((err) => {
  console.error("[zepto:crawl] Fatal error:", err);
  process.exitCode = 1;
});
