/**
 * Anonymous visitor & session lifecycle with UTM attribution.
 */
const ANON_KEY = "tiana_anon_id";
const SESSION_KEY = "tiana_session_id";
const SESSION_TS_KEY = "tiana_session_last_ts";
const SESSION_UTM_KEY = "tiana_session_utm";
const SESSION_LANDED_KEY = "tiana_session_landed";
const SESSION_TIMEOUT_MS = 30 * 60 * 1000;

export function generateId(prefix = "id") {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, "")}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getAnonymousId() {
  try {
    let id = localStorage.getItem(ANON_KEY);
    if (!id) {
      id = generateId("anon");
      localStorage.setItem(ANON_KEY, id);
    }
    return id;
  } catch {
    return generateId("anon");
  }
}

export function getSessionInfo() {
  const now = Date.now();
  try {
    const existing = sessionStorage.getItem(SESSION_KEY);
    const lastTs = Number(sessionStorage.getItem(SESSION_TS_KEY) || 0);
    const expired = !existing || !lastTs || now - lastTs > SESSION_TIMEOUT_MS;

    let sessionId = existing;
    let isNewSession = false;
    if (expired) {
      sessionId = generateId("sess");
      sessionStorage.setItem(SESSION_KEY, sessionId);
      sessionStorage.removeItem(SESSION_LANDED_KEY);
      isNewSession = true;
    }
    sessionStorage.setItem(SESSION_TS_KEY, String(now));
    return { sessionId, isNewSession };
  } catch {
    return { sessionId: generateId("sess"), isNewSession: false };
  }
}

export function markSessionLanded() {
  try {
    if (sessionStorage.getItem(SESSION_LANDED_KEY)) return false;
    sessionStorage.setItem(SESSION_LANDED_KEY, "1");
    return true;
  } catch {
    return false;
  }
}

export function getUtmParams() {
  try {
    const params = new URLSearchParams(window.location.search || "");
    const fresh = {};
    for (const key of ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"]) {
      const val = params.get(key);
      if (val) fresh[key] = val.slice(0, 120);
    }
    if (Object.keys(fresh).length > 0) {
      sessionStorage.setItem(SESSION_UTM_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const cached = sessionStorage.getItem(SESSION_UTM_KEY);
    return cached ? JSON.parse(cached) : {};
  } catch {
    return {};
  }
}

export function getDeviceContext() {
  return {
    referrer: typeof document !== "undefined" ? document.referrer || "" : "",
    utm: getUtmParams(),
    viewport_w: typeof window !== "undefined" ? window.innerWidth : null,
    viewport_h: typeof window !== "undefined" ? window.innerHeight : null,
  };
}
