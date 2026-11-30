import { NextResponse } from "next/server";
import { prisma } from "@/server/database/prisma";

export async function GET() {
  try {
    const [storeCount, keywordCount, snapshotCount, latestRun] = await Promise.all([
      prisma.store.count(),
      prisma.keyword.count(),
      prisma.searchSnapshot.count(),
      prisma.crawlRun.findFirst({ orderBy: { startedAt: "desc" } }),
    ]);

    return NextResponse.json({
      ok: true,
      database: "connected",
      counts: {
        stores: storeCount,
        keywords: keywordCount,
        snapshots: snapshotCount,
      },
      latestCrawlRun: latestRun,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Database error";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
