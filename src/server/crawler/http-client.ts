import { sleep } from "@/lib/utils";

export class TokenBucketRateLimiter {
  private tokens: number;
  private lastRefillMs: number;
  private readonly capacity: number;
  private readonly refillRatePerSec: number;
  private queue: Promise<void> = Promise.resolve();

  constructor(requestsPerSecond: number, burst?: number) {
    this.refillRatePerSec = Math.max(0.5, requestsPerSecond);
    this.capacity = Math.max(1, burst ?? Math.ceil(this.refillRatePerSec));
    this.tokens = this.capacity;
    this.lastRefillMs = Date.now();
  }

  async acquire(): Promise<void> {
    const next = this.queue.then(async () => {
      while (true) {
        const now = Date.now();
        const elapsedSec = (now - this.lastRefillMs) / 1000;
        this.tokens = Math.min(this.capacity, this.tokens + elapsedSec * this.refillRatePerSec);
        this.lastRefillMs = now;

        if (this.tokens >= 1) {
          this.tokens -= 1;
          return;
        }
        const waitMs = Math.ceil(((1 - this.tokens) / this.refillRatePerSec) * 1000);
        await sleep(Math.max(10, waitMs));
      }
    });
    this.queue = next.catch(() => undefined);
    return next;
  }
}

export interface HttpFetchResult {
  ok: boolean;
  status: number;
  bodyText: string;
  json: unknown | null;
  durationMs: number;
  attempts: number;
  rateLimitHits: number;
  retries: number;
  errorMessage?: string;
}

export interface HttpClientOptions {
  baseUrl: string;
  timeoutMs: number;
  maxRetries: number;
  rateLimiter: TokenBucketRateLimiter;
  onAttempt?: (info: {
    attempt: number;
    status: number | null;
    durationMs: number;
    errorMessage?: string;
  }) => Promise<void> | void;
}

export function computeBackoffMs(attempt: number, retryAfterHeader?: string | null): number {
  const baseMs = Math.min(16000, 400 * Math.pow(2, attempt - 1));
  const jitterMs = Math.floor(Math.random() * 300);
  if (retryAfterHeader) {
    const parsed = Number(retryAfterHeader);
    if (!Number.isNaN(parsed) && parsed > 0) {
      return Math.max(parsed * 1000 + jitterMs, baseMs);
    }
  }
  return baseMs + jitterMs;
}

export async function fetchWithRetry(
  path: string,
  options: HttpClientOptions,
): Promise<HttpFetchResult> {
  const url = `${options.baseUrl.replace(/\/$/, "")}${path}`;
  let rateLimitHits = 0;
  let retries = 0;

  for (let attempt = 1; attempt <= options.maxRetries + 1; attempt++) {
    await options.rateLimiter.acquire();
    const started = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeoutMs);

    try {
      const res = await fetch(url, {
        method: "GET",
        signal: controller.signal,
        headers: { Accept: "application/json" },
      });
      clearTimeout(timer);
      const durationMs = Date.now() - started;
      const bodyText = await res.text();

      let json: unknown | null = null;
      try {
        json = JSON.parse(bodyText);
      } catch {
        json = null;
      }

      if (options.onAttempt) {
        await options.onAttempt({
          attempt,
          status: res.status,
          durationMs,
          errorMessage: res.ok ? undefined : `HTTP ${res.status}`,
        });
      }

      if (res.status === 429) {
        rateLimitHits += 1;
        if (attempt <= options.maxRetries) {
          retries += 1;
          const waitMs = computeBackoffMs(attempt, res.headers.get("Retry-After"));
          await sleep(waitMs);
          continue;
        }
        return {
          ok: false,
          status: 429,
          bodyText,
          json,
          durationMs,
          attempts: attempt,
          rateLimitHits,
          retries,
          errorMessage: "Rate limited (429) after max retries",
        };
      }

      if (res.status === 500 || res.status === 502 || res.status === 503 || res.status === 504) {
        if (attempt <= options.maxRetries) {
          retries += 1;
          const waitMs = computeBackoffMs(attempt);
          await sleep(waitMs);
          continue;
        }
        return {
          ok: false,
          status: res.status,
          bodyText,
          json,
          durationMs,
          attempts: attempt,
          rateLimitHits,
          retries,
          errorMessage: `Upstream HTTP ${res.status} after max retries`,
        };
      }

      return {
        ok: res.ok,
        status: res.status,
        bodyText,
        json,
        durationMs,
        attempts: attempt,
        rateLimitHits,
        retries,
        errorMessage: res.ok ? undefined : `HTTP ${res.status}`,
      };
    } catch (err) {
      clearTimeout(timer);
      const durationMs = Date.now() - started;
      const msg = err instanceof Error ? err.message : String(err);

      if (options.onAttempt) {
        await options.onAttempt({
          attempt,
          status: null,
          durationMs,
          errorMessage: msg,
        });
      }

      if (attempt <= options.maxRetries) {
        retries += 1;
        const waitMs = computeBackoffMs(attempt);
        await sleep(waitMs);
        continue;
      }

      return {
        ok: false,
        status: 0,
        bodyText: "",
        json: null,
        durationMs,
        attempts: attempt,
        rateLimitHits,
        retries,
        errorMessage: `Network/timeout error: ${msg}`,
      };
    }
  }

  return {
    ok: false,
    status: 0,
    bodyText: "",
    json: null,
    durationMs: 0,
    attempts: options.maxRetries + 1,
    rateLimitHits,
    retries,
    errorMessage: "Exhausted retries",
  };
}
