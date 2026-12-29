// src/hooks/useSocket.js
import { useEffect, useRef } from "react";

// In production: VITE_SOCKET_URL points directly to Railway.
// WebSockets can't go through Vercel's proxy — API calls use /api instead.
// In development: falls back to localhost:5000.
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? "http://localhost:5000";

// ── Module-scope socket reference ─────────────────────────────
// `socket.io-client` is now dynamically imported — it never enters the
// initial JS payload. Public pages that don't open a socket (most of
// them) no longer pay for this library at all. The vendor-socket chunk
// (already split out in vite.config.js manualChunks) is fetched on
// first connectSocket() call and cached by the browser after that.
let _socket = null;
let _socketPromise = null;
let _epoch = 0; // bumped on disconnect to invalidate any in-flight load

async function loadSocket() {
  if (_socket) return _socket;
  if (_socketPromise) return _socketPromise;

  const epoch = _epoch;
  _socketPromise = import("socket.io-client").then(({ io }) => {
    _socketPromise = null;
    // disconnectSocket() ran while the chunk was still loading — bail
    if (epoch !== _epoch) return null;

    _socket = io(SOCKET_URL, {
      withCredentials: true,
      transports: ["websocket", "polling"],
      autoConnect: false, // never connect until auth is confirmed
      reconnectionAttempts: 5,
      reconnectionDelay: 2_000,
      reconnectionDelayMax: 10_000,
    });
    return _socket;
  });

  return _socketPromise;
}

/**
 * Call after successful authentication.
 * Now async — loads socket.io-client on first call, no-ops on later ones.
 * Existing callers that don't `await` this (AuthProvider's fire-and-forget
 * calls) keep working exactly as before.
 */
export const connectSocket = async () => {
  const socket = await loadSocket();
  if (socket && !socket.connected) socket.connect();
  return socket;
};

/**
 * Call on logout or session expiry.
 * Destroys the socket so the next login creates a fresh one
 * with the correct session cookie.
 */
export const disconnectSocket = () => {
  _epoch++; // invalidate any load() in flight
  if (_socket) {
    _socket.disconnect();
    _socket.removeAllListeners();
    _socket = null;
  }
  _socketPromise = null;
};

// ── Event names ────────────────────────────────────────────────
// TO "public:slots":   slot:updated  |  slots:batch
// TO "admin":          booking:new   |  booking:updated  |
//                      dashboard:refresh  |  notification:new
// TO "user:<sid>":     waitlist:available

/**
 * Subscribe to socket events.
 *
 * @param {object} opts
 * @param {boolean}   opts.isAuthenticated — connect only when true
 * @param {boolean=}  opts.publicSlotEvents — connect for public slot updates
 * @param {boolean=}  opts.publicBookingEvents — connect for public booking status updates
 * @param {boolean=}  opts.publicCourtEvents — connect for public court status updates
 * @param {Function=} opts.onSlotUpdated
 * @param {Function=} opts.onSlotsBatch
 * @param {Function=} opts.onSlotsRefresh
 * @param {Function=} opts.onCourtUpdated
 * @param {Function=} opts.onBookingNew
 * @param {Function=} opts.onBookingUpdated
 * @param {Function=} opts.onDashboardRefresh
 * @param {Function=} opts.onNotificationNew
 */
export const useSocket = ({
  isAuthenticated = false,
  publicSlotEvents = false,
  publicBookingEvents = false,
  publicCourtEvents = false,
  onSlotUpdated,
  onSlotsBatch,
  onSlotsRefresh,
  onCourtUpdated,
  onBookingNew,
  onBookingUpdated,
  onDashboardRefresh,
  onNotificationNew,
} = {}) => {
  // Always-up-to-date handler refs — avoids stale closures in the
  // socket event callbacks while keeping the effect dependency-free.
  const handlersRef = useRef({});
  useEffect(() => {
    handlersRef.current = {
      onSlotUpdated,
      onSlotsBatch,
      onSlotsRefresh,
      onCourtUpdated,
      onBookingNew,
      onBookingUpdated,
      onDashboardRefresh,
      onNotificationNew,
    };
  }); // intentionally no dep array — runs every render, costs nothing

  useEffect(() => {
    if (!isAuthenticated && !publicSlotEvents && !publicBookingEvents && !publicCourtEvents) return;

    // ── Delay public slot socket so it doesn't block first render ──
    // Admin connections are immediate; public pages wait 3s
    const delay = publicSlotEvents && !isAuthenticated ? 3000 : 0;

    let cancelled = false;
    let cleanup = () => {};

    const timer = setTimeout(() => {
      connectSocket().then((socket) => {
        if (cancelled || !socket) return;

        const handlers = {};
        if (publicSlotEvents || onSlotUpdated)
          handlers["slot:updated"] = (d) => handlersRef.current.onSlotUpdated?.(d);
        if (publicSlotEvents || onSlotsBatch)
          handlers["slots:batch"] = (d) => handlersRef.current.onSlotsBatch?.(d);
        if (publicSlotEvents || onSlotsRefresh)
          handlers["slots:refresh"] = (d) => handlersRef.current.onSlotsRefresh?.(d);
        if (publicCourtEvents || onCourtUpdated)
          handlers["court:updated"] = (d) => handlersRef.current.onCourtUpdated?.(d);
        if (publicBookingEvents || isAuthenticated) {
          handlers["booking:updated"] = (d) => handlersRef.current.onBookingUpdated?.(d);
        }
        if (isAuthenticated) {
          handlers["booking:new"] = (d) => handlersRef.current.onBookingNew?.(d);
          handlers["dashboard:refresh"] = (d) => handlersRef.current.onDashboardRefresh?.(d);
          handlers["notification:new"] = (d) => handlersRef.current.onNotificationNew?.(d);
        }

        Object.entries(handlers).forEach(([event, fn]) => socket.on(event, fn));

        cleanup = () => {
          Object.entries(handlers).forEach(([event, fn]) => socket.off(event, fn));
        };
      });
    }, delay);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      cleanup();
    };
  // Handler functions are stored in handlersRef and intentionally excluded.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, publicSlotEvents, publicBookingEvents, publicCourtEvents]);
};  