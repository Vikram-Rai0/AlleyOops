import jwt from "jsonwebtoken";

const COOKIE_NAME = "admin_token";

const verifyToken = (req, res, next) => {
  try {
    // 1. Get token from cookie
    const token = req.cookies?.[COOKIE_NAME];

    if (!token) {
      return res.status(401).json({
        message: "Access denied. No token provided.",
      });
    }

    // 2. Ensure secret exists
    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET missing");
      return res.status(500).json({
        message: "Server configuration error",
      });
    }

    // 3. Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // 4. Attach ONLY trusted fields
    req.user = {
      id: decoded.id,
    };

    next();

  } catch (error) {
    // 5. Better error handling
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        message: "Session expired. Please login again.",
      });
    }

    if (error.name === "JsonWebTokenError") {
      return res.status(403).json({
        message: "Invalid token.",
      });
    }

    return res.status(500).json({
      message: "Authentication error",
    });
  }
};

export default verifyToken;