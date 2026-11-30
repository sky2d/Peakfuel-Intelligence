import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { getZeptoConfig, type ZeptoLocality } from "../config/zepto-config";

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

export class ZeptoHttpClient {
  private lastRequestAt = 0;

  async throttle(): Promise<void> {
    const cfg = getZeptoConfig();
    const minIntervalMs = Math.ceil(1000 / Math.max(0.2, cfg.requestsPerSecond));
    const elapsed = Date.now() - this.lastRequestAt;
    if (elapsed < minIntervalMs) {
      await sleep(minIntervalMs - elapsed);
    }
    this.lastRequestAt = Date.now();
  }

  private buildHeaders(storeId?: string): Record<string, string> {
    const cfg = getZeptoConfig();
    const requestId = crypto.randomUUID();
    const headers: Record<string, string> = {
      accept: "application/json, text/plain, */*",
      "content-type": "application/json",
      app_sub_platform: "WEB",
      app_version: "18.2.11",
      appversion: "18.2.11",
      auth_from_cookie: "true",
      auth_revamp_flow: "v2",
      origin: "https://www.zepto.com",
      platform: "WEB",
      referer: "https://www.zepto.com/",
      request_id: requestId,
      requestid: requestId,
      tenant: "ZEPTO",
      "user-agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    };
    if (storeId) {
      headers["store_id"] = storeId;
      headers["storeid"] = storeId;
      headers["store_ids"] = storeId;
    }
    if (cfg.cookie) headers["cookie"] = cfg.cookie;
    if (cfg.xsrfToken) headers["x-xsrf-token"] = cfg.xsrfToken;
    if (cfg.csrfSecret) headers["x-csrf-secret"] = cfg.csrfSecret;
    return headers;
  }

  async requestWithRetry(
    url: string,
    init: RequestInit,
  ): Promise<{ status: number; text: string; json: unknown | null }> {
    const cfg = getZeptoConfig();
    for (let attempt = 1; attempt <= cfg.maxRetries + 1; attempt++) {
      await this.throttle();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);
      try {
        const res = await fetch(url, { ...init, signal: controller.signal });
        clearTimeout(timer);
        const text = await res.text();
        let json: unknown | null = null;
        try {
          json = JSON.parse(text);
        } catch {
          json = null;
        }
        if ((res.status === 429 || res.status >= 500) && attempt <= cfg.maxRetries) {
          const retryAfter = Number(res.headers.get("Retry-After") || "0");
          const backoffMs = Math.max(retryAfter * 1000, 1000 * Math.pow(2, attempt - 1));
          await sleep(backoffMs + Math.floor(Math.random() * 300));
          continue;
        }
        return { status: res.status, text, json };
      } catch (err) {
        clearTimeout(timer);
        if (attempt > cfg.maxRetries) throw err;
        await sleep(1000 * Math.pow(2, attempt - 1));
      }
    }
    throw new Error("Exhausted retries");
  }

  async resolveStoreId(
    loc: ZeptoLocality,
  ): Promise<{ storeId: string | null; status: number; raw: string }> {
    if (loc.storeId) {
      return { storeId: loc.storeId, status: 200, raw: "env" };
    }
    const cfg = getZeptoConfig();
    const url = `${cfg.layoutEndpoint}?latitude=${loc.latitude}&longitude=${loc.longitude}&page_type=HOME&version=v2&show_new_eta_banner=true`;
    const res = await this.requestWithRetry(url, {
      method: "GET",
      headers: this.buildHeaders(),
    });
    const obj = res.json as Record<string, unknown> | null;
    const storeId =
      (obj?.storeId as string | undefined) ??
      ((obj?.store as Record<string, unknown> | undefined)?.id as string | undefined) ??
      null;
    return { storeId, status: res.status, raw: res.text };
  }

  async searchProducts(params: {
    query: string;
    storeId: string;
    pageNumber?: number;
    userSessionId?: string;
  }): Promise<{ status: number; json: unknown | null; raw: string }> {
    const cfg = getZeptoConfig();
    const res = await this.requestWithRetry(cfg.searchEndpoint, {
      method: "POST",
      headers: this.buildHeaders(params.storeId),
      body: JSON.stringify({
        query: params.query,
        pageNumber: params.pageNumber ?? 0,
        intentId: crypto.randomUUID(),
        mode: "AUTOSUGGEST",
        userSessionId: params.userSessionId ?? crypto.randomUUID(),
      }),
    });
    return { status: res.status, json: res.json, raw: res.text };
  }
}

export async function saveRawZeptoResponse(fileName: string, payload: unknown): Promise<void> {
  const dir = path.resolve(process.cwd(), "part-1-zepto", "raw-responses");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, fileName), JSON.stringify(payload, null, 2), "utf8");
}
