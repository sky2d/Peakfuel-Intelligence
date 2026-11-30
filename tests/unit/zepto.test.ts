import { describe, expect, it } from "vitest";
import {
  extractZeptoGridItems,
  normalizeZeptoItem,
  ZEPTO_CSV_HEADERS,
} from "../../part-1-zepto/src/validation/zepto-schema";
import { serializeZeptoCsv } from "../../part-1-zepto/src/export/csv-exporter";

describe("Part 1 Zepto Normalizer & CSV Exporter", () => {
  it("normalizes observed Zepto PRODUCT_GRID payload to exact required CSV columns", () => {
    const mockSearchPayload = {
      layout: [
        {
          widgetId: "PRODUCT_GRID",
          data: {
            resolver: {
              data: {
                items: [
                  {
                    position: 3,
                    productResponse: {
                      storeId: "83aac9aa-1afa-4758-a0a4-948e3720d4fc",
                      product: {
                        name: "GNC Protein Wafer Bar - Chocolate",
                        brand: "GNC",
                      },
                      discountedSellingPrice: 9600,
                      outOfStock: false,
                      availableQuantity: 1,
                      meta: {
                        tags: [{ type: "SPONSORED" }],
                      },
                    },
                  },
                ],
              },
            },
          },
        },
      ],
    };

    const items = extractZeptoGridItems(mockSearchPayload);
    expect(items).toHaveLength(1);

    const row = normalizeZeptoItem({
      locality: "Koramangala 5th Block, Bengaluru — 560095",
      keyword: "protein bar",
      position: 1,
      storeId: "fallback-store",
      crawledAt: "2026-11-30T09:32:45.000Z",
      raw: items[0]!,
    });

    expect(row.position).toBe(4);
    expect(row.sponsored).toBe("yes");
    expect(row["in stock"]).toBe("yes");
    expect(row["units available"]).toBe(1);
    expect(row.price).toBe(96);
    expect(row.store_id).toBe("83aac9aa-1afa-4758-a0a4-948e3720d4fc");

    const csv = serializeZeptoCsv([row]);
    const lines = csv.trim().split("\n");
    expect(lines[0]).toBe(ZEPTO_CSV_HEADERS.join(","));
    expect(lines[1]).toContain("GNC Protein Wafer Bar - Chocolate");
  });
});
