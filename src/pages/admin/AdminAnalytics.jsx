import React, { useState, useEffect, useCallback } from "react";
import {
  Activity,
  AlignCenter,
  ArrowRight,
  Clock,
  Columns3,
  Eye,
  Filter,
  Globe,
  Monitor,
  MousePointerClick,
  RefreshCw,
  ShoppingBag,
  TrendingUp,
  Users,
  AlertTriangle,
  Gauge,
} from "lucide-react";

const SHORT_STAGE_LABELS = {
  landing_viewed: "Landing",
  catalog_viewed: "Catalog",
  product_viewed: "Product",
  cart_item_added: "Add Bag",
  checkout_started: "Checkout",
  payment_initiated: "Payment",
  order_completed: "Order",
};

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const formatDuration = (sec) => {
  const s = Math.round(Number(sec) || 0);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}m ${rem}s`;
};

const vitalBadgeClass = (metric, val) => {
  if (val === null || val === undefined) return "bg-neutral-50 text-neutral-500 border-neutral-200";
  const thresholds = {
    LCP: [2500, 4000],
    INP: [200, 500],
    CLS: [0.1, 0.25],
    TTFB: [800, 1800],
  };
  const [good, poor] = thresholds[metric] || [1000, 3000];
  if (val <= good) return "bg-emerald-50/70 text-emerald-700 border-emerald-200";
  if (val <= poor) return "bg-amber-50/70 text-amber-700 border-amber-200";
  return "bg-red-50/70 text-red-700 border-red-200";
};

const formatVitalValue = (metric, val) => {
  if (val === null || val === undefined) return "—";
  if (metric === "CLS") return String(val);
  return `${val} ms`;
};

const AdminAnalytics = () => {
  const [days, setDays] = useState(30);
  const [funnelView, setFunnelView] = useState("columns");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState({
    overview: null,
    funnel: null,
    pages: null,
    products: null,
    acquisition: null,
    telemetry: null,
    live: null,
  });

  const fetchAll = useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setError("");

    const token = localStorage.getItem("token");
    const headers = { Authorization: `Bearer ${token}` };
    const endpoints = [
      ["overview", `/api/admin/analytics/overview?days=${days}`],
      ["funnel", `/api/admin/analytics/funnel?days=${days}`],
      ["pages", `/api/admin/analytics/pages?days=${days}`],
      ["products", `/api/admin/analytics/products?days=${days}`],
      ["acquisition", `/api/admin/analytics/acquisition?days=${days}`],
      ["telemetry", `/api/admin/analytics/telemetry?days=${days}`],
      ["live", `/api/admin/analytics/live?minutes=15`],
    ];

    try {
      const results = await Promise.all(
        endpoints.map(async ([key, url]) => {
          const res = await fetch(`${API_BASE_URL}${url}`, { headers });
          if (!res.ok) throw new Error(`Failed to fetch ${key} (${res.status})`);
          return [key, await res.json()];
        })
      );
      setData(Object.fromEntries(results));
    } catch (err) {
      console.error("Analytics fetch error:", err);
      setError(err?.message || "Failed to load analytics");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [days]);

  useEffect(() => {
    fetchAll(false);
  }, [fetchAll]);

  const { overview, funnel, pages, products, acquisition, telemetry, live } = data;
  const maxFunnelSessions = Math.max(...(funnel?.steps?.map((s) => s.sessions) || [1]), 1);
  const dailyTrend = overview?.daily_trend || [];
  const maxDailyVisitors = Math.max(...dailyTrend.map((d) => d.visitors), 1);

  return (
    <div className="space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-3 border-b border-neutral-200">
        <div>
          <h1 className="text-base font-semibold text-neutral-950 tracking-tight">
            Analytics
          </h1>
          <p className="text-[11px] text-neutral-500 mt-0.5">
            Conversion funnel, session engagement, acquisition, and telemetry
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="bg-white border border-neutral-200 px-2.5 py-1 rounded-md flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[11px] font-medium text-neutral-700 tabular-nums">
              {live?.active_visitors ?? 0} online
            </span>
          </div>

          <div className="bg-neutral-100 p-0.5 rounded-md flex gap-0.5 border border-neutral-200">
            {[
              { label: "7D", value: 7 },
              { label: "30D", value: 30 },
              { label: "90D", value: 90 },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setDays(opt.value)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                  days === opt.value
                    ? "bg-neutral-900 text-white"
                    : "text-neutral-600 hover:text-neutral-900"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => fetchAll(true)}
            disabled={refreshing}
            className="bg-white border border-neutral-200 hover:bg-neutral-50 text-neutral-800 px-2.5 py-1 rounded-md text-[11px] font-medium flex items-center gap-1 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={12} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-[11px] font-medium">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {loading ? (
          [...Array(6)].map((_, i) => (
            <div key={i} className="bg-white h-20 rounded-lg border border-neutral-200 animate-pulse" />
          ))
        ) : (
          <>
            <div className="bg-white p-3.5 rounded-lg border border-neutral-200">
              <p className="text-[10px] font-medium text-neutral-500 uppercase tracking-wider flex items-center justify-between">
                <span>Visitors</span>
                <Users size={12} className="text-neutral-400" />
              </p>
              <p className="text-lg font-semibold text-neutral-950 mt-1 tabular-nums">
                {(overview?.unique_visitors ?? 0).toLocaleString("en-IN")}
              </p>
              <p className="text-[10px] text-neutral-400 mt-0.5">Unique IDs</p>
            </div>

            <div className="bg-white p-3.5 rounded-lg border border-neutral-200">
              <p className="text-[10px] font-medium text-neutral-500 uppercase tracking-wider flex items-center justify-between">
                <span>Sessions</span>
                <Activity size={12} className="text-neutral-400" />
              </p>
              <p className="text-lg font-semibold text-neutral-950 mt-1 tabular-nums">
                {(overview?.total_sessions ?? 0).toLocaleString("en-IN")}
              </p>
              <p className="text-[10px] text-neutral-400 mt-0.5">30m windows</p>
            </div>

            <div className="bg-white p-3.5 rounded-lg border border-neutral-200">
              <p className="text-[10px] font-medium text-neutral-500 uppercase tracking-wider flex items-center justify-between">
                <span>Pageviews</span>
                <Eye size={12} className="text-neutral-400" />
              </p>
              <p className="text-lg font-semibold text-neutral-950 mt-1 tabular-nums">
                {(overview?.total_pageviews ?? 0).toLocaleString("en-IN")}
              </p>
              <p className="text-[10px] text-neutral-400 mt-0.5">Route views</p>
            </div>

            <div className="bg-white p-3.5 rounded-lg border border-neutral-200">
              <p className="text-[10px] font-medium text-neutral-500 uppercase tracking-wider flex items-center justify-between">
                <span>Conv. Rate</span>
                <TrendingUp size={12} className="text-neutral-400" />
              </p>
              <p className="text-lg font-semibold text-emerald-700 mt-1 tabular-nums">
                {overview?.conversion_rate ?? 0}%
              </p>
              <p className="text-[10px] text-neutral-400 mt-0.5">
                {overview?.converted_sessions ?? 0} orders
              </p>
            </div>

            <div className="bg-white p-3.5 rounded-lg border border-neutral-200">
              <p className="text-[10px] font-medium text-neutral-500 uppercase tracking-wider flex items-center justify-between">
                <span>Bounce</span>
                <MousePointerClick size={12} className="text-neutral-400" />
              </p>
              <p className="text-lg font-semibold text-neutral-950 mt-1 tabular-nums">
                {overview?.bounce_rate ?? 0}%
              </p>
              <p className="text-[10px] text-neutral-400 mt-0.5">Single-page</p>
            </div>

            <div className="bg-white p-3.5 rounded-lg border border-neutral-200">
              <p className="text-[10px] font-medium text-neutral-500 uppercase tracking-wider flex items-center justify-between">
                <span>Avg Time</span>
                <Clock size={12} className="text-neutral-400" />
              </p>
              <p className="text-lg font-semibold text-neutral-950 mt-1 tabular-nums">
                {formatDuration(overview?.avg_session_duration_sec)}
              </p>
              <p className="text-[10px] text-neutral-400 mt-0.5">
                {formatDuration(overview?.avg_page_time_sec)} / page
              </p>
            </div>
          </>
        )}
      </div>

      {/* Funnel + Friction */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white p-4 rounded-lg border border-neutral-200 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
              <div>
                <h3 className="text-xs font-semibold text-neutral-900 flex items-center gap-1.5">
                  <Filter size={13} className="text-neutral-500" /> Purchase Conversion Funnel
                </h3>
                <p className="text-[11px] text-neutral-500">
                  Stage-by-stage session retention and drop-off
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-semibold text-neutral-900 bg-neutral-100 px-2.5 py-1 rounded-md border border-neutral-200 tabular-nums">
                  ₹{(overview?.total_revenue ?? 0).toLocaleString("en-IN")} revenue
                </span>
                <div className="bg-neutral-100 p-0.5 rounded-md flex gap-0.5 border border-neutral-200">
                  <button
                    type="button"
                    onClick={() => setFunnelView("columns")}
                    title="Column funnel view"
                    className={`p-1 rounded transition-colors cursor-pointer ${
                      funnelView === "columns"
                        ? "bg-neutral-900 text-white"
                        : "text-neutral-500 hover:text-neutral-900"
                    }`}
                  >
                    <Columns3 size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setFunnelView("tapered")}
                    title="Tapered stage view"
                    className={`p-1 rounded transition-colors cursor-pointer ${
                      funnelView === "tapered"
                        ? "bg-neutral-900 text-white"
                        : "text-neutral-500 hover:text-neutral-900"
                    }`}
                  >
                    <AlignCenter size={12} />
                  </button>
                </div>
              </div>
            </div>

            {(() => {
              const steps = funnel?.steps || [];
              if (steps.length === 0) {
                return (
                  <div className="h-44 flex items-center justify-center text-[11px] text-neutral-400 bg-neutral-50 rounded-md border border-neutral-200">
                    No funnel events recorded yet
                  </div>
                );
              }

              if (funnelView === "columns") {
                return (
                  <div className="bg-neutral-50/70 rounded-md border border-neutral-200 p-3 overflow-x-auto">
                    <div className="min-w-[540px] grid grid-cols-7 gap-2 relative">
                      {steps.map((step, idx) => {
                        const prevStep = idx > 0 ? steps[idx - 1] : null;
                        const heightPct = step.sessions > 0
                          ? Math.max(6, Math.round((step.sessions / maxFunnelSessions) * 100))
                          : 0;
                        const prevHeightPct = prevStep && prevStep.sessions > 0
                          ? Math.max(6, Math.round((prevStep.sessions / maxFunnelSessions) * 100))
                          : 0;
                        const dropCount = prevStep ? Math.max(0, prevStep.sessions - step.sessions) : 0;
                        const hasDropZone = prevStep && prevStep.sessions > step.sessions;
                        const shortLabel = SHORT_STAGE_LABELS[step.key] || step.label;

                        return (
                          <div key={step.key} className="flex flex-col group relative">
                            {/* Stage Header */}
                            <div className="mb-2">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[9px] font-semibold text-neutral-400 font-mono">
                                  0{idx + 1}
                                </span>
                                {idx > 0 && prevStep.sessions > 0 && (
                                  <span className="text-[9px] font-medium text-neutral-500 flex items-center gap-0.5 tabular-nums">
                                    <ArrowRight size={8} className="text-neutral-400" />
                                    {step.step_conversion_pct}%
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] font-semibold text-neutral-900 truncate mt-0.5" title={step.label}>
                                {shortLabel}
                              </p>
                              <div className="flex items-baseline gap-1 mt-0.5 tabular-nums">
                                <span className="text-sm font-semibold text-neutral-950">
                                  {step.overall_conversion_pct}%
                                </span>
                                <span className="text-[10px] text-neutral-500">
                                  ({step.sessions})
                                </span>
                              </div>
                            </div>

                            {/* Hover Tooltip */}
                            <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute top-12 left-1/2 -translate-x-1/2 bg-neutral-950 text-white text-[10px] px-2 py-1 rounded shadow-md pointer-events-none z-20 whitespace-nowrap">
                              <p className="font-semibold">{step.label}: {step.sessions} sessions</p>
                              {prevStep && prevStep.sessions > 0 && (
                                <p className="text-neutral-300">
                                  Step: {step.step_conversion_pct}% • Dropped: {dropCount}
                                </p>
                              )}
                            </div>

                            {/* Visual Column Bar with Drop-off Ghost Zone */}
                            <div className="relative h-32 bg-white rounded border border-neutral-200 flex items-end overflow-hidden p-1">
                              {/* Gridlines */}
                              <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-neutral-100 pointer-events-none" />
                              <div className="absolute inset-x-0 top-1/4 border-t border-dashed border-neutral-100 pointer-events-none" />

                              <div className="w-full h-full flex flex-col justify-end relative">
                                {/* Lost volume indicator */}
                                {hasDropZone && (
                                  <div
                                    style={{ height: `${Math.max(0, prevHeightPct - heightPct)}%` }}
                                    className="w-full bg-neutral-100 border-t border-dashed border-neutral-300 rounded-t-xs transition-all duration-500 flex items-center justify-center"
                                  >
                                    {prevHeightPct - heightPct >= 18 && (
                                      <span className="text-[9px] font-medium text-red-600 tabular-nums">
                                        -{step.drop_off_pct}%
                                      </span>
                                    )}
                                  </div>
                                )}

                                {/* Retained bar */}
                                {heightPct > 0 ? (
                                  <div
                                    style={{ height: `${heightPct}%` }}
                                    className="w-full bg-neutral-900 group-hover:bg-neutral-800 rounded-xs transition-all duration-500"
                                  />
                                ) : (
                                  <div className="w-full h-[2px] bg-neutral-200 rounded-full" />
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              }

              // Tapered centered horizontal funnel view
              return (
                <div className="bg-neutral-50/70 rounded-md border border-neutral-200 p-3 space-y-2">
                  {steps.map((step, idx) => {
                    const prevStep = idx > 0 ? steps[idx - 1] : null;
                    const widthPct = step.sessions > 0
                      ? Math.max(8, Math.round((step.sessions / maxFunnelSessions) * 100))
                      : 0;
                    const showDrop = prevStep && prevStep.sessions > 0 && step.drop_off_pct > 0;

                    return (
                      <div key={step.key} className="grid grid-cols-12 items-center gap-2 text-[11px]">
                        <div className="col-span-4 sm:col-span-3 flex items-center gap-1.5 min-w-0">
                          <span className="w-4 h-4 rounded bg-white text-neutral-600 font-semibold text-[9px] flex items-center justify-center border border-neutral-200 shrink-0">
                            {idx + 1}
                          </span>
                          <span className="font-medium text-neutral-800 truncate">{step.label}</span>
                        </div>

                        <div className="col-span-5 sm:col-span-6 h-5 bg-white rounded border border-neutral-200 flex items-center justify-center px-1 overflow-hidden">
                          {widthPct > 0 ? (
                            <div
                              style={{ width: `${widthPct}%` }}
                              className="h-3 rounded-xs bg-neutral-900 transition-all duration-500"
                            />
                          ) : (
                            <div className="w-8 h-[2px] bg-neutral-200 rounded-full" />
                          )}
                        </div>

                        <div className="col-span-3 text-right tabular-nums whitespace-nowrap">
                          <span className="font-semibold text-neutral-950">{step.sessions}</span>
                          <span className="text-neutral-400 ml-1">({step.overall_conversion_pct}%)</span>
                          {showDrop && (
                            <span className="text-red-600 ml-1 hidden sm:inline text-[10px]">
                              -{step.drop_off_pct}%
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>

          {/* Funnel Insight Footer */}
          {(() => {
            const steps = funnel?.steps || [];
            const first = steps[0];
            const last = steps[steps.length - 1];
            let worstDrop = null;
            for (let i = 1; i < steps.length; i++) {
              const prev = steps[i - 1];
              const curr = steps[i];
              if (prev.sessions > 0) {
                const lost = prev.sessions - curr.sessions;
                if (!worstDrop || lost > worstDrop.lost) {
                  worstDrop = {
                    from: SHORT_STAGE_LABELS[prev.key] || prev.label,
                    to: SHORT_STAGE_LABELS[curr.key] || curr.label,
                    pct: curr.drop_off_pct,
                    lost,
                  };
                }
              }
            }
            return (
              <div className="mt-3 pt-2.5 border-t border-neutral-200 grid grid-cols-3 gap-2 text-[11px]">
                <div>
                  <span className="text-[10px] text-neutral-400 block">Overall Conversion</span>
                  <span className="font-semibold text-neutral-950 tabular-nums">
                    {last?.overall_conversion_pct ?? 0}%
                    <span className="text-neutral-400 font-normal ml-1">
                      ({last?.sessions ?? 0}/{first?.sessions ?? 0})
                    </span>
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-neutral-400 block">Biggest Drop-off</span>
                  <span className="font-semibold text-neutral-950 truncate block">
                    {worstDrop && worstDrop.lost > 0
                      ? `${worstDrop.from} → ${worstDrop.to} (-${worstDrop.pct}%)`
                      : "None"}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-neutral-400 block">Completed Orders</span>
                  <span className="font-semibold text-emerald-700 tabular-nums">
                    {last?.sessions ?? 0}
                  </span>
                </div>
              </div>
            );
          })()}
        </div>

        {/* Checkout Friction */}
        <div className="bg-white p-4 rounded-lg border border-neutral-200">
          <h3 className="text-xs font-semibold text-neutral-900 flex items-center gap-1.5">
            <ShoppingBag size={13} className="text-neutral-500" /> Checkout Friction & Auth
          </h3>
          <p className="text-[11px] text-neutral-500 mb-3">
            Micro-events inside cart & payment modal
          </p>
          <div className="divide-y divide-neutral-100 text-[11px]">
            {[
              ["Cart Views", funnel?.friction?.cart_viewed ?? 0, "text-neutral-900"],
              ["Addresses Saved", funnel?.friction?.address_saved ?? 0, "text-neutral-900"],
              ["Coupons Applied", funnel?.friction?.coupon_applied ?? 0, "text-emerald-700"],
              ["Coupons Failed", funnel?.friction?.coupon_failed ?? 0, "text-amber-600"],
              ["Payment Dismissed", funnel?.friction?.payment_dismissed ?? 0, "text-amber-600"],
              ["Payment Failed", funnel?.friction?.payment_failed ?? 0, "text-red-600"],
              ["Logins", funnel?.friction?.login_completed ?? 0, "text-neutral-900"],
              ["Signups", funnel?.friction?.signup_completed ?? 0, "text-neutral-900"],
            ].map(([label, val, cls]) => (
              <div key={label} className="py-1.5 flex justify-between items-center">
                <span className="text-neutral-600">{label}</span>
                <span className={`font-semibold tabular-nums ${cls}`}>{val}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Daily Traffic + Acquisition */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white p-4 rounded-lg border border-neutral-200">
          <h3 className="text-xs font-semibold text-neutral-900">Daily Visitors</h3>
          <p className="text-[11px] text-neutral-500 mb-3">Unique visitors per day</p>
          <div className="bg-neutral-50 rounded-md p-3.5 border border-neutral-200/80 min-h-[155px] flex flex-col justify-end">
            {dailyTrend.length > 0 ? (
              <div className="flex items-end gap-1.5 h-28 pt-3 overflow-x-auto">
                {dailyTrend.map((d) => {
                  const pct = Math.max(8, Math.round((d.visitors / maxDailyVisitors) * 100));
                  return (
                    <div key={d.date} className="flex-1 min-w-[18px] flex flex-col items-center gap-1 group relative">
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-7 bg-neutral-950 text-white text-[10px] font-medium px-2 py-0.5 rounded pointer-events-none z-10 whitespace-nowrap">
                        {d.date}: {d.visitors} visitors • {d.orders} orders
                      </div>
                      <div className="w-full max-w-[22px] bg-neutral-200/70 rounded-t h-24 flex items-end overflow-hidden">
                        <div
                          style={{ height: `${pct}%` }}
                          className="w-full rounded-t bg-neutral-900 transition-all duration-500"
                        />
                      </div>
                      <span className="text-[9px] font-medium text-neutral-500">
                        {d.date.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-center text-[11px] text-neutral-400 py-6">
                No traffic recorded in this period yet.
              </p>
            )}
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-neutral-200 space-y-4">
          <div>
            <h3 className="text-xs font-semibold text-neutral-900 flex items-center gap-1.5 mb-2">
              <Monitor size={13} className="text-neutral-500" /> Devices
            </h3>
            <div className="space-y-1.5 text-[11px]">
              {(acquisition?.devices || []).map((dev) => (
                <div key={dev.name} className="flex justify-between items-center">
                  <span className="capitalize text-neutral-600">{dev.name}</span>
                  <span className="font-semibold text-neutral-950 tabular-nums">{dev.count}</span>
                </div>
              ))}
              {(!acquisition?.devices || acquisition.devices.length === 0) && (
                <p className="text-neutral-400">No device data yet</p>
              )}
            </div>
          </div>

          <div className="border-t border-neutral-200 pt-3">
            <h3 className="text-xs font-semibold text-neutral-900 flex items-center gap-1.5 mb-2">
              <Globe size={13} className="text-neutral-500" /> Top Referrers
            </h3>
            <div className="space-y-1.5 text-[11px]">
              {(acquisition?.referrers || []).slice(0, 5).map((ref) => (
                <div key={ref.name} className="flex justify-between items-center gap-2">
                  <span className="text-neutral-600 truncate">{ref.name}</span>
                  <span className="font-semibold text-neutral-950 shrink-0 tabular-nums">
                    {ref.sessions} ({ref.orders})
                  </span>
                </div>
              ))}
              {(!acquisition?.referrers || acquisition.referrers.length === 0) && (
                <p className="text-neutral-400">No referrer data yet</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Product Funnel & Top Pages */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white p-4 rounded-lg border border-neutral-200">
          <h3 className="text-xs font-semibold text-neutral-900">Product Funnel</h3>
          <p className="text-[11px] text-neutral-500 mb-3">Views → Add to Bag → Purchases</p>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] text-left">
              <thead className="text-[10px] uppercase tracking-wider text-neutral-400 border-b border-neutral-200 bg-neutral-50">
                <tr>
                  <th className="py-2 px-2.5 font-medium">Product</th>
                  <th className="py-2 px-2 font-medium text-right">Views</th>
                  <th className="py-2 px-2 font-medium text-right">Cart</th>
                  <th className="py-2 px-2 font-medium text-right">V→C</th>
                  <th className="py-2 px-2.5 font-medium text-right">Sold</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {(products?.products || []).slice(0, 10).map((p) => (
                  <tr key={p.product_id} className="hover:bg-neutral-50">
                    <td className="py-2 px-2.5 font-medium text-neutral-900 max-w-[160px] truncate">
                      {p.name}
                    </td>
                    <td className="py-2 px-2 text-right text-neutral-600 tabular-nums">{p.views}</td>
                    <td className="py-2 px-2 text-right text-neutral-600 tabular-nums">{p.add_to_cart}</td>
                    <td className="py-2 px-2 text-right font-medium text-neutral-900 tabular-nums">
                      {p.view_to_cart_pct}%
                    </td>
                    <td className="py-2 px-2.5 text-right font-semibold text-emerald-700 tabular-nums">
                      {p.purchases}
                    </td>
                  </tr>
                ))}
                {(!products?.products || products.products.length === 0) && (
                  <tr>
                    <td colSpan={5} className="py-5 text-center text-neutral-400">
                      No product interactions tracked yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-neutral-200">
          <h3 className="text-xs font-semibold text-neutral-900">Page Engagement</h3>
          <p className="text-[11px] text-neutral-500 mb-3">Active time & scroll depth by route</p>
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] text-left">
              <thead className="text-[10px] uppercase tracking-wider text-neutral-400 border-b border-neutral-200 bg-neutral-50">
                <tr>
                  <th className="py-2 px-2.5 font-medium">Path</th>
                  <th className="py-2 px-2 font-medium text-right">Views</th>
                  <th className="py-2 px-2 font-medium text-right">Time</th>
                  <th className="py-2 px-2 font-medium text-right">Scroll</th>
                  <th className="py-2 px-2.5 font-medium text-right">Exits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {(pages?.pages || []).slice(0, 10).map((pg) => (
                  <tr key={pg.path} className="hover:bg-neutral-50">
                    <td className="py-2 px-2.5 font-medium text-neutral-900 max-w-[160px] truncate font-mono">
                      {pg.path}
                    </td>
                    <td className="py-2 px-2 text-right text-neutral-600 tabular-nums">{pg.views}</td>
                    <td className="py-2 px-2 text-right text-neutral-600 tabular-nums">
                      {formatDuration(pg.avg_time_sec)}
                    </td>
                    <td className="py-2 px-2 text-right font-medium text-neutral-900 tabular-nums">
                      {pg.avg_scroll_pct}%
                    </td>
                    <td className="py-2 px-2.5 text-right text-neutral-500 tabular-nums">{pg.exits}</td>
                  </tr>
                ))}
                {(!pages?.pages || pages.pages.length === 0) && (
                  <tr>
                    <td colSpan={5} className="py-5 text-center text-neutral-400">
                      No page engagement recorded yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Web Vitals, Errors & Live Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white p-4 rounded-lg border border-neutral-200 space-y-4">
          <div>
            <h3 className="text-xs font-semibold text-neutral-900 flex items-center gap-1.5">
              <Gauge size={13} className="text-neutral-500" /> Core Web Vitals (p75)
            </h3>
            <p className="text-[11px] text-neutral-500 mb-2.5">Real-user performance metrics</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {["LCP", "INP", "CLS", "TTFB"].map((m) => {
                const info = telemetry?.vitals?.[m] || { p75: null, samples: 0 };
                return (
                  <div
                    key={m}
                    className={`p-2.5 rounded-md border text-center ${vitalBadgeClass(m, info.p75)}`}
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-wider">{m}</p>
                    <p className="text-sm font-semibold mt-0.5 tabular-nums">
                      {formatVitalValue(m, info.p75)}
                    </p>
                    <p className="text-[9px] opacity-75">{info.samples} samples</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t border-neutral-200 pt-3">
            <h4 className="text-xs font-semibold text-neutral-900 flex items-center gap-1.5 mb-2">
              <AlertTriangle size={13} className="text-amber-500" /> Errors ({telemetry?.error_count ?? 0})
            </h4>
            <div className="space-y-1.5 max-h-36 overflow-y-auto text-[11px]">
              {(telemetry?.recent_errors || []).slice(0, 6).map((er, i) => (
                <div key={i} className="p-2 rounded bg-red-50/70 border border-red-200">
                  <div className="flex justify-between font-semibold text-red-800">
                    <span>{er.event_name}</span>
                    <span className="font-mono">{er.path}</span>
                  </div>
                  <p className="text-red-700 truncate mt-0.5">{er.message}</p>
                </div>
              ))}
              {(!telemetry?.recent_errors || telemetry.recent_errors.length === 0) && (
                <p className="text-neutral-400">No client or API errors recorded</p>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-neutral-200">
          <h3 className="text-xs font-semibold text-neutral-900 flex items-center gap-1.5">
            <Activity size={13} className="text-neutral-500" /> Live Event Stream
          </h3>
          <p className="text-[11px] text-neutral-500 mb-2.5">
            Latest 25 captured events
          </p>
          <div className="divide-y divide-neutral-100 max-h-60 overflow-y-auto text-[11px]">
            {(live?.recent_events || []).map((ev, idx) => (
              <div key={idx} className="py-1.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-medium text-neutral-900">{ev.event_name}</span>
                  <span className="text-neutral-400 ml-1.5 font-mono text-[10px]">{ev.path}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-600 border border-neutral-200 font-medium">
                    {ev.source}
                  </span>
                  <span className="text-[10px] text-neutral-400 tabular-nums">
                    {ev.server_ts ? new Date(ev.server_ts).toLocaleTimeString() : ""}
                  </span>
                </div>
              </div>
            ))}
            {(!live?.recent_events || live.recent_events.length === 0) && (
              <p className="text-neutral-400 py-5 text-center">No events captured yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminAnalytics;
