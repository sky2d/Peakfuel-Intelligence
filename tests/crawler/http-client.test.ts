import { describe, expect, it, vi, afterEach } from "vitest";
import { fetchWithRetry, TokenBucketRateLimiter } from "@/server/crawler/http-client";

describe("Crawler HTTP Client Resilience", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("retries HTTP 429 and HTTP 500 and succeeds on 3rd attempt", async () => {
    let calls = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        calls += 1;
        if (calls === 1) {
          return new Response(JSON.stringify({ error: "rate_limited" }), {
            status: 429,
            headers: { "Retry-After": "0" },
          });
        }
        if (calls === 2) {
          return new Response(JSON.stringify({ error: "internal" }), { status: 500 });
        }
        return new Response(JSON.stringify({ ok: true }), { status: 200 });
      }),
    );

    const limiter = new TokenBucketRateLimiter(100, 100);
    const res = await fetchWithRetry("/health", {
      baseUrl: "http://127.0.0.1:8765",
      timeoutMs: 2000,
      maxRetries: 3,
      rateLimiter: limiter,
    });

    expect(res.ok).toBe(true);
    expect(res.attempts).toBe(3);
    expect(res.rateLimitHits).toBe(1);
    expect(res.retries).toBe(2);
  });

  it("stops after maxRetries on persistent 502", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("bad gateway", { status: 502 })),
    );

    const limiter = new TokenBucketRateLimiter(100, 100);
    const res = await fetchWithRetry("/v1/search", {
      baseUrl: "http://127.0.0.1:8765",
      timeoutMs: 2000,
      maxRetries: 1,
      rateLimiter: limiter,
    });

    expect(res.ok).toBe(false);
    expect(res.status).toBe(502);
    expect(res.attempts).toBe(2);
  });
});
