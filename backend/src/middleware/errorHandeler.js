const errorHandler = (err, req, res, next) => {
    const isProd = process.env.NODE_ENV === "production";

    // 1. Default values
    let statusCode = err.statusCode || 500;
    let message = "Something went wrong.";

    // 2. Known errors (safe to expose)
    if (err.code === "ER_DUP_ENTRY") {
        statusCode = 400;
        message = "Duplicate value entered.";
    }

    if (err.code === "ER_NO_REFERENCED_ROW_2") {
        statusCode = 400;
        message = "Invalid reference data.";
    }

    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        statusCode = 400;
        message = "Invalid JSON payload.";
    }

    if (err.name === "JsonWebTokenError") {
        statusCode = 401;
        message = "Invalid authentication token.";
    }

    if (err.name === "TokenExpiredError") {
        statusCode = 401;
        message = "Authentication token expired.";
    }

    // 3. Allow custom safe errors (you throw manually)
    if (err.isOperational) {
        message = err.message;
    }

    // 4. Secure logging (always log full error internally)
    console.error({
        message: err.message,
        stack: err.stack,
        path: req.originalUrl,
        method: req.method,
        timestamp: new Date().toISOString(),
    });

    // 5. Response (SAFE)
    res.status(statusCode).json({
        success: false,
        message: isProd
            ? message // safe message only
            : err.message || message, // dev shows real error
        ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
    });
};

export default errorHandler;