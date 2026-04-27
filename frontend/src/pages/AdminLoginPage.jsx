import { useEffect, useReducer, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../services/api";

const MAX = 5;
function reduce(s, { f, v }) {
  return { ...s, [f]: v };
}

export default function AdminLoginPage() {
  const [form, dispatch] = useReducer(reduce, {
    username: "",
    password: "",
  });

  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(null);
  const [timeLeft, setTimeLeft] = useState(0);

  const { login, isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from || "/admin/dashboard";

  useEffect(() => {
    if (isLoggedIn) navigate(from, { replace: true });
  }, [isLoggedIn, navigate, from]);

  // Lock timer
  useEffect(() => {
    if (!lockedUntil) return;

    const t = setInterval(() => {
      const diff = Math.max(
        0,
        Math.ceil((lockedUntil - Date.now()) / 1000)
      );

      setTimeLeft(diff);

      if (diff === 0) {
        setLockedUntil(null);
        setAttempts(0);
      }
    }, 1000);

    return () => clearInterval(t);
  }, [lockedUntil]);

  const isLocked = Boolean(lockedUntil && Date.now() < lockedUntil);

  const set = (f) => (e) =>
    dispatch({ f, v: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (isLocked || busy) return;

    const errs = {};
    if (!form.username.trim()) errs.username = "Required";
    if (!form.password) errs.password = "Required";

    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);

    try {
      await login({
        username: form.username.trim().toLowerCase(),
        password: form.password,
      });
    } catch (err) {
      const next = attempts + 1;
      setAttempts(next);

      if (next >= MAX) {
        setLockedUntil(Date.now() + 15 * 60 * 1000);
        toast.error("Too many attempts. Locked for 15 minutes.");
      } else {
        const left = MAX - next;
        toast.error(
          `${getErrorMessage(err)} (${left} attempt${left !== 1 ? "s" : ""} left)`
        );
      }

      dispatch({ f: "password", v: "" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--dark)] flex items-center justify-center px-6 relative overflow-hidden">

      {/* Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[var(--red)] opacity-[.07] rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-[var(--green)] opacity-[.05] rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-[420px]">

        {/* Logo */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-3">
            <div className="w-10 h-10 bg-[var(--red)] rounded-xl flex items-center justify-center text-white font-bold">
              SZ
            </div>
            <span className="text-white text-2xl tracking-widest">
              SPORTZONE
            </span>
          </div>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-10 backdrop-blur-xl">

          <p className="text-xs uppercase text-red-400 mb-2">
            Admin Portal
          </p>

          <h1 className="text-3xl font-bold text-white mb-2">
            Sign in
          </h1>

          <p className="text-white/40 text-sm mb-6">
            Authorized access only
          </p>

          {/* Lock alert */}
          {isLocked && (
            <div
              role="alert"
              aria-live="polite"
              className="mb-5 bg-red-500/10 border border-red-500/20 text-red-300 px-4 py-3 rounded-lg text-sm"
            >
              🔒 Locked. Try again in <strong>{timeLeft}s</strong>
            </div>
          )}

          <form onSubmit={submit} className="space-y-4">

            <input
              type="text"
              placeholder="Username"
              value={form.username}
              onChange={set("username")}
              disabled={isLocked}
              className="w-full px-4 py-3 rounded-lg bg-white/5 text-white border border-white/10"
            />
            {errors.username && (
              <p className="text-xs text-red-400">{errors.username}</p>
            )}

            <input
              type="password"
              placeholder="Password"
              value={form.password}
              onChange={set("password")}
              disabled={isLocked}
              className="w-full px-4 py-3 rounded-lg bg-white/5 text-white border border-white/10"
            />
            {errors.password && (
              <p className="text-xs text-red-400">{errors.password}</p>
            )}

            <button
              disabled={busy || isLocked}
              className="w-full bg-red-600 hover:bg-red-500 text-white py-3 rounded-lg font-semibold disabled:opacity-50"
            >
              {busy ? "Signing in..." : "Login"}
            </button>
          </form>

          {attempts > 0 && !isLocked && (
            <p className="text-xs text-amber-400 mt-4 text-center">
              {attempts} failed attempt(s)
            </p>
          )}
        </div>

        <p className="text-center text-white/30 text-xs mt-6">
          <a href="/" className="hover:text-white">
            Back to site
          </a>
        </p>
      </div>
    </div>
  );
}