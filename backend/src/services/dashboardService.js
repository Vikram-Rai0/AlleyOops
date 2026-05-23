// src/services/dashboardService.js
import pool from "../config/database.js";
import { DISPLAY_OFFSET, toDisplayId } from "../utils/displayId.js";

export const getDashboardStats = async (sportFilter = null) => {
  const validSports = ["basketball", "pickleball"];
  const sport = validSports.includes(sportFilter) ? sportFilter : null;
  const sw = sport ? "AND sport_type = ?" : "";
  const sp = sport ? [sport] : [];

  // FIX: run all independent queries in parallel — was 9 sequential round-trips
  const [
    [[{ totalBookings }]],
    [[{ pending }]],
    [[{ activeCourts }]],
    [[{ totalCourts }]],
    [[{ revenue }]],
    [trendRows],
    [sportRows],
    [[{ confirmed }]],
    [[{ completed }]],
    [recent],
  ] = await Promise.all([
    pool.execute(`SELECT COUNT(*) AS totalBookings FROM bookings WHERE 1=1 ${sw}`, sp),
    pool.execute(`SELECT COUNT(*) AS pending FROM bookings WHERE status='pending' ${sw}`, sp),
    pool.execute(`SELECT COUNT(*) AS activeCourts FROM courts WHERE status='active'`),
    pool.execute(`SELECT COUNT(*) AS totalCourts FROM courts`),
    pool.execute(
      `SELECT COALESCE(SUM(c.hourly_rate * b.duration),0) AS revenue
       FROM bookings b
       LEFT JOIN courts c ON b.court_id = c.id AND c.deleted_at IS NULL
       WHERE b.status IN ('confirmed','completed') ${sw}`,
      sp,
    ),
    pool.execute(
      `SELECT DATE(created_at) AS day, COUNT(*) AS count
       FROM bookings
       WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY) ${sw}
       GROUP BY day ORDER BY day ASC`,
      sp,
    ),
    pool.execute(
      `SELECT sport_type, COUNT(*) AS count FROM bookings WHERE 1=1 ${sw} GROUP BY sport_type`,
      sp,
    ),
    pool.execute(`SELECT COUNT(*) AS confirmed FROM bookings WHERE status='confirmed' ${sw}`, sp),
    pool.execute(`SELECT COUNT(*) AS completed FROM bookings WHERE status='completed' ${sw}`, sp),
    pool.execute(
      // FIX: use shared DISPLAY_OFFSET constant — previously hardcoded 1039 here
      `SELECT b.id,
              CONCAT('BK-', LPAD(b.id + ${DISPLAY_OFFSET}, 4, '0')) AS display_id,
              b.name, b.email, b.phone, b.sport_type,
              b.requested_date, b.requested_time, b.duration, b.status, b.created_at
       FROM bookings b WHERE 1=1 ${sw}
       ORDER BY b.created_at DESC LIMIT 10`,
      sp,
    ),
  ]);

  const bk  = sportRows.find((r) => r.sport_type === "basketball")?.count || 0;
  const pk  = sportRows.find((r) => r.sport_type === "pickleball")?.count || 0;
  const tot = Number(bk) + Number(pk);

  return {
    kpis: {
      totalBookings: Number(totalBookings),
      pending:       Number(pending),
      activeCourts:  Number(activeCourts),
      totalCourts:   Number(totalCourts),
      revenue:       Number(revenue),
    },
    bookingTrend: trendRows.map((r) => ({ day: r.day, count: Number(r.count) })),
    sportBreakdown: {
      basketball: { count: Number(bk), percentage: tot ? Math.round((bk / tot) * 100) : 0 },
      pickleball: { count: Number(pk), percentage: tot ? Math.round((pk / tot) * 100) : 0 },
      total: tot,
    },
    statusSummary: {
      confirmed: Number(confirmed),
      completed: Number(completed),
    },
    recentBookings: recent,
  };
};