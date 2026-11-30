import { z } from "zod";

export const StoreSchema = z.object({
  store_id: z.string().min(1),
  name: z.string().min(1),
  city: z.string().min(1),
  lat: z.number(),
  lng: z.number(),
});

export const StoresResponseSchema = z.object({
  stores: z.array(StoreSchema),
});

export const KeywordSchema = z.object({
  keyword: z.string().min(1),
  monthly_searches: z.number().int().nonnegative(),
});

export const KeywordsResponseSchema = z.object({
  keywords: z.array(KeywordSchema),
});

export const SearchResultItemSchema = z.object({
  position: z.number().int().min(1),
  product_id: z.string().min(1),
  title: z.string().min(1),
  brand: z.string().min(1),
  price: z.number().nonnegative(),
  mrp: z.number().nonnegative(),
  in_stock: z.boolean(),
  sponsored: z.boolean(),
});

export const SearchResponseSchema = z.object({
  store_id: z.string().min(1),
  keyword: z.string().min(1),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  page: z.number().int().min(1),
  total: z.number().int().nonnegative(),
  has_next: z.boolean(),
  results: z.array(SearchResultItemSchema),
});

export type QuickShelfStore = z.infer<typeof StoreSchema>;
export type QuickShelfKeyword = z.infer<typeof KeywordSchema>;
export type QuickShelfSearchItem = z.infer<typeof SearchResultItemSchema>;
export type QuickShelfSearchResponse = z.infer<typeof SearchResponseSchema>;

export type TrustStatus =
  | "COMPLETE"
  | "VALID_EMPTY"
  | "PARTIAL"
  | "FAILED"
  | "INVALID"
  | "PENDING";
