// src/components/admin/NotificationBell.jsx
import { useState, useEffect, useRef, useCallback, Fragment } from "react";
import { useQueryClient, useQuery, useMutation } from "@tanstack/react-query";
import { Bell, CheckCheck, X, ExternalLink, Inbox } from "lucide-react";
import { notificationApi } from "../../api/index";
import { useSocket } from "../../hooks/useSocket";
import { useAuth } from "../../context/AuthContext";
import { FaTableTennis } from "react-icons/fa";
import { GiBasketballBall } from "react-icons/gi";
import { useNavigate } from "react-router-dom";
import { nstDate, parseNST, NST_OFFSET_MS } from "../../utils/nst";

const CRIMSON = "#C8341A";

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────
function timeAgo(dateStr) {
  const diff = Date.now() - parseNST(dateStr).getTime();
  const s = Math.floor(diff / 1_000);
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  const d = Math.floor(h / 24);
  if (s < 5) return "Just now";
  if (s < 60) return `${s}s ago`;
  if (m < 2) return "1 min ago";
  if (m < 60) return `${m} min ago`;
  if (h < 2) return "1 hr ago";
  if (h < 24) return `${h} hrs ago`;
  if (d < 2) return "Yesterday";
  return parseNST(dateStr).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
/** Forces a re-render on an interval so timeAgo stays live */
function useTick(ms = 60_000) {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), ms);
    return () => clearInterval(id);
  }, [ms]);
}
function SportIcon({ metadata }) {
  if (!metadata?.sport_type) return <FaTableTennis className="text-lg" />;
  return metadata.sport_type === "basketball"
    ? <GiBasketballBall className="text-md text-[#C8341A]" />
    : <FaTableTennis className="text-sm text-[#C8341A]" />;
}

/** Group notifications into Today / Yesterday / Earlier (NST-aware) */
function groupByDate(list) {
  const groups = { Today: [], Yesterday: [], Earlier: [] };

  // "Today" boundary computed in NST, expressed back as a UTC epoch
  const nstNow = nstDate(); // UTC-fielded Date representing "now" in NST
  const todayUTCFields = Date.UTC(
    nstNow.getUTCFullYear(),
    nstNow.getUTCMonth(),
    nstNow.getUTCDate(),
  );
  const todayStartEpoch = todayUTCFields - NST_OFFSET_MS;
  const yesterdayStartEpoch = todayStartEpoch - 86_400_000;

  for (const n of list) {
    const t = parseNST(n.created_at).getTime();
    if (t >= todayStartEpoch) groups.Today.push(n);
    else if (t >= yesterdayStartEpoch) groups.Yesterday.push(n);
    else groups.Earlier.push(n);
  }
  return groups;
}

// ─────────────────────────────────────────────────────────────
// Browser / OS notification (Web Notifications API)
// ─────────────────────────────────────────────────────────────
function requestBrowserPermission() {
  if (!("Notification" in window)) return;
  if (Notification.permission === "default") Notification.requestPermission();
}

function fireBrowserNotif(notif) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  const n = new Notification(notif.title, {
    body: notif.message,
    icon: "/favicon.ico",
    tag: `booking-${notif.id}`,
    silent: false,
  });
  // Auto-close after 6 s so it doesn't pile up
  setTimeout(() => n.close(), 6_000);
}

// ─────────────────────────────────────────────────────────────
// Toast component — slides in from top-right like Facebook
// ─────────────────────────────────────────────────────────────
function NotifToast({ notif, onClose, onView }) {
  // Auto-dismiss after 5 s
  useEffect(() => {
    const t = setTimeout(onClose, 5_000);
    return () => clearTimeout(t);
  }, [onClose]);

  return (
    <div
      className="pointer-events-auto flex w-[320px] items-start gap-3
                 rounded-2xl border border-border bg-card px-4 py-3
                 shadow-elevated animate-slide-in border-b-2 border-[#C8341A]"
      role="alert"
      aria-live="polite"
    >
      <div
        className="grid h-10 w-10  text-[#C8341A] flex-none place-items-center rounded-xl text-lg "
        style={{ background: CRIMSON + "18" }}
        aria-hidden="true"
      >
        <SportIcon metadata={notif.metadata} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-foreground leading-snug">
          {notif.title}
        </p>
        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground leading-relaxed">
          {notif.message}
        </p>
        <button
          onClick={() => { onView(); onClose(); }}
          className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold
                     transition-opacity hover:opacity-70"
          style={{ color: CRIMSON }}
        >
          View booking
          <ExternalLink size={9} aria-hidden="true" />
        </button>
      </div>
      <button
        onClick={onClose}
        aria-label="Dismiss"
        className="mt-0.5 flex-none grid h-5 w-5 place-items-center rounded-md
                   text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <X size={11} aria-hidden="true" />
      </button>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Single notification row
// ─────────────────────────────────────────────────────────────
function NotifRow({ notif, onMarkRead, onNavigate, isNew }) {
  const ageSec = (Date.now() - parseNST(notif.created_at).getTime()) / 1000;

  // Tick every 5s if <2min old, every 30s if <1hr, else every minute
  const interval = ageSec < 120 ? 5_000 : ageSec < 3600 ? 30_000 : 60_000;
  useTick(interval);

  const unread = !notif.is_read;


  return (
    <div
      className={[
        "group relative flex cursor-pointer gap-3 px-4 py-3.5 transition-colors duration-150",
        unread ? "bg-card hover:bg-muted/60" : "hover:bg-muted/40",
        isNew ? "animate-highlight" : "",
      ].join(" ")}
      onClick={() => onNavigate(notif)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && onNavigate(notif)}
      aria-label={`${notif.title}. ${unread ? "Unread." : "Read."}`}
    >
      {/* Unread dot */}
      {unread && (
        <span
          aria-hidden="true"
          className="absolute left-1.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full"
          style={{ background: CRIMSON }}
        />
      )}

      {/* Icon */}
      <div
        className="grid h-9 w-9 flex-none place-items-center rounded-xl text-base
                   transition-transform duration-200 group-hover:scale-105"
        style={{ background: unread ? CRIMSON + "18" : "hsl(var(--muted))" }}
        aria-hidden="true"
      >
        <SportIcon metadata={notif.metadata} />
      </div>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <p className={[
          "truncate text-sm leading-snug",
          unread ? "font-semibold text-foreground" : "font-medium text-muted-foreground",
        ].join(" ")}>
          {notif.title}
        </p>
        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground leading-relaxed">
          {notif.message}
        </p>
        <p className="mt-1 text-[10px] font-medium text-muted-foreground/80">
          {timeAgo(notif.created_at)}
        </p>
      </div>

      {/* Mark-read button */}
      {unread && (
        <button
          onClick={(e) => { e.stopPropagation(); onMarkRead(notif.id); }}
          aria-label="Mark as read"
          title="Mark as read"
          className="flex-none self-start mt-0.5 grid h-6 w-6 place-items-center
                     rounded-md text-muted-foreground opacity-0 group-hover:opacity-100
                     transition-opacity duration-150 hover:bg-muted hover:text-foreground
                     focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring
                     focus-visible:opacity-100"
        >
          <CheckCheck size={12} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────
export default function NotificationBell() {
  const { admin } = useAuth();
  const isAuth = !!admin;
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [open, setOpen] = useState(false);
  const [toasts, setToasts] = useState([]);   // live toast queue
  const [newIds, setNewIds] = useState(new Set()); // highlight newly arrived rows
  const [page, setPage] = useState(1);    // pagination
  const [hasMore, setHasMore] = useState(true);

  const panelRef = useRef(null);
  const buttonRef = useRef(null);
  const listRef = useRef(null);

  const PAGE_SIZE = 15;
  const LIST_KEY = ["notifications"];
  const COUNT_KEY = ["notifications-count"];

  // ── Request browser notification permission on mount ────────
  useEffect(() => { if (isAuth) requestBrowserPermission(); }, [isAuth]);

  // ── List query ───────────────────────────────────────────────
  const { data, isLoading, isFetching } = useQuery({
    queryKey: [...LIST_KEY, page],
    queryFn: () => notificationApi.getAll({ limit: PAGE_SIZE, page }),
    enabled: isAuth && open,
    staleTime: 30_000,
    keepPreviousData: true,
    throwOnError: false,
    retry: 1,
    onSuccess: (r) => {
      const total = r?.data?.data?.total ?? 0;
      setHasMore(page * PAGE_SIZE < total);
    },
  });

  // ── Count query ──────────────────────────────────────────────
  const { data: countData } = useQuery({
    queryKey: COUNT_KEY,
    queryFn: () => notificationApi.getUnreadCount(),
    select: (r) => r?.data?.data?.unreadCount ?? 0,
    enabled: isAuth,
    staleTime: 30_000,
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    throwOnError: false,
    retry: false,
  });

  const unreadCount = countData ?? 0;
  const hasUnread = unreadCount > 0;
  const notifications = data?.data?.data?.notifications ?? [];
  const groups = groupByDate(notifications);

  // ── Invalidate and re-fetch list when panel opens / page changes
  const invalidateList = useCallback(() => {
    qc.invalidateQueries({ queryKey: LIST_KEY });
  }, [qc]);

  useEffect(() => { if (open) invalidateList(); }, [open]); // eslint-disable-line

  // ── Mark-one mutation ────────────────────────────────────────
  const markOne = useMutation({
    mutationFn: (id) => notificationApi.markRead(id),
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: [...LIST_KEY, page] });
      const prev = qc.getQueryData([...LIST_KEY, page]);
      qc.setQueryData([...LIST_KEY, page], (old) => {
        if (!old?.data?.data) return old;
        return {
          ...old,
          data: {
            ...old.data, data: {
              ...old.data.data,
              notifications: old.data.data.notifications.map((n) =>
                n.id === id ? { ...n, is_read: 1 } : n,
              ),
              unreadCount: Math.max(0, (old.data.data.unreadCount ?? 1) - 1),
            }
          },
        };
      });
      qc.setQueryData(COUNT_KEY, (old) => Math.max(0, (old ?? 1) - 1));
      return { prev };
    },
    onError: (_err, _id, ctx) => {
      if (ctx?.prev) qc.setQueryData([...LIST_KEY, page], ctx.prev);
    },
    throwOnError: false,
  });

  // ── Mark-all mutation ────────────────────────────────────────
  const markAll = useMutation({
    mutationFn: () => notificationApi.markAllRead(),
    onMutate: async () => {
      await qc.cancelQueries({ queryKey: [...LIST_KEY, page] });
      const prev = qc.getQueryData([...LIST_KEY, page]);
      qc.setQueryData([...LIST_KEY, page], (old) => {
        if (!old?.data?.data) return old;
        return {
          ...old,
          data: {
            ...old.data, data: {
              ...old.data.data,
              notifications: old.data.data.notifications.map((n) => ({ ...n, is_read: 1 })),
              unreadCount: 0,
            }
          },
        };
      });
      qc.setQueryData(COUNT_KEY, () => 0);
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData([...LIST_KEY, page], ctx.prev);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: LIST_KEY }),
    throwOnError: false,
  });

  // ── Navigate to booking when a notification is clicked ───────
  const handleNavigate = useCallback((notif) => {
    if (notif.metadata?.bookingId) {
      navigate(`/admin/bookings?id=${notif.metadata.bookingId}`);
    } else {
      navigate("/admin/bookings");
    }
    if (!notif.is_read) markOne.mutate(notif.id);
    setOpen(false);
  }, [navigate, markOne]);

  // ── Dismiss a toast ──────────────────────────────────────────
  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t._toastId !== id));
  }, []);

  // ── Real-time: notification:new ──────────────────────────────
  const handleNotifNew = useCallback((notif) => {
    // 1. Bump badge count
    qc.setQueryData(COUNT_KEY, (old) => (old ?? 0) + 1);

    // 2. Prepend to list cache if panel already has data
    qc.setQueryData([...LIST_KEY, 1], (old) => {
      if (!old?.data?.data) return old;
      const prev = old.data.data;
      return {
        ...old,
        data: {
          ...old.data, data: {
            ...prev,
            notifications: [notif, ...prev.notifications],
            unreadCount: (prev.unreadCount ?? 0) + 1,
          }
        },
      };
    });

    // 3. Show toast
    setToasts((prev) => [...prev.slice(-2), { ...notif, _toastId: Date.now() }]);

    // 4. Highlight row in panel
    setNewIds((prev) => new Set([...prev, notif.id]));
    setTimeout(() => setNewIds((prev) => {
      const next = new Set(prev); next.delete(notif.id); return next;
    }), 4_000);

    // 5. Browser / OS notification (only when tab not focused)
    if (document.hidden) fireBrowserNotif(notif);
  }, [qc]);

  useSocket({ isAuthenticated: isAuth, onNotificationNew: handleNotifNew });

  // ── Infinite scroll: load more when near bottom ──────────────
  useEffect(() => {
    const el = listRef.current;
    if (!el || !hasMore) return;
    const onScroll = () => {
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 60 && !isFetching) {
        setPage((p) => p + 1);
      }
    };
    el.addEventListener("scroll", onScroll);
    return () => el.removeEventListener("scroll", onScroll);
  }, [hasMore, isFetching]);

  // Reset page when panel closes
  useEffect(() => { if (!open) setPage(1); }, [open]);

  // ── Close on outside click / Escape ─────────────────────────
  useEffect(() => {
    if (!open) return;
    const onEscape = (e) => { if (e.key === "Escape") setOpen(false); };
    const onOutside = (e) => {
      if (
        panelRef.current && !panelRef.current.contains(e.target) &&
        buttonRef.current && !buttonRef.current.contains(e.target)
      ) setOpen(false);
    };
    document.addEventListener("keydown", onEscape);
    document.addEventListener("mousedown", onOutside);
    return () => {
      document.removeEventListener("keydown", onEscape);
      document.removeEventListener("mousedown", onOutside);
    };
  }, [open]);

  // Focus panel on open
  useEffect(() => { if (open) panelRef.current?.focus(); }, [open]);

  // ─────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────
  return (
    <>
      {/* ── Toast portal — top-right corner ─────────────────── */}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed right-4 top-4 z-[9999]
                   flex flex-col items-end gap-2"
      >
        {toasts.map((t) => (
          <NotifToast
            key={t._toastId}
            notif={t}
            onClose={() => dismissToast(t._toastId)}
            onView={() => handleNavigate(t)}
          />
        ))}
      </div>

      {/* ── Bell button ──────────────────────────────────────── */}
      <div className="relative">
        <button
          ref={buttonRef}
          onClick={() => setOpen((v) => !v)}
          aria-label={`Notifications${hasUnread ? ` — ${unreadCount} unread` : ""}`}
          aria-expanded={open}
          aria-haspopup="dialog"
          className="relative grid h-9 w-9 place-items-center rounded-lg
                     text-muted-foreground transition-colors duration-150
                     hover:bg-muted hover:text-foreground
                     focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring "
        >
          <Bell
            size={17}
            aria-hidden="true"
            className={hasUnread ? "animate-bell" : ""}
            style={{ color: CRIMSON }}
          />
          {hasUnread && (
            <span
              aria-hidden="true"
              className="absolute right-1.5 top-1.5 flex h-[18px] min-w-[18px]
                         items-center justify-center rounded-full px-1
                         text-[9px] font-bold leading-none text-white
                         ring-2 ring-background transition-all duration-300"
              style={{ background: CRIMSON }}
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>

        {/* ── Dropdown panel ───────────────────────────────── */}
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="false"
          aria-label="Notifications"
          tabIndex={-1}
          className={[
            "absolute right-0 top-[calc(100%+8px)] z-50",
            "w-[340px] sm:w-[380px]",
            "overflow-hidden rounded-2xl border border-border bg-card shadow-elevated",
            "transition-all duration-200 ease-out origin-top-right",
            "focus-visible:outline-none",
            open
              ? "scale-100 opacity-100 pointer-events-auto"
              : "scale-95 opacity-0 pointer-events-none",
          ].join(" ")}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div className="flex items-center gap-2">
              <Bell size={14} style={{ color: CRIMSON }} aria-hidden="true" />
              <span className="font-display text-base font-semibold">Notifications</span>
              {hasUnread && (
                <span
                  className="inline-flex h-5 min-w-[20px] items-center justify-center
                             rounded-full px-1.5 text-[10px] font-bold text-white"
                  style={{ background: CRIMSON }}
                  aria-label={`${unreadCount} unread`}
                >
                  {unreadCount}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              {hasUnread && (
                <button
                  onClick={() => markAll.mutate()}
                  disabled={markAll.isPending}
                  title="Mark all as read"
                  aria-label="Mark all notifications as read"
                  className="flex items-center gap-1.5 rounded-lg px-2 py-1
                             text-xs font-medium text-muted-foreground
                             transition-colors hover:bg-muted hover:text-foreground
                             disabled:opacity-50
                             focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <CheckCheck size={12} aria-hidden="true" />
                  <span className="hidden sm:inline">All read</span>
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
                className="grid h-7 w-7 place-items-center rounded-lg
                           text-muted-foreground transition-colors
                           hover:bg-muted hover:text-foreground
                           focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* List */}
          <div
            ref={listRef}
            className="max-h-[460px] overflow-y-auto overscroll-contain scroll-smooth"
            role="list"
            aria-label="Notification list"
          >
            {isLoading && open ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex gap-3 px-4 py-3.5 animate-pulse" role="listitem">
                  <div className="h-9 w-9 flex-none rounded-xl bg-muted" />
                  <div className="flex-1 space-y-2 pt-0.5">
                    <div className="h-3 w-3/4 rounded-full bg-muted" />
                    <div className="h-3 w-full rounded-full bg-muted" />
                    <div className="h-2.5 w-1/4 rounded-full bg-muted" />
                  </div>
                </div>
              ))
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2
                              py-16 text-center text-sm text-muted-foreground">
                <Inbox size={32} strokeWidth={1.2} className="opacity-25" aria-hidden="true" />
                <p className="font-semibold">You're all caught up</p>
                <p className="text-xs opacity-60">New bookings will appear here in real-time.</p>
              </div>
            ) : (
              Object.entries(groups).map(([label, items]) => {
                if (!items.length) return null;
                return (
                  <Fragment key={label}>
                    {/* Date group header */}
                    <div className="sticky top-0 z-10 bg-muted/80 backdrop-blur-sm
                                    px-4 py-1.5 text-[10px] font-semibold uppercase
                                    tracking-wider text-muted-foreground border-b border-border/50">
                      {label}
                    </div>
                    {items.map((notif) => (
                      <div key={notif.id} role="listitem">
                        <NotifRow
                          notif={notif}
                          onMarkRead={(id) => markOne.mutate(id)}
                          onNavigate={handleNavigate}
                          isNew={newIds.has(notif.id)}
                        />
                      </div>
                    ))}
                  </Fragment>
                );
              })
            )}

            {/* Load-more spinner */}
            {isFetching && !isLoading && (
              <div className="flex justify-center py-4">
                <div
                  className="h-4 w-4 animate-spin rounded-full border-2 border-muted
                             border-t-foreground"
                  aria-label="Loading more"
                />
              </div>
            )}

            {/* End of list */}
            {!hasMore && notifications.length > PAGE_SIZE && (
              <p className="py-4 text-center text-[10px] text-muted-foreground/50">
                All caught up ✓
              </p>
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="border-t border-border px-4 py-2.5 text-center">
              <span className="text-xs text-muted-foreground">
                {notifications.length} notification{notifications.length !== 1 ? "s" : ""}
                {hasMore ? " — scroll for more" : ""}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ── Keyframe animations (injected once) ──────────────── */}
      <style>{`
        @keyframes slide-in {
          from { opacity: 0; transform: translateX(16px) scale(0.97); }
          to   { opacity: 1; transform: translateX(0)    scale(1);    }
        }
        @keyframes highlight {
          0%   { background-color: hsl(var(--card)); }
          25%  { background-color: ${CRIMSON}18; }
          100% { background-color: transparent; }
        }
        @keyframes bell-ring {
          0%,100% { transform: rotate(0deg);   }
          15%     { transform: rotate(18deg);  }
          30%     { transform: rotate(-16deg); }
          45%     { transform: rotate(12deg);  }
          60%     { transform: rotate(-8deg);  }
          75%     { transform: rotate(4deg);   }
        }
        .animate-slide-in  { animation: slide-in  0.25s cubic-bezier(.22,1,.36,1) both; }
        .animate-highlight { animation: highlight  3s ease-out both; }
        .animate-bell      { animation: bell-ring  0.7s ease-in-out; }
      `}</style> 
    </>
  );
}