// context/AuthContext.jsx

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import toast from "react-hot-toast";
import { apiAdminLogin, apiAdminLogout, apiGetMe } from "../services/api";

const SESSION_TIMEOUT = 30 * 60; // 30 minutes

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [sessionSecondsLeft, setSessionSecondsLeft] = useState(null);

  const logoutTimerRef = useRef(null);
  const countdownRef = useRef(null);
  const lastResetRef = useRef(0);
  const isLoggingOut = useRef(false);

  // ── Restore session on refresh ───────────────────────────
  useEffect(() => {
    const checkSession = async () => {
      try {
        const { admin } = await apiGetMe();
        setAdmin(admin);
      } catch {
        setAdmin(null);
      }
    };

    checkSession();
  }, []);

  // ── Logout ───────────────────────────────────────────────
  const logout = useCallback(async () => {
    if (isLoggingOut.current) return;
    isLoggingOut.current = true;

    clearTimeout(logoutTimerRef.current);
    clearInterval(countdownRef.current);

    try {
      await apiAdminLogout();
    } catch {}

    setAdmin(null);
    setSessionSecondsLeft(null);

    window.location.href = "/admin/login";
  }, []);

  // ── Reset session timer (with throttle) ──────────────────
  const resetSessionTimer = useCallback(() => {
    if (!admin) return;

    const now = Date.now();
    if (now - lastResetRef.current < 5000) return;
    lastResetRef.current = now;

    clearTimeout(logoutTimerRef.current);
    clearInterval(countdownRef.current);

    setSessionSecondsLeft(SESSION_TIMEOUT);

    let remaining = SESSION_TIMEOUT;

    countdownRef.current = setInterval(() => {
      if (document.hidden) return;

      remaining -= 1;
      setSessionSecondsLeft(remaining);

      if (remaining <= 0) clearInterval(countdownRef.current);
    }, 1000);

    logoutTimerRef.current = setTimeout(() => {
      toast.error("Session expired. Please log in again.");
      logout();
    }, SESSION_TIMEOUT * 1000);
  }, [admin, logout]);

  // ── Track user activity ──────────────────────────────────
  useEffect(() => {
    if (!admin) return;

    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];
    const handleActivity = () => resetSessionTimer();

    events.forEach((e) =>
      window.addEventListener(e, handleActivity, { passive: true })
    );

    resetSessionTimer();

    return () => {
      events.forEach((e) =>
        window.removeEventListener(e, handleActivity)
      );
      clearTimeout(logoutTimerRef.current);
      clearInterval(countdownRef.current);
    };
  }, [admin, resetSessionTimer]);

  // ── Login ────────────────────────────────────────────────
  const login = useCallback(async (credentials) => {
    const { admin } = await apiAdminLogin(credentials);
    setAdmin(admin);

    toast.success(`Welcome back, ${admin.username}!`);

    resetSessionTimer(); // start session immediately
  }, [resetSessionTimer]);

  return (
    <AuthContext.Provider
      value={{
        admin,
        isLoggedIn: admin !== null,
        sessionSecondsLeft,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}