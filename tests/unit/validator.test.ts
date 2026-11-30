import { describe, expect, it } from "vitest";
import {
  classifySnapshotTrust,
  computeExpectedPages,
  validateSearchPageResponse,
} from "@/server/validation/validator";

describe("Data Quality & Response Validator", () => {
  const expected = {
    storeId: "S01",
    keyword: "protein bar",
    day: "2026-11-05",
    page: 1,
  };

  it("accepts a valid page 1 search response", () => {
    const res = validateSearchPageResponse(
      {
        store_id: "S01",
        keyword: "protein bar",
        day: "2026-11-05",
        page: 1,
        total: 10,
        has_next: true,
        results: [
          {
            position: 1,
            product_id: "P001",
            title: "Peakfuel Bar",
            brand: "Peakfuel",
            price: 90,
            mrp: 100,
            in_stock: true,
            sponsored: false,
          },
        ],
      },
      expected,
    );
    expect(res.valid).toBe(true);
    expect(res.issues).toHaveLength(0);
  });

  it("rejects malformed HTTP 200 missing total", () => {
    const res = validateSearchPageResponse(
      {
        store_id: "S01",
        keyword: "protein bar",
        day: "2026-11-05",
        page: 1,
        has_next: false,
        results: [],
      },
      expected,
    );
    expect(res.valid).toBe(false);
    expect(res.issues[0]?.code).toBe("MALFORMED_200");
  });

  it("rejects wrong store_id (moved store anomaly)", () => {
    const res = validateSearchPageResponse(
      {
        store_id: "S02",
        keyword: "protein bar",
        day: "2026-11-05",
        page: 1,
        total: 0,
        has_next: false,
        results: [],
      },
      expected,
    );
    expect(res.valid).toBe(false);
    expect(res.issues[0]?.code).toBe("WRONG_STORE");
  });

  it("distinguishes valid empty (total=0) from partial/complete", () => {
    expect(
      classifySnapshotTrust({ total: 0, pagesCollected: 1, hasBlockingErrors: false }),
    ).toBe("VALID_EMPTY");
    expect(computeExpectedPages(20)).toBe(3);
    expect(
      classifySnapshotTrust({ total: 20, pagesCollected: 2, hasBlockingErrors: false }),
    ).toBe("PARTIAL");
    expect(
      classifySnapshotTrust({ total: 20, pagesCollected: 3, hasBlockingErrors: false }),
    ).toBe("COMPLETE");
    expect(
      classifySnapshotTrust({ total: 20, pagesCollected: 3, hasBlockingErrors: true }),
    ).toBe("INVALID");
  });
});
