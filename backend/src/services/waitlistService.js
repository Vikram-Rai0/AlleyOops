// src/services/waitlistService.js
import pool from "../config/database.js";
import logger from "../utils/logger.js";

// ── Internal: re-number positions 1,2,3… after a removal ─────

const resequencePositions = async (conn, slotId) => {
  // FIX: removed the broken first-pass UPDATE with @pos user variable.
  // @pos was never initialized (NULL+1 = NULL) and MySQL user variables
  // persist per physical pool connection, causing stale state across requests.
  // The correct approach is to fetch ordered IDs and update each row explicitly.
  const [rows] = await conn.execute(
    `SELECT id FROM waitlist WHERE slot_id = ? ORDER BY position, id`,
    [slotId],
  );
  for (let i = 0; i < rows.length; i++) {
    await conn.execute(`UPDATE waitlist SET position = ? WHERE id = ?`, [i + 1, rows[i].id]);
  }
};

// ── Reads ─────────────────────────────────────────────────────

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

export const getWaitlistCount = async (slotId) => {
  const [rows] = await pool.execute(
    `SELECT COUNT(*) AS cnt FROM waitlist WHERE slot_id = ?`,
    [slotId],
  );
  return rows[0].cnt;
};

export const getWaitlistEntry = async (slotId, sessionId) => {
  const [rows] = await pool.execute(
    `SELECT id, slot_id AS slotId, session_id AS sessionId, position
     FROM waitlist WHERE slot_id = ? AND session_id = ? LIMIT 1`,
    [slotId, sessionId],
  );
  return rows[0] ?? null;
};

// ── Writes ────────────────────────────────────────────────────

export const addToWaitlist = async ({ slotId, sessionId, userName, userEmail }) => {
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
    `INSERT INTO waitlist (slot_id, session_id, user_name, user_email, position) VALUES (?, ?, ?, ?, ?)`,
    [slotId, sessionId, userName ?? null, userEmail ?? null, position],
  );

  logger.info({ message: "waitlist: added", slotId, sessionId, position });
  return { id: result.insertId, slotId, sessionId, position, alreadyQueued: false };
};

// Exported alias used by socket.io handler
export const joinWaitlist  = addToWaitlist;

export const removeFromWaitlist = async (slotId, sessionId) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [del] = await conn.execute(
      `DELETE FROM waitlist WHERE slot_id = ? AND session_id = ?`,
      [slotId, sessionId],
    );
    if (del.affectedRows > 0) await resequencePositions(conn, slotId);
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

// Exported alias used by socket.io handler
export const leaveWaitlist = ({ slotId, sessionId }) => removeFromWaitlist(slotId, sessionId);

export const markAsNotified = async (waitlistId) => {
  await pool.execute(`UPDATE waitlist SET notified_at = NOW() WHERE id = ?`, [waitlistId]);
  logger.info({ message: "waitlist: marked notified", waitlistId });
};

export const clearWaitlistForSlot = async (slotId) => {
  const [result] = await pool.execute(`DELETE FROM waitlist WHERE slot_id = ?`, [slotId]);
  logger.info({ message: "waitlist: cleared", slotId, deleted: result.affectedRows });
  return result.affectedRows;
};