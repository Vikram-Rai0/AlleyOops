import pool from "../config/database.js";
import { DISPLAY_OFFSET } from "../utils/displayId.js";
// ADD this import at the top alongside the existing pool import
import { nstNow, nstDateStr } from "../utils/nst.js";

// ── Trend config by range ─────────────────────────────────────────────────────
// labelExpr  — DATE_FORMAT(...) string used in SELECT, GROUP BY, and ORDER BY
// interval   — how far back to look
const TREND_CONFIG = {
  week: { interval: "6 DAY", labelExpr: "DATE_FORMAT(CONVERT_TZ(b.created_at, '+00:00', '+05:45'), '%Y-%m-%d')" },
  month: { interval: "29 DAY", labelExpr: "DATE_FORMAT(CONVERT_TZ(b.created_at, '+00:00', '+05:45'), '%Y-%m-%d')" },
  year: { interval: "11 MONTH", labelExpr: "DATE_FORMAT(CONVERT_TZ(b.created_at, '+00:00', '+05:45'), '%Y-%m')" },
};

// ── Gap filling ───────────────────────────────────────────────────────────────
// Generates every expected bucket key for the range so days/months

function buildBuckets(range) {
  const buckets = [];

  if (range === "week") {
    for (let i = 6; i >= 0; i--) {
      buckets.push(nstDateStr(-i));
    }
  } else if (range === "month") {
    for (let i = 29; i >= 0; i--) {
      buckets.push(nstDateStr(-i));
    }
  } else {
    // year — 12 calendar months ending with the current NST month
    const d = nstNow(0);
    const curYear = d.getUTCFullYear();
    const curMonth = d.getUTCMonth(); // 0-indexed
    for (let i = 11; i >= 0; i--) {
      let m = curMonth - i;
      let y = curYear;
      while (m < 0) { m += 12; y -= 1; }
      buckets.push(`${y}-${String(m + 1).padStart(2, "0")}`);
    }
  }

  return buckets;
}

export const getDashboardStats = async (sportFilter = null, range = "week") => {
  const validSports = ["basketball", "pickleball"];
  const sport = validSports.includes(sportFilter) ? sportFilter : null;
  const sw = sport ? "AND b.sport_type = ?" : "";
  const sp = sport ? [sport] : [];

  const { interval, labelExpr } = TREND_CONFIG[range] ?? TREND_CONFIG.week;

  const [
    [[kpiRow]],
    [[courtRow]],
    [[{ revenue }]],
    [trendRows],
    [sportRows],
    [recent],
  ] = await Promise.all([
    pool.execute(
      `SELECT
         COUNT(*) AS totalBookings,
         SUM(b.status = 'pending')   AS pending,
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
    pool.query(
      `SELECT ${labelExpr} AS day, COUNT(*) AS count
       FROM bookings b
      WHERE b.created_at >= CONVERT_TZ(DATE_SUB(DATE(CONVERT_TZ(NOW(), '+00:00', '+05:45')), INTERVAL ${interval}), '+05:45', '+00:00') ${sw}
       GROUP BY ${labelExpr}
       ORDER BY ${labelExpr} ASC`,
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

  // Merge DB rows into the full bucket list; zero-fill any missing slots.
  const rowMap = new Map(trendRows.map((r) => [r.day, Number(r.count)]));
  const bookingTrend = buildBuckets(range).map((key) => ({
    day: key,
    count: rowMap.get(key) ?? 0,
  }));

  const bk = sportRows.find((r) => r.sport_type === "basketball")?.count || 0;
  const pk = sportRows.find((r) => r.sport_type === "pickleball")?.count || 0;
  const tot = Number(bk) + Number(pk);

  return {
    kpis: {
      totalBookings: Number(kpiRow.totalBookings),
      pending: Number(kpiRow.pending),
      activeCourts: Number(courtRow.activeCourts),
      totalCourts: Number(courtRow.totalCourts),
      revenue: Number(revenue),
    },
    bookingTrend,
    sportBreakdown: {
      basketball: { count: Number(bk), percentage: tot ? Math.round((bk / tot) * 100) : 0 },
      pickleball: { count: Number(pk), percentage: tot ? Math.round((pk / tot) * 100) : 0 },
      total: tot,
    },
    statusSummary: {
      confirmed: Number(kpiRow.confirmed),
      completed: Number(kpiRow.completed),
    },
    recentBookings: recent,
  };
};