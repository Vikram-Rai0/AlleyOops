import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import compression from "compression";
import cookieParser from "cookie-parser";
import { createServer } from "http";

import { sessionMiddleware, redisClient } from "./src/middleware/session.js";
import { runAutoComplete } from "./src/jobs/autoComplete.js";
import { startGalleryCleanupJob } from "./src/jobs/galleryCleanupJob.js";
import { attachCsrf, validateCsrf } from "./src/middleware/csrf.js";
import publicRoutes from "./src/routes/publicRoutes.js";
import adminRoutes from "./src/routes/adminRoutes.js";
import errorHandler from "./src/middleware/errorHandler.js";
import { apiLimiter } from "./src/middleware/rateLimiter.js";
import { requestId } from "./src/middleware/requestId.js";
import { sanitizeBody } from "./src/middleware/sanitize.js";
import { testConnection } from "./src/config/database.js";
import pool from "./src/config/database.js";
import logger from "./src/utils/logger.js";
import { initSocket } from "./src/socket/index.js";

// ── Startup guard ─────────────────────────────────────────────
const REQUIRED_ENV = [
  "DB_HOST",
  "DB_USER",
  "DB_PASSWORD",
  "DB_NAME",
  "SESSION_SECRET_CURRENT",
  "REDIS_URL",
  "FRONTEND_URL",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
];

const missing = REQUIRED_ENV.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing required env vars: ${missing.join(", ")}`);
  process.exit(1);
}

if (Buffer.byteLength(process.env.SESSION_SECRET_CURRENT, "utf8") < 64) {
  console.error("SESSION_SECRET_CURRENT is too short — minimum 64 bytes.");
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 5000;
const isProd = process.env.NODE_ENV === "production";

app.set("trust proxy", 1);
app.disable("x-powered-by");

// ── Allowed Origins ───────────────────────────────────────────
const allowedOrigins = isProd
  ? [process.env.FRONTEND_URL]
  : [
      "http://localhost:5173",
      "http://127.0.0.1:5173",
      "http://localhost:5174",
      "http://127.0.0.1:5174",
      process.env.FRONTEND_URL,
    ].filter(Boolean);

// ── Request ID ────────────────────────────────────────────────
app.use(requestId);

// ── Response compression (gzip) ───────────────────────────────
app.use(compression());

// ── Security Headers ──────────────────────────────────────────
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "https:"],
        mediaSrc: ["'self'", "https://res.cloudinary.com"],
        connectSrc: ["'self'", ...allowedOrigins, "ws:", "wss:"],
        frameSrc: ["'none'"],
        objectSrc: ["'none'"],
        formAction: [
          "'self'",
          "https://rc-epay.esewa.com.np",
          "https://epay.esewa.com.np",
        ],
        workerSrc: ["'self'"],
      },
    },
    hsts: isProd
      ? { maxAge: 63_072_000, includeSubDomains: true, preload: true }
      : false,
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    frameguard: { action: "deny" },
    noSniff: true,
  }),
);

// ── CORS ──────────────────────────────────────────────────────
app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      return cb(new Error(`CORS: origin ${origin} not allowed`));
    },
    credentials: true,
    allowedHeaders: [
      "Content-Type",
      "X-CSRF-Token",
      "X-Request-Id",
      "X-Admin-Bootstrap-Token",
    ],
    exposedHeaders: ["X-Request-Id", "X-CSRF-Token"],
    maxAge: 86400,
  }),
);

// ── Body Parsing ──────────────────────────────────────────────
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));
app.use(sanitizeBody);

// ── Cookie Parser ─────────────────────────────────────────────
app.use(cookieParser());

// ── Session (Redis-backed) ────────────────────────────────────
app.use(sessionMiddleware);

// ── Logging ───────────────────────────────────────────────────
if (process.env.NODE_ENV !== "test") {
  app.use(
    morgan("combined", {
      stream: { write: (message) => logger.info({ message: message.trim() }) },
      skip: (req) => req.path === "/health",
    }),
  );
}

// ── Rate Limiting ─────────────────────────────────────────────
// auth and booking limiters are applied at the route level
// (admin/customer auth endpoints and publicRoutes.js POST /bookings) —
// do NOT also mount them here, or every request gets rate-limited twice.
app.use("/api", apiLimiter);

// ── CSRF Protection ───────────────────────────────────────────
app.use("/api", attachCsrf);

app.use("/api", (req, res, next) => {
  const isSafeMethod = ["GET", "HEAD", "OPTIONS"].includes(req.method);
  const isAdminLogin = ["/admin/login", "/admin/register"].includes(req.path);
  if (isSafeMethod || isAdminLogin) return next();
  return validateCsrf(req, res, next);
});

// ── Health Check ──────────────────────────────────────────────
app.get("/health", async (req, res) => {
  try {
    const [dbResult, redisResult] = await Promise.allSettled([
      pool.execute("SELECT 1"),
      redisClient.ping(),
    ]);

    const healthy =
      dbResult.status === "fulfilled" && redisResult.status === "fulfilled";

    // Only expose service detail to internal callers with a health token
    const token = req.headers["x-health-token"];
    const isInternal = token && token === process.env.HEALTH_SECRET;

    res.status(healthy ? 200 : 503).json({
      success: healthy,
      status: healthy ? "healthy" : "degraded",
      ...(isInternal && {
        services: {
          database: dbResult.status === "fulfilled",
          redis: redisResult.status === "fulfilled",
        },
      }),
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({ success: false, status: "unhealthy" });
  }
});

// ── API Routes ────────────────────────────────────────────────
app.use("/api", publicRoutes);
app.use("/api/admin", adminRoutes);

// ── 404 Handler ───────────────────────────────────────────────
app.use((_req, res) =>
  res.status(404).json({
    success: false,
    message: "Route not found.",
    data: null,
    error: "NOT_FOUND",
  }),
);

// ── Global Error Handler ──────────────────────────────────────
app.use(errorHandler);

// ── Server Startup ────────────────────────────────────────────
const start = async () => {
  await testConnection();
  await redisClient.ping();         // add this
  logger.info({ message: 'Redis ready' });

  const httpServer = createServer(app);

  // initSocket returns the io instance — needed for graceful shutdown
  const io = initSocket(httpServer, allowedOrigins);

  httpServer.listen(PORT, () => {
    logger.info({
      message: `Server on port ${PORT}`,
      env: process.env.NODE_ENV,
    });
  });

  // Auto-complete expired bookings every 60 s (confirmed → completed, pending → auto_completed)
  const CRON_MS = Number(process.env.AUTO_COMPLETE_INTERVAL_MS) || 60_000;
  const cronTimer = setInterval(() => runAutoComplete(), CRON_MS);
  cronTimer.unref();
  logger.info({ message: "autoComplete:scheduled", intervalMs: CRON_MS });

  const shutdown = async (signal) => {
    logger.info({ message: `${signal} — shutting down` });

    clearInterval(cronTimer);

    // Close Socket.IO first so httpServer.close() callback actually fires
    io.close(() => {
      httpServer.close(async () => {
        await Promise.allSettled([pool.end(), redisClient.quit()]);
        logger.info({ message: "Connections closed." });
        process.exit(0);
      });
    });

    // Force-exit after 10 s if graceful shutdown hangs
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));

  // Exit on unhandled errors so Railway can restart cleanly
  process.on("unhandledRejection", (reason) => {
    logger.error({ message: "UnhandledRejection", reason: String(reason) });
    process.exit(1);
  });

  process.on("uncaughtException", (err) => {
    logger.error({
      message: "UncaughtException",
      error: err.message,
      stack: err.stack,
    });
    process.exit(1);
  });
  startGalleryCleanupJob();
};

start().catch((err) => {
  logger.error({
    message: "Startup failed",
    error: err.message,
    code: err.code,
    stack: err.stack,
  });
  process.exit(1);
});