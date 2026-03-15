// Global Error Handler Middleware
const errorHandler = (err, req, res, next) => {
    console.error("Error:", err);

    let statusCode = err.statusCode || 500;
    let message = err.message || "Internal Server Error";

    // MySQL duplicate entry error
    if (err.code === "ER_DUP_ENTRY") {
        statusCode = 400;
        message = "Duplicate value entered.";
    }

    // MySQL foreign key error
    if (err.code === "ER_NO_REFERENCED_ROW_2") {
        statusCode = 400;
        message = "Invalid reference data.";
    }

    // Invalid JSON
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
        statusCode = 400;
        message = "Invalid JSON payload.";
    }

    // JWT errors
    if (err.name === "JsonWebTokenError") {
        statusCode = 401;
        message = "Invalid authentication token.";
    }

    if (err.name === "TokenExpiredError") {
        statusCode = 401;
        message = "Authentication token expired.";
    }

    res.status(statusCode).json({
        success: false,
        message,
        ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
    });
};

export default errorHandler;