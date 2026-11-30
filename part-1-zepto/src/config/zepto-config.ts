export interface ZeptoLocality {
  locality: string;
  pincode: string;
  latitude: number;
  longitude: number;
  storeId?: string;
}

export const ZEPTO_LOCALITIES: ZeptoLocality[] = [
  {
    locality: "Koramangala 5th Block, Bengaluru — 560095",
    pincode: "560095",
    latitude: 12.9352,
    longitude: 77.6245,
    storeId: process.env.ZEPTO_STORE_560095 || "",
  },
  {
    locality: "Whitefield, ITPL Main Road, Bengaluru — 560066",
    pincode: "560066",
    latitude: 12.985,
    longitude: 77.7362,
    storeId: process.env.ZEPTO_STORE_560066 || "",
  },
  {
    locality: "Yelahanka New Town, Bengaluru — 560064",
    pincode: "560064",
    latitude: 13.1007,
    longitude: 77.5963,
    storeId: process.env.ZEPTO_STORE_560064 || "",
  },
];

export const ZEPTO_KEYWORDS: string[] = [
  "protein bar",
  "peanut butter",
  "greek yogurt",
  "cold coffee",
  "energy drink",
  "dark chocolate",
  "muesli",
  "ice cream",
  "chips",
  "paneer",
];

// Selected target brand: spans multiple tracked categories (protein bar, peanut butter, dark chocolate, muesli, cold coffee).
export const ZEPTO_TARGET_BRAND = "The Whole Truth";

export function getZeptoConfig() {
  return {
    layoutEndpoint:
      process.env.ZEPTO_LAYOUT_ENDPOINT ||
      "https://bff-gateway.zepto.com/user-search-service/api/v1/config/layout/",
    searchEndpoint:
      process.env.ZEPTO_SEARCH_ENDPOINT ||
      "https://bff-gateway.zepto.com/user-search-service/api/v3/search",
    cookie: process.env.ZEPTO_COOKIE || "",
    xsrfToken: process.env.ZEPTO_XSRF_TOKEN || "",
    csrfSecret: process.env.ZEPTO_CSRF_SECRET || "",
    requestsPerSecond: Number(process.env.ZEPTO_RPS || "1.5"),
    maxRetries: Number(process.env.ZEPTO_MAX_RETRIES || "3"),
    timeoutMs: Number(process.env.ZEPTO_TIMEOUT_MS || "12000"),
  };
}
