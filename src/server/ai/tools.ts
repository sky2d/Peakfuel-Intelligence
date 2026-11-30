import { z } from "zod";
import type { ChatCompletionTool } from "openai/resources/chat/completions";
import { getDashboardAnalytics } from "@/server/analytics/engine";
import { getDatasetCoverage } from "@/server/validation/coverage";

export const BaseFilterArgsSchema = z.object({
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .describe("Start date YYYY-MM-DD"),
  endDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .describe("End date YYYY-MM-DD"),
  city: z.string().min(1).optional().describe("Filter by city name"),
  storeId: z.string().min(1).optional().describe("Filter by store_id e.g. S01"),
  keyword: z.string().min(1).optional().describe("Filter by search keyword"),
});

export type BaseFilterArgs = z.infer<typeof BaseFilterArgsSchema>;

export const AI_TOOL_DEFINITIONS: ChatCompletionTool[] = [
  {
    type: "function",
    function: {
      name: "get_visibility_summary",
      description:
        "Get Peakfuel organic and sponsored first-screen (positions 1-8) visibility, sponsored dependence, stock availability, period deltas, and coverage.",
      parameters: {
        type: "object",
        properties: {
          startDate: { type: "string", description: "YYYY-MM-DD" },
          endDate: { type: "string", description: "YYYY-MM-DD" },
          city: { type: "string" },
          storeId: { type: "string" },
          keyword: { type: "string" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_visibility_trend",
      description:
        "Get daily organic visibility, sponsored visibility, stock availability, and coverage across the date range.",
      parameters: {
        type: "object",
        properties: {
          startDate: { type: "string", description: "YYYY-MM-DD" },
          endDate: { type: "string", description: "YYYY-MM-DD" },
          city: { type: "string" },
          storeId: { type: "string" },
          keyword: { type: "string" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_keyword_performance",
      description:
        "Get keyword-level organic/sponsored visibility, monthly search volume, average organic rank, and period delta.",
      parameters: {
        type: "object",
        properties: {
          startDate: { type: "string" },
          endDate: { type: "string" },
          city: { type: "string" },
          storeId: { type: "string" },
          keyword: { type: "string" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_store_performance",
      description: "Get store-level organic visibility, sponsored visibility, and stock availability.",
      parameters: {
        type: "object",
        properties: {
          startDate: { type: "string" },
          endDate: { type: "string" },
          city: { type: "string" },
          storeId: { type: "string" },
          keyword: { type: "string" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_city_performance",
      description: "Compare city-level organic visibility, sponsored visibility, and stock availability.",
      parameters: {
        type: "object",
        properties: {
          startDate: { type: "string" },
          endDate: { type: "string" },
          keyword: { type: "string" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_competitor_comparison",
      description:
        "Compare Peakfuel against competitor brands on organic visibility, sponsored visibility, first-screen share, and period delta.",
      parameters: {
        type: "object",
        properties: {
          startDate: { type: "string" },
          endDate: { type: "string" },
          city: { type: "string" },
          storeId: { type: "string" },
          keyword: { type: "string" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_stock_availability",
      description: "Get overall Peakfuel in-stock availability percentage and period delta.",
      parameters: {
        type: "object",
        properties: {
          startDate: { type: "string" },
          endDate: { type: "string" },
          city: { type: "string" },
          storeId: { type: "string" },
          keyword: { type: "string" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_stock_issues",
      description:
        "List out-of-stock Peakfuel product appearances with store, city, keyword, day, and position.",
      parameters: {
        type: "object",
        properties: {
          startDate: { type: "string" },
          endDate: { type: "string" },
          city: { type: "string" },
          storeId: { type: "string" },
          keyword: { type: "string" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_data_coverage",
      description:
        "Get dataset trust and coverage breakdown (COMPLETE, VALID_EMPTY, PARTIAL, FAILED, INVALID, PENDING) by day, city, store, and keyword.",
      parameters: {
        type: "object",
        properties: {
          startDate: { type: "string" },
          endDate: { type: "string" },
          city: { type: "string" },
          storeId: { type: "string" },
          keyword: { type: "string" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_performance_alerts",
      description:
        "Get prioritized actionable alerts (visibility drops, high-volume keyword losses, competitor gains, stockouts, data quality warnings).",
      parameters: {
        type: "object",
        properties: {
          startDate: { type: "string" },
          endDate: { type: "string" },
          city: { type: "string" },
          storeId: { type: "string" },
          keyword: { type: "string" },
        },
      },
    },
  },
];

export async function executeAnalyticsTool(
  name: string,
  rawArgs: unknown,
): Promise<{ ok: boolean; data: unknown }> {
  const parsed = BaseFilterArgsSchema.safeParse(rawArgs ?? {});
  if (!parsed.success) {
    return {
      ok: false,
      data: { error: "Invalid tool arguments", details: parsed.error.flatten() },
    };
  }
  const filters = parsed.data;

  switch (name) {
    case "get_visibility_summary": {
      const a = await getDashboardAnalytics(filters);
      return {
        ok: true,
        data: {
          reportingDate: a.reportingDate,
          dateRange: a.dateRange,
          targetBrand: a.targetBrand,
          kpis: a.kpis,
          coverage: a.coverage,
          executiveInsight: a.executiveInsight,
        },
      };
    }
    case "get_visibility_trend": {
      const a = await getDashboardAnalytics(filters);
      return {
        ok: true,
        data: { reportingDate: a.reportingDate, coverage: a.coverage, dailyTrend: a.dailyTrend },
      };
    }
    case "get_keyword_performance": {
      const a = await getDashboardAnalytics(filters);
      return {
        ok: true,
        data: {
          reportingDate: a.reportingDate,
          coverage: a.coverage,
          keywordPerformance: a.keywordPerformance,
        },
      };
    }
    case "get_store_performance": {
      const a = await getDashboardAnalytics(filters);
      return {
        ok: true,
        data: {
          reportingDate: a.reportingDate,
          coverage: a.coverage,
          storePerformance: a.storePerformance,
        },
      };
    }
    case "get_city_performance": {
      const a = await getDashboardAnalytics(filters);
      return {
        ok: true,
        data: {
          reportingDate: a.reportingDate,
          coverage: a.coverage,
          cityPerformance: a.cityPerformance,
        },
      };
    }
    case "get_competitor_comparison": {
      const a = await getDashboardAnalytics(filters);
      return {
        ok: true,
        data: {
          reportingDate: a.reportingDate,
          coverage: a.coverage,
          competitorComparison: a.competitorComparison,
        },
      };
    }
    case "get_stock_availability": {
      const a = await getDashboardAnalytics(filters);
      return {
        ok: true,
        data: {
          reportingDate: a.reportingDate,
          coverage: a.coverage,
          stockAvailabilityPct: a.kpis.stockAvailabilityPct,
          stockDeltaPp: a.kpis.stockDeltaPp,
        },
      };
    }
    case "get_stock_issues": {
      const a = await getDashboardAnalytics(filters);
      return {
        ok: true,
        data: {
          reportingDate: a.reportingDate,
          coverage: a.coverage,
          totalIssues: a.stockIssues.length,
          stockIssues: a.stockIssues.slice(0, 25),
        },
      };
    }
    case "get_data_coverage": {
      const cov = await getDatasetCoverage(filters);
      return { ok: true, data: cov };
    }
    case "get_performance_alerts": {
      const a = await getDashboardAnalytics(filters);
      return {
        ok: true,
        data: {
          reportingDate: a.reportingDate,
          coverage: a.coverage,
          alerts: a.alerts,
        },
      };
    }
    default:
      return { ok: false, data: { error: `Unknown tool: ${name}` } };
  }
}
