// src/socket/index.js
import { Server } from "socket.io";
import { sessionMiddleware } from "../middleware/session.js";
import logger from "../utils/logger.js";

let _io = null;

const isExpiredSession = (session) =>
  !!session?.absoluteExpiry &&
  Date.now() > session.absoluteExpiry;

const isAdminSession = (session) =>
  !!session?.userId &&
  session?.role === "admin" &&
  !isExpiredSession(session);

export const initSocket = (httpServer, corsOrigins) => {
  _io = new Server(httpServer, {
    cors: {
      origin: corsOrigins,
      credentials: true,
    },
    pingTimeout: 20_000,
    pingInterval: 25_000,
    connectTimeout: 10_000,
    transports: ["websocket", "polling"],
  });

  // Share the same session middleware instance with Express so Socket.IO
  // handshakes read from the correct session store.
  // IMPORTANT: must be the SAME exported instance used in server.js — not a
  // second session({ … }) call which would use a different store reference.
  _io.engine.use((req, res, next) => {
    sessionMiddleware(req, res, next);
  });

  _io.on("connection", (socket) => {
    const session = socket.request.session;
    const sessionId = session?.id ?? socket.id;
    const isAdmin = isAdminSession(session);

    if (session?.userId && isExpiredSession(session)) {
      socket.disconnect(true);
      return;
    }

    socket.join("public:slots");
    if (isAdmin) socket.join("admin");
    socket.join(`user:${sessionId}`);

    let sessionCheckTimer = null;

    if (isAdmin) {
      sessionCheckTimer = setInterval(() => {
        socket.request.session.reload((err) => {
          if (!socket.connected) return;

          const reloadedAdmin = isAdminSession(socket.request.session);

          if (err || !reloadedAdmin) {
            socket.disconnect(true);
            return;
          }
        });
      }, 60_000);
    }

    socket.on("disconnect", () => {
      if (sessionCheckTimer) {
        clearInterval(sessionCheckTimer);
        sessionCheckTimer = null;
      }
    });

    logger.info({
      message: "socket:connected",
      socketId: socket.id,
      sessionId,
      isAdmin,
      rooms: [...socket.rooms],
    });

    // ── Per-socket rate limiting for waitlist actions ─────────────────────
    // Simple in-memory throttle — no Redis needed since limits are per-socket,
    // not per-user across instances. 1 action per second per socket.
    const lastWaitlistAction = new Map();

    const isRateLimited = (key) => {
      const now = Date.now();
      if (now - (lastWaitlistAction.get(key) ?? 0) < 1000) return true;
      lastWaitlistAction.set(key, now);
      return false;
    };

    // ── Waitlist: join ────────────────────────────────────────────────────
    socket.on("waitlist:join", async (payload) => {
      try {
        if (isRateLimited("join")) {
          return socket.emit("waitlist:error", { message: "Too many requests. Slow down." });
        }

        // FIX: validate payload before spreading into service call.
        // Previously `{ ...payload, sessionId }` spread arbitrary user-supplied
        // keys directly into joinWaitlist — pollution/injection risk.
        const slotId = Number(payload?.slotId);
        if (!Number.isInteger(slotId) || slotId < 1) {
          return socket.emit("waitlist:error", { message: "Invalid slot ID." });
        }

        const userName = typeof payload?.userName === "string" ? payload.userName.slice(0, 128) : undefined;
        const userEmail = typeof payload?.userEmail === "string" ? payload.userEmail.slice(0, 255) : undefined;

        const { joinWaitlist } = await import("../services/waitlistService.js");
        const result = await joinWaitlist({ slotId, sessionId, userName, userEmail });
        socket.emit("waitlist:joined", result);
      } catch (err) {
        socket.emit("waitlist:error", { message: err.message });
      }
    });

    // ── Waitlist: leave ───────────────────────────────────────────────────
    socket.on("waitlist:leave", async (payload) => {
      try {
        if (isRateLimited("leave")) {
          return socket.emit("waitlist:error", { message: "Too many requests. Slow down." });
        }

        // FIX: validate slotId explicitly — don't destructure blindly
        const slotId = Number(payload?.slotId);
        if (!Number.isInteger(slotId) || slotId < 1) {
          return socket.emit("waitlist:error", { message: "Invalid slot ID." });
        }

        const { leaveWaitlist } = await import("../services/waitlistService.js");
        await leaveWaitlist({ slotId, sessionId });
        socket.emit("waitlist:left", { slotId });
      } catch (err) {
        socket.emit("waitlist:error", { message: err.message });
      }
    });

    socket.on("disconnect", (reason) => {
      logger.info({ message: "socket:disconnected", socketId: socket.id, reason });
    });

    socket.on("error", (err) => {
      logger.error({ message: "socket:error", socketId: socket.id, err: err.message });
    });
  });

  logger.info({ message: "Socket.io initialised" });
  return _io;
};

export const getIO = () => {
  if (!_io) throw new Error("Socket.io not initialised — call initSocket() first.");
  return _io;
};