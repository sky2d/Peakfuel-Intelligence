"use client";

import { useEffect, useState, useCallback } from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Database,
  Eye,
  Megaphone,
  PackageCheck,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { DashboardAnalyticsPayload } from "@/server/analytics/types";
import { AskBox } from "@/components/chatbot/AskBox";

function DeltaBadge({ value, suffix = "pp" }: { value: number | null; suffix?: string }) {
  if (value === null) return <span className="text-xs text-slate-400">No prior cohort</span>;
  const positive = value >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-xs font-medium ${
        positive ? "text-emerald-700" : "text-rose-700"
      }`}
    >
      {positive ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
      {positive ? `+${value}` : value}
      {suffix} vs prior half
    </span>
  );
}

export function PeakfuelDashboard() {
  const [data, setData] = useState<DashboardAnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"keywords" | "stores" | "stock">("keywords");

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [city, setCity] = useState("");
  const [storeId, setStoreId] = useState("");
  const [keyword, setKeyword] = useState("");

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      if (city) params.set("city", city);
      if (storeId) params.set("storeId", storeId);
      if (keyword) params.set("keyword", keyword);

      const res = await fetch(`/api/analytics?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load analytics");
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, city, storeId, keyword]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const activeFilters = {
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    city: city || undefined,
    storeId: storeId || undefined,
    keyword: keyword || undefined,
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-slate-900">
                Peakfuel Intelligence
              </h1>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                QuickShelf Analytics
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Reporting date:{" "}
              <span className="font-medium text-slate-700">
                {data?.reportingDate ?? "—"}
              </span>{" "}
              · Latest snapshot:{" "}
              <span className="font-medium text-slate-700">
                {data?.latestAvailableSnapshot ?? "—"}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            {data && (
              <div
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                  data.coverage.isComplete
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-800"
                }`}
              >
                {data.coverage.isComplete ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <ShieldAlert className="h-3.5 w-3.5" />
                )}
                Coverage: {data.coverage.coveragePct}% ({data.coverage.trustedSnapshots}/
                {data.coverage.expectedSnapshots})
              </div>
            )}
            <button
              type="button"
              onClick={fetchAnalytics}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            <strong>Error loading dashboard:</strong> {error}
          </div>
        )}

        {/* Filters */}
        <section className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <div>
            <label className="block text-[11px] font-medium text-slate-500">Start Date</label>
            <select
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
            >
              <option value="">All ({data?.availableFilters.days[0] ?? "Start"})</option>
              {data?.availableFilters.days.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-500">End Date</label>
            <select
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
            >
              <option value="">
                Latest ({data?.latestAvailableSnapshot ?? "End"})
              </option>
              {data?.availableFilters.days.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-500">City</label>
            <select
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
                setStoreId("");
              }}
              className="mt-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
            >
              <option value="">All Cities</option>
              {data?.availableFilters.cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-500">Store</label>
            <select
              value={storeId}
              onChange={(e) => setStoreId(e.target.value)}
              className="mt-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
            >
              <option value="">All Stores</option>
              {data?.availableFilters.stores
                .filter((s) => !city || s.city === city)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.city})
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-500">Keyword</label>
            <select
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              className="mt-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
            >
              <option value="">All Keywords (Volume-Weighted)</option>
              {data?.availableFilters.keywords.map((k) => (
                <option key={k.keyword} value={k.keyword}>
                  {k.keyword} ({(k.monthlySearches / 1000).toFixed(1)}k/mo)
                </option>
              ))}
            </select>
          </div>
          {(startDate || endDate || city || storeId || keyword) && (
            <button
              type="button"
              onClick={() => {
                setStartDate("");
                setEndDate("");
                setCity("");
                setStoreId("");
                setKeyword("");
              }}
              className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200"
            >
              Reset Filters
            </button>
          )}
        </section>

        {/* Executive Insight */}
        {loading && !data ? (
          <div className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white p-5" />
        ) : (
          data && (
            <section className="rounded-xl border border-indigo-100 bg-gradient-to-r from-indigo-50/80 to-white p-5 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                    30-Second Executive Insight
                  </div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {data.executiveInsight.headline}
                  </h2>
                  <p className="text-xs text-slate-600">
                    Scope: {data.executiveInsight.affectedScope}
                  </p>
                  <ul className="mt-2 list-inside list-disc space-y-0.5 text-xs text-slate-700">
                    {data.executiveInsight.likelyContributors.map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                </div>
                <div className="max-w-sm rounded-lg border border-indigo-200 bg-white p-3 text-xs text-slate-700">
                  <div className="font-semibold text-indigo-800">Recommended Next Action</div>
                  <p className="mt-1">{data.executiveInsight.recommendedAction}</p>
                </div>
              </div>
            </section>
          )
        )}

        {/* KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {loading && !data ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white p-4"
              />
            ))
          ) : (
            data && (
              <>
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Organic First-Screen (1–8)</span>
                    <Eye className="h-4 w-4 text-indigo-600" />
                  </div>
                  <div className="mt-2 text-2xl font-bold text-slate-900">
                    {data.kpis.organicVisibilityPct !== null
                      ? `${data.kpis.organicVisibilityPct}%`
                      : "N/A"}
                  </div>
                  <div className="mt-1">
                    <DeltaBadge value={data.kpis.organicDeltaPp} />
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Sponsored First-Screen (1–8)</span>
                    <Megaphone className="h-4 w-4 text-amber-600" />
                  </div>
                  <div className="mt-2 text-2xl font-bold text-slate-900">
                    {data.kpis.sponsoredVisibilityPct !== null
                      ? `${data.kpis.sponsoredVisibilityPct}%`
                      : "N/A"}
                  </div>
                  <div className="mt-1 flex items-center justify-between">
                    <DeltaBadge value={data.kpis.sponsoredDeltaPp} />
                    {data.kpis.sponsoredDependencePct !== null && (
                      <span className="text-[11px] text-slate-500">
                        Dep: {data.kpis.sponsoredDependencePct}%
                      </span>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Stock Availability</span>
                    <PackageCheck className="h-4 w-4 text-emerald-600" />
                  </div>
                  <div className="mt-2 text-2xl font-bold text-slate-900">
                    {data.kpis.stockAvailabilityPct !== null
                      ? `${data.kpis.stockAvailabilityPct}%`
                      : "N/A"}
                  </div>
                  <div className="mt-1">
                    <DeltaBadge value={data.kpis.stockDeltaPp} />
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Trusted Data Coverage</span>
                    <Database className="h-4 w-4 text-slate-600" />
                  </div>
                  <div className="mt-2 text-2xl font-bold text-slate-900">
                    {data.coverage.coveragePct}%
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    {data.coverage.trustedSnapshots}/{data.coverage.expectedSnapshots} snapshots (
                    {data.coverage.failedSnapshots + data.coverage.invalidSnapshots} failed/invalid)
                  </div>
                </div>
              </>
            )
          )}
        </section>

        {/* Charts */}
        {data && (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-semibold text-slate-900">
                Daily Organic vs. Sponsored Visibility (%)
              </h3>
              <p className="text-xs text-slate-500">
                Search-volume weighted first-screen share across trusted snapshots
              </p>
              <div className="mt-4 h-64">
                {data.dailyTrend.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-slate-400">
                    No trend data available
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.dailyTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="day" tick={{ fontSize: 11 }} tickFormatter={(v) => v.slice(5)} />
                      <YAxis tick={{ fontSize: 11 }} unit="%" />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Line
                        type="monotone"
                        dataKey="organicVisibilityPct"
                        name="Organic %"
                        stroke="#4f46e5"
                        strokeWidth={2}
                        dot={{ r: 3 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="sponsoredVisibilityPct"
                        name="Sponsored %"
                        stroke="#d97706"
                        strokeWidth={2}
                        dot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-semibold text-slate-900">
                Competitor First-Screen Visibility (%)
              </h3>
              <p className="text-xs text-slate-500">
                Organic vs. Sponsored first-screen share by brand
              </p>
              <div className="mt-4 h-64">
                {data.competitorComparison.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-slate-400">
                    No competitor data available
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.competitorComparison}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="brand" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} unit="%" />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Bar
                        dataKey="organicVisibilityPct"
                        name="Organic %"
                        stackId="a"
                        fill="#4f46e5"
                      />
                      <Bar
                        dataKey="sponsoredVisibilityPct"
                        name="Sponsored %"
                        stackId="a"
                        fill="#f59e0b"
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Alerts & AI Ask-Box */}
        {data && (
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                <h2 className="text-sm font-semibold text-slate-900">Actionable Alerts</h2>
              </div>
              <div className="mt-3 space-y-2.5">
                {data.alerts.length === 0 ? (
                  <p className="text-xs text-slate-500">No active alerts for the current filters.</p>
                ) : (
                  data.alerts.map((a) => (
                    <div
                      key={a.id}
                      className={`rounded-lg border p-3 text-xs ${
                        a.severity === "high"
                          ? "border-rose-200 bg-rose-50/70 text-rose-900"
                          : a.severity === "medium"
                            ? "border-amber-200 bg-amber-50/70 text-amber-900"
                            : "border-slate-200 bg-slate-50 text-slate-800"
                      }`}
                    >
                      <div className="font-semibold">{a.title}</div>
                      <p className="mt-0.5 opacity-90">{a.detail}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              <AskBox filters={activeFilters} />
            </div>
          </section>
        )}

        {/* Drill-down Table */}
        {data && (
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <h2 className="text-sm font-semibold text-slate-900">Detailed Breakdown</h2>
              <div className="flex gap-1 rounded-lg bg-slate-100 p-1 text-xs font-medium">
                {(
                  [
                    ["keywords", "Keywords"],
                    ["stores", "Stores & Cities"],
                    ["stock", `Stock Issues (${data.stockIssues.length})`],
                  ] as const
                ).map(([tab, label]) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActiveTab(tab)}
                    className={`rounded-md px-3 py-1 transition ${
                      activeTab === tab
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              {activeTab === "keywords" && (
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2 pr-4">Keyword</th>
                      <th className="py-2 pr-4">Monthly Searches</th>
                      <th className="py-2 pr-4">Organic Vis %</th>
                      <th className="py-2 pr-4">Sponsored Vis %</th>
                      <th className="py-2 pr-4">Avg Org Rank</th>
                      <th className="py-2 pr-4">In-Stock %</th>
                      <th className="py-2 pr-4">Org Delta</th>
                      <th className="py-2">Coverage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.keywordPerformance.map((k) => (
                      <tr key={k.keyword} className="hover:bg-slate-50">
                        <td className="py-2 pr-4 font-medium text-slate-900">{k.keyword}</td>
                        <td className="py-2 pr-4">{k.monthlySearches.toLocaleString()}</td>
                        <td className="py-2 pr-4">
                          {k.organicVisibilityPct !== null ? `${k.organicVisibilityPct}%` : "N/A"}
                        </td>
                        <td className="py-2 pr-4">
                          {k.sponsoredVisibilityPct !== null ? `${k.sponsoredVisibilityPct}%` : "N/A"}
                        </td>
                        <td className="py-2 pr-4">
                          {k.avgOrganicRank !== null ? `#${k.avgOrganicRank}` : "—"}
                        </td>
                        <td className="py-2 pr-4">
                          {k.stockAvailabilityPct !== null ? `${k.stockAvailabilityPct}%` : "N/A"}
                        </td>
                        <td className="py-2 pr-4">
                          <DeltaBadge value={k.organicDeltaPp} />
                        </td>
                        <td className="py-2 text-slate-500">
                          {k.trustedSnapshots}/{k.expectedSnapshots}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {activeTab === "stores" && (
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2 pr-4">Store</th>
                      <th className="py-2 pr-4">City</th>
                      <th className="py-2 pr-4">Organic Vis %</th>
                      <th className="py-2 pr-4">Sponsored Vis %</th>
                      <th className="py-2 pr-4">In-Stock %</th>
                      <th className="py-2">Trusted Snapshots</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.storePerformance.map((s) => (
                      <tr key={s.storeId} className="hover:bg-slate-50">
                        <td className="py-2 pr-4 font-medium text-slate-900">
                          {s.storeName} ({s.storeId})
                        </td>
                        <td className="py-2 pr-4">{s.city}</td>
                        <td className="py-2 pr-4">
                          {s.organicVisibilityPct !== null ? `${s.organicVisibilityPct}%` : "N/A"}
                        </td>
                        <td className="py-2 pr-4">
                          {s.sponsoredVisibilityPct !== null ? `${s.sponsoredVisibilityPct}%` : "N/A"}
                        </td>
                        <td className="py-2 pr-4">
                          {s.stockAvailabilityPct !== null ? `${s.stockAvailabilityPct}%` : "N/A"}
                        </td>
                        <td className="py-2 text-slate-500">
                          {s.trustedSnapshots}/{s.expectedSnapshots}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {activeTab === "stock" && (
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2 pr-4">Day</th>
                      <th className="py-2 pr-4">Product</th>
                      <th className="py-2 pr-4">Store</th>
                      <th className="py-2 pr-4">City</th>
                      <th className="py-2 pr-4">Keyword</th>
                      <th className="py-2">Position</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.stockIssues.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-4 text-center text-slate-500">
                          No out-of-stock Peakfuel appearances in the selected range.
                        </td>
                      </tr>
                    ) : (
                      data.stockIssues.map((i, idx) => (
                        <tr key={`${i.productId}-${i.storeId}-${i.day}-${idx}`} className="hover:bg-slate-50">
                          <td className="py-2 pr-4">{i.day}</td>
                          <td className="py-2 pr-4 font-medium text-slate-900">{i.title}</td>
                          <td className="py-2 pr-4">{i.storeName}</td>
                          <td className="py-2 pr-4">{i.city}</td>
                          <td className="py-2 pr-4">{i.keyword}</td>
                          <td className="py-2">
                            #{i.position} {i.sponsored ? "(Sponsored)" : "(Organic)"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              )}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
