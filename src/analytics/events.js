/**
 * Canonical analytics event taxonomy and property sanitizer.
 */
export const ANALYTICS_EVENTS = {
  // Navigation & Engagement
  LANDING_VIEWED: "landing_viewed",
  PAGE_VIEWED: "page_viewed",
  PAGE_ENGAGEMENT: "page_engagement",
  SCROLL_MILESTONE: "scroll_milestone",

  // E-Commerce Funnel
  CATALOG_VIEWED: "catalog_viewed",
  PRODUCT_VIEWED: "product_viewed",
  VARIANT_SELECTED: "variant_selected",
  CART_ITEM_ADDED: "cart_item_added",
  CART_ITEM_REMOVED: "cart_item_removed",
  CART_QUANTITY_UPDATED: "cart_quantity_updated",
  CART_VIEWED: "cart_viewed",
  CHECKOUT_STARTED: "checkout_started",
  ADDRESS_SAVED: "address_saved",
  COUPON_APPLIED: "coupon_applied",
  COUPON_FAILED: "coupon_failed",
  PAYMENT_INITIATED: "payment_initiated",
  PAYMENT_DISMISSED: "payment_dismissed",
  PAYMENT_FAILED: "payment_failed",
  ORDER_COMPLETED: "order_completed",
  ORDER_SUCCESS_VIEWED: "order_success_viewed",

  // Account Funnel
  LOGIN_COMPLETED: "login_completed",
  SIGNUP_COMPLETED: "signup_completed",
  LOGOUT: "logout",

  // Telemetry
  WEB_VITAL: "web_vital",
  FRONTEND_ERROR: "frontend_error",
  API_ERROR: "api_error",
};

const BLOCKED_KEYS = new Set([
  "password",
  "token",
  "access_token",
  "refresh_token",
  "secret",
  "api_key",
  "authorization",
  "email",
  "phone",
  "phone_number",
  "shipping_phone",
  "address",
  "address_line",
  "shipping_address",
  "postal_code",
  "razorpay_signature",
  "card",
  "cvv",
]);

export function sanitizeProperties(input, depth = 0) {
  if (depth > 4 || input === undefined) return undefined;
  if (input === null || typeof input === "boolean" || typeof input === "number") {
    return input;
  }
  if (typeof input === "string") {
    return input.slice(0, 500);
  }
  if (Array.isArray(input)) {
    return input.slice(0, 25).map((item) => sanitizeProperties(item, depth + 1));
  }
  if (typeof input === "object") {
    const out = {};
    for (const [k, v] of Object.entries(input)) {
      if (BLOCKED_KEYS.has(String(k).toLowerCase())) continue;
      const clean = sanitizeProperties(v, depth + 1);
      if (clean !== undefined) {
        out[String(k).slice(0, 64)] = clean;
      }
    }
    return out;
  }
  return String(input).slice(0, 200);
}
