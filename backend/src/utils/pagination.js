// src/utils/pagination.js

/**
 * Returns safe pagination values and a meta object ready to send to clients.
 * @param {string|number} page
 * @param {string|number} limit
 * @param {number} total   – total record count (from COUNT query)
 */
export const paginate = (page, limit, total) => {
  const safePage  = Math.max(parseInt(page)  || 1,  1);
  const safeLimit = Math.min(Math.max(parseInt(limit) || 10, 1), 100);
  const offset    = (safePage - 1) * safeLimit;
  const totalPages = Math.ceil(total / safeLimit);

  return {
    safePage,
    safeLimit,
    offset,
    meta: {
      total,
      page:       safePage,
      limit:      safeLimit,
      totalPages,
      hasNext:    safePage < totalPages,
      hasPrev:    safePage > 1,
    },
  };
};
