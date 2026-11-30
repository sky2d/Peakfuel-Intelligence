import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDatasetCoverage } from "@/server/validation/coverage";

const QuerySchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  city: z.string().min(1).optional(),
  storeId: z.string().min(1).optional(),
  keyword: z.string().min(1).optional(),
});

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const parsed = QuerySchema.safeParse({
    startDate: sp.get("startDate") || undefined,
    endDate: sp.get("endDate") || undefined,
    city: sp.get("city") || undefined,
    storeId: sp.get("storeId") || undefined,
    keyword: sp.get("keyword") || undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const coverage = await getDatasetCoverage(parsed.data);
    return NextResponse.json(coverage);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Coverage query failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
