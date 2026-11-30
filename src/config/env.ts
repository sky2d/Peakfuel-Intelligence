import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1).default("file:./dev.db"),
  QUICKSHELF_BASE_URL: z.string().url().default("http://127.0.0.1:8765"),
  CRAWLER_CONCURRENCY: z.coerce.number().int().min(1).max(20).default(4),
  CRAWLER_REQUESTS_PER_SECOND: z.coerce.number().min(0.5).max(50).default(8),
  CRAWLER_MAX_RETRIES: z.coerce.number().int().min(0).max(20).default(5),
  CRAWLER_TIMEOUT_MS: z.coerce.number().int().min(1000).max(60000).default(12000),
  CRAWL_START_DATE: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).default("2026-11-01"),
  CRAWL_END_DATE: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).default("2026-11-14"),
  TARGET_BRAND: z.string().min(1).default("Peakfuel"),
  OPENAI_API_KEY: z.string().optional().default(""),
  OPENAI_BASE_URL: z.string().optional().default(""),
  OPENAI_MODEL: z.string().optional().default("gpt-4o-mini"),
});

export type AppEnv = z.infer<typeof envSchema>;

let cachedEnv: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (!cachedEnv) {
    cachedEnv = envSchema.parse(process.env);
  }
  return cachedEnv;
}
