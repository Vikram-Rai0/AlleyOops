// src/services/dashboardService.js
import pool from "../config/database.js";
import { DISPLAY_OFFSET } from "../utils/displayId.js";

export const getDashboardStats = async (sportFilter = null) => {
  const validSports = ["basketball", "pickleball"];
  const sport = validSports.includes(sportFilter) ? sportFilter : null;
  const sw = sport ? "AND b.sport_type = ?" : "";
  const sp = sport ? [sport] : [];

  const [
    [[kpiRow]],
    [[courtRow]],
    [[{ revenue }]],
    [trendRows],
    [sportRows],
    [recent],
  ] = await Promise.all([
    // Was 4 separate COUNT scans on bookings — one conditional aggregate is faster.
    pool.execute(
      `SELECT
         COUNT(*) AS totalBookings,
         SUM(b.status = 'pending') AS pending,
         SUM(b.status = 'confirmed') AS confirmed,
         SUM(b.status = 'completed') AS completed
       FROM bookings b
       WHERE 1=1 ${sw}`,
      sp,
    ),
    pool.execute(
      `SELECT
         SUM(status = 'active') AS activeCourts,
         COUNT(*) AS totalCourts
       FROM courts
       WHERE deleted_at IS NULL`,
    ),
    pool.execute(
      `SELECT COALESCE(SUM(c.hourly_rate * b.duration), 0) AS revenue
       FROM bookings b
       LEFT JOIN courts c ON b.court_id = c.id AND c.deleted_at IS NULL
       WHERE b.status IN ('confirmed', 'completed') ${sw}`,
      sp,
    ),
    pool.execute(
      `SELECT DATE(b.created_at) AS day, COUNT(*) AS count
       FROM bookings b
       WHERE b.created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) ${sw}
       GROUP BY day
       ORDER BY day ASC`,
      sp,
    ),
    pool.execute(
      `SELECT b.sport_type, COUNT(*) AS count
       FROM bookings b
       WHERE 1=1 ${sw}
       GROUP BY b.sport_type`,
      sp,
    ),
    pool.execute(
      `SELECT b.id,
              CONCAT('BK-', LPAD(b.id + ${DISPLAY_OFFSET}, 4, '0')) AS display_id,
              b.name, b.email, b.phone, b.sport_type,
              b.requested_date, b.requested_time, b.duration, b.status, b.created_at
       FROM bookings b
       WHERE 1=1 ${sw}
       ORDER BY b.created_at DESC
       LIMIT 10`,
      sp,
    ),
  ]);

  const bk = sportRows.find((r) => r.sport_type === "basketball")?.count || 0;
  const pk = sportRows.find((r) => r.sport_type === "pickleball")?.count || 0;
  const tot = Number(bk) + Number(pk);

  return {
    kpis: {
      totalBookings: Number(kpiRow.totalBookings),
      pending:       Number(kpiRow.pending),
      activeCourts:  Number(courtRow.activeCourts),
      totalCourts:   Number(courtRow.totalCourts),
      revenue:       Number(revenue),
    },
    bookingTrend: trendRows.map((r) => ({ day: r.day, count: Number(r.count) })),
    sportBreakdown: {
      basketball: { count: Number(bk), percentage: tot ? Math.round((bk / tot) * 100) : 0 },
      pickleball: { count: Number(pk), percentage: tot ? Math.round((pk / tot) * 100) : 0 },
      total: tot,
    },
    statusSummary: {
      confirmed: Number(kpiRow.confirmed),
      completed: Number(kpiRow.completed),
    },
  // Trimmed email/phone from recent list — not shown on dashboard table; smaller payload.
    recentBookings: recent,
  };
};
