import { SearchResponseSchema, type QuickShelfSearchResponse, type TrustStatus } from "@/types/quickshelf";

export const PAGE_SIZE = 8;
export const MAX_PAGES = 3;

export interface ValidationIssueInput {
  severity: "ERROR" | "WARNING";
  code: string;
  message: string;
  page?: number;
  rawSnippet?: string;
}

export interface PageValidationResult {
  valid: boolean;
  parsed: QuickShelfSearchResponse | null;
  issues: ValidationIssueInput[];
}

export function validateSearchPageResponse(
  rawJson: unknown,
  expected: { storeId: string; keyword: string; day: string; page: number },
): PageValidationResult {
  const issues: ValidationIssueInput[] = [];
  const parsedResult = SearchResponseSchema.safeParse(rawJson);

  if (!parsedResult.success) {
    issues.push({
      severity: "ERROR",
      code: "MALFORMED_200",
      page: expected.page,
      message: `Response failed schema validation: ${parsedResult.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ")}`,
      rawSnippet: JSON.stringify(rawJson),
    });
    return { valid: false, parsed: null, issues };
  }

  const data = parsedResult.data;

  if (data.store_id !== expected.storeId) {
    issues.push({
      severity: "ERROR",
      code: "WRONG_STORE",
      page: expected.page,
      message: `Expected store_id=${expected.storeId} but received store_id=${data.store_id}`,
      rawSnippet: JSON.stringify(rawJson).slice(0, 500),
    });
    return { valid: false, parsed: null, issues };
  }

  if (data.keyword !== expected.keyword) {
    issues.push({
      severity: "ERROR",
      code: "WRONG_KEYWORD",
      page: expected.page,
      message: `Expected keyword=${expected.keyword} but received keyword=${data.keyword}`,
    });
    return { valid: false, parsed: null, issues };
  }

  if (data.day !== expected.day) {
    issues.push({
      severity: "ERROR",
      code: "WRONG_DAY",
      page: expected.page,
      message: `Expected day=${expected.day} but received day=${data.day}`,
    });
    return { valid: false, parsed: null, issues };
  }

  if (data.page !== expected.page) {
    issues.push({
      severity: "ERROR",
      code: "WRONG_PAGE",
      page: expected.page,
      message: `Expected page=${expected.page} but received page=${data.page}`,
    });
    return { valid: false, parsed: null, issues };
  }

  // Check if total > 0 on page 1 but results is empty
  if (data.total > 0 && data.results.length === 0) {
    issues.push({
      severity: "ERROR",
      code: "EMPTY_RESULTS_WITH_NONZERO_TOTAL",
      page: expected.page,
      message: `total=${data.total} but results array is empty on page ${expected.page}`,
    });
    return { valid: false, parsed: null, issues };
  }

  // Check positions are unique and within expected range
  const seenPositions = new Set<number>();
  const seenProducts = new Set<string>();
  for (const item of data.results) {
    if (seenPositions.has(item.position)) {
      issues.push({
        severity: "ERROR",
        code: "DUPLICATE_POSITION",
        page: expected.page,
        message: `Duplicate position ${item.position} on page ${expected.page}`,
      });
      return { valid: false, parsed: null, issues };
    }
    seenPositions.add(item.position);

    if (seenProducts.has(item.product_id)) {
      issues.push({
        severity: "WARNING",
        code: "DUPLICATE_PRODUCT",
        page: expected.page,
        message: `Duplicate product_id=${item.product_id} within page ${expected.page}`,
      });
    }
    seenProducts.add(item.product_id);

    if (item.price > item.mrp) {
      issues.push({
        severity: "WARNING",
        code: "PRICE_ABOVE_MRP",
        page: expected.page,
        message: `Product ${item.product_id} has price (${item.price}) > mrp (${item.mrp})`,
      });
    }
  }

  return { valid: true, parsed: data, issues };
}

export function computeExpectedPages(total: number): number {
  if (total <= 0) return 1;
  return Math.min(MAX_PAGES, Math.ceil(total / PAGE_SIZE));
}

export function classifySnapshotTrust(params: {
  total: number;
  pagesCollected: number;
  hasBlockingErrors: boolean;
}): TrustStatus {
  if (params.hasBlockingErrors) return "INVALID";
  if (params.total === 0 && params.pagesCollected >= 1) return "VALID_EMPTY";
  const expectedPages = computeExpectedPages(params.total);
  if (params.pagesCollected >= expectedPages) return "COMPLETE";
  if (params.pagesCollected > 0) return "PARTIAL";
  return "PENDING";
}
