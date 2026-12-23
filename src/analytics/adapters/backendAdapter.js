/**
 * First-party FastAPI backend adapter with batching and sendBeacon unload fallback.
 */
const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";
const ENDPOINT = `${API_BASE_URL}/api/analytics/events`;

export function createBackendAdapter({ flushIntervalMs = 5000, maxBatchSize = 10 } = {}) {
  let queue = [];
  let timerId = null;

  const postBatch = async (batch, useBeacon = false) => {
    if (!batch || batch.length === 0) return;
    const payload = JSON.stringify({ events: batch });

    if (useBeacon && typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      try {
        const blob = new Blob([payload], { type: "text/plain;charset=UTF-8" });
        if (navigator.sendBeacon(ENDPOINT, blob)) {
          return;
        }
      } catch {
        // Fall through to keepalive fetch
      }
    }

    try {
      const headers = { "Content-Type": "application/json" };
      const token = localStorage.getItem("token");
      if (token && token !== "null" && token !== "undefined") {
        headers["Authorization"] = `Bearer ${token}`;
      }
      await fetch(ENDPOINT, {
        method: "POST",
        headers,
        body: payload,
        keepalive: true,
      });
    } catch {
      // Never propagate analytics network failures to storefront UI
    }
  };

  const flush = (useBeacon = false) => {
    if (queue.length === 0) return;
    const batch = queue.splice(0, 50);
    postBatch(batch, useBeacon);
    if (queue.length > 0) {
      flush(useBeacon);
    }
  };

  const startTimer = () => {
    if (timerId || typeof window === "undefined") return;
    timerId = window.setInterval(() => flush(false), flushIntervalMs);
  };

  return {
    name: "first-party-backend",
    init() {
      startTimer();
    },
    send(events) {
      if (!events || events.length === 0) return;
      startTimer();
      queue.push(...events);
      if (queue.length >= maxBatchSize) {
        flush(false);
      }
    },
    flush(useBeacon = false) {
      flush(useBeacon);
    },
    destroy() {
      if (timerId) {
        window.clearInterval(timerId);
        timerId = null;
      }
      flush(true);
    },
  };
}
