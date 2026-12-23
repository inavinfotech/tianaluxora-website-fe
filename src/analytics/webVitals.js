/**
 * Lightweight Core Web Vitals observer (LCP, CLS, INP, TTFB) with zero dependencies.
 */
export function observeWebVitals(onReport) {
  if (typeof window === "undefined" || typeof PerformanceObserver === "undefined") {
    return () => {};
  }

  const cleanups = [];
  const reported = new Set();
  const reportOnce = (metric, value) => {
    if (reported.has(metric) || !Number.isFinite(value)) return;
    reported.add(metric);
    onReport(metric, value);
  };

  // TTFB from Navigation Timing
  try {
    const nav = performance.getEntriesByType("navigation")?.[0];
    if (nav && nav.responseStart > 0) {
      reportOnce("TTFB", Math.round(nav.responseStart));
    }
  } catch {
    // Ignore unsupported navigation entries
  }

  let lcpValue = 0;
  let clsValue = 0;
  let inpValue = 0;

  try {
    const lcpObs = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const last = entries[entries.length - 1];
      if (last) lcpValue = Math.round(last.startTime);
    });
    lcpObs.observe({ type: "largest-contentful-paint", buffered: true });
    cleanups.push(() => lcpObs.disconnect());
  } catch {
    // Ignore
  }

  try {
    const clsObs = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) {
          clsValue += entry.value;
        }
      }
    });
    clsObs.observe({ type: "layout-shift", buffered: true });
    cleanups.push(() => clsObs.disconnect());
  } catch {
    // Ignore
  }

  try {
    const inpObs = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.duration > inpValue) {
          inpValue = Math.round(entry.duration);
        }
      }
    });
    inpObs.observe({ type: "event", durationThreshold: 40, buffered: true });
    cleanups.push(() => inpObs.disconnect());
  } catch {
    // Ignore
  }

  const flushVitals = () => {
    if (lcpValue > 0) reportOnce("LCP", lcpValue);
    if (clsValue >= 0) reportOnce("CLS", Number(clsValue.toFixed(4)));
    if (inpValue > 0) reportOnce("INP", inpValue);
  };

  const onVisibility = () => {
    if (document.visibilityState === "hidden") flushVitals();
  };
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", flushVitals);

  return () => {
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("pagehide", flushVitals);
    cleanups.forEach((fn) => fn());
  };
}
