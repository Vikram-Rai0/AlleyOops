import jwt from "jsonwebtoken";

const COOKIE_NAME = "admin_token"; 

const verifyToken = (req, res, next) => {
    try {
        // reads token using your preferred pattern
        const token = req.cookies?.[COOKIE_NAME];

        if (!token) {
            return res.status(401).json({
                message: "Access denied. No token provided."
            });
        }

        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is not configured");
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // IMPORTANT: keep consistency with routes
        req.user = decoded;

        next();

    } catch (error) {
        return res.status(403).json({
            message: "Invalid or expired token."
        });
    }
};

export default verifyToken;