import { describe, expect, it } from "vitest";
import { computeAnalyticsFromDataset, type SnapshotForAnalytics } from "@/server/analytics/engine";

describe("Deterministic Analytics Engine", () => {
  const availableFilters = {
    cities: ["Bengaluru"],
    stores: [{ id: "S01", name: "Koramangala", city: "Bengaluru" }],
    keywords: [
      { keyword: "protein bar", monthlySearches: 90000 },
      { keyword: "matcha powder", monthlySearches: 10000 },
    ],
    days: ["2026-11-01", "2026-11-02"],
  };

  it("computes search-volume-weighted organic & sponsored visibility separately", () => {
    const snapshots: SnapshotForAnalytics[] = [
      {
        id: "snap1",
        storeId: "S01",
        storeName: "Koramangala",
        city: "Bengaluru",
        keyword: "protein bar",
        monthlySearches: 90000,
        day: "2026-11-01",
        trustStatus: "COMPLETE",
        results: [
          // 2 organic Peakfuel in 1..8 => 2/8 = 25%
          // 1 sponsored Peakfuel in 1..8 => 1/8 = 12.5%
          { position: 1, productId: "P1", title: "PF Bar 1", brand: "Peakfuel", inStock: true, sponsored: true },
          { position: 2, productId: "P2", title: "PF Bar 2", brand: "Peakfuel", inStock: true, sponsored: false },
          { position: 3, productId: "P3", title: "PF Bar 3", brand: "Peakfuel", inStock: false, sponsored: false },
          { position: 4, productId: "P4", title: "Brawn Bar", brand: "Brawn", inStock: true, sponsored: false },
        ],
      },
      {
        id: "snap2",
        storeId: "S01",
        storeName: "Koramangala",
        city: "Bengaluru",
        keyword: "matcha powder",
        monthlySearches: 10000,
        day: "2026-11-01",
        trustStatus: "VALID_EMPTY",
        results: [], // 0% org, 0% spon
      },
    ];

    const allJobs = [
      { storeId: "S01", keyword: "protein bar", day: "2026-11-01", status: "COMPLETE" },
      { storeId: "S01", keyword: "matcha powder", day: "2026-11-01", status: "VALID_EMPTY" },
      { storeId: "S01", keyword: "protein bar", day: "2026-11-02", status: "FAILED" },
      { storeId: "S01", keyword: "matcha powder", day: "2026-11-02", status: "PENDING" },
    ];

    const out = computeAnalyticsFromDataset({
      allJobs,
      trustedSnapshots: snapshots,
      availableFilters,
      targetBrand: "Peakfuel",
    });

    // Weighted organic = (90000 * 25 + 10000 * 0) / 100000 = 22.5%
    expect(out.kpis.organicVisibilityPct).toBe(22.5);
    // Weighted sponsored = (90000 * 12.5 + 10000 * 0) / 100000 = 11.25 -> 11.3% (11.25 rounds to 11.3 in JS toFixed(1)? wait 11.25.toFixed(1) is "11.3" or "11.2" in IEEE754: 11.25 -> 11.3)
    expect(out.kpis.sponsoredVisibilityPct).toBe(11.3);
    // Stock availability: 2 in_stock out of 3 Peakfuel appearances = 66.7%
    expect(out.kpis.stockAvailabilityPct).toBe(66.7);
    // Coverage: 2 trusted out of 4 expected = 50%
    expect(out.coverage.coveragePct).toBe(50);
    expect(out.coverage.isComplete).toBe(false);
    expect(out.stockIssues).toHaveLength(1);
  });

  it("returns null (never zero) when no trusted snapshots exist", () => {
    const out = computeAnalyticsFromDataset({
      allJobs: [{ storeId: "S01", keyword: "protein bar", day: "2026-11-01", status: "FAILED" }],
      trustedSnapshots: [],
      availableFilters,
      targetBrand: "Peakfuel",
    });

    expect(out.kpis.organicVisibilityPct).toBeNull();
    expect(out.kpis.sponsoredVisibilityPct).toBeNull();
    expect(out.kpis.stockAvailabilityPct).toBeNull();
    expect(out.coverage.coveragePct).toBe(0);
  });
});
