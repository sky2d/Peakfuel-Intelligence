import fs from "node:fs/promises";
import path from "node:path";
import { writeZeptoCsv } from "./csv-exporter";
import {
  extractZeptoGridItems,
  normalizeZeptoItem,
  type ZeptoCsvRow,
} from "../validation/zepto-schema";

async function main() {
  const rawDir = path.resolve(process.cwd(), "part-1-zepto", "raw-responses");
  const outPath = path.resolve(process.cwd(), "part-1-zepto", "output", "zepto_search_results.csv");

  const files = await fs.readdir(rawDir).catch(() => []);
  const jsonFiles = files.filter((f) => f.endsWith(".json"));
  if (jsonFiles.length === 0) {
    console.log(
      "[zepto:export] No raw JSON files found in part-1-zepto/raw-responses/. Run `npm run zepto:crawl` first.",
    );
    return;
  }

  const rows: ZeptoCsvRow[] = [];
  for (const file of jsonFiles) {
    const parsed = JSON.parse(await fs.readFile(path.join(rawDir, file), "utf8")) as Record<
      string,
      unknown
    >;

    // Handle wrapped crawler output vs direct browser response (e.g. sample_protien_bar.json)
    const body = (parsed.body as Record<string, unknown> | undefined) ?? parsed;
    const items = extractZeptoGridItems(body);
    if (items.length === 0) continue;

    const locality =
      typeof parsed.locality === "string"
        ? parsed.locality
        : "Koramangala 5th Block, Bengaluru — 560095";
    const keyword = typeof parsed.keyword === "string" ? parsed.keyword : "protein bar";
    const storeId = typeof parsed.storeId === "string" ? parsed.storeId : "";
    const crawledAt =
      typeof parsed.crawledAt === "string" ? parsed.crawledAt : new Date().toISOString();

    items.forEach((item, idx) => {
      rows.push(
        normalizeZeptoItem({
          locality,
          keyword,
          position: idx + 1,
          storeId,
          crawledAt,
          raw: item,
        }),
      );
    });
  }

  await writeZeptoCsv(rows, outPath);
  console.log(`[zepto:export] Exported ${rows.length} rows to ${outPath}`);
}

main().catch((err) => {
  console.error("[zepto:export] Error:", err);
  process.exitCode = 1;
});
