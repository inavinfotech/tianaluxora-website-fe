/**
 * Unified Analytics Logger Wrapper.
 * Decouples storefront tracking calls from backend/external analytics providers.
 */
import { ANALYTICS_EVENTS, sanitizeProperties } from "./events";
import {
  generateId,
  getAnonymousId,
  getDeviceContext,
  getSessionInfo,
  markSessionLanded,
} from "./session";
import { createBackendAdapter } from "./adapters/backendAdapter";
import { createConsoleAdapter } from "./adapters/consoleAdapter";
import { observeWebVitals } from "./webVitals";

class AnalyticsWrapper {
  constructor() {
    this.adapters = [];
    this.userId = null;
    this.userTraits = {};
    this.enabled = true;
    this.initialized = false;
    this._stopVitals = null;
  }

  init({ adapters } = {}) {
    if (this.initialized) return;
    this.initialized = true;

    try {
      if (localStorage.getItem("tiana_analytics_optout") === "true") {
        this.enabled = false;
      }
    } catch {
      // Ignore storage failures
    }

    const defaultAdapters = adapters || [
      createBackendAdapter(),
      createConsoleAdapter(),
    ];
    for (const adapter of defaultAdapters) {
      this.registerAdapter(adapter);
    }

    if (typeof window !== "undefined") {
      const flushAll = () => this.flush(true);
      window.addEventListener("pagehide", flushAll);
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") flushAll();
      });

      this._stopVitals = observeWebVitals((metric, value) => {
        this.vital(metric, value);
      });
    }
  }

  registerAdapter(adapter) {
    if (!adapter || typeof adapter.send !== "function") return;
    this.adapters.push(adapter);
    if (typeof adapter.init === "function") {
      try {
        adapter.init();
      } catch {
        // Ignore adapter init failure
      }
    }
  }

  setEnabled(isEnabled) {
    this.enabled = Boolean(isEnabled);
    try {
      if (this.enabled) localStorage.removeItem("tiana_analytics_optout");
      else localStorage.setItem("tiana_analytics_optout", "true");
    } catch {
      // Ignore
    }
  }

  _dispatch(eventName, eventType, properties = {}, overrides = {}) {
    if (!this.enabled) return;
    if (!this.initialized) this.init();

    const path =
      overrides.path ||
      (typeof window !== "undefined" ? window.location.pathname : "/");

    if (path.startsWith("/admin")) return;

    const { sessionId } = getSessionInfo();
    const anonymousId = getAnonymousId();
    const cleanProps = sanitizeProperties(properties) || {};

    const event = {
      event_id: generateId("evt"),
      event_name: eventName,
      event_type: eventType,
      session_id: sessionId,
      anonymous_id: anonymousId,
      user_id: this.userId ? String(this.userId) : null,
      path,
      title:
        overrides.title ??
        (typeof document !== "undefined" ? document.title : ""),
      properties: cleanProps,
      context: getDeviceContext(),
      timestamp: new Date().toISOString(),
    };

    for (const adapter of this.adapters) {
      try {
        adapter.send([event]);
      } catch {
        // Isolate adapter failures
      }
    }
  }

  page(path, title, properties = {}) {
    const isLanding = markSessionLanded();
    if (isLanding) {
      this._dispatch(
        ANALYTICS_EVENTS.LANDING_VIEWED,
        "track",
        { entry_path: path, ...properties },
        { path, title }
      );
    }
    this._dispatch(ANALYTICS_EVENTS.PAGE_VIEWED, "page", properties, {
      path,
      title,
    });
  }

  track(eventName, properties = {}, overrides = {}) {
    if (!eventName) return;
    this._dispatch(eventName, "track", properties, overrides);
  }

  engagement(eventName, properties = {}, overrides = {}) {
    this._dispatch(eventName, "engagement", properties, overrides);
  }

  identify(userId, traits = {}) {
    if (!userId) return;
    const prev = this.userId;
    this.userId = String(userId);
    this.userTraits = sanitizeProperties(traits) || {};
    if (prev !== this.userId) {
      this._dispatch("user_identified", "identify", this.userTraits);
    }
  }

  reset() {
    this.userId = null;
    this.userTraits = {};
  }

  vital(metric, value, properties = {}) {
    this._dispatch(ANALYTICS_EVENTS.WEB_VITAL, "vital", {
      metric,
      value,
      ...properties,
    });
  }

  error(eventName, properties = {}) {
    this._dispatch(eventName || ANALYTICS_EVENTS.FRONTEND_ERROR, "error", properties);
  }

  flush(useBeacon = false) {
    for (const adapter of this.adapters) {
      if (typeof adapter.flush === "function") {
        try {
          adapter.flush(useBeacon);
        } catch {
          // Ignore
        }
      }
    }
  }
}

export const analytics = new AnalyticsWrapper();
export { ANALYTICS_EVENTS };
export default analytics;
