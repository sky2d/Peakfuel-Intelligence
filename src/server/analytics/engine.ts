import { getEnv } from "@/config/env";
import { prisma } from "@/server/database/prisma";
import type {
  AnalyticsFilters,
  CityPerformanceRow,
  CompetitorComparisonRow,
  CoverageContext,
  DailyTrendPoint,
  DashboardAnalyticsPayload,
  ExecutiveInsight,
  KeywordPerformanceRow,
  PerformanceAlert,
  StockIssueRow,
  StorePerformanceRow,
  VisibilityKPIs,
} from "@/server/analytics/types";

const TRUSTED_STATUSES = ["COMPLETE", "VALID_EMPTY"] as const;
const FIRST_SCREEN_SLOTS = 8;

export interface SnapshotForAnalytics {
  id: string;
  storeId: string;
  storeName: string;
  city: string;
  keyword: string;
  monthlySearches: number;
  day: string;
  trustStatus: string;
  results: Array<{
    position: number;
    productId: string;
    title: string;
    brand: string;
    inStock: boolean;
    sponsored: boolean;
  }>;
}

function round1(val: number): number {
  return Number(val.toFixed(1));
}

function computeBrandMetricsForSnapshots(
  snapshots: SnapshotForAnalytics[],
  brand: string,
): {
  organicVisibilityPct: number | null;
  sponsoredVisibilityPct: number | null;
  sponsoredDependencePct: number | null;
  stockAvailabilityPct: number | null;
  avgOrganicRank: number | null;
  shareOfShelfPct: number | null;
} {
  if (snapshots.length === 0) {
    return {
      organicVisibilityPct: null,
      sponsoredVisibilityPct: null,
      sponsoredDependencePct: null,
      stockAvailabilityPct: null,
      avgOrganicRank: null,
      shareOfShelfPct: null,
    };
  }

  // Group by keyword so we can apply equal store weighting within a keyword
  // and monthly_searches weighting across keywords.
  const byKeyword = new Map<string, { weight: number; snaps: SnapshotForAnalytics[] }>();
  for (const s of snapshots) {
    const entry = byKeyword.get(s.keyword) ?? { weight: s.monthlySearches, snaps: [] };
    entry.snaps.push(s);
    byKeyword.set(s.keyword, entry);
  }

  let totalWeight = 0;
  let weightedOrgSum = 0;
  let weightedSponSum = 0;
  let weightedShelfSum = 0;

  let brandTotalAppearances = 0;
  let brandInStockCount = 0;
  let orgRankSum = 0;
  let orgRankCount = 0;

  for (const { weight, snaps } of byKeyword.values()) {
    const w = weight > 0 ? weight : 1;
    let kwOrgSum = 0;
    let kwSponSum = 0;
    let kwShelfSum = 0;

    for (const snap of snaps) {
      const firstScreen = snap.results.filter((r) => r.position >= 1 && r.position <= FIRST_SCREEN_SLOTS);
      const orgCount = firstScreen.filter((r) => r.brand === brand && !r.sponsored).length;
      const sponCount = firstScreen.filter((r) => r.brand === brand && r.sponsored).length;

      kwOrgSum += (orgCount / FIRST_SCREEN_SLOTS) * 100;
      kwSponSum += (sponCount / FIRST_SCREEN_SLOTS) * 100;

      const totalSlots = snap.results.length;
      if (totalSlots > 0) {
        const brandSlots = snap.results.filter((r) => r.brand === brand).length;
        kwShelfSum += (brandSlots / totalSlots) * 100;
      }

      for (const r of snap.results) {
        if (r.brand === brand) {
          brandTotalAppearances += 1;
          if (r.inStock) brandInStockCount += 1;
          if (!r.sponsored) {
            orgRankSum += r.position;
            orgRankCount += 1;
          }
        }
      }
    }

    totalWeight += w;
    weightedOrgSum += w * (kwOrgSum / snaps.length);
    weightedSponSum += w * (kwSponSum / snaps.length);
    weightedShelfSum += w * (kwShelfSum / snaps.length);
  }

  if (totalWeight === 0) {
    return {
      organicVisibilityPct: null,
      sponsoredVisibilityPct: null,
      sponsoredDependencePct: null,
      stockAvailabilityPct: null,
      avgOrganicRank: null,
      shareOfShelfPct: null,
    };
  }

  const orgVis = round1(weightedOrgSum / totalWeight);
  const sponVis = round1(weightedSponSum / totalWeight);
  const totalVis = orgVis + sponVis;

  return {
    organicVisibilityPct: orgVis,
    sponsoredVisibilityPct: sponVis,
    sponsoredDependencePct: totalVis > 0 ? round1((sponVis / totalVis) * 100) : null,
    stockAvailabilityPct:
      brandTotalAppearances > 0 ? round1((brandInStockCount / brandTotalAppearances) * 100) : null,
    avgOrganicRank: orgRankCount > 0 ? round1(orgRankSum / orgRankCount) : null,
    shareOfShelfPct: round1(weightedShelfSum / totalWeight),
  };
}

export function computeAnalyticsFromDataset(params: {
  allJobs: Array<{ storeId: string; keyword: string; day: string; status: string }>;
  trustedSnapshots: SnapshotForAnalytics[];
  availableFilters: DashboardAnalyticsPayload["availableFilters"];
  targetBrand: string;
  filters?: AnalyticsFilters;
}): DashboardAnalyticsPayload {
  const { allJobs, trustedSnapshots, availableFilters, targetBrand, filters } = params;

  const allDays = availableFilters.days;
  const latestDay = allDays.length > 0 ? allDays[allDays.length - 1]! : null;
  const effectiveEnd = filters?.endDate ?? latestDay;
  const effectiveStart = filters?.startDate ?? (allDays.length > 0 ? allDays[0]! : null);

  // Filter jobs & snapshots by user filters
  const filteredJobs = allJobs.filter((j) => {
    if (effectiveStart && j.day < effectiveStart) return false;
    if (effectiveEnd && j.day > effectiveEnd) return false;
    if (filters?.storeId && j.storeId !== filters.storeId) return false;
    if (filters?.keyword && j.keyword !== filters.keyword) return false;
    if (filters?.city) {
      const st = availableFilters.stores.find((s) => s.id === j.storeId);
      if (!st || st.city !== filters.city) return false;
    }
    return true;
  });

  const filteredSnaps = trustedSnapshots.filter((s) => {
    if (effectiveStart && s.day < effectiveStart) return false;
    if (effectiveEnd && s.day > effectiveEnd) return false;
    if (filters?.storeId && s.storeId !== filters.storeId) return false;
    if (filters?.keyword && s.keyword !== filters.keyword) return false;
    if (filters?.city && s.city !== filters.city) return false;
    return true;
  });

  // Coverage
  const covCounts = {
    COMPLETE: 0,
    VALID_EMPTY: 0,
    PARTIAL: 0,
    FAILED: 0,
    INVALID: 0,
    PENDING: 0,
  };
  for (const j of filteredJobs) {
    if (j.status in covCounts) {
      covCounts[j.status as keyof typeof covCounts] += 1;
    } else {
      covCounts.PENDING += 1;
    }
  }
  const trustedCount = covCounts.COMPLETE + covCounts.VALID_EMPTY;
  const expectedCount = filteredJobs.length;
  const coverage: CoverageContext = {
    expectedSnapshots: expectedCount,
    trustedSnapshots: trustedCount,
    completeSnapshots: covCounts.COMPLETE,
    validEmptySnapshots: covCounts.VALID_EMPTY,
    partialSnapshots: covCounts.PARTIAL,
    failedSnapshots: covCounts.FAILED,
    invalidSnapshots: covCounts.INVALID,
    pendingSnapshots: covCounts.PENDING,
    coveragePct: expectedCount > 0 ? round1((trustedCount / expectedCount) * 100) : 0,
    isComplete: expectedCount > 0 && trustedCount === expectedCount,
  };

  // Current period KPIs
  const currentMetrics = computeBrandMetricsForSnapshots(filteredSnaps, targetBrand);

  // Period-over-period comparison: split filtered days into first half vs second half
  // (or if 1 day selected, compare against previous day in all trusted snapshots)
  const filteredDays = [...new Set(filteredSnaps.map((s) => s.day))].sort();
  let prevSnaps: SnapshotForAnalytics[] = [];
  let currCompSnaps: SnapshotForAnalytics[] = [];

  if (filteredDays.length >= 2) {
    const mid = Math.floor(filteredDays.length / 2);
    const prevDays = new Set(filteredDays.slice(0, mid));
    const currDays = new Set(filteredDays.slice(mid));
    const prevAll = filteredSnaps.filter((s) => prevDays.has(s.day));
    const currAll = filteredSnaps.filter((s) => currDays.has(s.day));

    const prevCohorts = new Set(prevAll.map((s) => `${s.storeId}|${s.keyword}`));
    const currCohorts = new Set(currAll.map((s) => `${s.storeId}|${s.keyword}`));
    const shared = new Set([...currCohorts].filter((c) => prevCohorts.has(c)));

    prevSnaps = prevAll.filter((s) => shared.has(`${s.storeId}|${s.keyword}`));
    currCompSnaps = currAll.filter((s) => shared.has(`${s.storeId}|${s.keyword}`));
  }

  const prevMetrics = computeBrandMetricsForSnapshots(prevSnaps, targetBrand);
  const currCompMetrics = computeBrandMetricsForSnapshots(currCompSnaps, targetBrand);
  const comparableCohortCount = new Set(currCompSnaps.map((s) => `${s.storeId}|${s.keyword}`)).size;

  const kpis: VisibilityKPIs = {
    ...currentMetrics,
    organicDeltaPp:
      currCompMetrics.organicVisibilityPct !== null && prevMetrics.organicVisibilityPct !== null
        ? round1(currCompMetrics.organicVisibilityPct - prevMetrics.organicVisibilityPct)
        : null,
    sponsoredDeltaPp:
      currCompMetrics.sponsoredVisibilityPct !== null && prevMetrics.sponsoredVisibilityPct !== null
        ? round1(currCompMetrics.sponsoredVisibilityPct - prevMetrics.sponsoredVisibilityPct)
        : null,
    stockDeltaPp:
      currCompMetrics.stockAvailabilityPct !== null && prevMetrics.stockAvailabilityPct !== null
        ? round1(currCompMetrics.stockAvailabilityPct - prevMetrics.stockAvailabilityPct)
        : null,
    comparableCohortCount,
  };

  // Daily trend
  const dayGroups = new Map<string, SnapshotForAnalytics[]>();
  for (const s of filteredSnaps) {
    const arr = dayGroups.get(s.day) ?? [];
    arr.push(s);
    dayGroups.set(s.day, arr);
  }
  const jobDayCounts = new Map<string, { expected: number; trusted: number }>();
  for (const j of filteredJobs) {
    const entry = jobDayCounts.get(j.day) ?? { expected: 0, trusted: 0 };
    entry.expected += 1;
    if (j.status === "COMPLETE" || j.status === "VALID_EMPTY") entry.trusted += 1;
    jobDayCounts.set(j.day, entry);
  }
  const dailyTrend: DailyTrendPoint[] = [...jobDayCounts.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, counts]) => {
      const snaps = dayGroups.get(day) ?? [];
      const m = computeBrandMetricsForSnapshots(snaps, targetBrand);
      return {
        day,
        organicVisibilityPct: m.organicVisibilityPct,
        sponsoredVisibilityPct: m.sponsoredVisibilityPct,
        stockAvailabilityPct: m.stockAvailabilityPct,
        trustedSnapshots: counts.trusted,
        expectedSnapshots: counts.expected,
        coveragePct: counts.expected > 0 ? round1((counts.trusted / counts.expected) * 100) : 0,
      };
    });

  // Keyword performance
  const kwGroups = new Map<string, SnapshotForAnalytics[]>();
  for (const s of filteredSnaps) {
    const arr = kwGroups.get(s.keyword) ?? [];
    arr.push(s);
    kwGroups.set(s.keyword, arr);
  }
  const keywordPerformance: KeywordPerformanceRow[] = availableFilters.keywords
    .filter((k) => !filters?.keyword || k.keyword === filters.keyword)
    .map((k) => {
      const snaps = kwGroups.get(k.keyword) ?? [];
      const m = computeBrandMetricsForSnapshots(snaps, targetBrand);
      const expected = filteredJobs.filter((j) => j.keyword === k.keyword).length;
      const prevKw = prevSnaps.filter((s) => s.keyword === k.keyword);
      const currKw = currCompSnaps.filter((s) => s.keyword === k.keyword);
      const pM = computeBrandMetricsForSnapshots(prevKw, targetBrand);
      const cM = computeBrandMetricsForSnapshots(currKw, targetBrand);
      return {
        keyword: k.keyword,
        monthlySearches: k.monthlySearches,
        organicVisibilityPct: m.organicVisibilityPct,
        sponsoredVisibilityPct: m.sponsoredVisibilityPct,
        stockAvailabilityPct: m.stockAvailabilityPct,
        avgOrganicRank: m.avgOrganicRank,
        organicDeltaPp:
          cM.organicVisibilityPct !== null && pM.organicVisibilityPct !== null
            ? round1(cM.organicVisibilityPct - pM.organicVisibilityPct)
            : null,
        trustedSnapshots: snaps.length,
        expectedSnapshots: expected,
      };
    })
    .sort((a, b) => b.monthlySearches - a.monthlySearches);

  // Store performance
  const storeGroups = new Map<string, SnapshotForAnalytics[]>();
  for (const s of filteredSnaps) {
    const arr = storeGroups.get(s.storeId) ?? [];
    arr.push(s);
    storeGroups.set(s.storeId, arr);
  }
  const storePerformance: StorePerformanceRow[] = availableFilters.stores
    .filter((st) => (!filters?.city || st.city === filters.city) && (!filters?.storeId || st.id === filters.storeId))
    .map((st) => {
      const snaps = storeGroups.get(st.id) ?? [];
      const m = computeBrandMetricsForSnapshots(snaps, targetBrand);
      const expected = filteredJobs.filter((j) => j.storeId === st.id).length;
      return {
        storeId: st.id,
        storeName: st.name,
        city: st.city,
        organicVisibilityPct: m.organicVisibilityPct,
        sponsoredVisibilityPct: m.sponsoredVisibilityPct,
        stockAvailabilityPct: m.stockAvailabilityPct,
        trustedSnapshots: snaps.length,
        expectedSnapshots: expected,
      };
    });

  // City performance
  const cityGroups = new Map<string, SnapshotForAnalytics[]>();
  for (const s of filteredSnaps) {
    const arr = cityGroups.get(s.city) ?? [];
    arr.push(s);
    cityGroups.set(s.city, arr);
  }
  const cityPerformance: CityPerformanceRow[] = availableFilters.cities
    .filter((c) => !filters?.city || c === filters.city)
    .map((city) => {
      const snaps = cityGroups.get(city) ?? [];
      const m = computeBrandMetricsForSnapshots(snaps, targetBrand);
      const expected = filteredJobs.filter((j) => {
        const st = availableFilters.stores.find((s) => s.id === j.storeId);
        return st?.city === city;
      }).length;
      return {
        city,
        organicVisibilityPct: m.organicVisibilityPct,
        sponsoredVisibilityPct: m.sponsoredVisibilityPct,
        stockAvailabilityPct: m.stockAvailabilityPct,
        trustedSnapshots: snaps.length,
        expectedSnapshots: expected,
      };
    });

  // Competitor comparison
  const brands = new Set<string>([targetBrand]);
  for (const s of filteredSnaps) {
    for (const r of s.results) brands.add(r.brand);
  }
  const competitorComparison: CompetitorComparisonRow[] = [...brands]
    .map((brand) => {
      const m = computeBrandMetricsForSnapshots(filteredSnaps, brand);
      const pM = computeBrandMetricsForSnapshots(prevSnaps, brand);
      const cM = computeBrandMetricsForSnapshots(currCompSnaps, brand);
      const firstScreenSharePct =
        m.organicVisibilityPct !== null && m.sponsoredVisibilityPct !== null
          ? round1(m.organicVisibilityPct + m.sponsoredVisibilityPct)
          : null;
      return {
        brand,
        isTarget: brand === targetBrand,
        organicVisibilityPct: m.organicVisibilityPct,
        sponsoredVisibilityPct: m.sponsoredVisibilityPct,
        firstScreenSharePct,
        stockAvailabilityPct: m.stockAvailabilityPct,
        avgOrganicRank: m.avgOrganicRank,
        organicDeltaPp:
          cM.organicVisibilityPct !== null && pM.organicVisibilityPct !== null
            ? round1(cM.organicVisibilityPct - pM.organicVisibilityPct)
            : null,
      };
    })
    .sort((a, b) => (b.firstScreenSharePct ?? -1) - (a.firstScreenSharePct ?? -1));

  // Stock issues (out-of-stock target brand items, latest day prioritized)
  const stockIssues: StockIssueRow[] = [];
  for (const s of filteredSnaps) {
    for (const r of s.results) {
      if (r.brand === targetBrand && !r.inStock) {
        stockIssues.push({
          productId: r.productId,
          title: r.title,
          storeId: s.storeId,
          storeName: s.storeName,
          city: s.city,
          keyword: s.keyword,
          day: s.day,
          position: r.position,
          sponsored: r.sponsored,
        });
      }
    }
  }
  stockIssues.sort((a, b) => b.day.localeCompare(a.day) || a.position - b.position);

  // Alerts
  const alerts: PerformanceAlert[] = [];

  for (const kw of keywordPerformance) {
    if (kw.organicDeltaPp !== null && kw.organicDeltaPp <= -5) {
      alerts.push({
        id: `kw-drop-${kw.keyword}`,
        severity: kw.monthlySearches >= 30000 ? "high" : "medium",
        category: kw.monthlySearches >= 30000 ? "high_volume_loss" : "visibility_drop",
        title: `Organic visibility fell ${kw.organicDeltaPp}pp on "${kw.keyword}"`,
        detail: `${kw.monthlySearches.toLocaleString()} monthly searches. Current organic visibility: ${kw.organicVisibilityPct ?? "N/A"}%.`,
        affectedEntities: [kw.keyword],
      });
    }
  }

  for (const comp of competitorComparison) {
    if (!comp.isTarget && comp.organicDeltaPp !== null && comp.organicDeltaPp >= 3) {
      alerts.push({
        id: `comp-gain-${comp.brand}`,
        severity: "medium",
        category: "competitor_gain",
        title: `${comp.brand} gained +${comp.organicDeltaPp}pp organic visibility`,
        detail: `${comp.brand} now holds ${comp.organicVisibilityPct ?? 0}% organic and ${comp.sponsoredVisibilityPct ?? 0}% sponsored first-screen share.`,
        affectedEntities: [comp.brand],
      });
    }
  }

  if (stockIssues.length > 0) {
    const oosProducts = [...new Set(stockIssues.map((i) => i.title))];
    const oosStores = [...new Set(stockIssues.map((i) => `${i.storeName} (${i.city})`))];
    alerts.push({
      id: "stockout-summary",
      severity: "high",
      category: "stockout",
      title: `${stockIssues.length} out-of-stock ${targetBrand} appearances detected`,
      detail: `Top affected SKU: ${oosProducts[0]} across ${oosStores.slice(0, 3).join(", ")}.`,
      affectedEntities: oosProducts.slice(0, 3),
    });
  }

  if (!coverage.isComplete && coverage.expectedSnapshots > 0) {
    alerts.push({
      id: "data-coverage-warning",
      severity: coverage.coveragePct < 90 ? "high" : "info",
      category: "data_quality",
      title: `Dataset coverage is ${coverage.coveragePct}% (${coverage.trustedSnapshots}/${coverage.expectedSnapshots} trusted)`,
      detail: `Untrusted/missing: partial=${coverage.partialSnapshots}, failed=${coverage.failedSnapshots}, invalid=${coverage.invalidSnapshots}, pending=${coverage.pendingSnapshots}.`,
      affectedEntities: [],
    });
  }

  // Executive Insight
  let executiveInsight: ExecutiveInsight;
  if (filteredSnaps.length === 0) {
    executiveInsight = {
      headline: "No trusted search snapshots available for the selected filters.",
      affectedScope: "0 trusted snapshots",
      likelyContributors: ["Crawl has not completed or all matching snapshots failed validation."],
      recommendedAction: "Run `npm run crawl` or `npm run validate` to inspect missing snapshots.",
    };
  } else {
    const topAlert = alerts.find((a) => a.category !== "data_quality") ?? alerts[0];
    const contributors: string[] = [];
    if (stockIssues.length > 0) {
      contributors.push(
        `Out-of-stock issues (${stockIssues.length} OOS appearances, led by ${stockIssues[0]?.title})`,
      );
    }
    const topGainer = competitorComparison.find((c) => !c.isTarget && (c.organicDeltaPp ?? 0) > 0);
    if (topGainer) {
      contributors.push(
        `Associated competitor gain by ${topGainer.brand} (+${topGainer.organicDeltaPp}pp organic)`,
      );
    }
    if (contributors.length === 0) {
      contributors.push("No major stockout or competitor anomalies detected in measured cohorts.");
    }

    const deltaStr =
      kpis.organicDeltaPp !== null
        ? `${kpis.organicDeltaPp >= 0 ? "+" : ""}${kpis.organicDeltaPp}pp vs. prior half`
        : "single-period snapshot";

    executiveInsight = {
      headline: topAlert
        ? topAlert.title
        : `${targetBrand} organic first-screen visibility is ${kpis.organicVisibilityPct ?? "N/A"}% (${deltaStr})`,
      affectedScope: `${coverage.trustedSnapshots}/${coverage.expectedSnapshots} trusted snapshots (${coverage.coveragePct}% coverage)`,
      likelyContributors: contributors,
      recommendedAction:
        stockIssues.length > 0
          ? `Prioritize restocking ${stockIssues[0]?.title} in ${stockIssues[0]?.storeName} (${stockIssues[0]?.city}).`
          : "Monitor high-volume keywords and sponsored dependence trends.",
    };
  }

  return {
    reportingDate: effectiveEnd,
    latestAvailableSnapshot: latestDay,
    dateRange: { startDate: effectiveStart, endDate: effectiveEnd },
    targetBrand,
    coverage,
    kpis,
    executiveInsight,
    dailyTrend,
    keywordPerformance,
    storePerformance,
    cityPerformance,
    competitorComparison,
    stockIssues: stockIssues.slice(0, 50),
    alerts,
    availableFilters,
  };
}

export async function getDashboardAnalytics(
  filters: AnalyticsFilters = {},
): Promise<DashboardAnalyticsPayload> {
  const env = getEnv();
  const targetBrand = filters.targetBrand ?? env.TARGET_BRAND;

  const [stores, keywords, jobs, snapshots] = await Promise.all([
    prisma.store.findMany({ orderBy: [{ city: "asc" }, { name: "asc" }] }),
    prisma.keyword.findMany({ orderBy: { monthlySearches: "desc" } }),
    prisma.crawlJob.findMany({
      select: { storeId: true, keyword: true, day: true, status: true },
    }),
    prisma.searchSnapshot.findMany({
      where: { trustStatus: { in: [...TRUSTED_STATUSES] } },
      include: {
        store: { select: { name: true, city: true } },
        kw: { select: { monthlySearches: true } },
        results: {
          orderBy: { position: "asc" },
          select: {
            position: true,
            productId: true,
            title: true,
            brand: true,
            inStock: true,
            sponsored: true,
          },
        },
      },
    }),
  ]);

  const days = [...new Set(jobs.map((j) => j.day))].sort();
  const cities = [...new Set(stores.map((s) => s.city))].sort();

  const mappedSnapshots: SnapshotForAnalytics[] = snapshots.map((s) => ({
    id: s.id,
    storeId: s.storeId,
    storeName: s.store.name,
    city: s.store.city,
    keyword: s.keyword,
    monthlySearches: s.kw.monthlySearches,
    day: s.day,
    trustStatus: s.trustStatus,
    results: s.results,
  }));

  return computeAnalyticsFromDataset({
    allJobs: jobs,
    trustedSnapshots: mappedSnapshots,
    availableFilters: {
      cities,
      stores: stores.map((s) => ({ id: s.id, name: s.name, city: s.city })),
      keywords: keywords.map((k) => ({ keyword: k.keyword, monthlySearches: k.monthlySearches })),
      days,
    },
    targetBrand,
    filters,
  });
}
