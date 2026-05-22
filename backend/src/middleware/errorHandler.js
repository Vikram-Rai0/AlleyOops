import logger from "../utils/logger.js";

const errorHandler = (err, req, res, _next) => {
  const isProd = process.env.NODE_ENV === "production";

  logger.error({
    requestId: req.id,
    message:   err.message,
    stack:     err.stack,
    path:      req.originalUrl,
    method:    req.method,
    timestamp: new Date().toISOString(),
  });

  let statusCode = err.statusCode || 500;
  let message    = "Something went wrong.";

  if (err.code === "ER_DUP_ENTRY") {
    statusCode = 409;
    message    = "Duplicate value — record already exists.";
  } else if (err.code === "ER_NO_REFERENCED_ROW_2") {
    statusCode = 400;
    message    = "Invalid reference — related record not found.";
  } else if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    statusCode = 400;
    message    = "Invalid JSON payload.";
  } else if (err.isOperational) {
    message = err.message;
  }

  res.status(statusCode).json({
    success:   false,
    message:   isProd ? message : err.message || message,
    data:      null,
    error:     isProd ? null : err.stack,
    requestId: req.id ?? null,
  });
};

export default errorHandler;