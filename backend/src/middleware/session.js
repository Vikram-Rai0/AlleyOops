import session from "express-session";
import { RedisStore } from "connect-redis";
import { createClient } from "redis";
import logger from "../utils/logger.js";

export const redisClient = createClient({ url: process.env.REDIS_URL });
const isProd = process.env.NODE_ENV === "production";

redisClient.on("error",   (err) => logger.error("Redis client error", { err: err.toString(), stack: err.stack }));
redisClient.on("connect", ()    => logger.info("Redis connected"));

await redisClient.connect();

export const sessionMiddleware = session({
  store: new RedisStore({
    client:       redisClient,
    prefix:       "sess:",
    ttl:          7 * 24 * 60 * 60,
    disableTouch: false,
  }),
  secret: [
    process.env.SESSION_SECRET_CURRENT,
    process.env.SESSION_SECRET_PREVIOUS,
  ].filter(Boolean),
  name:              "session_id",
  resave:            false,
  saveUninitialized: false,
  rolling:           true,
  unset:             "destroy",
  cookie: {
    httpOnly: true,
    secure:   isProd,
    sameSite: isProd ? "none" : "lax",
    maxAge:   7 * 24 * 60 * 60 * 1000,
    path:     "/",
    domain:   process.env.COOKIE_DOMAIN || undefined,
  },
});