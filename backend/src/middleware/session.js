// src/middleware/session.js
import session from "express-session";
import { RedisStore } from "connect-redis";   // ✅ named export (v7+)
import { createClient } from "redis";
import logger from "../utils/logger.js";

export const redisClient = createClient({ url: process.env.REDIS_URL });

// ✅ log the whole thing
redisClient.on("error", (err) => logger.error("Redis client error", { err: err.toString(), stack: err.stack }));
redisClient.on("connect", () => logger.info("Redis connected"));

await redisClient.connect();

// ✅ No factory call needed — RedisStore is a plain class in v7+
export const sessionMiddleware = session({
  store: new RedisStore({
    client: redisClient,
    prefix: "sess:",
    ttl: 7 * 24 * 60 * 60,   // 7 days in seconds (sliding)
    disableTouch: false,
  }),
  secret: [
    process.env.SESSION_SECRET_CURRENT,
    process.env.SESSION_SECRET_PREVIOUS,
  ].filter(Boolean),
  name: "session_id",
  resave: false,
  saveUninitialized: false,
  rolling: true,
  unset: "destroy",
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000,  // 7 days ms
    path: "/api",
    domain: process.env.COOKIE_DOMAIN || undefined,
  },
});