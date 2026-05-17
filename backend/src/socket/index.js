// src/socket/index.js
import { Server } from "socket.io";
import { sessionMiddleware } from "../middleware/session.js";
import logger from "../utils/logger.js";

let _io = null;

export const initSocket = (httpServer, corsOrigins) => {
  _io = new Server(httpServer, {
    cors: {
      origin:      corsOrigins,
      credentials: true,
    },
    pingTimeout:    20_000,
    pingInterval:   25_000,
    connectTimeout: 10_000,
    transports: ["websocket", "polling"],
  });

  // Share the same session middleware instance with Express so that
  // Socket.IO handshakes read the correct session store.
  // IMPORTANT: this must be the SAME exported instance used in index.js,
  // not a second call to session({ … }).
  _io.engine.use((req, res, next) => {
    sessionMiddleware(req, res, next);
  });

  _io.on("connection", (socket) => {
    const session   = socket.request.session;
    const sessionId = session?.id ?? socket.id;
    const isAdmin   = !!session?.userId && session?.role === "admin";

    socket.join("public:slots");
    if (isAdmin) socket.join("admin");
    socket.join(`user:${sessionId}`);

    logger.info({
      message:  "socket:connected",
      socketId: socket.id,
      sessionId,
      isAdmin,
      rooms: [...socket.rooms],
    });

    // ── Waitlist events ──────────────────────────────────────
    socket.on("waitlist:join", async (payload) => {
      try {
        const { joinWaitlist } = await import("../services/waitlistService.js");
        const result = await joinWaitlist({ ...payload, sessionId });
        socket.emit("waitlist:joined", result);
      } catch (err) {
        socket.emit("waitlist:error", { message: err.message });
      }
    });

    socket.on("waitlist:leave", async ({ slotId }) => {
      try {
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