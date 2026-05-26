
export const DISPLAY_OFFSET = 1039;
 
/**
 * Convert an internal integer booking ID to a human-readable display ID.
 * @param {number} id  — raw DB primary key
 * @returns {string}   — e.g. "BK-1042"
 */
export const toDisplayId = (id) =>
  `BK-${String(id + DISPLAY_OFFSET).padStart(4, "0")}`;
 