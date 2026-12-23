import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import analytics, { ANALYTICS_EVENTS } from "./index";

const SCROLL_MILESTONES = [25, 50, 75, 100];

const getScrollPercentage = () => {
  const docEl = document.documentElement;
  const scrollTop = window.scrollY || docEl.scrollTop || 0;
  const maxScroll = Math.max(0, docEl.scrollHeight - window.innerHeight);
  if (maxScroll <= 0) return 100;
  return Math.min(100, Math.round((scrollTop / maxScroll) * 100));
};

/**
 * Automatically tracks SPA route pageviews, scroll depth milestones, and active time-on-page.
 */
const RouteTracker = () => {
  const location = useLocation();
  const stateRef = useRef({
    path: null,
    activeMs: 0,
    lastTick: Date.now(),
    isVisible: typeof document !== "undefined" ? document.visibilityState === "visible" : true,
    maxScrollPct: 0,
    milestonesHit: new Set(),
  });

  useEffect(() => {
    analytics.init();
  }, []);

  useEffect(() => {
    const currentPath = location.pathname;
    if (currentPath.startsWith("/admin")) return;

    const st = stateRef.current;

    const emitEngagement = (targetPath) => {
      if (!targetPath || targetPath.startsWith("/admin")) return;
      const now = Date.now();
      if (st.isVisible) {
        st.activeMs += Math.max(0, now - st.lastTick);
        st.lastTick = now;
      }
      if (st.activeMs >= 300 || st.maxScrollPct > 0) {
        analytics.engagement(
          ANALYTICS_EVENTS.PAGE_ENGAGEMENT,
          {
            duration_ms: Math.round(st.activeMs),
            max_scroll_pct: st.maxScrollPct,
          },
          { path: targetPath }
        );
      }
    };

    // Reset state for new route
    st.path = currentPath;
    st.activeMs = 0;
    st.lastTick = Date.now();
    st.isVisible = document.visibilityState === "visible";
    st.maxScrollPct = 0;
    st.milestonesHit = new Set();

    // Wait one frame so page titles/content settle cleanly
    const rafId = requestAnimationFrame(() => {
      analytics.page(currentPath, document.title, {
        search: location.search || "",
      });
    });

    const handleScroll = () => {
      const pct = getScrollPercentage();
      if (pct > st.maxScrollPct) {
        st.maxScrollPct = pct;
      }
      for (const m of SCROLL_MILESTONES) {
        if (pct >= m && !st.milestonesHit.has(m)) {
          st.milestonesHit.add(m);
          analytics.engagement(
            ANALYTICS_EVENTS.SCROLL_MILESTONE,
            { depth_pct: m },
            { path: currentPath }
          );
        }
      }
    };

    const handleVisibility = () => {
      const now = Date.now();
      if (document.visibilityState === "hidden") {
        if (st.isVisible) {
          st.activeMs += Math.max(0, now - st.lastTick);
          st.isVisible = false;
        }
        emitEngagement(currentPath);
        analytics.flush(true);
      } else {
        st.isVisible = true;
        st.lastTick = now;
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("visibilitychange", handleVisibility);
      emitEngagement(currentPath);
    };
  }, [location.pathname, location.search]);

  return null;
};

export default RouteTracker;
