import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

import publicRoutes from "./src/routes/publicRoutes.js";
import adminRoutes from "./src/routes/adminRoutes.js";
import errorHandler from "./src/middleware/errorHandler.js";
import { apiLimiter } from "./src/middleware/rateLimiter.js";
import pool from "./src/config/database.js";
import logger from "./src/utils/logger.js";

dotenv.config();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
const PORT = process.env.PORT || 5000;

// ✅ Trust proxy (important in production)
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

// ✅ Ensure logs directory
const logsDir = path.join(__dirname, "logs");
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });

// ── Security ─────────────────────────
app.use(
  helmet({
    contentSecurityPolicy:
      process.env.NODE_ENV === "production"
        ? {
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: ["'self'"],
              styleSrc: ["'self'", "'unsafe-inline'"],
              imgSrc: ["'self'", "data:", "https:"],
              connectSrc: ["'self'", process.env.FRONTEND_URL].filter(Boolean),
              frameSrc: ["'none'"],
              objectSrc: ["'none'"],
            },
          }
        : false,
  })
);

app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  })
);

// ── Parsing ─────────────────────────
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true, limit: "10kb" }));
app.use(cookieParser());

// ── Logging ─────────────────────────
if (process.env.NODE_ENV !== "test") {
  app.use(
    morgan("combined", {
      stream: { write: (msg) => logger.info(msg.trim()) },
      skip: (req) => req.path === "/health",
    })
  );
}

// ── Rate limit ──────────────────────
app.use("/api", apiLimiter);

// ── Health check ────────────────────
app.get("/health", async (_req, res) => {
  try {
    await pool.execute("SELECT 1");
    res.json({
      success: true,
      status: "healthy",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  } catch {
    res.status(503).json({ success: false, status: "unhealthy" });
  }
});

// ── Routes ──────────────────────────
app.use("/api", publicRoutes);
app.use("/api/admin", adminRoutes);

// ── 404 ─────────────────────────────
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found.",
  });
});

// ── Error handler ───────────────────
app.use(errorHandler);

// ── Start server ────────────────────
const start = async () => {
  const server = app.listen(PORT, () => {
    logger.info(`🚀 Server running on http://localhost:${PORT}`);
  });

  // Graceful shutdown
  const shutdown = async (signal) => {
    logger.info(`${signal} received. Shutting down...`);

    server.close(async () => {
      try {
        await pool.end();
        logger.info("DB pool closed.");
        process.exit(0);
      } catch (err) {
        logger.error(err.message);
        process.exit(1);
      }
    });

    setTimeout(() => {
      logger.error("Forced shutdown.");
      process.exit(1);
    }, 10000).unref();
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  process.on("unhandledRejection", (err) => {
    logger.error(`Unhandled Rejection: ${err}`);
  });
};

start();