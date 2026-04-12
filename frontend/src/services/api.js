// services/api.js

import axios from "axios";

// Base URL from environment
const BASE_URL = import.meta.env.VITE_API_URL ?? "/api";

// Create Axios instance
const api = axios.create({
  baseURL: BASE_URL,
  withCredentials: true, // send cookies automatically
  timeout: 15000,
});

// Helper: get cookie value
const getCookie = (name) => {
  const cookies = document.cookie.split("; ");
  for (let cookie of cookies) {
    const [key, value] = cookie.split("=");
    if (key === name) return value;
  }
  return null;
};

// Request interceptor (CSRF protection)
api.interceptors.request.use((config) => {
  const token = getCookie("csrf_token");

  if (token && ["post", "patch", "delete"].includes(config.method)) {
    config.headers["X-CSRF-Token"] = token;
  }

  return config;
});

// Response interceptor (handle session expiry)
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (
      error.response?.status === 401 &&
      !window.location.pathname.startsWith("/admin/login")
    ) {
      window.location.href = "/admin/login?reason=session_expired";
    }

    return Promise.reject(error);
  }
);

// Safe error message
export const getErrorMessage = (error) => {
  return error?.response?.data?.message || "Something went wrong";
};

export default api;