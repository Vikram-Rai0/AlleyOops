// scripts/rehash-admin.js
// Run ONCE after switching from bcrypt to argon2id:
//   node scripts/rehash-admin.js <username> <new-password>
//
// This overwrites the stored hash with a fresh Argon2id hash.
// Safe to delete this script afterward.

import argon2 from "argon2";
import pool from "../src/config/database.js";
import "dotenv/config";

const ARGON2_OPTS = {
  type: argon2.argon2id,
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 4,
};

const [, , username, password] = process.argv;

if (!username || !password) {
  console.error("Usage: node scripts/rehash-admin.js <username> <new-password>");
  process.exit(1);
}

const complexityRe = /^(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{12,}$/;
if (!complexityRe.test(password)) {
  console.error("Password must be ≥12 chars with uppercase, lowercase, number and special character.");
  process.exit(1);
}

const norm = username.trim().toLowerCase();
const [rows] = await pool.execute(
  "SELECT id FROM admins WHERE username = ? LIMIT 1", [norm],
);

if (!rows.length) {
  console.error(`No admin found with username: ${norm}`);
  process.exit(1);
}

const hash = await argon2.hash(password, ARGON2_OPTS);
await pool.execute(
  "UPDATE admins SET password_hash = ?, failed_attempts = 0, locked_until = NULL WHERE username = ?",
  [hash, norm],
);

console.log(`✅ Password rehashed with Argon2id for admin: ${norm}`);
console.log("You can now log in with the new password.");
await pool.end();