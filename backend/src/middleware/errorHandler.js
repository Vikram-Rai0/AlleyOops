// src/middleware/errorHandler.js
import logger from "../utils/logger.js";

const errorHandler = (err, req, res, next) => {
  const isProd = process.env.NODE_ENV === "production";

  // ── Logging ──────────────────────────────────────────────────────────────
  logger.error({
    message:   err.message,
    stack:     err.stack,
    path:      req.originalUrl,
    method:    req.method,
    timestamp: new Date().toISOString(),
  });

  // ── Known safe errors ─────────────────────────────────────────────────────
  let statusCode = err.statusCode || 500;
  let message    = "Something went wrong.";

  if (err.code === "ER_DUP_ENTRY") {
    statusCode = 409;
    message    = "Duplicate value – record already exists.";
  } else if (err.code === "ER_NO_REFERENCED_ROW_2") {
    statusCode = 400;
    message    = "Invalid reference – related record not found.";
  } else if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    statusCode = 400;
    message    = "Invalid JSON payload.";
  } else if (err.name === "JsonWebTokenError") {
    statusCode = 401;
    message    = "Invalid authentication token.";
  } else if (err.name === "TokenExpiredError") {
    statusCode = 401;
    message    = "Authentication token expired.";
  } else if (err.isOperational) {
    // Manually thrown operational errors are always safe to expose
    message = err.message;
  }

  res.status(statusCode).json({
    success: false,
    message: isProd ? message : err.message || message,
    data:    null,
    error:   isProd ? null : err.stack,
  });
};

export default errorHandler;
