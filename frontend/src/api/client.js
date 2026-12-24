// src/api/client.js
import axios from "axios";

// ── Stale cookie cleanup (one-time, safe to keep) ─────────────
document.cookie =
  "session_id=; Path=/api; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Strict";

const api = axios.create({
  baseURL:         import.meta.env.VITE_API_URL || "/api",
  withCredentials: true,
  timeout:         15_000,
});

// ── CSRF token store ──────────────────────────────────────────
// Production (Vercel → Railway): third-party cookie partitioning blocks
// document.cookie from reading csrf_token. The backend sends the token via
// X-CSRF-Token (exposed in CORS) and optionally in JSON response bodies.
let csrfTokenMemory = null;

export const setCsrfToken = (token) => {
  if (token && typeof token === "string") csrfTokenMemory = token;
};

export const clearCsrfToken = () => {
  csrfTokenMemory = null;
};

const readCsrfFromCookie = () => {
  try {
    const row = document.cookie
      .split("; ")
      .find((r) => r.startsWith("csrf_token="));
    return row ? decodeURIComponent(row.split("=")[1]) : null;
  } catch {
    return null;
  }
};

const getCsrfToken = () => csrfTokenMemory || readCsrfFromCookie();

const extractCsrfFromResponse = (res) => {
  const header =
    res.headers?.["x-csrf-token"] ??
    res.headers?.["X-CSRF-Token"];
  if (header) setCsrfToken(header);

  const body = res.data?.data?.csrfToken;
  if (body) setCsrfToken(body);
};

// ── Request interceptor ───────────────────────────────────────
const MUTATING = new Set(["post", "put", "patch", "delete"]);

api.interceptors.request.use((config) => {
  if (MUTATING.has(config.method?.toLowerCase())) {
    const token = getCsrfToken();
    if (token) config.headers["X-CSRF-Token"] = token;
  }
  return config;
});

// ── Response interceptor ──────────────────────────────────────
api.interceptors.response.use(
  (res) => {
    extractCsrfFromResponse(res);
    return res;
  },
  (error) => {
    if (error.response) extractCsrfFromResponse(error.response);

    const status      = error.response?.status;
    const requestUrl = error.config?.url ?? "";
    const isAdminRequest = requestUrl.startsWith("/admin/");
    const isAdminAuthCheck = requestUrl === "/admin/me";
    const isAdminLogin =
      requestUrl === "/admin/login" || requestUrl === "/admin/register";
    if (
      status === 401 &&
      isAdminRequest &&
      !isAdminAuthCheck &&
      !isAdminLogin
    ) {
      window.dispatchEvent(new Event("auth:expired"));
    }
    return Promise.reject(error);
  },
);

/**
 * Fetch a CSRF token for the current session (creates session if needed).
 * Safe to call before the first mutating request in production.
 */
// ✅ AFTER — coalesce concurrent calls into one request
let _csrfInitInFlight = null;

export const ensureCsrfToken = async () => {
  // Atomic: read once, return immediately if already have token
  const existing = getCsrfToken();
  if (existing) return existing;

  // Second caller joins the first caller's in-flight request
  if (_csrfInitInFlight) return _csrfInitInFlight;

  _csrfInitInFlight = api
    .get("/csrf-init")
    .then(() => {
      _csrfInitInFlight = null;
      return getCsrfToken();
    })
    .catch((err) => {
      _csrfInitInFlight = null;
      throw err;
    });

  return _csrfInitInFlight;
};

// CSRF bootstrap runs from AuthProvider / BookPage — avoids duplicate /csrf-init on every import.

export default api;
export { api };
