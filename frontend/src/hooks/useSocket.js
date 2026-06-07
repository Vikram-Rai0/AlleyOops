// src/hooks/useSocket.js
import { useEffect, useRef } from "react";
import { io } from "socket.io-client";

// In production: VITE_SOCKET_URL points directly to Railway.
// WebSockets can't go through Vercel's proxy — API calls use /api instead.
// In development: falls back to localhost:5000.
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL ?? "http://localhost:5000";

// ── Module-scope socket reference ─────────────────────────────
// Kept as a module singleton so that a single persistent connection
// is shared across all hook consumers on the same page.
// IMPORTANT: the socket is created with autoConnect: false so that
// it only connects when connectSocket() is explicitly called.
let _socket = null;

function createSocket() {
  return io(SOCKET_URL, {
    withCredentials: true,
    transports: ["websocket", "polling"],
    autoConnect: false,   // ← never connect until auth is confirmed
    reconnectionAttempts: 5,
    reconnectionDelay: 2_000,
    reconnectionDelayMax: 10_000,
  });
}

/** Call after successful authentication. */
export const connectSocket = () => {
  if (!_socket) _socket = createSocket();
  if (!_socket.connected) _socket.connect();
  return _socket;
};

/**
 * Call on logout or session expiry.
 * Destroys the socket so the next login creates a fresh one
 * with the correct session cookie.
 */
export const disconnectSocket = () => {
  if (_socket) {
    _socket.disconnect();
    _socket.removeAllListeners();
    _socket = null;
  }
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
 * @param {Function=} opts.onSlotUpdated
 * @param {Function=} opts.onSlotsBatch
 * @param {Function=} opts.onBookingNew
 * @param {Function=} opts.onBookingUpdated
 * @param {Function=} opts.onDashboardRefresh
 * @param {Function=} opts.onNotificationNew
 */
export const useSocket = ({
  isAuthenticated = false,
  publicSlotEvents = false,
  onSlotUpdated,
  onSlotsBatch,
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
      onBookingNew,
      onBookingUpdated,
      onDashboardRefresh,
      onNotificationNew,
    };
  }); // intentionally no dep array — runs every render, costs nothing

  useEffect(() => {
    // ── Auth gate ──────────────────────────────────────────────
    // Do not open a socket connection until the session is confirmed.
    if (!isAuthenticated && !publicSlotEvents) return;

    const socket = connectSocket();

  // ✅ AFTER — only register handlers the caller actually provides
const handlers = {};

if (publicSlotEvents || onSlotUpdated) {
  handlers["slot:updated"] = (d) => handlersRef.current.onSlotUpdated?.(d);
}
if (publicSlotEvents || onSlotsBatch) {
  handlers["slots:batch"] = (d) => handlersRef.current.onSlotsBatch?.(d);
}

if (isAuthenticated) {
  handlers["booking:new"]       = (d) => handlersRef.current.onBookingNew?.(d);
  handlers["booking:updated"]   = (d) => handlersRef.current.onBookingUpdated?.(d);
  handlers["dashboard:refresh"] = (d) => handlersRef.current.onDashboardRefresh?.(d);
  handlers["notification:new"]  = (d) => handlersRef.current.onNotificationNew?.(d);
}

    Object.entries(handlers).forEach(([event, fn]) => socket.on(event, fn));

    return () => {
      // Remove only the listeners registered in this effect.
      // Do NOT call socket.disconnect() here — the connection is shared.
      Object.entries(handlers).forEach(([event, fn]) => socket.off(event, fn));
    };
  }, [isAuthenticated, publicSlotEvents]); // reconnect/disconnect when auth state flips
};