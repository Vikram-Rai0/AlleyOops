  // src/middleware/auth.js
  import jwt from "jsonwebtoken";
  import { unauthorized, forbidden, serverError } from "../utils/response.js";

  const COOKIE_NAME = "admin_token";

  const verifyToken = (req, res, next) => {
    try {
      const token = req.cookies?.[COOKIE_NAME];
      if (!token) return unauthorized(res, "Access denied. No token provided.");

      if (!process.env.JWT_SECRET) {
        return serverError(res, "Server configuration error.");
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = { id: decoded.id }; // only trust what we signed
      next();
    } catch (err) {
      if (err.name === "TokenExpiredError")
        return unauthorized(res, "Session expired. Please login again.");
      if (err.name === "JsonWebTokenError")
        return forbidden(res, "Invalid token.");
      return serverError(res, "Authentication error.");
    }
  };

  export default verifyToken;
