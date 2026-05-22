import winston from "winston";
import "winston-daily-rotate-file";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const logsDir   = path.join(__dirname, "../../logs");

const { combine, timestamp, errors, json, colorize, simple } = winston.format;

const prodFormat = combine(timestamp(), errors({ stack: true }), json());
const devFormat  = combine(colorize(), timestamp({ format: "HH:mm:ss" }), simple());

const logger = winston.createLogger({
  level:  process.env.LOG_LEVEL || "info",
  format: process.env.NODE_ENV === "production" ? prodFormat : devFormat,
  transports: [
    // Always write to stdout — Railway/cloud captures this stream.
    // JSON format in prod, human-readable in dev.
    new winston.transports.Console({
      format: process.env.NODE_ENV === "production" ? prodFormat : devFormat,
    }),
  ],
});

// Rotating file logs only when explicitly enabled (local dev or VPS).
// Do NOT enable on Railway — the filesystem is ephemeral and Railway's
// log viewer reads stdout, not files.
if (process.env.LOG_TO_FILE === "true") {
  logger.add(
    new winston.transports.DailyRotateFile({
      filename:      path.join(logsDir, "error-%DATE%.log"),
      datePattern:   "YYYY-MM-DD",
      level:         "error",
      maxFiles:      "14d",
      zippedArchive: true,
    }),
  );
  logger.add(
    new winston.transports.DailyRotateFile({
      filename:      path.join(logsDir, "combined-%DATE%.log"),
      datePattern:   "YYYY-MM-DD",
      maxFiles:      "14d",
      zippedArchive: true,
    }),
  );
}

export default logger;