import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  ShoppingBag,
  AlertTriangle,
  ChevronRight,
  IndianRupee,
  Package,
  Clock,
  Users,
} from "lucide-react";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const STATUS_BADGES = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  created: "bg-amber-50 text-amber-700 border-amber-200",
  processing: "bg-neutral-100 text-neutral-800 border-neutral-300",
  shipped: "bg-neutral-100 text-neutral-800 border-neutral-300",
  delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  cancelled: "bg-red-50 text-red-700 border-red-200",
};

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTrendTab, setActiveTrendTab] = useState("revenue");
  const [timeframe, setTimeframe] = useState("weekly");

  useEffect(() => {
    const token = localStorage.getItem("token");

    fetch(`${API_BASE_URL}/api/admin/stats`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(res)))
      .then((data) => setStats(data))
      .catch((err) => console.error("Failed to fetch admin stats:", err))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-neutral-200">
        <div>
          <h1 className="text-base font-semibold text-neutral-950 tracking-tight">Overview</h1>
          <p className="text-[11px] text-neutral-500 mt-0.5">
            Store revenue, orders, catalog inventory, and customer totals
          </p>
        </div>
        <Link
          to="/admin/analytics"
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-neutral-900 text-white text-[11px] font-medium hover:bg-neutral-800 transition-colors self-start sm:self-auto"
        >
          View Funnel Analytics <ChevronRight size={12} />
        </Link>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {loading ? (
          [...Array(5)].map((_, i) => (
            <div
              key={i}
              className="bg-white h-20 rounded-lg border border-neutral-200 animate-pulse"
            />
          ))
        ) : (
          <>
            <div className="bg-white p-3.5 rounded-lg border border-neutral-200">
              <div className="flex items-center justify-between text-neutral-500">
                <span className="text-[10px] font-medium uppercase tracking-wider">Revenue</span>
                <IndianRupee size={13} className="text-neutral-400" />
              </div>
              <p className="text-lg font-semibold text-neutral-950 mt-1 tabular-nums">
                ₹{(stats?.total_revenue ?? 0).toLocaleString("en-IN")}
              </p>
              <p className="text-[10px] text-neutral-400 mt-0.5">Gross paid sales</p>
            </div>

            <div className="bg-white p-3.5 rounded-lg border border-neutral-200">
              <div className="flex items-center justify-between text-neutral-500">
                <span className="text-[10px] font-medium uppercase tracking-wider">Orders</span>
                <ShoppingBag size={13} className="text-neutral-400" />
              </div>
              <p className="text-lg font-semibold text-neutral-950 mt-1 tabular-nums">
                {stats?.total_orders ?? 0}
              </p>
              <p className="text-[10px] text-neutral-400 mt-0.5">Total transactions</p>
            </div>

            <div className="bg-white p-3.5 rounded-lg border border-neutral-200">
              <div className="flex items-center justify-between text-neutral-500">
                <span className="text-[10px] font-medium uppercase tracking-wider">Catalog</span>
                <Package size={13} className="text-neutral-400" />
              </div>
              <p className="text-lg font-semibold text-neutral-950 mt-1 tabular-nums">
                {stats?.total_products ?? 0}
              </p>
              <p className="text-[10px] text-neutral-400 mt-0.5">Active products</p>
            </div>

            <div className="bg-white p-3.5 rounded-lg border border-neutral-200">
              <div className="flex items-center justify-between text-neutral-500">
                <span className="text-[10px] font-medium uppercase tracking-wider">Pending</span>
                <Clock size={13} className="text-neutral-400" />
              </div>
              <p className="text-lg font-semibold text-neutral-950 mt-1 tabular-nums">
                {stats?.pending_orders ?? 0}
              </p>
              <p className="text-[10px] text-neutral-400 mt-0.5">Awaiting fulfillment</p>
            </div>

            <div className="bg-white p-3.5 rounded-lg border border-neutral-200 col-span-2 lg:col-span-1">
              <div className="flex items-center justify-between text-neutral-500">
                <span className="text-[10px] font-medium uppercase tracking-wider">Customers</span>
                <Users size={13} className="text-neutral-400" />
              </div>
              <p className="text-lg font-semibold text-neutral-950 mt-1 tabular-nums">
                {stats?.total_users ?? 0}
              </p>
              <p className="text-[10px] text-neutral-400 mt-0.5">Registered accounts</p>
            </div>
          </>
        )}
      </div>

      {/* Performance Trends Chart */}
      <div className="bg-white p-4 rounded-lg border border-neutral-200">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
          <div>
            <h3 className="text-xs font-semibold text-neutral-900">Performance Trends</h3>
            <p className="text-[11px] text-neutral-500">
              {timeframe === "weekly" ? "Day-of-week distribution" : "Monthly distribution"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="bg-neutral-100 p-0.5 rounded-md flex gap-0.5 border border-neutral-200">
              <button
                type="button"
                onClick={() => setTimeframe("weekly")}
                className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                  timeframe === "weekly"
                    ? "bg-neutral-900 text-white"
                    : "text-neutral-600 hover:text-neutral-900"
                }`}
              >
                Weekly
              </button>
              <button
                type="button"
                onClick={() => setTimeframe("monthly")}
                className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                  timeframe === "monthly"
                    ? "bg-neutral-900 text-white"
                    : "text-neutral-600 hover:text-neutral-900"
                }`}
              >
                Monthly
              </button>
            </div>

            <div className="bg-neutral-100 p-0.5 rounded-md flex gap-0.5 border border-neutral-200">
              <button
                type="button"
                onClick={() => setActiveTrendTab("revenue")}
                className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                  activeTrendTab === "revenue"
                    ? "bg-neutral-900 text-white"
                    : "text-neutral-600 hover:text-neutral-900"
                }`}
              >
                Revenue
              </button>
              <button
                type="button"
                onClick={() => setActiveTrendTab("orders")}
                className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                  activeTrendTab === "orders"
                    ? "bg-neutral-900 text-white"
                    : "text-neutral-600 hover:text-neutral-900"
                }`}
              >
                Orders
              </button>
            </div>
          </div>
        </div>

        <div className="bg-neutral-50 rounded-md p-4 border border-neutral-200/80 flex flex-col justify-end min-h-[175px]">
          {stats ? (
            <div className="space-y-3">
              <div className="flex items-end justify-between gap-2 h-28 pt-3">
                {(() => {
                  const trendData = stats.trends?.[timeframe] || (timeframe === "weekly" ? {
                    labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
                    revenue: [0, 0, 0, 0, 0, 0, 0],
                    orders: [0, 0, 0, 0, 0, 0, 0],
                  } : {
                    labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
                    revenue: Array(12).fill(0),
                    orders: Array(12).fill(0),
                  });

                  const labels = trendData.labels || [];
                  const dataList = activeTrendTab === "revenue"
                    ? (trendData.revenue || [])
                    : (trendData.orders || []);
                  const maxVal = Math.max(...dataList, 1);

                  return labels.map((label, idx) => {
                    const val = dataList[idx] || 0;
                    const heightPercent = val > 0 ? Math.max(12, Math.round((val / maxVal) * 100)) : 0;

                    return (
                      <div key={label} className="flex-1 flex flex-col items-center gap-1.5 group relative">
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-7 bg-neutral-950 text-white text-[10px] font-medium px-2 py-0.5 rounded pointer-events-none z-10 whitespace-nowrap">
                          {activeTrendTab === "revenue" ? `₹${val.toLocaleString("en-IN")}` : `${val} orders`}
                        </div>

                        <div className="w-full max-w-[26px] bg-neutral-200/80 rounded-t flex items-end h-24 overflow-hidden">
                          {val > 0 ? (
                            <div
                              style={{ height: `${heightPercent}%`, minHeight: "8px" }}
                              className={`w-full rounded-t transition-all duration-500 ${
                                activeTrendTab === "revenue"
                                  ? "bg-neutral-900 hover:bg-neutral-700"
                                  : "bg-neutral-600 hover:bg-neutral-500"
                              }`}
                            />
                          ) : (
                            <div className="w-full h-0.5 bg-neutral-300" />
                          )}
                        </div>

                        <span className="text-[10px] font-medium text-neutral-500">{label}</span>
                      </div>
                    );
                  });
                })()}
              </div>

              <div className="flex justify-between items-center border-t border-neutral-200 pt-2.5 text-[11px] text-neutral-500">
                <span>{timeframe === "weekly" ? "Total Volume" : "Annual Volume"}</span>
                <span className="font-semibold text-neutral-950 tabular-nums">
                  {activeTrendTab === "revenue"
                    ? `₹${(stats.total_revenue || 0).toLocaleString("en-IN")}`
                    : `${stats.total_orders || 0} orders`}
                </span>
              </div>
            </div>
          ) : (
            <div className="p-6 text-center text-neutral-400 text-[11px]">Loading metrics...</div>
          )}
        </div>
      </div>

      {/* Recent Orders & Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white p-4 rounded-lg border border-neutral-200 flex flex-col justify-between">
          <div className="flex justify-between items-center pb-2.5 border-b border-neutral-200 mb-1">
            <h3 className="text-xs font-semibold text-neutral-900 flex items-center gap-1.5">
              <ShoppingBag size={13} className="text-neutral-500" />
              Recent Orders
            </h3>
            <Link
              to="/admin/orders"
              className="text-[11px] font-medium text-neutral-600 hover:text-neutral-950 flex items-center gap-0.5"
            >
              View all <ChevronRight size={12} />
            </Link>
          </div>

          <div className="divide-y divide-neutral-100 flex-1">
            {stats?.recent_orders && stats.recent_orders.length > 0 ? (
              stats.recent_orders.map((o) => {
                const st = (o.status || "pending").toLowerCase();
                return (
                  <div
                    key={o.id || o.order_id}
                    className="py-2.5 flex items-center justify-between hover:bg-neutral-50 px-1.5 rounded transition-colors"
                  >
                    <div>
                      <p className="text-[11px] font-semibold text-neutral-900 font-mono">
                        #{String(o.id || o.order_id).slice(-8).toUpperCase()}
                      </p>
                      <p className="text-[10px] text-neutral-400">
                        {o.created_at ? new Date(o.created_at).toLocaleDateString() : "Recent"} • {o.items?.length || o.quantity || 1} item(s)
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] font-semibold text-neutral-950 tabular-nums">
                        ₹{(o.total_amount || 0).toLocaleString("en-IN")}
                      </p>
                      <span
                        className={`inline-block text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded border mt-0.5 ${
                          STATUS_BADGES[st] || STATUS_BADGES.pending
                        }`}
                      >
                        {st}
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-6 text-center text-neutral-400 text-[11px]">
                No recent orders found
              </div>
            )}
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg border border-neutral-200 flex flex-col justify-between">
          <div className="flex justify-between items-center pb-2.5 border-b border-neutral-200 mb-1">
            <h3 className="text-xs font-semibold text-neutral-900 flex items-center gap-1.5">
              <AlertTriangle size={13} className="text-amber-500" />
              Low Stock Alerts
            </h3>
            <Link
              to="/admin/products"
              className="text-[11px] font-medium text-neutral-600 hover:text-neutral-950 flex items-center gap-0.5"
            >
              Inventory <ChevronRight size={12} />
            </Link>
          </div>

          <div className="divide-y divide-neutral-100 flex-1">
            {stats?.low_stock_products && stats.low_stock_products.length > 0 ? (
              stats.low_stock_products.map((p) => (
                <div
                  key={p.id}
                  className="py-2.5 flex items-center justify-between hover:bg-neutral-50 px-1.5 rounded transition-colors"
                >
                  <div>
                    <p className="text-[11px] font-semibold text-neutral-900">{p.name || p.title}</p>
                    <p className="text-[10px] text-neutral-400 font-mono">SKU: {p.sku || "N/A"}</p>
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200">
                    {p.stock} left
                  </span>
                </div>
              ))
            ) : (
              <div className="p-6 text-center text-neutral-400 text-[11px]">
                All inventory items are adequately stocked
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
