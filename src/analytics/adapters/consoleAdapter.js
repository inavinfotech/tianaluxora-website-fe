/**
 * Development console adapter for live analytics inspection.
 */
export function createConsoleAdapter() {
  const isDebugEnabled = () => {
    try {
      return (
        import.meta.env.DEV ||
        localStorage.getItem("tiana_analytics_debug") === "true"
      );
    } catch {
      return Boolean(import.meta.env.DEV);
    }
  };

  return {
    name: "console",
    send(events) {
      if (!isDebugEnabled() || !events || events.length === 0) return;
      for (const ev of events) {
        console.debug(
          `%c[Analytics]%c ${ev.event_type}:${ev.event_name}`,
          "color:#83254e;font-weight:bold",
          "color:inherit",
          {
            path: ev.path,
            user_id: ev.user_id || null,
            properties: ev.properties,
          }
        );
      }
    },
    flush() {},
  };
}
