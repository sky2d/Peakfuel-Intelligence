export interface AnalyticsFilters {
  startDate?: string;
  endDate?: string;
  city?: string;
  storeId?: string;
  keyword?: string;
  targetBrand?: string;
}

export interface CoverageContext {
  expectedSnapshots: number;
  trustedSnapshots: number;
  completeSnapshots: number;
  validEmptySnapshots: number;
  partialSnapshots: number;
  failedSnapshots: number;
  invalidSnapshots: number;
  pendingSnapshots: number;
  coveragePct: number;
  isComplete: boolean;
}

export interface VisibilityKPIs {
  organicVisibilityPct: number | null;
  sponsoredVisibilityPct: number | null;
  sponsoredDependencePct: number | null;
  stockAvailabilityPct: number | null;
  avgOrganicRank: number | null;
  shareOfShelfPct: number | null;
  organicDeltaPp: number | null;
  sponsoredDeltaPp: number | null;
  stockDeltaPp: number | null;
  comparableCohortCount: number;
}

export interface DailyTrendPoint {
  day: string;
  organicVisibilityPct: number | null;
  sponsoredVisibilityPct: number | null;
  stockAvailabilityPct: number | null;
  trustedSnapshots: number;
  expectedSnapshots: number;
  coveragePct: number;
}

export interface KeywordPerformanceRow {
  keyword: string;
  monthlySearches: number;
  organicVisibilityPct: number | null;
  sponsoredVisibilityPct: number | null;
  stockAvailabilityPct: number | null;
  avgOrganicRank: number | null;
  organicDeltaPp: number | null;
  trustedSnapshots: number;
  expectedSnapshots: number;
}

export interface StorePerformanceRow {
  storeId: string;
  storeName: string;
  city: string;
  organicVisibilityPct: number | null;
  sponsoredVisibilityPct: number | null;
  stockAvailabilityPct: number | null;
  trustedSnapshots: number;
  expectedSnapshots: number;
}

export interface CityPerformanceRow {
  city: string;
  organicVisibilityPct: number | null;
  sponsoredVisibilityPct: number | null;
  stockAvailabilityPct: number | null;
  trustedSnapshots: number;
  expectedSnapshots: number;
}

export interface CompetitorComparisonRow {
  brand: string;
  isTarget: boolean;
  organicVisibilityPct: number | null;
  sponsoredVisibilityPct: number | null;
  firstScreenSharePct: number | null;
  stockAvailabilityPct: number | null;
  avgOrganicRank: number | null;
  organicDeltaPp: number | null;
}

export interface StockIssueRow {
  productId: string;
  title: string;
  storeId: string;
  storeName: string;
  city: string;
  keyword: string;
  day: string;
  position: number;
  sponsored: boolean;
}

export interface PerformanceAlert {
  id: string;
  severity: "high" | "medium" | "info";
  category: "visibility_drop" | "high_volume_loss" | "competitor_gain" | "stockout" | "data_quality";
  title: string;
  detail: string;
  affectedEntities: string[];
}

export interface ExecutiveInsight {
  headline: string;
  affectedScope: string;
  likelyContributors: string[];
  recommendedAction: string;
}

export interface DashboardAnalyticsPayload {
  reportingDate: string | null;
  latestAvailableSnapshot: string | null;
  dateRange: { startDate: string | null; endDate: string | null };
  targetBrand: string;
  coverage: CoverageContext;
  kpis: VisibilityKPIs;
  executiveInsight: ExecutiveInsight;
  dailyTrend: DailyTrendPoint[];
  keywordPerformance: KeywordPerformanceRow[];
  storePerformance: StorePerformanceRow[];
  cityPerformance: CityPerformanceRow[];
  competitorComparison: CompetitorComparisonRow[];
  stockIssues: StockIssueRow[];
  alerts: PerformanceAlert[];
  availableFilters: {
    cities: string[];
    stores: Array<{ id: string; name: string; city: string }>;
    keywords: Array<{ keyword: string; monthlySearches: number }>;
    days: string[];
  };
}
