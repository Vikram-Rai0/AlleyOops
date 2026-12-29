import argon2 from "argon2";
import pool from "../src/config/database.js";
import "dotenv/config";

const ARGON2_OPTS = {
  type: argon2.argon2id,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 4,
};

const username = process.env.ADMIN_USERNAME?.trim().toLowerCase();
const password = process.env.ADMIN_NEW_PASSWORD;

if (!username) {
  console.error("ADMIN_USERNAME is required.");
  process.exit(1);
}

if (!password) {
  console.error("ADMIN_NEW_PASSWORD is required.");
  process.exit(1);
}

if (password.length < 12) {
  console.error("ADMIN_NEW_PASSWORD must be at least 12 characters.");
  process.exit(1);
}

try {
  const [[existing]] = await pool.execute(
    "SELECT id FROM admins WHERE username = ? LIMIT 1",
    [username],
  );

  if (existing) {
    console.error(`Admin already exists with username: ${username}`);
    process.exitCode = 1;
  } else {
    const passwordHash = await argon2.hash(password, ARGON2_OPTS);
    const [result] = await pool.execute(
      "INSERT INTO admins (username, password_hash) VALUES (?, ?)",
      [username, passwordHash],
    );

    if (result.affectedRows !== 1) {
      throw new Error("First admin creation failed.");
    }

    console.log(`First admin created successfully: ${username}`);
  }
} finally {
  await pool.end();
}
