const MAX_LIMIT     = 200;
const DEFAULT_LIMIT = 10;

export const paginate = (page, limit, total) => {
  const safePage  = Math.max(1, Math.trunc(Number(page))  || 1);
  const safeLimit = Math.min(
    Math.max(1, Math.trunc(Number(limit)) || DEFAULT_LIMIT),
    MAX_LIMIT,
  );
  const offset     = (safePage - 1) * safeLimit;
  const totalPages = Math.ceil(total / safeLimit);

  return {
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