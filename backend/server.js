import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";

import publicRoutes from "./src/routes/publicRoutes.js";
import adminRoutes from "./src/routes/adminRoutes.js";

// Load env variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

/* ================= SECURITY MIDDLEWARE ================= */

// Helmet (security headers)
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "https:"],
        connectSrc: ["'self'", process.env.FRONTEND_URL].filter(Boolean),
        frameSrc: ["'none'"],
        objectSrc: ["'none'"],
      },
    },
  })
);

// CORS (secure + env-based)
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  })
);

// Parsers
app.use(express.json());
app.use(cookieParser());

/* ================= ROUTES ================= */

app.use("/api", publicRoutes);
app.use("/api/admin", adminRoutes);

/* ================= SERVER ================= */

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});