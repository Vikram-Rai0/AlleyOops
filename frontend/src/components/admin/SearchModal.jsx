import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  Search,
  X,
  ArrowRight,
  CalendarDays,
  User,
  Trophy,
  Loader2,
} from "lucide-react";
import { adminApi } from "../../api/index";
import { useSearch } from "../../context/SearchContext";
import { useDebounce } from "../../hooks/useDebounce";
import { CRIMSON, GREEN, AMBER, BLUE } from "../../constants/brand";

// ── Status badge ──────────────────────────────────────────────
const STATUS_COLORS = {
  pending: { bg: `${AMBER}18`, text: AMBER },
  confirmed: { bg: `${GREEN}18`, text: GREEN },
  completed: { bg: `${BLUE}18`, text: BLUE },
  auto_completed: { bg: "#FEF3C7", text: "#92400E" },
  rejected: { bg: `${CRIMSON}18`, text: CRIMSON },
  active: { bg: `${GREEN}18`, text: GREEN },
  inactive: { bg: `${CRIMSON}18`, text: CRIMSON },
};

function MiniBadge({ status }) {
  const c = STATUS_COLORS[status] ?? { bg: "#f3f4f6", text: "#6b7280" };
  return (
    <span
      className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
      style={{ background: c.bg, color: c.text }}
    >
      {status === "auto_completed" ? "⚡ auto" : status}
    </span>
  );
}

// ── SearchModal ───────────────────────────────────────────────
export default function SearchModal() {
  const { isOpen, closeSearch } = useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState({ bookings: [], courts: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeIdx, setActive] = useState(-1);

  const inputRef = useRef(null);
  const listRef = useRef(null);
  const abortRef = useRef(null);

  // Shared debounce hook — no longer duplicated inline
  const debouncedQ = useDebounce(query.trim(), 300);

  // ── Reset on open ─────────────────────────────────────────
  useEffect(() => {
    if (isOpen) {
      setQuery("");
      setResults({ bookings: [], courts: [] });
      setError(null);
      setActive(-1);
      const t = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(t);
    }
  }, [isOpen]);

  // ── Fetch ─────────────────────────────────────────────────
  useEffect(() => {
    if (!isOpen) return;

    if (!debouncedQ) {
      setResults({ bookings: [], courts: [] });
      setActive(-1);
      return;
    }

    abortRef.current?.abort();
    abortRef.current = new AbortController();

    let cancelled = false;
    setLoading(true);
    setError(null);

    const fetchBookings = async () => {
      try {
        const res = await adminApi.getBookings({
          search: debouncedQ,
          limit: 6,
        });
        if (cancelled) return;
        const bookings = res?.data?.data ?? [];

        // Client-side courts filter from React Query cache
        const raw = qc.getQueryData(["admin-courts"]);
        const allCourts = raw?.data?.data ?? [];
        const q = debouncedQ.toLowerCase();
        const courts = allCourts.filter(
          (c) =>
            c.court_name?.toLowerCase().includes(q) ||
            c.sport_type?.toLowerCase().includes(q),
        );

        setResults({ bookings, courts });
        setActive(-1);
      } catch (err) {
        if (
          cancelled ||
          err.name === "CanceledError" ||
          err.name === "AbortError"
        )
          return;
        setError("Something went wrong. Try again.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchBookings();
    return () => {
      cancelled = true;
    };
  }, [debouncedQ, isOpen, qc]);

  // ── Flatten results for keyboard nav ─────────────────────
  const flat = useMemo(() => {
    const items = [];
    results.bookings.forEach((b) => items.push({ type: "booking", data: b }));
    results.courts.forEach((c) => items.push({ type: "court", data: c }));
    return items;
  }, [results]);

  const navigateTo = useCallback(
    (item) => {
      navigate(item.type === "booking" ? "/admin/bookings" : "/admin/courts");
      closeSearch();
    },
    [navigate, closeSearch],
  );

  // ── Keyboard handling ─────────────────────────────────────
  const handleKeyDown = useCallback(
    (e) => {
      if (!isOpen) return;

      if (e.key === "Escape") {
        closeSearch();
        return;
      }
      if (flat.length === 0) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActive((i) => Math.min(i + 1, flat.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActive((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter" && activeIdx >= 0) {
        e.preventDefault();
        navigateTo(flat[activeIdx]);
      }
    },
    [isOpen, flat, activeIdx, navigateTo, closeSearch],
  );

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  // ── Scroll active item into view ──────────────────────────
  useEffect(() => {
    if (activeIdx < 0 || !listRef.current) return;
    const el = listRef.current.querySelector(`[data-idx="${activeIdx}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [activeIdx]);

  if (!isOpen) return null;

  const hasResults = flat.length > 0;
  const showEmpty = debouncedQ && !loading && !hasResults && !error;
  const showPrompt = !debouncedQ && !loading;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center"
      aria-modal="true"
      role="dialog"
      aria-label="Global search"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={closeSearch}
        aria-hidden="true"
      />

      {/* Panel */}
      <div
        className="relative z-10 mt-[10vh] w-full max-w-xl mx-4 flex flex-col
                   rounded-2xl border border-white/10 bg-[#1A1D23]
                   shadow-[0_32px_80px_rgba(0,0,0,0.6)]
                   overflow-hidden
                   animate-in fade-in slide-in-from-top-4 duration-200"
      >
        {/* Input row */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/8">
          {loading ? (
            <Loader2
              size={16}
              className="flex-shrink-0 text-gray-500 animate-spin"
            />
          ) : (
            <Search
              size={16}
              className="flex-shrink-0 text-gray-500"
              aria-hidden="true"
            />
          )}
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search bookings by name, email, phone…"
            className="flex-1 bg-transparent text-sm text-white placeholder:text-gray-500
                       focus:outline-none caret-[#C8341A]"
            autoComplete="off"
            spellCheck="false"
            aria-label="Search"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="flex-shrink-0 rounded-md p-1 text-gray-500
                         hover:bg-white/8 hover:text-gray-300 transition-colors"
            >
              <X size={14} />
            </button>
          )}
          <kbd
            className="flex-shrink-0 hidden sm:inline-flex rounded border border-white/12
                          bg-white/5 px-1.5 py-0.5 text-[10px] text-gray-500 font-mono"
          >
            Esc
          </kbd>
        </div>

        {/* Results area */}
        <div
          ref={listRef}
          className="max-h-[min(420px,60vh)] overflow-y-auto overscroll-contain py-2"
        >
          {error && (
            <p className="px-4 py-8 text-center text-sm text-red-400">
              {error}
            </p>
          )}

          {showPrompt && (
            <div className="px-4 py-8 text-center">
              <Search
                size={28}
                className="mx-auto mb-3 text-gray-600"
                aria-hidden="true"
              />
              <p className="text-sm text-gray-500">
                Type a customer name, email, or phone number
              </p>
              <p className="mt-1 text-xs text-gray-600">
                Also searches court names
              </p>
            </div>
          )}

          {showEmpty && (
            <div className="px-4 py-8 text-center">
              <p className="text-sm text-gray-400">
                No results for{" "}
                <span className="text-white font-medium">"{debouncedQ}"</span>
              </p>
              <p className="mt-1 text-xs text-gray-600">
                Try a different name, email, or phone
              </p>
            </div>
          )}

          {/* Bookings group */}
          {results.bookings.length > 0 && (
            <section aria-labelledby="search-bookings-header">
              <p
                id="search-bookings-header"
                className="px-4 pb-1.5 pt-2 text-[10px] font-bold uppercase
                           tracking-widest text-gray-600"
              >
                Bookings
              </p>
              <ul role="list">
                {results.bookings.map((b, i) => {
                  const flatIdx = i;
                  const isActive = activeIdx === flatIdx;
                  const startTime = String(b.requested_time || "").slice(0, 5);

                  return (
                    <li key={b.id} role="option" aria-selected={isActive}>
                      <button
                        data-idx={flatIdx}
                        onClick={() => navigateTo({ type: "booking", data: b })}
                        onMouseEnter={() => setActive(flatIdx)}
                        className={[
                          "w-full flex items-center gap-3 px-4 py-3 text-left transition-colors",
                          isActive ? "bg-white/6" : "hover:bg-white/4",
                        ].join(" ")}
                      >
                        <div
                          className="flex h-9 w-9 flex-none items-center justify-center
                                     rounded-full text-sm font-bold flex-shrink-0"
                          style={{ background: `${CRIMSON}20`, color: CRIMSON }}
                          aria-hidden="true"
                        >
                          {b.name?.[0]?.toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-white truncate">
                              {b.name}
                            </span>
                            <span className="text-[10px] font-mono text-gray-500">
                              {b.display_id}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                            <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                              <User size={10} aria-hidden="true" />
                              {b.email}
                              {b.phone && (
                                <span className="text-gray-600">
                                  {" "}
                                  · {b.phone}
                                </span>
                              )}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                            <span className="text-xs text-gray-500">
                              {b.sport_type === "basketball" ? "🏀" : "🏓"}{" "}
                              <span className="capitalize">{b.sport_type}</span>
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs text-gray-500">
                              <CalendarDays size={10} aria-hidden="true" />
                              {b.requested_date}
                              {startTime && ` · ${startTime}`}
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                          <MiniBadge status={b.status} />
                          <ArrowRight
                            size={13}
                            className={[
                              "text-gray-600 transition-opacity",
                              isActive ? "opacity-100" : "opacity-0",
                            ].join(" ")}
                            aria-hidden="true"
                          />
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* Courts group */}
          {results.courts.length > 0 && (
            <section aria-labelledby="search-courts-header">
              {results.bookings.length > 0 && (
                <div
                  className="mx-4 my-1 border-t border-white/6"
                  aria-hidden="true"
                />
              )}
              <p
                id="search-courts-header"
                className="px-4 pb-1.5 pt-2 text-[10px] font-bold uppercase
                           tracking-widest text-gray-600"
              >
                Courts
              </p>
              <ul role="list">
                {results.courts.map((c, i) => {
                  const flatIdx = results.bookings.length + i;
                  const isActive = activeIdx === flatIdx;

                  return (
                    <li key={c.id} role="option" aria-selected={isActive}>
                      <button
                        data-idx={flatIdx}
                        onClick={() => navigateTo({ type: "court", data: c })}
                        onMouseEnter={() => setActive(flatIdx)}
                        className={[
                          "w-full flex items-center gap-3 px-4 py-3 text-left transition-colors",
                          isActive ? "bg-white/6" : "hover:bg-white/4",
                        ].join(" ")}
                      >
                        <div
                          className="flex h-9 w-9 flex-none items-center justify-center
                                     rounded-full text-sm flex-shrink-0"
                          style={{ background: `${BLUE}20`, color: BLUE }}
                          aria-hidden="true"
                        >
                          <Trophy size={16} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-white truncate">
                            {c.court_name}
                          </p>
                          <p className="mt-0.5 text-xs text-gray-400">
                            {c.sport_type === "basketball" ? "🏀" : "🏓"}{" "}
                            <span className="capitalize">{c.sport_type}</span>
                            {" · "}
                            Rs. {Number(c.hourly_rate).toLocaleString()}/hr
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                          <MiniBadge status={c.status} />
                          <ArrowRight
                            size={13}
                            className={[
                              "text-gray-600 transition-opacity",
                              isActive ? "opacity-100" : "opacity-0",
                            ].join(" ")}
                            aria-hidden="true"
                          />
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        {/* Footer hint */}
        <div
          className="flex items-center gap-4 border-t border-white/6
                        px-4 py-2.5 text-[11px] text-gray-600"
        >
          <span className="flex items-center gap-1">
            <kbd
              className="rounded border border-white/10 bg-white/5
                            px-1 py-0.5 font-mono text-[10px]"
            >
              ↑↓
            </kbd>
            Navigate
          </span>
          <span className="flex items-center gap-1">
            <kbd
              className="rounded border border-white/10 bg-white/5
                            px-1 py-0.5 font-mono text-[10px]"
            >
              ↵
            </kbd>
            Go to page
          </span>
          <span className="flex items-center gap-1">
            <kbd
              className="rounded border border-white/10 bg-white/5
                            px-1 py-0.5 font-mono text-[10px]"
            >
              Esc
            </kbd>
            Close
          </span>
          <span className="ml-auto">Searching bookings &amp; courts</span>
        </div>
      </div>
    </div>
  );
}
