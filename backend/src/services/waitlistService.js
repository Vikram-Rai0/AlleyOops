// src/services/waitlistService.js
//
// Handles all DB reads / writes for the `waitlist` table.
//
// Table DDL (run once — add to your migrations):
// ─────────────────────────────────────────────────────────────
// CREATE TABLE IF NOT EXISTS waitlist (
//   id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
//   slot_id      INT UNSIGNED NOT NULL,
//   session_id   VARCHAR(128) NOT NULL,          -- socket / user session token
//   user_name    VARCHAR(128),                   -- optional display name
//   user_email   VARCHAR(255),                   -- optional, for future email notify
//   position     INT UNSIGNED NOT NULL,          -- 1 = next in line
//   notified_at  DATETIME DEFAULT NULL,          -- set when the push is fired
//   created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
//   UNIQUE KEY uq_slot_session (slot_id, session_id),
//   INDEX idx_slot_position  (slot_id, position),
//   INDEX idx_session        (session_id)
// );
// ─────────────────────────────────────────────────────────────

import pool from "../config/database.js";
import logger from "../utils/logger.js";

// ── Helpers ───────────────────────────────────────────────────

/**
 * Re-sequence position numbers for a slot so they are always 1, 2, 3 …
 * Called inside the same connection/transaction after any row removal.
 *
 * @param {import('mysql2').PoolConnection} conn
 * @param {number} slotId
 */
const resequencePositions = async (conn, slotId) => {
  // Fetch ordered ids, then update each in one shot via a user-variable trick.
  await conn.execute(
    `UPDATE waitlist
        SET position = (@pos := @pos + 1)
      WHERE slot_id = ?
      ORDER BY position
    `,
    // MySQL won't allow ORDER BY directly in a multi-table UPDATE; use a subquery.
    [slotId],
  );
  // Safer cross-engine alternative: fetch ids then batch-update
  const [rows] = await conn.execute(
    `SELECT id FROM waitlist WHERE slot_id = ? ORDER BY position, id`,
    [slotId],
  );
  for (let i = 0; i < rows.length; i++) {
    await conn.execute(`UPDATE waitlist SET position = ? WHERE id = ?`, [i + 1, rows[i].id]);
  }
};

// ── Reads ─────────────────────────────────────────────────────

/**
 * Return the full ordered waitlist for a slot.
 *
 * @param {number} slotId
 * @returns {Promise<Array<{id, slotId, sessionId, userName, userEmail, position, notifiedAt, createdAt}>>}
 */
export const getWaitlistForSlot = async (slotId) => {
  const [rows] = await pool.execute(
    `SELECT
       id,
       slot_id      AS slotId,
       session_id   AS sessionId,
       user_name    AS userName,
       user_email   AS userEmail,
       position,
       notified_at  AS notifiedAt,
       created_at   AS createdAt
     FROM waitlist
     WHERE slot_id = ?
     ORDER BY position`,
    [slotId],
  );
  return rows;
};

/**
 * Return only the #1 entry for a slot (the user to notify next).
 *
 * @param {number} slotId
 * @returns {Promise<Object|null>}
 */
export const getFirstWaitlistEntry = async (slotId) => {
  const [rows] = await pool.execute(
    `SELECT
       id,
       slot_id      AS slotId,
       session_id   AS sessionId,
       user_name    AS userName,
       user_email   AS userEmail,
       position,
       notified_at  AS notifiedAt,
       created_at   AS createdAt
     FROM waitlist
     WHERE slot_id = ? AND position = 1
     LIMIT 1`,
    [slotId],
  );
  return rows[0] ?? null;
};

/**
 * How many people are currently waiting for a slot.
 *
 * @param {number} slotId
 * @returns {Promise<number>}
 */
export const getWaitlistCount = async (slotId) => {
  const [rows] = await pool.execute(
    `SELECT COUNT(*) AS cnt FROM waitlist WHERE slot_id = ?`,
    [slotId],
  );
  return rows[0].cnt;
};

/**
 * Check whether a specific session is already on the waitlist for a slot.
 *
 * @param {number} slotId
 * @param {string} sessionId
 * @returns {Promise<Object|null>}
 */
export const getWaitlistEntry = async (slotId, sessionId) => {
  const [rows] = await pool.execute(
    `SELECT id, slot_id AS slotId, session_id AS sessionId, position
     FROM waitlist
     WHERE slot_id = ? AND session_id = ?
     LIMIT 1`,
    [slotId, sessionId],
  );
  return rows[0] ?? null;
};

// ── Writes ────────────────────────────────────────────────────

/**
 * Add a user to the waitlist.
 * Silently returns the existing entry if they are already queued.
 *
 * @param {object} params
 * @param {number}  params.slotId
 * @param {string}  params.sessionId
 * @param {string=} params.userName
 * @param {string=} params.userEmail
 * @returns {Promise<{id, slotId, sessionId, position, alreadyQueued: boolean}>}
 */
export const addToWaitlist = async ({ slotId, sessionId, userName, userEmail }) => {
  // Guard: already on the list?
  const existing = await getWaitlistEntry(slotId, sessionId);
  if (existing) {
    logger.info({ message: "waitlist: already queued", slotId, sessionId });
    return { ...existing, alreadyQueued: true };
  }

  const [countRows] = await pool.execute(
    `SELECT COALESCE(MAX(position), 0) + 1 AS next_pos FROM waitlist WHERE slot_id = ?`,
    [slotId],
  );
  const position = countRows[0].next_pos;

  const [result] = await pool.execute(
    `INSERT INTO waitlist (slot_id, session_id, user_name, user_email, position)
     VALUES (?, ?, ?, ?, ?)`,
    [slotId, sessionId, userName ?? null, userEmail ?? null, position],
  );

  logger.info({ message: "waitlist: added", slotId, sessionId, position });
  return { id: result.insertId, slotId, sessionId, position, alreadyQueued: false };
};

/**
 * Remove a specific user from the waitlist and re-number positions.
 *
 * @param {number} slotId
 * @param {string} sessionId
 * @returns {Promise<boolean>} true if a row was deleted
 */
export const removeFromWaitlist = async (slotId, sessionId) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [del] = await conn.execute(
      `DELETE FROM waitlist WHERE slot_id = ? AND session_id = ?`,
      [slotId, sessionId],
    );

    if (del.affectedRows > 0) {
      await resequencePositions(conn, slotId);
    }

    await conn.commit();
    logger.info({ message: "waitlist: removed", slotId, sessionId });
    return del.affectedRows > 0;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

/**
 * Stamp `notified_at` on the position-1 entry so we know the push was fired.
 * Does NOT remove the entry — the user is removed once they actually book,
 * or after the hold window expires (handled by a separate cron/job).
 *
 * @param {number} waitlistId  — primary key of the waitlist row
 * @returns {Promise<void>}
 */
export const markAsNotified = async (waitlistId) => {
  await pool.execute(
    `UPDATE waitlist SET notified_at = NOW() WHERE id = ?`,
    [waitlistId],
  );
  logger.info({ message: "waitlist: marked notified", waitlistId });
};

/**
 * Wipe every waitlist entry for a slot.
 * Use after the slot is fully confirmed/booked so no ghost notifications fire.
 *
 * @param {number} slotId
 * @returns {Promise<number>} rows deleted
 */
export const clearWaitlistForSlot = async (slotId) => {
  const [result] = await pool.execute(
    `DELETE FROM waitlist WHERE slot_id = ?`,
    [slotId],
  );
  logger.info({ message: "waitlist: cleared", slotId, deleted: result.affectedRows });
  return result.affectedRows;
};