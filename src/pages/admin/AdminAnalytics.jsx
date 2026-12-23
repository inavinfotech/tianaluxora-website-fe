import React, { useState, useEffect, useCallback } from "react";
import {
  Activity,
  BarChart3,
  Clock,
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

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const formatDuration = (sec) => {
  const s = Math.round(Number(sec) || 0);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}m ${rem}s`;
};

const vitalBadgeClass = (metric, val) => {
  if (val === null || val === undefined) return "bg-slate-100 text-slate-500 border-slate-200";
  const thresholds = {
    LCP: [2500, 4000],
    INP: [200, 500],
    CLS: [0.1, 0.25],
    TTFB: [800, 1800],
  };
  const [good, poor] = thresholds[metric] || [1000, 3000];
  if (val <= good) return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (val <= poor) return "bg-amber-50 text-amber-700 border-amber-200";
  return "bg-rose-50 text-rose-700 border-rose-200";
};

const formatVitalValue = (metric, val) => {
  if (val === null || val === undefined) return "—";
  if (metric === "CLS") return String(val);
  return `${val} ms`;
};

const AdminAnalytics = () => {
  const [days, setDays] = useState(30);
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
    <div className="space-y-6 font-sans">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-sans font-extrabold text-[#83254e] tracking-tight flex items-center gap-2">
            <BarChart3 size={22} /> Website & Funnel Analytics
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            First-party conversion funnel, engagement depth, acquisition, and telemetry
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Live Indicator */}
          <div className="bg-white border border-emerald-200 px-3 py-1.5 rounded-xl flex items-center gap-2 shadow-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-xs font-bold text-slate-700">
              {live?.active_visitors ?? 0} live
            </span>
          </div>

          {/* Date Range */}
          <div className="bg-slate-100 p-1 rounded-xl flex gap-1">
            {[
              { label: "7D", value: 7 },
              { label: "30D", value: 30 },
              { label: "90D", value: 90 },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setDays(opt.value)}
                style={{
                  backgroundColor: days === opt.value ? "#83254e" : "transparent",
                  color: days === opt.value ? "#ffffff" : "#475569",
                }}
                className="px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer"
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => fetchAll(true)}
            disabled={refreshing}
            className="bg-white border border-slate-200 hover:border-[#83254e]/40 text-[#83254e] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
          >
            <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {loading ? (
          [...Array(6)].map((_, i) => (
            <div key={i} className="bg-white h-28 rounded-2xl border border-slate-100 animate-pulse" />
          ))
        ) : (
          <>
            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <Users size={12} /> Visitors
              </p>
              <h3 className="text-xl font-extrabold text-[#83254e] mt-1.5">
                {(overview?.unique_visitors ?? 0).toLocaleString("en-IN")}
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">Unique anonymous IDs</p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <Activity size={12} /> Sessions
              </p>
              <h3 className="text-xl font-extrabold text-[#83254e] mt-1.5">
                {(overview?.total_sessions ?? 0).toLocaleString("en-IN")}
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">30-min session windows</p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <Eye size={12} /> Pageviews
              </p>
              <h3 className="text-xl font-extrabold text-[#83254e] mt-1.5">
                {(overview?.total_pageviews ?? 0).toLocaleString("en-IN")}
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">Storefront route hits</p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <TrendingUp size={12} /> Conv. Rate
              </p>
              <h3 className="text-xl font-extrabold text-emerald-700 mt-1.5">
                {overview?.conversion_rate ?? 0}%
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">
                {overview?.converted_sessions ?? 0} converted sessions
              </p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <MousePointerClick size={12} /> Bounce Rate
              </p>
              <h3 className="text-xl font-extrabold text-[#83254e] mt-1.5">
                {overview?.bounce_rate ?? 0}%
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">Single-page sessions</p>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-xs">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                <Clock size={12} /> Avg Duration
              </p>
              <h3 className="text-xl font-extrabold text-[#83254e] mt-1.5">
                {formatDuration(overview?.avg_session_duration_sec)}
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">
                {formatDuration(overview?.avg_page_time_sec)} active / page
              </p>
            </div>
          </>
        )}
      </div>

      {/* Funnel + Friction */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-base font-bold text-[#83254e] flex items-center gap-2">
                <Filter size={17} /> Purchase Conversion Funnel
              </h3>
              <p className="text-xs text-slate-400">
                Session-deduplicated progression and step-by-step drop-off
              </p>
            </div>
            <span className="text-xs font-bold text-[#83254e] bg-[#fcf5f8] px-3 py-1 rounded-full border border-[#83254e]/10">
              ₹{(overview?.total_revenue ?? 0).toLocaleString("en-IN")} tracked revenue
            </span>
          </div>

          <div className="space-y-3.5">
            {(funnel?.steps || []).map((step, idx) => {
              const widthPct = Math.max(4, Math.round((step.sessions / maxFunnelSessions) * 100));
              return (
                <div key={step.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-[#fcf5f8] text-[#83254e] font-bold text-[10px] flex items-center justify-center border border-[#83254e]/15">
                        {idx + 1}
                      </span>
                      <span className="font-bold text-slate-800">{step.label}</span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px]">
                      <span className="font-extrabold text-[#83254e]">
                        {step.sessions} sessions
                      </span>
                      {idx > 0 && (
                        <span className="text-slate-500 font-semibold">
                          {step.step_conversion_pct}% step
                          <span className="text-rose-500 ml-1">(-{step.drop_off_pct}%)</span>
                        </span>
                      )}
                      <span className="text-slate-400 font-medium hidden sm:inline">
                        {step.overall_conversion_pct}% total
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      style={{
                        width: `${step.sessions > 0 ? widthPct : 0}%`,
                        background: "linear-gradient(90deg, #83254e 0%, #d97398 100%)",
                      }}
                      className="h-full rounded-full transition-all duration-500"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Checkout Friction & Micro-Conversions */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-[#83254e] flex items-center gap-2 mb-1">
              <ShoppingBag size={17} /> Checkout Friction & Auth
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Drop-off signals inside cart & Razorpay checkout
            </p>
            <div className="divide-y divide-slate-100 text-xs">
              {[
                ["Cart Drawer / Page Views", funnel?.friction?.cart_viewed ?? 0, "text-slate-800"],
                ["Addresses Saved", funnel?.friction?.address_saved ?? 0, "text-slate-800"],
                ["Coupons Applied", funnel?.friction?.coupon_applied ?? 0, "text-emerald-700"],
                ["Coupons Failed", funnel?.friction?.coupon_failed ?? 0, "text-amber-600"],
                ["Payment Modal Dismissed", funnel?.friction?.payment_dismissed ?? 0, "text-amber-600"],
                ["Payment Failures", funnel?.friction?.payment_failed ?? 0, "text-rose-600"],
                ["Customer Logins", funnel?.friction?.login_completed ?? 0, "text-[#83254e]"],
                ["New Signups", funnel?.friction?.signup_completed ?? 0, "text-[#83254e]"],
              ].map(([label, val, cls]) => (
                <div key={label} className="py-2.5 flex justify-between items-center">
                  <span className="text-slate-600 font-medium">{label}</span>
                  <span className={`font-extrabold ${cls}`}>{val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Daily Traffic Trend + Acquisition */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
          <h3 className="text-base font-bold text-[#83254e] mb-1">Daily Visitors & Orders</h3>
          <p className="text-xs text-slate-400 mb-4">Daily unique visitors over selected window</p>
          <div className="bg-[#fcf5f8] rounded-2xl p-5 border border-slate-100 min-h-[190px] flex flex-col justify-end">
            {dailyTrend.length > 0 ? (
              <div className="flex items-end gap-1.5 sm:gap-2 h-36 pt-4 overflow-x-auto">
                {dailyTrend.map((d) => {
                  const pct = Math.max(8, Math.round((d.visitors / maxDailyVisitors) * 100));
                  return (
                    <div key={d.date} className="flex-1 min-w-[20px] flex flex-col items-center gap-1.5 group relative">
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-9 bg-slate-800 text-white text-[10px] font-bold px-2 py-1 rounded shadow-md pointer-events-none z-10 whitespace-nowrap">
                        {d.date}: {d.visitors} visitors • {d.orders} orders
                      </div>
                      <div className="w-full max-w-[28px] bg-slate-200/70 rounded-t-lg h-28 flex items-end overflow-hidden">
                        <div
                          style={{ height: `${pct}%`, backgroundColor: "#83254e" }}
                          className="w-full rounded-t-lg transition-all duration-500"
                        />
                      </div>
                      <span className="text-[9px] font-bold text-slate-400">
                        {d.date.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-center text-xs text-slate-400 italic py-8">
                No traffic recorded in this period yet.
              </p>
            )}
          </div>
        </div>

        {/* Devices & Referrers */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-5">
          <div>
            <h3 className="text-sm font-bold text-[#83254e] flex items-center gap-2 mb-3">
              <Monitor size={16} /> Devices & Browsers
            </h3>
            <div className="space-y-2 text-xs">
              {(acquisition?.devices || []).map((dev) => (
                <div key={dev.name} className="flex justify-between items-center">
                  <span className="capitalize text-slate-600 font-medium">{dev.name}</span>
                  <span className="font-bold text-[#83254e]">{dev.count}</span>
                </div>
              ))}
              {(!acquisition?.devices || acquisition.devices.length === 0) && (
                <p className="text-slate-400 italic">No device data yet</p>
              )}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-sm font-bold text-[#83254e] flex items-center gap-2 mb-3">
              <Globe size={16} /> Top Referrers
            </h3>
            <div className="space-y-2 text-xs">
              {(acquisition?.referrers || []).slice(0, 5).map((ref) => (
                <div key={ref.name} className="flex justify-between items-center gap-2">
                  <span className="text-slate-600 font-medium truncate">{ref.name}</span>
                  <span className="font-bold text-[#83254e] shrink-0">
                    {ref.sessions} ({ref.orders} ord)
                  </span>
                </div>
              ))}
              {(!acquisition?.referrers || acquisition.referrers.length === 0) && (
                <p className="text-slate-400 italic">No referrer data yet</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Product Funnel & Top Pages */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
          <h3 className="text-base font-bold text-[#83254e] mb-1">Product Funnel Performance</h3>
          <p className="text-xs text-slate-400 mb-4">Views → Add to Bag → Purchases</p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[10px] uppercase tracking-wider text-slate-400 border-b border-slate-100">
                <tr>
                  <th className="py-2 pr-2">Product</th>
                  <th className="py-2 px-2 text-right">Views</th>
                  <th className="py-2 px-2 text-right">Cart</th>
                  <th className="py-2 px-2 text-right">V→C %</th>
                  <th className="py-2 pl-2 text-right">Sold</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(products?.products || []).slice(0, 10).map((p) => (
                  <tr key={p.product_id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-2 font-bold text-slate-800 max-w-[160px] truncate">
                      {p.name}
                    </td>
                    <td className="py-2.5 px-2 text-right text-slate-600">{p.views}</td>
                    <td className="py-2.5 px-2 text-right text-slate-600">{p.add_to_cart}</td>
                    <td className="py-2.5 px-2 text-right font-semibold text-[#83254e]">
                      {p.view_to_cart_pct}%
                    </td>
                    <td className="py-2.5 pl-2 text-right font-bold text-emerald-700">
                      {p.purchases}
                    </td>
                  </tr>
                ))}
                {(!products?.products || products.products.length === 0) && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-400 italic">
                      No product interactions tracked yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
          <h3 className="text-base font-bold text-[#83254e] mb-1">Page Engagement & Scroll Depth</h3>
          <p className="text-xs text-slate-400 mb-4">Top pages with active time & scroll depth</p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-[10px] uppercase tracking-wider text-slate-400 border-b border-slate-100">
                <tr>
                  <th className="py-2 pr-2">Path</th>
                  <th className="py-2 px-2 text-right">Views</th>
                  <th className="py-2 px-2 text-right">Avg Time</th>
                  <th className="py-2 px-2 text-right">Scroll</th>
                  <th className="py-2 pl-2 text-right">Exits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(pages?.pages || []).slice(0, 10).map((pg) => (
                  <tr key={pg.path} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-2 font-bold text-[#83254e] max-w-[160px] truncate">
                      {pg.path}
                    </td>
                    <td className="py-2.5 px-2 text-right text-slate-600">{pg.views}</td>
                    <td className="py-2.5 px-2 text-right text-slate-600">
                      {formatDuration(pg.avg_time_sec)}
                    </td>
                    <td className="py-2.5 px-2 text-right font-semibold text-slate-700">
                      {pg.avg_scroll_pct}%
                    </td>
                    <td className="py-2.5 pl-2 text-right text-slate-500">{pg.exits}</td>
                  </tr>
                ))}
                {(!pages?.pages || pages.pages.length === 0) && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-400 italic">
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
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs space-y-5">
          <div>
            <h3 className="text-base font-bold text-[#83254e] flex items-center gap-2 mb-1">
              <Gauge size={17} /> Core Web Vitals (p75)
            </h3>
            <p className="text-xs text-slate-400 mb-3">Real-user performance telemetry</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {["LCP", "INP", "CLS", "TTFB"].map((m) => {
                const info = telemetry?.vitals?.[m] || { p75: null, samples: 0 };
                return (
                  <div
                    key={m}
                    className={`p-3 rounded-xl border text-center ${vitalBadgeClass(m, info.p75)}`}
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider">{m}</p>
                    <p className="text-base font-extrabold mt-1">
                      {formatVitalValue(m, info.p75)}
                    </p>
                    <p className="text-[10px] opacity-75 mt-0.5">{info.samples} samples</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h4 className="text-sm font-bold text-[#83254e] flex items-center gap-2 mb-2">
              <AlertTriangle size={15} className="text-amber-500" /> Recent Errors ({telemetry?.error_count ?? 0})
            </h4>
            <div className="space-y-2 max-h-44 overflow-y-auto text-xs">
              {(telemetry?.recent_errors || []).slice(0, 6).map((er, i) => (
                <div key={i} className="p-2.5 rounded-xl bg-rose-50/70 border border-rose-100">
                  <div className="flex justify-between font-bold text-rose-800">
                    <span>{er.event_name}</span>
                    <span>{er.path}</span>
                  </div>
                  <p className="text-rose-700 truncate mt-0.5">{er.message}</p>
                </div>
              ))}
              {(!telemetry?.recent_errors || telemetry.recent_errors.length === 0) && (
                <p className="text-slate-400 italic">No client or API errors recorded</p>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-xs">
          <h3 className="text-base font-bold text-[#83254e] flex items-center gap-2 mb-1">
            <Activity size={17} /> Live Event Stream
          </h3>
          <p className="text-xs text-slate-400 mb-3">
            Latest 25 captured storefront & server events
          </p>
          <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto text-xs">
            {(live?.recent_events || []).map((ev, idx) => (
              <div key={idx} className="py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="font-bold text-[#83254e]">{ev.event_name}</span>
                  <span className="text-slate-400 ml-2">{ev.path}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold">
                    {ev.source}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {ev.server_ts ? new Date(ev.server_ts).toLocaleTimeString() : ""}
                  </span>
                </div>
              </div>
            ))}
            {(!live?.recent_events || live.recent_events.length === 0) && (
              <p className="text-slate-400 italic py-6 text-center">No events captured yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminAnalytics;
