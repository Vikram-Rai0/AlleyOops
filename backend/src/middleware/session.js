import session from "express-session";
import { RedisStore } from "connect-redis";
import { createClient } from "redis";
import logger from "../utils/logger.js";

export const redisClient = createClient({
  url: process.env.REDIS_URL,
  socket: {
    reconnectStrategy: (retries) => {
      if (retries > 10) return new Error("Redis: max retries reached");
      return Math.min(retries * 200, 3000);
    },
    connectTimeout: 10_000,
    keepAlive: 5000,
  },
});

const isProd = process.env.NODE_ENV === "production";

redisClient.on("error", (err) =>
  logger.error({
    message: "Redis error",
    error: err.message,
    code: err.code,
    name: err.name,
  }),
);
redisClient.on("connect", () => logger.info("Redis connected"));
redisClient.on("reconnecting", () => logger.warn("Redis reconnecting..."));
redisClient.on("ready", () => logger.info("Redis ready"));

try {
  await redisClient.connect();
} catch (err) {
  logger.error({
    message: "Redis initial connection failed",
    error: err.message,
    code: err.code,
  });
  throw err;
}

export const sessionMiddleware = session({
  store: new RedisStore({
    client: redisClient,
    prefix: "sess:",
    ttl: 7 * 24 * 60 * 60,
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
    secure: isProd,
    sameSite: "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  },
});
