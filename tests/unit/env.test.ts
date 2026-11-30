import { describe, expect, it } from "vitest";
import { enumerateDateRange } from "@/lib/utils";
import { getEnv } from "@/config/env";

describe("Environment & Utilities", () => {
  it("loads default environment configuration safely", () => {
    const env = getEnv();
    expect(env.QUICKSHELF_BASE_URL).toBe("http://127.0.0.1:8765");
    expect(env.TARGET_BRAND).toBe("Peakfuel");
    expect(env.CRAWLER_CONCURRENCY).toBeGreaterThan(0);
  });

  it("enumerates the 14-day November 2026 range", () => {
    const days = enumerateDateRange("2026-11-01", "2026-11-14");
    expect(days).toHaveLength(14);
    expect(days[0]).toBe("2026-11-01");
    expect(days[13]).toBe("2026-11-14");
  });
});
