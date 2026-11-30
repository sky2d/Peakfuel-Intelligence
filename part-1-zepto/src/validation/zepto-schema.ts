import { z } from "zod";

export const ZeptoCsvRowSchema = z.object({
  locality: z.string().min(1),
  keyword: z.string().min(1),
  position: z.number().int().min(1),
  product: z.string().min(1),
  brand: z.string(),
  sponsored: z.enum(["yes", "no"]),
  price: z.union([z.number(), z.literal("")]),
  "in stock": z.enum(["yes", "no", ""]),
  "units available": z.union([z.number().int().nonnegative(), z.literal("")]),
  store_id: z.string(),
  crawled_at: z.string().min(1),
});

export type ZeptoCsvRow = z.infer<typeof ZeptoCsvRowSchema>;

export const ZEPTO_CSV_HEADERS = [
  "locality",
  "keyword",
  "position",
  "product",
  "brand",
  "sponsored",
  "price",
  "in stock",
  "units available",
  "store_id",
  "crawled_at",
] as const;

export function extractZeptoGridItems(searchJson: unknown): Array<Record<string, unknown>> {
  const root = searchJson as Record<string, unknown> | null;
  if (!root || !Array.isArray(root.layout)) return [];

  const collected: Array<Record<string, unknown>> = [];
  for (const widget of root.layout as Array<Record<string, unknown>>) {
    if (widget.widgetId !== "PRODUCT_GRID") continue;
    const data = widget.data as Record<string, unknown> | undefined;
    const resolver = data?.resolver as Record<string, unknown> | undefined;
    const resolverData = resolver?.data as Record<string, unknown> | undefined;
    const items = resolverData?.items;
    if (Array.isArray(items)) {
      for (const item of items) {
        if (item && typeof item === "object" && "productResponse" in item) {
          collected.push(item as Record<string, unknown>);
        }
      }
    }
  }
  return collected;
}

function detectSponsored(raw: Record<string, unknown>, pr: Record<string, unknown>): boolean {
  if (raw.isSponsored === true || raw.sponsored === true || pr.isSponsored === true) {
    return true;
  }
  const meta = pr.meta as Record<string, unknown> | undefined;
  if (meta && Array.isArray(meta.tags)) {
    for (const t of meta.tags as Array<Record<string, unknown>>) {
      if (String(t?.type ?? "").toUpperCase() === "SPONSORED") return true;
    }
  }
  const tagsV2 = meta?.tagsV2 as Record<string, Record<string, unknown>> | undefined;
  if (tagsV2 && typeof tagsV2 === "object") {
    for (const tag of Object.values(tagsV2)) {
      if (String(tag?.tagType ?? "").toUpperCase() === "SPONSORED") return true;
    }
  }
  return false;
}

export function normalizeZeptoItem(params: {
  locality: string;
  keyword: string;
  position: number;
  storeId: string;
  crawledAt: string;
  raw: Record<string, unknown>;
}): ZeptoCsvRow {
  const pr = (params.raw.productResponse as Record<string, unknown> | undefined) ?? params.raw;
  const product = (pr.product as Record<string, unknown> | undefined) ?? pr;
  const variant = (pr.productVariant as Record<string, unknown> | undefined) ?? {};

  const name = String(product.name ?? pr.name ?? "").trim() || "Unknown Product";
  const brand = String(product.brand ?? pr.brand ?? "").trim();

  const isSponsored = detectSponsored(params.raw, pr);

  // Zepto prices (discountedSellingPrice, sellingPrice, mrp) are in paise (e.g. 5100 => Rs 51)
  const rawPrice =
    pr.discountedSellingPrice ?? pr.sellingPrice ?? variant.sellingPrice ?? params.raw.price;
  const price =
    typeof rawPrice === "number" && Number.isFinite(rawPrice)
      ? Number((rawPrice / 100).toFixed(2))
      : "";

  const outOfStock = pr.outOfStock ?? variant.outOfStock;
  const inStockFlag = pr.inStock ?? params.raw.inStock;
  const inStock: "yes" | "no" | "" =
    typeof outOfStock === "boolean"
      ? outOfStock
        ? "no"
        : "yes"
      : typeof inStockFlag === "boolean"
        ? inStockFlag
          ? "yes"
          : "no"
        : "";

  const rawUnits = pr.availableQuantity ?? variant.availableQuantity ?? params.raw.unitsAvailable;
  const unitsAvailable =
    typeof rawUnits === "number" && Number.isInteger(rawUnits) && rawUnits >= 0 ? rawUnits : "";

  const resolvedStoreId = String(pr.storeId ?? params.storeId ?? "").trim();

  const rawPos = params.raw.position;
  const pos =
    typeof rawPos === "number" && Number.isInteger(rawPos) && rawPos >= 0
      ? rawPos + 1
      : params.position;

  return ZeptoCsvRowSchema.parse({
    locality: params.locality,
    keyword: params.keyword,
    position: pos,
    product: name,
    brand,
    sponsored: isSponsored ? "yes" : "no",
    price,
    "in stock": inStock,
    "units available": unitsAvailable,
    store_id: resolvedStoreId,
    crawled_at: params.crawledAt,
  });
}
