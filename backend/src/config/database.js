import mysql from "mysql2/promise";
import dotenv from "dotenv";
import logger from "../utils/logger.js";

dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,

  // Enable SSL when connecting to an external / TLS-enforced MySQL.
  // Set DB_SSL=true in Railway env vars if using PlanetScale, RDS, etc.
  // Railway's internal MySQL plugin uses a private network — SSL optional there.
ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : undefined,

  waitForConnections: true,
  connectionLimit: 10,

  // Cap the queue so a DB slowdown returns a clean 503 rather than
  // silently queuing requests until Node OOMs.
  queueLimit: 50,

  // Return DATE columns as 'YYYY-MM-DD' strings (not JS Date objects).
  dateStrings: true,

  // Nepal Standard Time — aligns auto-complete with local slot times.
  timezone: process.env.DB_TIMEZONE || "+05:45",
});

export const testConnection = async () => {
  try {
    const conn = await pool.getConnection();
    logger.info({ message: "Database connected" });
    conn.release();
  } catch (err) {
    logger.error({
      message: "DB connection failed",
      error: err.message,
      code: err.code,
    });
    throw err;
  }
};

export default pool;