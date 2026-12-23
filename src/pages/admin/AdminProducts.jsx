import React, { useState, useEffect } from "react";
import {
  Search,
  Image as ImageIcon,
  ChevronDown,
  ChevronUp,
  Layers,
} from "lucide-react";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const getProductPriceVal = (p) => {
  if (!p) return 0;
  if (p.price != null && p.price !== "") {
    const parsed = parseFloat(String(p.price).replace(/[^0-9.]/g, ""));
    if (!isNaN(parsed) && parsed > 0) return parsed;
  }
  if (p.unit_price != null && p.unit_price !== "") {
    const parsed = parseFloat(String(p.unit_price).replace(/[^0-9.]/g, ""));
    if (!isNaN(parsed) && parsed > 0) return parsed;
  }
  if (p.base_price != null && p.base_price !== "") {
    const parsed = parseFloat(String(p.base_price).replace(/[^0-9.]/g, ""));
    if (!isNaN(parsed) && parsed > 0) return parsed;
  }
  const variants = p.real_variants || p.variants || [];
  if (Array.isArray(variants) && variants.length > 0) {
    const variantPrices = variants
      .map((v) => parseFloat(String(v.price || v.unit_price || 0).replace(/[^0-9.]/g, "")))
      .filter((pr) => !isNaN(pr) && pr > 0);
    if (variantPrices.length > 0) {
      return Math.min(...variantPrices);
    }
  }
  return 0;
};

const getProductImage = (p) => {
  if (!p) return "";

  let rawImg =
    p.image ||
    p.image_url ||
    (Array.isArray(p.images) && p.images[0]) ||
    (Array.isArray(p.media) && p.media[0] && (p.media[0].url || p.media[0].src));

  if (!rawImg || (typeof rawImg === "string" && rawImg.trim() === "")) {
    const variants = p.real_variants || p.variants || [];
    if (Array.isArray(variants)) {
      for (const v of variants) {
        if (!v) continue;
        const vImg =
          v.image ||
          v.image_url ||
          (Array.isArray(v.images) && v.images[0]) ||
          (Array.isArray(v.media) && v.media[0] && (v.media[0].url || v.media[0].src));
        if (vImg && typeof vImg === "string" && vImg.trim() !== "") {
          rawImg = vImg;
          break;
        }
      }
    }
  }

  if (!rawImg || typeof rawImg !== "string") return "";
  return rawImg.trim();
};

const formatProductPriceDisplay = (p) => {
  if (!p) return "₹0";
  const variants = p.real_variants || p.variants || [];
  if (Array.isArray(variants) && variants.length > 0) {
    const variantPrices = variants
      .map((v) => parseFloat(String(v.price || v.unit_price || 0).replace(/[^0-9.]/g, "")))
      .filter((pr) => !isNaN(pr) && pr > 0);

    if (variantPrices.length > 0) {
      const minPrice = Math.min(...variantPrices);
      const maxPrice = Math.max(...variantPrices);

      if (minPrice === maxPrice) {
        return `₹${minPrice.toLocaleString("en-IN")}`;
      }
      return `₹${minPrice.toLocaleString("en-IN")} – ₹${maxPrice.toLocaleString("en-IN")}`;
    }
  }

  const rootPrice = getProductPriceVal(p);
  if (p.discounted_price && p.discounted_price < rootPrice) {
    return (
      <div className="flex flex-col">
        <span className="text-neutral-950 font-semibold">₹{p.discounted_price.toLocaleString("en-IN")}</span>
        <span className="text-[10px] text-neutral-400 line-through">MRP ₹{rootPrice.toLocaleString("en-IN")}</span>
      </div>
    );
  }
  return `₹${rootPrice.toLocaleString("en-IN")}`;
};

const AdminProducts = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [expandedProductIds, setExpandedProductIds] = useState({});

  const toggleExpandProduct = (id) => {
    setExpandedProductIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE_URL}/api/admin/products`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : data.items || [];
        setProducts(list);
      }
    } catch (err) {
      console.error("Failed to fetch products:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, []);

  const filteredProducts = products.filter((p) => {
    const q = search.toLowerCase();
    return (
      (p.name || p.title || "").toLowerCase().includes(q) ||
      (p.sku || "").toLowerCase().includes(q) ||
      (p.category || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-neutral-200">
        <div>
          <h1 className="text-base font-semibold text-neutral-950 tracking-tight">Products</h1>
          <p className="text-[11px] text-neutral-500 mt-0.5">
            Catalog items, variants, pricing ranges, and stock levels
          </p>
        </div>
        <span className="text-[11px] font-medium text-neutral-500 tabular-nums">
          {filteredProducts.length} items
        </span>
      </div>

      {/* Search Bar */}
      <div className="bg-white px-3 py-2 rounded-lg border border-neutral-200 flex items-center gap-2 max-w-sm">
        <Search size={14} className="text-neutral-400 shrink-0" />
        <input
          type="text"
          placeholder="Search product, SKU, or category..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-transparent text-[11px] font-medium outline-none placeholder:text-neutral-400 text-neutral-900"
        />
      </div>

      {/* Product Table */}
      <div className="bg-white rounded-lg border border-neutral-200 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-neutral-400 text-[11px]">
            <div className="w-5 h-5 border-2 border-neutral-200 border-t-neutral-900 rounded-full animate-spin mx-auto mb-2" />
            Loading catalog...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-8 text-center text-neutral-400 text-[11px]">
            No products found matching "{search}"
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-neutral-50 border-b border-neutral-200 text-[10px] font-semibold text-neutral-500 uppercase tracking-wider">
                  <th className="py-2.5 px-3">Item</th>
                  <th className="py-2.5 px-3">SKU</th>
                  <th className="py-2.5 px-3">Price</th>
                  <th className="py-2.5 px-3">Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-[11px] text-neutral-700">
                {filteredProducts.map((p) => {
                  const imgUrl = getProductImage(p);
                  const qty = p.quantity ?? p.stock ?? 0;
                  const variants = p.real_variants || p.variants || [];
                  const isExpanded = !!expandedProductIds[p.id];

                  return (
                    <React.Fragment key={p.id}>
                      <tr className={`hover:bg-neutral-50 transition-colors ${isExpanded ? "bg-neutral-50" : ""}`}>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-md bg-neutral-100 border border-neutral-200 overflow-hidden shrink-0 flex items-center justify-center">
                              {imgUrl ? (
                                <img
                                  src={imgUrl}
                                  alt={p.name || "Product"}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <ImageIcon size={13} className="text-neutral-400" />
                              )}
                            </div>
                            <div>
                              <p className="font-semibold text-neutral-900">{p.name || p.title}</p>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-[10px] text-neutral-400">{p.category || "General"}</span>
                                {variants.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => toggleExpandProduct(p.id)}
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-neutral-100 hover:bg-neutral-200 text-neutral-700 border border-neutral-200 text-[10px] font-medium transition-colors cursor-pointer"
                                  >
                                    <Layers size={10} />
                                    <span>{variants.length} variants</span>
                                    {isExpanded ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[10px] text-neutral-500">{p.sku || "N/A"}</td>
                        <td className="py-2.5 px-3 font-semibold text-neutral-950 tabular-nums">
                          {formatProductPriceDisplay(p)}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-medium border ${
                              qty <= 5
                                ? "bg-red-50 text-red-700 border-red-200"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200"
                            }`}
                          >
                            {qty} in stock
                          </span>
                        </td>
                      </tr>

                      {isExpanded && variants.length > 0 && (
                        <tr className="bg-neutral-50/70 border-b border-neutral-200">
                          <td colSpan={4} className="p-3 pl-12">
                            <div className="bg-white rounded-md p-3 border border-neutral-200 space-y-2">
                              <div className="flex justify-between items-center pb-1.5 border-b border-neutral-100">
                                <span className="text-[10px] font-semibold text-neutral-700 uppercase tracking-wider flex items-center gap-1">
                                  <Layers size={11} />
                                  Variants ({variants.length})
                                </span>
                                <span className="text-[10px] text-neutral-400">
                                  {p.name || p.title}
                                </span>
                              </div>
                              <div className="overflow-x-auto">
                                <table className="w-full text-left text-[11px] border-collapse">
                                  <thead>
                                    <tr className="border-b border-neutral-100 text-[9px] font-semibold text-neutral-400 uppercase tracking-wider">
                                      <th className="py-1.5 px-2">Attributes</th>
                                      <th className="py-1.5 px-2">SKU</th>
                                      <th className="py-1.5 px-2">Price</th>
                                      <th className="py-1.5 px-2">Stock</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-neutral-100">
                                    {variants.map((v, vIdx) => {
                                      const attrStr = v.attributes
                                        ? Object.entries(v.attributes).map(([k, val]) => `${k}: ${val}`).join(" • ")
                                        : (v.name || v.title || `Variant ${vIdx + 1}`);
                                      const vPrice = parseFloat(String(v.price || v.unit_price || 0).replace(/[^0-9.]/g, "")) || 0;
                                      const vStock = v.stock ?? v.quantity ?? 0;
                                      const vSku = v.sku || v.variant_sku || "N/A";
                                      const vMrp = v.mrp ? parseFloat(String(v.mrp).replace(/[^0-9.]/g, "")) : null;

                                      return (
                                        <tr key={v.id || v.variant_id || vIdx} className="hover:bg-neutral-50">
                                          <td className="py-1.5 px-2 font-medium text-neutral-900">{attrStr}</td>
                                          <td className="py-1.5 px-2 font-mono text-[10px] text-neutral-500">{vSku}</td>
                                          <td className="py-1.5 px-2 tabular-nums">
                                            <span className="font-semibold text-neutral-900">₹{vPrice.toLocaleString("en-IN")}</span>
                                            {vMrp && vMrp > vPrice && (
                                              <span className="text-[9px] text-neutral-400 line-through ml-1.5">₹{vMrp.toLocaleString("en-IN")}</span>
                                            )}
                                          </td>
                                          <td className="py-1.5 px-2">
                                            <span
                                              className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-medium border ${
                                                vStock <= 5
                                                  ? "bg-red-50 text-red-700 border-red-200"
                                                  : "bg-emerald-50 text-emerald-700 border-emerald-200"
                                              }`}
                                            >
                                              {vStock} left
                                            </span>
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminProducts;
