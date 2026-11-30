import { prisma } from "@/server/database/prisma";

export interface CoverageBreakdownRow {
  key: string;
  label?: string;
  expected: number;
  trusted: number; // COMPLETE + VALID_EMPTY
  complete: number;
  validEmpty: number;
  partial: number;
  failed: number;
  invalid: number;
  pending: number;
  coveragePct: number;
}

export interface DatasetCoverageSummary {
  expectedSnapshots: number;
  trustedSnapshots: number;
  completeSnapshots: number;
  validEmptySnapshots: number;
  partialSnapshots: number;
  failedSnapshots: number;
  invalidSnapshots: number;
  pendingSnapshots: number;
  coveragePct: number;
  unresolvedIssuesCount: number;
  byDay: CoverageBreakdownRow[];
  byCity: CoverageBreakdownRow[];
  byStore: CoverageBreakdownRow[];
  byKeyword: CoverageBreakdownRow[];
}

function emptyBucket(key: string, label?: string): CoverageBreakdownRow {
  return {
    key,
    label,
    expected: 0,
    trusted: 0,
    complete: 0,
    validEmpty: 0,
    partial: 0,
    failed: 0,
    invalid: 0,
    pending: 0,
    coveragePct: 0,
  };
}

function addStatus(row: CoverageBreakdownRow, status: string): void {
  row.expected += 1;
  switch (status) {
    case "COMPLETE":
      row.complete += 1;
      row.trusted += 1;
      break;
    case "VALID_EMPTY":
      row.validEmpty += 1;
      row.trusted += 1;
      break;
    case "PARTIAL":
      row.partial += 1;
      break;
    case "FAILED":
      row.failed += 1;
      break;
    case "INVALID":
      row.invalid += 1;
      break;
    default:
      row.pending += 1;
      break;
  }
  row.coveragePct = row.expected > 0 ? Number(((row.trusted / row.expected) * 100).toFixed(1)) : 0;
}

export async function getDatasetCoverage(filters?: {
  startDate?: string;
  endDate?: string;
  city?: string;
  storeId?: string;
  keyword?: string;
}): Promise<DatasetCoverageSummary> {
  const jobs = await prisma.crawlJob.findMany({
    where: {
      ...(filters?.startDate || filters?.endDate
        ? {
            day: {
              ...(filters.startDate ? { gte: filters.startDate } : {}),
              ...(filters.endDate ? { lte: filters.endDate } : {}),
            },
          }
        : {}),
      ...(filters?.storeId ? { storeId: filters.storeId } : {}),
      ...(filters?.keyword ? { keyword: filters.keyword } : {}),
      ...(filters?.city ? { store: { city: filters.city } } : {}),
    },
    include: {
      store: { select: { id: true, name: true, city: true } },
      snapshot: { select: { trustStatus: true } },
    },
  });

  const unresolvedIssuesCount = await prisma.dataQualityIssue.count({
    where: { resolved: false },
  });

  const overall = emptyBucket("overall");
  const dayMap = new Map<string, CoverageBreakdownRow>();
  const cityMap = new Map<string, CoverageBreakdownRow>();
  const storeMap = new Map<string, CoverageBreakdownRow>();
  const kwMap = new Map<string, CoverageBreakdownRow>();

  for (const job of jobs) {
    const status = job.snapshot?.trustStatus ?? job.status;
    addStatus(overall, status);

    const dRow = dayMap.get(job.day) ?? emptyBucket(job.day);
    addStatus(dRow, status);
    dayMap.set(job.day, dRow);

    const cRow = cityMap.get(job.store.city) ?? emptyBucket(job.store.city);
    addStatus(cRow, status);
    cityMap.set(job.store.city, cRow);

    const sRow =
      storeMap.get(job.storeId) ?? emptyBucket(job.storeId, `${job.store.name} (${job.store.city})`);
    addStatus(sRow, status);
    storeMap.set(job.storeId, sRow);

    const kRow = kwMap.get(job.keyword) ?? emptyBucket(job.keyword);
    addStatus(kRow, status);
    kwMap.set(job.keyword, kRow);
  }

  return {
    expectedSnapshots: overall.expected,
    trustedSnapshots: overall.trusted,
    completeSnapshots: overall.complete,
    validEmptySnapshots: overall.validEmpty,
    partialSnapshots: overall.partial,
    failedSnapshots: overall.failed,
    invalidSnapshots: overall.invalid,
    pendingSnapshots: overall.pending,
    coveragePct: overall.coveragePct,
    unresolvedIssuesCount,
    byDay: [...dayMap.values()].sort((a, b) => a.key.localeCompare(b.key)),
    byCity: [...cityMap.values()].sort((a, b) => a.key.localeCompare(b.key)),
    byStore: [...storeMap.values()].sort((a, b) => a.key.localeCompare(b.key)),
    byKeyword: [...kwMap.values()].sort((a, b) => a.key.localeCompare(b.key)),
  };
}
