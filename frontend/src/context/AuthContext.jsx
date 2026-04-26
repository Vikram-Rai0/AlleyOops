import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import toast from "react-hot-toast";
import {
  apiAdminLogin,
  apiAdminLogout,
  apiGetMe,
} from "../services/api";

const SESSION_TIMEOUT = 30 * 60; // 30 min

const AuthContext = createContext(null);

/* ───────────────────────────────
   Provider
─────────────────────────────── */
export function AuthProvider({ children }) {
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sessionSecondsLeft, setSessionSecondsLeft] = useState(null);

  const logoutTimerRef = useRef(null);
  const lastActivityRef = useRef(Date.now());

  /* ─── Restore session ─── */
  useEffect(() => {
    let isMounted = true;

    const fetchMe = async () => {
      try {
        const res = await apiGetMe();
        if (isMounted) setAdmin(res.admin);
      } catch {
        if (isMounted) setAdmin(null);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchMe();

    return () => {
      isMounted = false;
    };
  }, []);

  /* ─── Logout ─── */
  const logout = useCallback(
    async (showMessage = false) => {
      clearTimeout(logoutTimerRef.current);

      try {
        await apiAdminLogout();
      } catch {
        // ignore API failure
      }

      setAdmin(null);
      setSessionSecondsLeft(null);

      if (showMessage) {
        toast.error("Session expired. Please log in again.");
      }

      window.location.replace("/admin/login");
    },
    []
  );

  /* ─── Reset Session ─── */
  const resetSession = useCallback(() => {
    if (!admin) return;

    lastActivityRef.current = Date.now();

    clearTimeout(logoutTimerRef.current);

    setSessionSecondsLeft(SESSION_TIMEOUT);

    logoutTimerRef.current = setTimeout(() => {
      logout(true);
    }, SESSION_TIMEOUT * 1000);
  }, [admin, logout]);

  /* ─── Activity tracking ─── */
  useEffect(() => {
    if (!admin) return;

    const EVENTS = [
      "mousemove",
      "keydown",
      "click",
      "scroll",
      "touchstart",
    ];

    let throttle = false;

    const handleActivity = () => {
      if (throttle) return;

      throttle = true;

      setTimeout(() => {
        throttle = false;
      }, 2000);

      resetSession();
    };

    EVENTS.forEach((event) =>
      window.addEventListener(event, handleActivity, { passive: true })
    );

    resetSession();

    return () => {
      EVENTS.forEach((event) =>
        window.removeEventListener(event, handleActivity)
      );

      clearTimeout(logoutTimerRef.current);
    };
  }, [admin, resetSession]);

  /* ─── Login ─── */
  const login = useCallback(
    async (credentials) => {
      try {
        const res = await apiAdminLogin(credentials);

        setAdmin(res.admin);
        toast.success(`Welcome back, ${res.admin.username}!`);

        resetSession();
      } catch (err) {
        toast.error(
          err?.response?.data?.message || "Login failed"
        );
        throw err;
      }
    },
    [resetSession]
  );

  return (
    <AuthContext.Provider
      value={{
        admin,
        loading,
        isLoggedIn: !!admin && !loading,
        sessionSecondsLeft,
        login,
        logout: () => logout(false),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

/* ───────────────────────────────
   Hook
─────────────────────────────── */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}