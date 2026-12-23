/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect } from "react";
import analytics, { ANALYTICS_EVENTS } from "../analytics";

const CartContext = createContext();

export const useCart = () => useContext(CartContext);

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState(() => {
    try {
      const savedCart = localStorage.getItem("tiana_cart");
      return savedCart ? JSON.parse(savedCart) : [];
    } catch (e) {
      console.error("Failed to parse cart from localStorage", e);
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Save cart to localStorage on change
  useEffect(() => {
    localStorage.setItem("tiana_cart", JSON.stringify(cartItems));
  }, [cartItems]);

  const getMaxQty = (item) => {
    const stock = item.stock ?? item.stock_quantity;
    const n = Number(stock);
    return Number.isFinite(n) && n > 0 ? n : Infinity;
  };

  /**
   * Add a product to the bag.
   * @param {object} product
   * @param {{ quantity?: number, openDrawer?: boolean }} [opts]
   */
  const addToCart = (product, { quantity = 1, openDrawer = true } = {}) => {
    if (!product) return;
    const stock = product.stock ?? product.quantity ?? product.stock_quantity;
    const reserved = product.reserved ?? 0;
    if (stock !== undefined && stock !== null && stock - reserved <= 0) {
      console.warn("Cannot add out-of-stock item to cart");
      return;
    }
    const qty = Math.max(1, Number(quantity) || 1);
    const priceNum = parseFloat(String(product.price || 0).replace(/[^0-9.]/g, "")) || 0;

    setCartItems((prev) => {
      const existingItem = prev.find(
        (item) =>
          item.id === product.id && item.variant_id === product.variant_id,
      );
      if (existingItem) {
        return prev.map((item) =>
          item.id === product.id && item.variant_id === product.variant_id
            ? {
                ...item,
                quantity: Math.min(item.quantity + qty, getMaxQty(item)),
              }
            : item,
        );
      }
      const item = { ...product, addedAt: new Date().toISOString() };
      return [...prev, { ...item, quantity: Math.min(qty, getMaxQty(item)) }];
    });
    analytics.track(ANALYTICS_EVENTS.CART_ITEM_ADDED, {
      product_id: String(product.base_product_id || product.id),
      variant_id: product.variant_id ? String(product.variant_id) : null,
      name: product.name,
      price: priceNum,
      quantity: qty,
      variant_name: product.selectedSize || product.tag || null,
    });
    if (openDrawer) setIsCartOpen(true);
  };

  const removeFromCart = (productId, variantId) => {
    analytics.track(ANALYTICS_EVENTS.CART_ITEM_REMOVED, {
      product_id: String(productId),
      variant_id: variantId ? String(variantId) : null,
    });
    setCartItems((prev) =>
      prev.filter(
        (item) => item.id !== productId || item.variant_id !== variantId,
      ),
    );
  };

  const updateQuantity = (productId, variantId, quantity) => {
    if (quantity < 1) return;
    analytics.track(ANALYTICS_EVENTS.CART_QUANTITY_UPDATED, {
      product_id: String(productId),
      variant_id: variantId ? String(variantId) : null,
      quantity,
    });
    setCartItems((prev) =>
      prev.map((item) =>
        item.id === productId && item.variant_id === variantId
          ? { ...item, quantity: Math.min(quantity, getMaxQty(item)) }
          : item,
      ),
    );
  };

  const clearCart = () => {
    setCartItems([]);
  };

  const cartTotal = cartItems.reduce((total, item) => {
    const priceStr = String(item.price).replace(/[^0-9.]/g, "");
    const price = parseFloat(priceStr) || 0;
    return total + price * item.quantity;
  }, 0);

  const cartCount = cartItems.reduce((count, item) => count + item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartTotal,
        cartCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};
