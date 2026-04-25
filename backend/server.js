import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import rateLimit from 'express-rate-limit';

import publicRoutes from "./src/routes/publicRoutes.js";
import adminRoutes from "./src/routes/adminRoutes.js";
import errorHandler from "./src/middleware/errorHandeler.js";
import pool from "./src/config/database.js";

// Load env variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

/* SECURITY MIDDLEWARE ================= */

// Helmet
app.use(
  helmet({
    contentSecurityPolicy: process.env.NODE_ENV === "production"
      ? {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", "data:", "https:"],
          connectSrc: ["'self'", process.env.FRONTEND_URL].filter(Boolean),
          frameSrc: ["'none'"],
          objectSrc: ["'none'"],
        },
      }
      : false, // disable CSP in dev to avoid issues
  })
);

// CORS
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  })
);

// Parsers

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());


const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: {
    success: false,
    message: 'Too many attempts. Try again in 15 minutes.',
  },
});



//ROUTES 
app.use("/api", publicRoutes);
app.use("/api/admin", adminRoutes);

//ERROR HANDLER 
app.use(errorHandler);

// START SERVER 
const server = app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

//GRACEFUL SHUTDOWN 
const shutdown = async (signal) => {
  console.log(`${signal} received — shutting down gracefully`);

  server.close(async () => {
    try {
      await pool.end();
      console.log("DB pool closed.");
      process.exit(0);
    } catch (err) {
      console.error("Error closing DB pool:", err);
      process.exit(1);
    }
  });

  // fallback force shutdown
  setTimeout(() => {
    console.error("Force shutdown after timeout");
    process.exit(1);
  }, 10000);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);