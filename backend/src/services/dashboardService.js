// src/services/dashboardService.js
import pool from "../config/database.js";

/**
 * Returns all data needed for the admin dashboard:
 *  - KPI cards: totalBookings, pending, activeCourts, revenue
 *  - bookingTrend: last-7-days daily count
 *  - sportBreakdown: basketball vs pickleball counts + percentages
 *  - statusSummary: confirmed + completed counts
 *  - recentBookings: latest 10
 *
 * Accepts an optional sportFilter ("basketball" | "pickleball" | null/undefined = all)
 */
export const getDashboardStats = async (sportFilter = null) => {
  const validSports = ["basketball", "pickleball"];
  const sport = validSports.includes(sportFilter) ? sportFilter : null;

  // Build an optional WHERE clause for sport filtering
  const sportWhere  = sport ? "AND sport_type = ?" : "";
  const sportParams = sport ? [sport] : [];

  // ── KPI 1: total bookings ────────────────────────────────────────────────
  const [[{ totalBookings }]] = await pool.execute(
    `SELECT COUNT(*) AS totalBookings FROM bookings WHERE 1=1 ${sportWhere}`,
    sportParams
  );

  // ── KPI 2: pending ───────────────────────────────────────────────────────
  const [[{ pending }]] = await pool.execute(
    `SELECT COUNT(*) AS pending FROM bookings WHERE status = 'pending' ${sportWhere}`,
    sportParams
  );

  // ── KPI 3: active courts ─────────────────────────────────────────────────
  const [[{ activeCourts }]] = await pool.execute(
    `SELECT COUNT(*) AS activeCourts FROM courts WHERE status = 'active'`
  );
  const [[{ totalCourts }]] = await pool.execute(
    `SELECT COUNT(*) AS totalCourts FROM courts`
  );

  // ── KPI 4: revenue (confirmed + completed bookings × hourly_rate × duration) ──
  // Revenue = sum of (hourly_rate * duration) for confirmed/completed bookings
  const [[{ revenue }]] = await pool.execute(
    `SELECT COALESCE(SUM(c.hourly_rate * b.duration), 0) AS revenue
     FROM bookings b
     JOIN courts c ON b.court_id = c.id
     WHERE b.status IN ('confirmed','completed')
     ${sportWhere}`,
    sportParams
  );

  // ── Booking trend: last 7 days (day-by-day count) ────────────────────────
  const [trendRows] = await pool.execute(
    `SELECT DATE(created_at) AS day, COUNT(*) AS count
     FROM bookings
     WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
       ${sportWhere}
     GROUP BY day
     ORDER BY day ASC`,
    sportParams
  );

  // ── Sport breakdown ───────────────────────────────────────────────────────
  const [sportRows] = await pool.execute(
    `SELECT sport_type, COUNT(*) AS count
     FROM bookings
     WHERE 1=1 ${sportWhere}
     GROUP BY sport_type`,
    sportParams
  );

  const basketballCount = sportRows.find((r) => r.sport_type === "basketball")?.count || 0;
  const pickleballCount = sportRows.find((r) => r.sport_type === "pickleball")?.count || 0;
  const total = Number(basketballCount) + Number(pickleballCount);

  const sportBreakdown = {
    basketball: {
      count: Number(basketballCount),
      percentage: total ? Math.round((basketballCount / total) * 100) : 0,
    },
    pickleball: {
      count: Number(pickleballCount),
      percentage: total ? Math.round((pickleballCount / total) * 100) : 0,
    },
    total,
  };

  // ── Status summary ────────────────────────────────────────────────────────
  const [[{ confirmed }]] = await pool.execute(
    `SELECT COUNT(*) AS confirmed FROM bookings WHERE status = 'confirmed' ${sportWhere}`,
    sportParams
  );
  const [[{ completed }]] = await pool.execute(
    `SELECT COUNT(*) AS completed FROM bookings WHERE status = 'completed' ${sportWhere}`,
    sportParams
  );

  // ── Recent bookings (latest 10) ───────────────────────────────────────────
  // BK-XXXX display id = 1000 + id offset so it starts at BK-1000+
  const [recentBookings] = await pool.execute(
    `SELECT
       b.id,
       CONCAT('BK-', LPAD(b.id + 1039, 4, '0')) AS display_id,
       b.name, b.email, b.phone,
       b.sport_type, b.requested_date, b.requested_time,
       b.duration, b.status, b.created_at
     FROM bookings b
     WHERE 1=1 ${sportWhere}
     ORDER BY b.created_at DESC
     LIMIT 10`,
    sportParams
  );

  return {
    kpis: {
      totalBookings: Number(totalBookings),
      pending:       Number(pending),
      activeCourts:  Number(activeCourts),
      totalCourts:   Number(totalCourts),
      revenue:       Number(revenue),
    },
    bookingTrend: trendRows.map((r) => ({
      day:   r.day,
      count: Number(r.count),
    })),
    sportBreakdown,
    statusSummary: {
      confirmed: Number(confirmed),
      completed: Number(completed),
    },
    recentBookings,
  };
};
