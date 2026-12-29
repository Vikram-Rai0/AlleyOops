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
const newPassword = process.env.ADMIN_NEW_PASSWORD;

if (!username) {
  console.error("ADMIN_USERNAME is required.");
  process.exit(1);
}

if (!newPassword) {
  console.error("ADMIN_NEW_PASSWORD is required.");
  process.exit(1);
}

if (newPassword.length < 12) {
  console.error("ADMIN_NEW_PASSWORD must be at least 12 characters.");
  process.exit(1);
}

try {
  const [[admin]] = await pool.execute(
    "SELECT id FROM admins WHERE username = ? LIMIT 1",
    [username],
  );

  if (!admin) {
    console.error(`No admin found with username: ${username}`);
    process.exitCode = 1;
  } else {
    const passwordHash = await argon2.hash(newPassword, ARGON2_OPTS);
    const [result] = await pool.execute(
      `UPDATE admins
       SET password_hash = ?, failed_attempts = 0, locked_until = NULL
       WHERE id = ?`,
      [passwordHash, admin.id],
    );

    if (result.affectedRows !== 1) {
      throw new Error("Admin password update failed.");
    }

    console.log(`Password reset successfully for admin: ${username}`);
  }
} finally {
  await pool.end();
}
