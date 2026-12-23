import React, { useState, useEffect } from "react";
import {
  Search,
  X,
  CheckCircle,
  AlertCircle,
  Package,
  User,
  Mail,
  Phone,
  MapPin,
  CreditCard,
  Calendar,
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

const AdminOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [message, setMessage] = useState(null);
  const [activeStatusFilter, setActiveStatusFilter] = useState("all");

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE_URL}/api/admin/orders`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(Array.isArray(data) ? data : data.items || []);
      }
    } catch (err) {
      console.error("Failed to fetch orders:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleOpenDetails = async (order) => {
    setSelectedOrder(order);
    try {
      const token = localStorage.getItem("token");
      const orderId = order.id || order.order_id;
      const res = await fetch(`${API_BASE_URL}/api/admin/orders/${orderId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const fullOrder = await res.json();
        setSelectedOrder((prev) => ({ ...prev, ...fullOrder }));
      }
    } catch (e) {
      console.error("Failed to fetch order details:", e);
      setMessage({ type: "error", text: "Failed to fetch order details" });
    }
  };

  const filteredOrders = orders.filter((o) => {
    const q = search.toLowerCase();
    const id = String(o.id || o.order_id || "").toLowerCase();
    const customer = (o.customer_name || o.user_id || "").toLowerCase();
    const status = (o.status || "").toLowerCase();
    const matchesSearch = id.includes(q) || customer.includes(q) || status.includes(q);
    const matchesStatus = activeStatusFilter === "all" || status === activeStatusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-neutral-200">
        <div>
          <h1 className="text-base font-semibold text-neutral-950 tracking-tight">Orders</h1>
          <p className="text-[11px] text-neutral-500 mt-0.5">
            Track purchases, fulfillment status, and customer details
          </p>
        </div>
        <span className="text-[11px] font-medium text-neutral-500 tabular-nums">
          {filteredOrders.length} orders
        </span>
      </div>

      {message && (
        <div
          className={`p-3 rounded-md text-[11px] font-medium flex items-center gap-2 ${
            message.type === "success"
              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
              : "bg-red-50 text-red-700 border border-red-200"
          }`}
        >
          {message.type === "success" ? <CheckCircle size={14} /> : <AlertCircle size={14} />}
          {message.text}
        </div>
      )}

      {/* Search & Status Filter */}
      <div className="bg-white p-2.5 rounded-lg border border-neutral-200 flex flex-col sm:flex-row items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 w-full sm:w-56 bg-neutral-50 px-2.5 py-1.5 rounded-md border border-neutral-200 shrink-0">
          <Search size={13} className="text-neutral-400 shrink-0" />
          <input
            type="text"
            placeholder="Search order ID or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent text-[11px] font-medium outline-none placeholder:text-neutral-400 text-neutral-900"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1 w-full sm:w-auto">
          {["all", "pending", "processing", "shipped", "delivered", "cancelled"].map((filterKey) => (
            <button
              key={filterKey}
              onClick={() => setActiveStatusFilter(filterKey)}
              className={`px-2 py-1 rounded text-[10px] font-medium capitalize transition-colors cursor-pointer ${
                activeStatusFilter === filterKey
                  ? "bg-neutral-900 text-white"
                  : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
              }`}
            >
              {filterKey}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-lg border border-neutral-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-neutral-400 text-[11px]">
            <div className="w-5 h-5 border-2 border-neutral-200 border-t-neutral-900 rounded-full animate-spin mx-auto mb-2" />
            Loading orders...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-8 text-center text-neutral-400 text-[11px]">
            No orders found matching "{search}"
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200 text-[10px] font-semibold text-neutral-500 uppercase tracking-wider">
                  <th className="py-2.5 px-3">Order ID</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Total</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-[11px] text-neutral-700">
                {filteredOrders.map((o) => {
                  const idStr = String(o.id || o.order_id || "");
                  const st = (o.status || "pending").toLowerCase();
                  return (
                    <tr key={idStr} className="hover:bg-neutral-50 transition-colors">
                      <td className="py-2.5 px-3 font-mono font-semibold text-neutral-950">
                        #{idStr.slice(-8).toUpperCase()}
                      </td>
                      <td className="py-2.5 px-3 text-neutral-800">{o.customer_name || o.user_id || "Customer"}</td>
                      <td className="py-2.5 px-3 font-semibold text-neutral-950 tabular-nums">
                        ₹{(o.total_amount || 0).toLocaleString("en-IN")}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-block text-[9px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded border ${
                            STATUS_BADGES[st] || STATUS_BADGES.pending
                          }`}
                        >
                          {st}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-neutral-400 text-[10px] tabular-nums">
                        {o.created_at ? new Date(o.created_at).toLocaleDateString() : "Recent"}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={() => handleOpenDetails(o)}
                          className="px-2.5 py-1 bg-white border border-neutral-200 hover:bg-neutral-900 hover:text-white hover:border-neutral-900 text-neutral-800 rounded-md font-medium transition-colors text-[10px] cursor-pointer"
                        >
                          Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Details Slide-Over Drawer */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          <div
            onClick={() => setSelectedOrder(null)}
            className="fixed inset-0 bg-black/40 transition-opacity cursor-pointer"
          />

          <div className="fixed inset-y-0 right-0 max-w-full flex">
            <div className="w-screen max-w-lg bg-white shadow-xl border-l border-neutral-200 flex flex-col justify-between overflow-hidden relative">
              <div className="px-5 py-3.5 border-b border-neutral-200 flex justify-between items-center bg-white sticky top-0 z-10">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-neutral-950 font-mono">
                      Order #{String(selectedOrder.id || selectedOrder.order_id).slice(-8).toUpperCase()}
                    </h3>
                    <span
                      className={`inline-block text-[9px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded border ${
                        STATUS_BADGES[(selectedOrder.status || "pending").toLowerCase()] || STATUS_BADGES.pending
                      }`}
                    >
                      {selectedOrder.status || "Pending"}
                    </span>
                  </div>
                  <p className="text-[10px] text-neutral-400 flex items-center gap-1 mt-0.5">
                    <Calendar size={11} />
                    {selectedOrder.created_at ? new Date(selectedOrder.created_at).toLocaleString() : "Recent"}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="p-1.5 text-neutral-400 hover:text-neutral-900 rounded-md hover:bg-neutral-100 transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-4 flex-1 text-[11px]">
                <div className="bg-neutral-50 p-3.5 rounded-lg border border-neutral-200 space-y-3">
                  <h4 className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider flex items-center gap-1.5">
                    <User size={12} /> Customer
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <span className="text-[10px] text-neutral-400 block">Full Name</span>
                      <span className="text-neutral-950 font-semibold">
                        {selectedOrder.customer_name || selectedOrder.user_name || "Customer"}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-neutral-400 block">Email</span>
                      <span className="text-neutral-800 flex items-center gap-1 mt-0.5 break-all">
                        <Mail size={11} className="text-neutral-400 shrink-0" />
                        {selectedOrder.customer_email || selectedOrder.user_email || selectedOrder.email || "—"}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-neutral-400 block">Phone</span>
                      <span className="text-neutral-800 flex items-center gap-1 mt-0.5">
                        <Phone size={11} className="text-neutral-400 shrink-0" />
                        {selectedOrder.customer_phone || selectedOrder.phone || "—"}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-neutral-400 block">Account ID</span>
                      <span className="font-mono text-neutral-500 text-[10px] break-all">
                        {selectedOrder.user_id || selectedOrder.customer_id || "—"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-3.5 rounded-lg border border-neutral-200 space-y-1.5">
                  <h4 className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider flex items-center gap-1.5">
                    <MapPin size={12} /> Shipping Address
                  </h4>
                  <p className="text-[11px] text-neutral-700 leading-relaxed">
                    {selectedOrder.shipping_address || selectedOrder.address || "—"}
                  </p>
                </div>

                <div className="space-y-2">
                  <h4 className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider flex items-center gap-1.5">
                    <Package size={12} /> Items
                  </h4>
                  <div className="border border-neutral-200 rounded-lg overflow-hidden">
                    <table className="w-full text-left border-collapse text-[11px]">
                      <thead>
                        <tr className="bg-neutral-50 border-b border-neutral-200 text-[9px] font-semibold text-neutral-500 uppercase tracking-wider">
                          <th className="py-2 px-3">Item</th>
                          <th className="py-2 px-2 text-center">Qty</th>
                          <th className="py-2 px-2 text-right">Price</th>
                          <th className="py-2 px-3 text-right">Subtotal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100">
                        {selectedOrder.items && selectedOrder.items.length > 0 ? (
                          selectedOrder.items.map((item, i) => {
                            const price = item.price || item.unit_price || 0;
                            const qty = item.quantity || 1;
                            return (
                              <tr key={i}>
                                <td className="py-2 px-3">
                                  <p className="font-semibold text-neutral-900">{item.name || item.product_name || item.title || "Item"}</p>
                                  {item.variant_name && (
                                    <p className="text-[10px] text-neutral-400">{item.variant_name}</p>
                                  )}
                                </td>
                                <td className="py-2 px-2 text-center font-medium text-neutral-700 tabular-nums">{qty}</td>
                                <td className="py-2 px-2 text-right text-neutral-600 tabular-nums">₹{price.toLocaleString("en-IN")}</td>
                                <td className="py-2 px-3 text-right font-semibold text-neutral-950 tabular-nums">₹{(price * qty).toLocaleString("en-IN")}</td>
                              </tr>
                            );
                          })
                        ) : (
                          <tr>
                            <td colSpan={4} className="py-3 px-3 text-center text-neutral-400">
                              Standard Order • ₹{(selectedOrder.total_amount || 0).toLocaleString("en-IN")}
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="bg-neutral-50 p-3.5 rounded-lg border border-neutral-200 flex justify-between items-center">
                  <div>
                    <p className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider flex items-center gap-1">
                      <CreditCard size={11} /> Payment
                    </p>
                    <p className="text-[11px] font-medium text-neutral-800 mt-0.5">
                      {selectedOrder.payment_method || "Razorpay"} • <span className="text-emerald-700 font-semibold">Paid</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-semibold text-neutral-500 uppercase tracking-wider">Total</p>
                    <p className="text-base font-semibold text-neutral-950 tabular-nums">
                      ₹{(selectedOrder.total_amount || 0).toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminOrders;
