/**
 * Centralized API client — all backend requests go through here.
 * Base URL loaded from environment variable.
 */
import analytics, { ANALYTICS_EVENTS } from "../analytics";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const reportApiError = (method, endpoint, status, message) => {
  if (String(endpoint).includes("/api/analytics")) return;
  analytics.error(ANALYTICS_EVENTS.API_ERROR, {
    method,
    endpoint: String(endpoint).split("?")[0],
    status: status || 0,
    message: message || "API request failed",
  });
};

const trackedFetch = async (method, endpoint, options) => {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
    if (response.status >= 500) {
      reportApiError(method, endpoint, response.status, response.statusText);
    }
    return response;
  } catch (err) {
    reportApiError(method, endpoint, 0, err?.message || "Network error");
    throw err;
  }
};

const getHeaders = () => {
  const token = localStorage.getItem("token");
  const headers = {
    "Content-Type": "application/json",
  };
  if (token && token !== "null" && token !== "undefined") {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
};

export const api = {
  async get(endpoint) {
    return trackedFetch("GET", endpoint, {
      headers: getHeaders(),
    });
  },

  async post(endpoint, data) {
    return trackedFetch("POST", endpoint, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
  },

  async put(endpoint, data) {
    return trackedFetch("PUT", endpoint, {
      method: "PUT",
      headers: getHeaders(),
      body: JSON.stringify(data),
    });
  },

  async delete(endpoint) {
    return trackedFetch("DELETE", endpoint, {
      method: "DELETE",
      headers: getHeaders(),
    });
  },
};

export default api;
