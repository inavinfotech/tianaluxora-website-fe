/* eslint-disable react-refresh/only-export-components */
import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useCart } from "../contexts/CartContext";
import { useProducts } from "../contexts/ProductContext";
import LuxuryLoader from "../components/LuxuryLoader";
import api from "../utils/api";
import { getPath } from "../utils/paths";
import useDragSwipe from "../hooks/useDragSwipe";
import THEME_COLORS, { primaryAlpha } from "../styles/theme";
import analytics, { ANALYTICS_EVENTS } from "../analytics";
import {
  Star,
  MapPin,
  ChevronDown,
  ArrowLeft,
  Heart,
  Share2,
  ShieldCheck,
  RotateCcw,
  Truck,
  Check,
  Tag,
  Sparkles,
} from "lucide-react";

export const formatVariantTitle = (v) => {
  if (!v) return "Standard Item";
  const parts = [];
  if (
    v.attributes &&
    typeof v.attributes === "object" &&
    Object.keys(v.attributes).length > 0
  ) {
    Object.entries(v.attributes).forEach(([k, val]) => {
      if (val) parts.push(`${k}: ${val}`);
    });
  }
  if (parts.length === 0) {
    if (v.color) parts.push(`Color: ${v.color}`);
    if (v.size) parts.push(`Size: ${v.size}`);
    if (v.weight) parts.push(`Weight: ${v.weight}`);
  }
  return parts.length > 0
    ? parts.join(" / ")
    : v.weight || v.size || v.name || "Variant";
};

const getColorSwatch = (colorName) => {
  if (!colorName || typeof colorName !== "string") return null;
  const name = colorName.trim().toLowerCase();

  const colorMap = {
    red: "#dc2626",
    green: "#16a34a",
    blue: "#2563eb",
    white: "#ffffff",
    black: "#111827",
    yellow: "#eab308",
    purple: "#9333ea",
    pink: "#ec4899",
    orange: "#f97316",
    gray: "#4b5563",
    grey: "#4b5563",
    navy: "#1e3a8a",
    brown: "#78350f",
    gold: "#d97706",
    silver: "#94a3b8",
    cyan: "#06b6d4",
    teal: "#0d9488",
    lime: "#65a30d",
    indigo: "#4f46e5",
    cream: "#fef3c7",
    beige: "#f5f5dc",
    maroon: "#800000",
    amber: "#d97706",
    rose: "#f43f5e",
    emerald: "#10b981",
    violet: "#8b5cf6",
    ruby: "#e11d48",
    charcoal: "#374151",
    bronze: "#cd7f32",
    peach: "#ffdab9",
    ivory: "#fffff0",
    plum: "#dda0dd",
    coral: "#ff7f50",
    burgundy: "#800020",
    lavender: "#e6e6fa",
    magenta: "#ff00ff",
  };

  for (const [k, v] of Object.entries(colorMap)) {
    if (name.includes(k)) {
      return {
        hex: v,
        isLight:
          v === "#ffffff" ||
          v === "#fef3c7" ||
          v === "#f5f5dc" ||
          v === "#fffff0" ||
          v === "#e6e6fa" ||
          v === "#ffdab9" ||
          name.includes("white") ||
          name.includes("yellow") ||
          name.includes("cream") ||
          name.includes("ivory") ||
          name.includes("beige"),
      };
    }
  }

  if (
    name.startsWith("#") ||
    name.startsWith("rgb") ||
    name.startsWith("hsl")
  ) {
    return { hex: colorName, isLight: false };
  }

  return { hex: colorName, isLight: false };
};

const ProductDetail = () => {
  const { productId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { products, baseProducts } = useProducts();

  const queryVariantId = React.useMemo(() => {
    const params = new URLSearchParams(location.search);
    return params.get("variant");
  }, [location.search]);

  const [product, setProduct] = useState(() => {
    const pool = baseProducts && baseProducts.length > 0 ? baseProducts : products || [];
    let found = pool.find(
      (p) => String(p.id) === String(productId) || String(p.base_product_id) === String(productId)
    );
    if (!found && products && products.length > 0) {
      const match = products.find(
        (p) =>
          String(p.variant_id) === String(productId) ||
          String(p.id) === String(productId)
      );
      found = match?.parent_product || match || null;
    }
    return found || null;
  });
  const [loading, setLoading] = useState(() => !product);
  const [selectedVariant, setSelectedVariant] = useState(() => {
    const list = product?.real_variants || product?.variants || [];
    if (list.length === 0) return null;
    if (queryVariantId) {
      const matched = list.find(
        (v) =>
          String(v.id) === String(queryVariantId) ||
          String(v.variant_id) === String(queryVariantId) ||
          String(v.sku) === String(queryVariantId) ||
          String(v.size || v.weight).toLowerCase() === String(queryVariantId).toLowerCase()
      );
      if (matched) return matched;
    }
    return list[0];
  });
  const [selectedImage, setSelectedImage] = useState(() => {
    const list = product?.real_variants || product?.variants || [];
    let activeVar = list.length > 0 ? list[0] : null;
    if (queryVariantId && list.length > 0) {
      const matched = list.find(
        (v) =>
          String(v.id) === String(queryVariantId) ||
          String(v.variant_id) === String(queryVariantId) ||
          String(v.sku) === String(queryVariantId) ||
          String(v.size || v.weight).toLowerCase() === String(queryVariantId).toLowerCase()
      );
      if (matched) activeVar = matched;
    }
    return (
      (Array.isArray(activeVar?.images) && activeVar.images[0]) ||
      activeVar?.image ||
      product?.image ||
      ""
    );
  });
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [copiedToast, setCopiedToast] = useState(false);
  const [qty, setQty] = useState(1);
  const { addToCart } = useCart();

  const handleShare = async () => {
    const shareData = {
      title: product?.name ? `${product.name} | Tiana Luxora` : "Tiana Luxora Luxury Fragrances",
      text: product?.name
        ? `Experience ${product.name} by Tiana Luxora.`
        : "Discover exquisite luxury fragrances by Tiana Luxora.",
      url: window.location.href,
    };

    if (navigator.share && navigator.canShare && navigator.canShare(shareData)) {
      try {
        await navigator.share(shareData);
        return;
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Error using native share:", err);
        }
      }
    }

    // Fallback: Copy URL to clipboard
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(window.location.href);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = window.location.href;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        textArea.style.top = "-999999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand("copy");
        textArea.remove();
      }
      setCopiedToast(true);
      setTimeout(() => setCopiedToast(false), 2800);
    } catch (err) {
      console.error("Failed to copy link to clipboard:", err);
    }
  };

  const isUuidOrId = (str) => {
    if (typeof str !== "string") return false;
    return (
      str.length > 20 ||
      str.includes("INV-") ||
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str)
    );
  };

  const variantsList = React.useMemo(() => {
    if (!product) return [];
    return product.real_variants || product.variants || [];
  }, [product]);

  const baseUrl = React.useMemo(() => {
    if (product?.image && product.image.includes("/uploads/")) {
      return product.image.split("/uploads/")[0];
    }
    return "";
  }, [product]);

  const normalizeUrl = React.useCallback(
    (img) => {
      if (!img || typeof img !== "string") return "";
      if (img.startsWith("/") && baseUrl) return `${baseUrl}${img}`;
      return img;
    },
    [baseUrl]
  );

  const activeVariant = selectedVariant || variantsList[0] || null;
  const lastTrackedProductRef = useRef(null);

  useEffect(() => {
    if (!product?.id) return;
    const pid = String(product.base_product_id || product.id);
    if (lastTrackedProductRef.current === pid) return;
    lastTrackedProductRef.current = pid;

    const priceRaw = activeVariant?.price ?? product.price ?? 0;
    const priceNum = parseFloat(String(priceRaw).replace(/[^0-9.]/g, "")) || 0;
    analytics.track(ANALYTICS_EVENTS.PRODUCT_VIEWED, {
      product_id: pid,
      variant_id: activeVariant ? String(activeVariant.id || activeVariant.variant_id || "") : null,
      name: product.name,
      price: priceNum,
      category: product.category || null,
    });
  }, [product, activeVariant]);

  // Build the gallery images array: strictly show active variant's images if available, otherwise general product images
  const galleryImages = React.useMemo(() => {
    if (!product) return [];

    // 1. If active variant has its own images, strictly use active variant images
    if (activeVariant) {
      const variantImages = [
        ...(Array.isArray(activeVariant.images) ? activeVariant.images : []),
        ...(activeVariant.image ? [activeVariant.image] : []),
      ]
        .filter(Boolean)
        .map(normalizeUrl);

      const uniqueVariantImages = variantImages.filter(
        (img, idx, arr) => img && arr.indexOf(img) === idx
      );

      if (uniqueVariantImages.length > 0) {
        return uniqueVariantImages;
      }
    }

    // 2. Otherwise, use general product images and thumbnails
    const generalImages = [
      ...(Array.isArray(product.images) ? product.images : []),
      ...(Array.isArray(product.thumbnails) ? product.thumbnails : []),
      product.image,
    ]
      .filter(Boolean)
      .map(normalizeUrl);

    const uniqueGeneral = generalImages.filter(
      (img, idx, arr) => img && arr.indexOf(img) === idx
    );

    if (uniqueGeneral.length > 0) {
      return uniqueGeneral;
    }

    // 3. Fallback: all images from all variants if none of the above
    const allVarImgs = variantsList
      .flatMap((v) => [
        ...(Array.isArray(v.images) ? v.images : []),
        v.image,
      ])
      .filter(Boolean)
      .map(normalizeUrl)
      .filter((img, idx, arr) => img && arr.indexOf(img) === idx);

    return allVarImgs.length > 0
      ? allVarImgs
      : product.image
      ? [normalizeUrl(product.image)]
      : [];
  }, [product, activeVariant, variantsList, normalizeUrl]);

  const currentDisplayImage =
    selectedImage && galleryImages.includes(selectedImage)
      ? selectedImage
      : galleryImages[0] || normalizeUrl(product?.image) || "";

  const stepGallery = (dir) => {
    if (galleryImages.length < 2) return;
    const i = Math.max(0, galleryImages.indexOf(currentDisplayImage));
    setSelectedImage(galleryImages[(i + dir + galleryImages.length) % galleryImages.length]);
  };
  const { bind: dragBind, offset: dragOffset, isDragging } = useDragSwipe({
    onNext: () => stepGallery(1),
    onPrev: () => stepGallery(-1),
  });

  const handleThumbnailClick = (thumb) => {
    setSelectedImage(thumb);
  };

  const attributeGroups = React.useMemo(() => {
    if (!product) return [];

    if (
      product.variant_types &&
      Array.isArray(product.variant_types) &&
      product.variant_types.length > 0
    ) {
      return product.variant_types.map((vt) => ({
        name: vt.name,
        options: vt.options || [],
      }));
    }

    const map = {};
    if (variantsList.length > 0) {
      variantsList.forEach((v) => {
        if (
          v.attributes &&
          typeof v.attributes === "object" &&
          Object.keys(v.attributes).length > 0
        ) {
          Object.entries(v.attributes).forEach(([k, val]) => {
            if (val && typeof val === "string" && !isUuidOrId(val)) {
              if (!map[k]) map[k] = [];
              if (!map[k].includes(val)) map[k].push(val);
            }
          });
        } else {
          if (v.color && !isUuidOrId(v.color)) {
            if (!map["Color"]) map["Color"] = [];
            if (!map["Color"].includes(v.color)) map["Color"].push(v.color);
          }
          if (v.size && !isUuidOrId(v.size)) {
            if (!map["Size"]) map["Size"] = [];
            if (!map["Size"].includes(v.size)) map["Size"].push(v.size);
          }
          if (v.weight && !isUuidOrId(v.weight)) {
            if (!map["Size"]) map["Size"] = [];
            if (!map["Size"].includes(v.weight)) map["Size"].push(v.weight);
          }
        }
      });
    }

    if (
      Object.keys(map).length === 0 &&
      product.sizes &&
      Array.isArray(product.sizes) &&
      product.sizes.length > 0
    ) {
      const cleanSizes = product.sizes.filter(
        (s) => s && typeof s === "string" && !isUuidOrId(s),
      );
      if (cleanSizes.length > 0) {
        map["Size"] = Array.from(new Set(cleanSizes));
      }
    }

    if (Object.keys(map).length === 0) {
      map["Size"] = ["50 ml", "100 ml", "250 ml"];
    }

    return Object.entries(map).map(([name, options]) => ({
      name,
      options,
    }));
  }, [product, variantsList]);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        if (!product) {
          setLoading(true);
        }
        const response = await api.get(`/api/products/${productId}`);
        if (response.ok) {
          const data = await response.json();
          setProduct(data);

          const list = data.real_variants || data.variants || [];
          if (list.length > 0) {
            let chosenVar = list[0];
            const targetId = queryVariantId || data.matched_variant_id;
            if (targetId) {
              const matched = list.find(
                (v) =>
                  String(v.id) === String(targetId) ||
                  String(v.variant_id) === String(targetId) ||
                  String(v.sku) === String(targetId) ||
                  String(v.size || v.weight).toLowerCase() === String(targetId).toLowerCase()
              );
              if (matched) chosenVar = matched;
            }
            setSelectedVariant(chosenVar);
            const initialImg =
              (Array.isArray(chosenVar.images) && chosenVar.images[0]) ||
              chosenVar.image ||
              data.image;
            if (initialImg) {
              setSelectedImage(initialImg);
            }
          } else {
            setSelectedImage(
              data.image || (Array.isArray(data.images) && data.images[0]) || ""
            );
          }
        }
      } catch (error) {
        console.error("Error fetching product from backend API:", error);
      } finally {
        setLoading(false);
        requestAnimationFrame(() => {
          window.scrollTo({ top: 0, left: 0, behavior: "instant" });
          if (window.lenis) {
            window.lenis.scrollTo(0, { immediate: true, force: true });
          }
        });
      }
    };

    fetchProduct();
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    if (window.lenis) {
      window.lenis.scrollTo(0, { immediate: true, force: true });
    }
  }, [productId, queryVariantId]);

  // Keep selected variant in sync when URL variant param changes
  useEffect(() => {
    if (!queryVariantId || !product) return;
    const list = product.real_variants || product.variants || [];
    const matched = list.find(
      (v) =>
        String(v.id) === String(queryVariantId) ||
        String(v.variant_id) === String(queryVariantId) ||
        String(v.sku) === String(queryVariantId) ||
        String(v.size || v.weight).toLowerCase() === String(queryVariantId).toLowerCase()
    );
    if (matched && String(matched.id) !== String(selectedVariant?.id)) {
      setSelectedVariant(matched);
      const newImg =
        (Array.isArray(matched.images) && matched.images[0]) ||
        matched.image ||
        product?.image;
      if (newImg) {
        setSelectedImage(normalizeUrl(newImg));
      }
    }
  }, [queryVariantId, product, selectedVariant, normalizeUrl]);

  const getSelectedAttrValue = (attrName) => {
    if (!selectedVariant) return "";
    if (selectedVariant.attributes && selectedVariant.attributes[attrName]) {
      return selectedVariant.attributes[attrName];
    }
    if (attrName.toLowerCase() === "color") return selectedVariant.color || "";
    if (attrName.toLowerCase() === "size") return selectedVariant.size || "";
    if (attrName.toLowerCase() === "weight") return selectedVariant.weight || "";
    return "";
  };

  const handleSelectAttributeOption = (attrName, optionVal) => {
    const currentAttrs = {};
    if (selectedVariant?.attributes) {
      Object.assign(currentAttrs, selectedVariant.attributes);
    } else {
      if (selectedVariant?.color) currentAttrs["Color"] = selectedVariant.color;
      if (selectedVariant?.size) currentAttrs["Size"] = selectedVariant.size;
      if (selectedVariant?.weight) currentAttrs["Weight"] = selectedVariant.weight;
    }

    const updatedAttrs = {
      ...currentAttrs,
      [attrName]: optionVal,
    };

    let match = variantsList.find((v) => {
      const vAttrs = v.attributes || {
        Color: v.color,
        Size: v.size,
        Weight: v.weight,
      };
      return Object.entries(updatedAttrs).every(([k, val]) => vAttrs[k] === val);
    });

    if (!match) {
      match = variantsList.find((v) => {
        const vAttrs = v.attributes || {
          Color: v.color,
          Size: v.size,
          Weight: v.weight,
        };
        return vAttrs[attrName] === optionVal;
      });
    }

    if (match) {
      setSelectedVariant(match);
      analytics.track(ANALYTICS_EVENTS.VARIANT_SELECTED, {
        product_id: String(product?.base_product_id || product?.id || productId),
        variant_id: String(match.id || match.variant_id || ""),
        attribute: attrName,
        value: optionVal,
      });
      const newImg =
        (Array.isArray(match.images) && match.images[0]) ||
        match.image ||
        product?.image;
      if (newImg) {
        setSelectedImage(normalizeUrl(newImg));
      }
      navigate(`?variant=${match.id || match.variant_id}`, { replace: true });
    }
  };

  const getAvailableStock = (variant) => {
    if (variant) {
      const stock = variant.stock ?? variant.quantity ?? variant.stock_quantity;
      const reserved = variant.reserved ?? 0;
      if (stock !== undefined && stock !== null) {
        return Math.max(0, stock - reserved);
      }
    }
    if (product) {
      const prodStock = product.stock_quantity ?? product.stock ?? product.quantity;
      const prodReserved = product.reserved ?? 0;
      if (prodStock !== undefined && prodStock !== null) {
        return Math.max(0, prodStock - prodReserved);
      }
    }
    return 999;
  };

  const availableStock = getAvailableStock(activeVariant);
  const isOutOfStock = availableStock <= 0;
  const maxQty = Math.max(1, Math.min(availableStock, 10));

  useEffect(() => {
    setQty(1);
  }, [activeVariant?.id]);

  const handleAddToCart = ({ buyNow = false } = {}) => {
    if (isOutOfStock || !product) return;
    const activePrice =
      activeVariant && activeVariant.price != null
        ? activeVariant.price
        : product.price;

    addToCart(
      {
        ...product,
        selectedSize: activeVariant
          ? formatVariantTitle(activeVariant)
          : "Standard Item",
        price: activePrice,
        variant_id: activeVariant?.id || null,
        sku: activeVariant?.sku || product.sku,
        variant_attributes: activeVariant?.attributes || null,
        stock: availableStock,
        image:
          activeVariant?.image ||
          (Array.isArray(activeVariant?.images) && activeVariant.images[0]) ||
          currentDisplayImage ||
          product.image,
      },
      { quantity: qty, openDrawer: !buyNow }
    );

    if (buyNow) navigate(getPath("/cart"));
  };

  const getDisplayPrice = () => {
    if (!product) return "";
    const price =
      activeVariant && activeVariant.price != null
        ? activeVariant.price
        : product.price;
    return typeof price === "number" ? `₹${price}` : price;
  };

  if (loading && !product) {
    return (
      <LuxuryLoader
        fullscreen={false}
        message="Curating Fragrance Details"
        subtext="Preparing luxury aroma profile..."
      />
    );
  }

  if (!product) {
    return (
      <div className="min-h-[80svh] flex flex-col items-center justify-center gap-6">
        <h2 className="font-serif text-3xl text-primary font-bold">
          Product not found
        </h2>
        <button
          onClick={() => navigate(getPath("/shop"))}
          className="flex items-center gap-2 group text-accent hover:text-primary transition-colors font-semibold"
        >
          <ArrowLeft
            size={20}
            className="group-hover:-translate-x-1 transition-transform"
          />
          Back to All Fragrances
        </button>
      </div>
    );
  }

  return (
    <div className="w-full animate-fade-in">
      {/* Full-bleed Edge-to-edge Luxury Surface touching navbar with zero gap */}
      <div className="w-full min-h-screen min-h-[100svh] bg-white/92 sm:bg-white/95 backdrop-blur-2xl border-b border-white/80 shadow-sm pt-4 sm:pt-20 pb-28 sm:pb-16 px-4 sm:px-6 md:px-8 lg:px-12">
        <div className="max-w-[1400px] mx-auto">
          {/* Breadcrumbs Navigation */}
          <nav className="flex items-center gap-2 text-xs uppercase tracking-[0.15em] text-primary/70 mb-4 sm:mb-6 font-medium">
            <span
              className="cursor-pointer hover:text-accent transition-colors"
              onClick={() => navigate(getPath("/"))}
            >
              Home
            </span>
            <span className="opacity-40">/</span>
            <span
              className="cursor-pointer hover:text-accent transition-colors"
              onClick={() => navigate(getPath("/shop"))}
            >
              Shop
            </span>
            <span className="opacity-40">/</span>
            <span className="text-primary font-bold capitalize truncate max-w-[200px] sm:max-w-none">
              {product.name}
            </span>
          </nav>

        {/* Product Main Grid (Gallery & Information) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Gallery Section */}
          <div className="lg:col-span-6 grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4 animate-slide-right">
            {/* Thumbnails */}
            {galleryImages.length > 1 && (
              <div className="md:col-span-2 order-2 md:order-1 flex flex-row md:flex-col gap-2.5 h-fit md:max-h-[420px] overflow-x-auto md:overflow-y-auto pb-2 md:pb-0 md:pr-1 custom-scrollbar scrollbar-hide">
                {galleryImages.map((thumb, idx) => {
                  const isSelected = currentDisplayImage === thumb;
                  return (
                    <button
                      key={idx}
                      onClick={() => handleThumbnailClick(thumb)}
                      className={`aspect-square w-16 md:w-full rounded-xl overflow-hidden border-2 transition-all duration-300 shrink-0 bg-white shadow-xs cursor-pointer ${
                        isSelected
                          ? "border-primary ring-2 ring-primary/20 scale-105"
                          : "border-primary/10 hover:border-accent/50 opacity-80 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={thumb}
                        alt={`${product.name} view ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}

            {/* Main Stage Image */}
            <div className={`${galleryImages.length > 1 ? "md:col-span-10" : "md:col-span-12"} order-1 md:order-2`}>
              <div className="w-full aspect-square sm:aspect-[4/5] max-h-[min(380px,52svh)] md:max-h-[min(420px,56svh)] rounded-2xl overflow-hidden border border-primary/10 relative group bg-gradient-to-b from-[#faf5f7] via-white to-[#fbf6f8] flex items-center justify-center p-4 shadow-inner" {...dragBind}>
                <img
                  src={currentDisplayImage}
                  alt={product.name}
                  draggable={false}
                  style={{ transform: `translateX(${dragOffset}px)`, transition: isDragging ? "none" : "transform 0.3s ease" }}
                  className="w-full h-full object-contain select-none drop-shadow-[0_20px_35px_rgba(131,37,78,0.12)]"
                />

                {/* Floating Quick Actions */}
                <div className="absolute top-4 right-4 flex flex-col gap-2.5 z-10">
                  <button
                    onClick={() => setIsWishlisted(!isWishlisted)}
                    aria-label="Wishlist"
                    style={{
                      backgroundColor: isWishlisted ? "#e11d48" : "#ffffff",
                      color: isWishlisted ? "#ffffff" : "#83254e",
                      borderColor: isWishlisted ? "#e11d48" : "rgba(131,37,78,0.2)",
                    }}
                    className="w-10 h-10 rounded-full flex items-center justify-center shadow-md border transition-all duration-300 hover:scale-110 active:scale-95 cursor-pointer bg-white"
                  >
                    <Heart
                      size={18}
                      className="transition-colors"
                      style={{
                        color: isWishlisted ? "#ffffff" : "#83254e",
                        stroke: isWishlisted ? "#ffffff" : "#83254e",
                        fill: isWishlisted ? "#ffffff" : "none",
                      }}
                    />
                  </button>
                  <button 
                    onClick={handleShare}
                    aria-label="Share"
                    title={copiedToast ? "Copied!" : "Share Product"}
                    style={{
                      backgroundColor: copiedToast ? "#10b981" : "#ffffff",
                      color: copiedToast ? "#ffffff" : "#83254e",
                      borderColor: copiedToast ? "#10b981" : "rgba(131,37,78,0.2)",
                    }}
                    className="w-10 h-10 rounded-full flex items-center justify-center shadow-md border transition-all duration-300 hover:scale-110 active:scale-95 cursor-pointer bg-white"
                  >
                    {copiedToast ? (
                      <Check size={18} style={{ color: "#ffffff", stroke: "#ffffff" }} />
                    ) : (
                      <Share2 size={18} style={{ color: "#83254e", stroke: "#83254e" }} />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Info & Options Section */}
          <div className="lg:col-span-6 flex flex-col gap-6 animate-slide-left">
            {/* Header: Rating, Title & Price in Single Row */}
            <div className="space-y-3 border-b border-primary/10 pb-5">
              <div className="flex items-center gap-3">
                <div className="flex bg-amber-50 px-2.5 py-1 rounded-full items-center gap-1.5 border border-amber-200 shadow-xs">
                  <Star size={13} fill="#d97706" className="text-amber-600" />
                  <span className="text-xs font-bold text-amber-950">
                    {product.rating || "4.8"}
                  </span>
                </div>
                <span className="text-xs text-primary/70 font-semibold tracking-tight">
                  ({product.reviews || 124} Verified Reviews)
                </span>
                {isOutOfStock && (
                  <span className="text-xs font-bold bg-red-50 text-red-700 px-3 py-0.5 rounded-full uppercase tracking-wider border border-red-200 ml-auto">
                    Out of Stock
                  </span>
                )}
              </div>

              {/* Title & Price in Single Row */}
              <div className="flex flex-wrap items-baseline justify-between gap-3 pt-1">
                <h1 className="font-serif text-2xl sm:text-3xl lg:text-[2.4rem] font-bold text-primary tracking-tight capitalize leading-tight">
                  {product.name}
                </h1>

                <div className="flex items-baseline gap-2.5">
                  <span className="text-2xl sm:text-3xl font-extrabold text-primary price">
                    {getDisplayPrice()}
                  </span>
                  {(activeVariant?.oldPrice || (activeVariant?.mrp && activeVariant?.mrp > activeVariant?.price ? `₹${activeVariant.mrp}` : null) || product.oldPrice) && (
                    <span className="text-base line-through text-primary/45 font-medium">
                      {activeVariant?.oldPrice || (activeVariant?.mrp ? `₹${activeVariant.mrp}` : product.oldPrice)}
                    </span>
                  )}
                  {(activeVariant?.discount || product.discount) && (
                    <span className="text-xs font-bold bg-[#f7c2d4] text-primary px-2 py-0.5 rounded-md uppercase tracking-wider border border-white/60 shadow-xs">
                      {activeVariant?.discount || product.discount}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Variant Option Selection */}
            <div className="space-y-4 bg-white/70 backdrop-blur-md p-4 sm:p-5 rounded-2xl border border-primary/10 shadow-sm">
              <div className="flex items-center justify-between border-b border-primary/10 pb-3">
                <h3 className="text-xs uppercase tracking-[0.15em] text-primary font-bold flex items-center gap-1.5">
                  <Tag size={14} className="text-accent" /> Available Variants
                </h3>
                <span className="text-xs font-bold text-primary bg-[#f7d7c4]/70 px-3 py-1 rounded-lg border border-accent/30 shadow-xs">
                  {selectedVariant ? formatVariantTitle(selectedVariant) : "Default"} — {getDisplayPrice()}
                </span>
              </div>

              <div className="space-y-4 pt-1">
                {attributeGroups.map((group) => {
                  const selectedVal = getSelectedAttrValue(group.name);
                  const isColorGroup =
                    group.name.toLowerCase().includes("color") ||
                    group.name.toLowerCase().includes("shade") ||
                    group.name.toLowerCase().includes("tone");

                  return (
                    <div key={group.name} className="space-y-2.5">
                      <div className="text-xs font-bold uppercase tracking-[0.15em] text-primary flex items-center gap-2">
                        <span>{group.name}:</span>
                        <span className="text-accent font-extrabold">
                          {selectedVal || "Select option"}
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2.5">
                        {group.options.map((opt) => {
                          const isSelected = selectedVal === opt;
                          const swatch = isColorGroup ? getColorSwatch(opt) : null;

                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => handleSelectAttributeOption(group.name, opt)}
                              className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 flex items-center gap-2 border cursor-pointer select-none ${
                                isSelected
                                  ? "scale-[1.03] shadow-md ring-2 ring-primary/20"
                                  : "hover:border-accent hover:bg-white/80"
                              }`}
                              style={{
                                backgroundColor: isSelected ? THEME_COLORS.primary : "#ffffff",
                                color: isSelected ? "#ffffff" : THEME_COLORS.primary,
                                borderColor: isSelected ? THEME_COLORS.primary : primaryAlpha(0.2),
                              }}
                            >
                              {/* Checkbox Icon */}
                              <div
                                className="w-4 h-4 rounded border flex items-center justify-center transition-colors shrink-0"
                                style={{
                                  backgroundColor: isSelected ? "#ffffff" : "#f9fafb",
                                  borderColor: isSelected ? "#ffffff" : primaryAlpha(0.3),
                                  color: isSelected ? THEME_COLORS.primary : "transparent",
                                }}
                              >
                                <Check size={11} strokeWidth={3.5} />
                              </div>

                              {/* Color Swatch Circle */}
                              {swatch && (
                                <span
                                  className="w-4 h-4 rounded-full border shrink-0 inline-block shadow-xs"
                                  style={{
                                    backgroundColor: swatch.hex,
                                    borderColor: swatch.isLight
                                      ? "rgba(0,0,0,0.25)"
                                      : "transparent",
                                  }}
                                />
                              )}

                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quantity */}
            {!isOutOfStock && (
              <div className="flex items-center gap-4 pt-2">
                <span className="text-xs font-bold uppercase tracking-[0.15em] text-primary">Quantity:</span>
                <div className="flex items-center bg-white rounded-full border border-primary/20 p-0.5 shadow-xs">
                  <button
                    type="button"
                    aria-label="Decrease quantity"
                    disabled={qty <= 1}
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="w-9 h-9 flex items-center justify-center text-primary rounded-full hover:bg-[#faf5f8] font-bold cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    −
                  </button>
                  <span className="w-8 text-center font-bold text-primary text-sm" aria-live="polite">{qty}</span>
                  <button
                    type="button"
                    aria-label="Increase quantity"
                    disabled={qty >= maxQty}
                    onClick={() => setQty((q) => Math.min(maxQty, q + 1))}
                    className="w-9 h-9 flex items-center justify-center text-primary rounded-full hover:bg-[#faf5f8] font-bold cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    +
                  </button>
                </div>
                {availableStock <= 5 && (
                  <span className="text-xs font-semibold text-rose-600">Only {availableStock} left</span>
                )}
              </div>
            )}

            {/* CTA Action Buttons */}
            <div className="grid grid-cols-2 gap-3.5 pt-2">

              <button
                disabled={isOutOfStock}
                onClick={() => handleAddToCart({ buyNow: true })}
                style={{
                  backgroundColor: isOutOfStock ? "#e5e7eb" : "#83254e",
                  color: isOutOfStock ? "#9ca3af" : "#ffffff",
                }}
                className="py-4 sm:py-4.5 rounded-2xl font-bold uppercase tracking-wider text-xs sm:text-sm text-white transition-all duration-300 shadow-md hover:shadow-lg hover:opacity-95 active:scale-[0.98] disabled:shadow-none disabled:bg-neutral-300 disabled:text-neutral-500 disabled:cursor-not-allowed cursor-pointer"
              >
                {isOutOfStock ? "Out of Stock" : "Buy Now"}
              </button>

              <button
                disabled={isOutOfStock}
                onClick={() => handleAddToCart()}
                style={{
                  backgroundColor: isOutOfStock ? "#f3f4f6" : "#ffffff",
                  color: isOutOfStock ? "#9ca3af" : "#83254e",
                  borderColor: isOutOfStock ? "#e5e7eb" : "#83254e",
                }}
                className="py-4 sm:py-4.5 rounded-2xl font-bold uppercase tracking-wider text-xs sm:text-sm transition-all duration-300 border-2 hover:bg-[#faf6f4] shadow-sm hover:shadow-md active:scale-[0.98] disabled:shadow-none disabled:bg-neutral-200 disabled:text-neutral-400 disabled:cursor-not-allowed cursor-pointer"
              >
                {isOutOfStock ? "Out of Stock" : "Add to Bag"}
              </button>
            </div>

            {/* Sensory Fragrance Metrics Bar */}
            <div className="bg-[#faf6f4] rounded-2xl p-4 sm:p-5 border border-primary/10 grid grid-cols-3 gap-3 text-center">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-primary/50 block mb-1">
                  Concentration
                </span>
                <p className="text-xs sm:text-sm font-serif font-bold text-primary">
                  Eau de Parfum
                </p>
              </div>
              <div className="border-x border-primary/10 px-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-primary/50 block mb-1">
                  Longevity
                </span>
                <p className="text-xs sm:text-sm font-serif font-bold text-primary">
                  8+ Hours
                </p>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest text-primary/50 block mb-1">
                  Sillage
                </span>
                <p className="text-xs sm:text-sm font-serif font-bold text-primary">
                  Radiant Aura
                </p>
              </div>
            </div>

            {/* Description Section */}
            <div className="bg-white/80 backdrop-blur-md rounded-2xl p-5 sm:p-6 border border-primary/10 shadow-xs space-y-2.5">
              <h4 className="text-primary font-serif font-bold text-lg">
                Olfactory Character
              </h4>
              <p className="text-primary/80 text-sm leading-relaxed font-normal">
                {product.description ||
                  "An exquisite formulation blending rare floral essences, luminous amber accords, and deep woody base notes created for timeless sophistication."}
              </p>
            </div>

            {/* Olfactory Notes Pyramid Section */}
            <div className="bg-white/90 backdrop-blur-md rounded-2xl p-5 sm:p-6 border border-primary/10 shadow-xs space-y-4">
              <h4 className="text-primary font-serif font-bold text-lg flex items-center gap-2">
                <Sparkles size={18} className="text-accent" />
                Olfactory Notes Pyramid
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
                {/* Top Notes */}
                <div className="bg-[#faf6f4] p-4 rounded-xl border border-primary/10 shadow-xs">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-accent block mb-1">
                    Top Notes
                  </span>
                  <p className="text-xs font-semibold text-primary leading-snug">
                    {product.notes?.top || "Luminous Bergamot, Pink Peppercorn, Fresh Citrus"}
                  </p>
                </div>

                {/* Heart Notes */}
                <div className="bg-[#faf6f4] p-4 rounded-xl border border-primary/10 shadow-xs">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-primary block mb-1">
                    Heart Notes
                  </span>
                  <p className="text-xs font-semibold text-primary leading-snug">
                    {product.notes?.heart || "Damask Rose, Wild Jasmine, French Orris"}
                  </p>
                </div>

                {/* Base Notes */}
                <div className="bg-[#faf6f4] p-4 rounded-xl border border-primary/10 shadow-xs">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-accent block mb-1">
                    Base Notes
                  </span>
                  <p className="text-xs font-semibold text-primary leading-snug">
                    {product.notes?.base || "Velvet Sandalwood, Golden Amber, White Musk"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Trust Badges Bar */}
        <div className="mt-10 pt-8 border-t border-primary/10 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
          {[
            {
              icon: ShieldCheck,
              title: "100% Original",
              sub: "Authenticity Guaranteed",
            },
            {
              icon: RotateCcw,
              title: "Verified Replacements",
              sub: "Transit Damage Guarantee",
            },
            { icon: Truck, title: "Fast Shipping", sub: "Express Pan-India Delivery" },
          ].map((badge, idx) => (
            <div
              key={idx}
              className="flex items-center gap-4 bg-white/70 backdrop-blur-md rounded-2xl p-4 border border-primary/10 shadow-xs group hover:bg-white transition-all duration-300"
            >
              <div className="w-12 h-12 rounded-xl bg-[#faf6f4] flex items-center justify-center text-primary group-hover:bg-primary group-hover:text-white transition-all duration-300 shadow-xs border border-primary/10 shrink-0">
                <badge.icon size={22} />
              </div>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-primary mb-0.5">
                  {badge.title}
                </h4>
                <p className="text-[10px] text-primary/70 uppercase tracking-widest leading-none font-medium">
                  {badge.sub}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>

    {/* Mobile Sticky Add to Bag Bar */}
    <div className="mobile-sticky-bar sm:hidden fixed bottom-0 left-0 right-0 z-90 bg-white/95 backdrop-blur-md border-t border-primary/10 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lg flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-xs font-serif font-bold text-primary truncate">
          {product.name}
        </p>
        <p className="text-sm font-extrabold text-primary price">
          {getDisplayPrice()}
        </p>
      </div>
      {isOutOfStock ? (
        <span className="px-5 py-3 rounded-full text-xs font-bold uppercase tracking-wider bg-neutral-200 text-neutral-500 shrink-0">
          Out of Stock
        </span>
      ) : (
        <div className="flex gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleAddToCart()}
            className="px-4 py-3 rounded-full text-xs font-bold uppercase tracking-wider border-2 border-primary text-primary bg-white active:scale-95"
          >
            Add
          </button>
          <button
            type="button"
            onClick={() => handleAddToCart({ buyNow: true })}
            style={{ backgroundColor: "#83254e", color: "#ffffff" }}
            className="px-5 py-3 rounded-full text-xs font-bold uppercase tracking-wider shadow-md active:scale-95"
          >
            Buy Now
          </button>
        </div>
      )}
    </div>
  </div>
);
};

export default ProductDetail;




