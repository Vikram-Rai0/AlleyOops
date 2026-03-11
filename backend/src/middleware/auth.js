// This middleware protects admin routes
// It checks if the request contains a valid JWT token

import jwt from "jsonwebtoken"; // Import the JWT library used to verify tokens

// Middleware function
// req  -> request coming from the client
// res  -> response sent back to the client
// next -> function that moves request to the next middleware/route
const verifyToken = (req, res, next) => {

    // Get the Authorization header from the request
    // Example header from frontend:
    // Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
    const authHeader = req.headers["authorization"];

    // Extract the token part from the header
    // "Bearer token123" -> ["Bearer", "token123"]
    // [1] gives the actual token
    const token = authHeader && authHeader.split(" ")[1];

    // If token is missing, deny access
    if (!token) {
        return res.status(401).json({
            message: "Access denied. No token provided."
        });
    }

    try {
        // Verify the token using the secret key stored in .env
        // This checks:
        // 1. Token signature
        // 2. Token expiration
        // 3. Token integrity
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Attach decoded admin data to request object
        // Example decoded payload:
        // { id: 1, email: "admin@example.com", role: "admin" }
        req.admin = decoded;

        // Move to the next middleware or route handler
        next();

    } catch (error) {
        // If token verification fails (invalid or expired)
        return res.status(403).json({
            message: "Invalid or expired token."
        });
    }
};

// Export middleware so it can be used in routes
export default verifyToken;