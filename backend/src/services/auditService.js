// src/services/auditService.js
// Immutable audit trail for booking and admin state changes (audit_log table).
import pool from "../config/database.js";
import logger from "../utils/logger.js";

/**
 * @param {object} opts
 * @param {string} opts.tableName  — e.g. "bookings"
 * @param {number} opts.recordId
 * @param {"INSERT"|"UPDATE"|"DELETE"} opts.action
 * @param {string|null=} opts.changedBy — admin username or null for public
 * @param {object|null=} opts.oldData
 * @param {object|null=} opts.newData
 */
export const writeAudit = async ({
  tableName,
  recordId,
  action,
  changedBy = null,
  oldData = null,
  newData = null,
}) => {
  try {
    await pool.execute(
      `INSERT INTO audit_log (table_name, record_id, action, changed_by, old_data, new_data)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        tableName,
        recordId,
        action,
        changedBy,
        oldData ? JSON.stringify(oldData) : null,
        newData ? JSON.stringify(newData) : null,
      ],
    );
  } catch (err) {
    // Audit failure must never break the primary operation
    logger.warn({
      message: "audit:write_failed",
      tableName,
      recordId,
      action,
      error: err.message,
    });
  }
};
