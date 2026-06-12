import { useState, useRef, useCallback, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useSocket } from "../../hooks/useSocket";
import { Link } from "react-router-dom";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  ClipboardList,
  CalendarClock,
  Trophy,
  DollarSign,
  TrendingUp,
  ArrowUpRight,
  Activity,
  Filter,
  ChevronDown,
} from "lucide-react";
import { adminApi } from "../../api/index";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../context/AuthContext";
import { Skeleton } from "../../components/ui/Skeleton";
import Badge from "../../components/ui/Badge";
import { CRIMSON, GREEN } from "../../constants/brand";

const SPORT_FILTER = ["All", "Basketball", "Pickleball"];
const TREND_RANGES = [
  { label: "Week", value: "week" },
  { label: "Month", value: "month" },
  { label: "Year", value: "year" },
];
const PIE_COLORS = { basketball: CRIMSON, pickleball: GREEN };

// ── Spark helper ──────────────────────────────────────────────
function buildSparkPoints(data, viewW = 96, viewH = 40) {
  if (!data?.length) return undefined;
  const vals = data.map((d) => (typeof d === "number" ? d : (d.count ?? 0)));
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const range = max - min || 1;
  return vals
    .map((v, i) => {
      const x = ((i / Math.max(vals.length - 1, 1)) * viewW).toFixed(1);
      const y = (viewH - ((v - min) / range) * (viewH - 6) - 3).toFixed(1);
      return `${x},${y}`;
    })
    .join(" ");
}

// ── KPI Card ──────────────────────────────────────────────────
function KpiCard({ title, value, sub, icon, accent = CRIMSON, sparkPoints }) {
  return (
    <div
      className="group relative overflow-hidden rounded-lg border border-border
                 bg-card p-4 sm:p-5 shadow-card transition-all duration-200
                 hover:-translate-y-0.5 hover:shadow-elevated"
    >
      <div
        className="pointer-events-none absolute -right-6 -top-6 h-24 w-24
                   rounded-full opacity-[0.08] blur-2xl"
        style={{ background: accent }}
        aria-hidden="true"
      />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <span className="label-eyebrow">{title}</span>
          <div className="mt-2 truncate font-display text-2xl sm:text-3xl tracking-tight leading-none">
            {value ?? "—"}
          </div>
          <div className="mt-1.5 text-xs text-muted-foreground">{sub}</div>
        </div>
        <div
          className="grid h-10 w-10 sm:h-11 sm:w-11 flex-none place-items-center
                     rounded-lg transition-transform duration-200 group-hover:scale-110"
          style={{ background: accent + "18", color: accent }}
          aria-hidden="true"
        >
          {icon}
        </div>
      </div>
      {sparkPoints && (
        <div
          className="relative mt-3 flex items-end justify-end"
          aria-hidden="true"
        >
          <div className="h-9 w-20 opacity-60">
            <svg viewBox="0 0 96 40" className="h-full w-full">
              <polyline
                points={sparkPoints}
                fill="none"
                stroke={accent}
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Sport badge ───────────────────────────────────────────────
function SportBadge({ sport }) {
  const isBasketball = sport === "basketball";
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5
                 text-xs font-semibold whitespace-nowrap"
      style={
        isBasketball
          ? { background: CRIMSON + "15", color: CRIMSON }
          : { background: GREEN + "15", color: GREEN }
      }
    >
      <span className="text-[11px]" aria-hidden="true">
        {isBasketball ? "🏀" : "🏓"}
      </span>
      <span className="capitalize">{sport}</span>
    </span>
  );
}

// ── Chart tooltip ─────────────────────────────────────────────
function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs shadow-elevated">
      <p className="mb-0.5 text-muted-foreground">{label}</p>
      <p className="font-semibold text-foreground">
        {payload[0].value} bookings
      </p>
    </div>
  );
}

// ── Mobile booking card ───────────────────────────────────────
function BookingCard({ b }) {
  return (
    <div className="p-4 border-b border-border last:border-0">
      <div className="mb-2 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div
            className="grid h-8 w-8 flex-none place-items-center rounded-full font-bold text-sm"
            style={{ background: CRIMSON + "18", color: CRIMSON }}
            aria-hidden="true"
          >
            {b.name?.[0]?.toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-medium">{b.name}</div>
            <div className="font-mono text-xs text-muted-foreground">
              {b.display_id}
            </div>
          </div>
        </div>
        <Badge status={b.status} />
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-3">
        <SportBadge sport={b.sport_type} />
        <span className="text-xs text-muted-foreground">
          {b.requested_date} · {String(b.requested_time || "").slice(0, 5)}
        </span>
      </div>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────
export default function Dashboard() {
  const [sportFilter, setSportFilter] = useState(null);
  const [trendRange, setTrendRange] = useState("week");
  const { admin } = useAuth();
  const qc = useQueryClient();

  const debounceTimer = useRef(null);
  const invalidateDashboard = useCallback(() => {
    clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    }, 400);
  }, [qc]);

  useSocket({
    isAuthenticated: !!admin,
    onDashboardRefresh: invalidateDashboard,
    onBookingNew: invalidateDashboard,
    onBookingUpdated: invalidateDashboard,
  });

  const { data, isLoading } = useQuery({
    queryKey: ["dashboard", sportFilter, trendRange],
    queryFn: () =>
      adminApi.dashboard({
        ...(sportFilter ? { sport: sportFilter } : {}),
        range: trendRange,
      }),
    select: (r) => r.data.data,
    enabled: !!admin,
    retry: false,
    throwOnError: false,
  });

  const kpis = data?.kpis || {};
  const trend = data?.bookingTrend || [];
  const breakdown = data?.sportBreakdown || {};
  const statusSum = data?.statusSummary || {};
  const recent = data?.recentBookings || [];

  const pieData = useMemo(
    () =>
      [
        { name: "Basketball", value: breakdown.basketball?.count || 0 },
        { name: "Pickleball", value: breakdown.pickleball?.count || 0 },
      ].filter((d) => d.value > 0),
    [breakdown],
  );

  const recentSlice = useMemo(() => recent.slice(0, 8), [recent]);

  const sparkPoints = useMemo(() => {
    const avgPerBooking =
      kpis.totalBookings > 0 ? (kpis.revenue || 0) / kpis.totalBookings : 0;
    return {
      total: buildSparkPoints(trend),
      pending: buildSparkPoints(trend.map((d) => d.pending ?? d.count)),
      courts: buildSparkPoints(
        Array(trend.length || 7).fill(kpis.activeCourts ?? 0),
      ),
      revenue: buildSparkPoints(
        trend.map((d) => d.revenue ?? Math.round(d.count * avgPerBooking)),
      ),
    };
  }, [trend, kpis]);

  // ── Derived labels ────────────────────────────────────────
  const trendLabel =
    TREND_RANGES.find((r) => r.value === trendRange)?.label ?? "Week";
  const trendSubLabel = {
    week: "Last 7 days",
    month: "Last 30 days",
    year: "Last 12 months",
  }[trendRange];

  // ── Sport filter helpers ──────────────────────────────────
  const sportSelectValue = sportFilter ?? "all";
  const handleSportSelect = (e) => {
    const v = e.target.value;
    setSportFilter(v === "all" ? null : v);
  };

  return (
    <div className="space-y-5 sm:space-y-6 lg:space-y-8">
      {/* ── Header ────────────────────────────────────────── */}
      <div className="flex flex-wrap items-start justify-between gap-3 sm:items-end sm:gap-4">
        <div className="hidden md:block">
          <span className="label-eyebrow">Overview</span>
          <h1 className="mt-1 font-display text-3xl lg:text-4xl">
            Welcome back, Admin
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Here's what's happening at AlleyOops today.
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 md:ml-auto md:w-auto">
          {/* ── Sport filter — mobile dropdown ── */}
          <div className="relative flex-1 sm:hidden">
            <Filter
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5
                         -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <select
              value={sportSelectValue}
              onChange={handleSportSelect}
              className="w-full appearance-none rounded-lg border border-border bg-card
                         py-2 pl-8 pr-8 text-xs font-semibold text-foreground shadow-card
                         focus:outline-none focus:ring-1  focus:ring-ring"
              aria-label="Filter by sport"
            >
              <option value="all">All sports</option>
              <option value="basketball">🏀 Basketball</option>
              <option value="pickleball">🏓 Pickleball</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 
                         -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
          </div>

          {/* ── Sport filter — desktop pills ── */}
          <div
            className="hidden sm:inline-flex min-w-0 items-center gap-1 overflow-x-auto
                       rounded-lg border border-border bg-card p-1 shadow-card"
          >
            <Filter
              className="ml-1.5 h-3.5 w-3.5 flex-shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
            {SPORT_FILTER.map((f) => {
              const val = f === "All" ? null : f.toLowerCase();
              const active = sportFilter === val;
              const bg =
                active && f === "Basketball"
                  ? CRIMSON
                  : active && f === "Pickleball"
                    ? GREEN
                    : active
                      ? "#1a1a1a"
                      : "transparent";

              return (
                <button
                  key={f}
                  onClick={() => setSportFilter(val)}
                  className="min-h-[32px] whitespace-nowrap rounded-lg px-2.5 py-1.5
                             text-xs font-semibold transition-all duration-150
                             focus-visible:outline-none focus-visible:ring-2
                             focus-visible:ring-ring sm:px-3"
                  style={
                    active
                      ? { background: bg, color: "#fff" }
                      : { color: "hsl(var(--muted-foreground))" }
                  }
                  aria-pressed={active}
                >
                  {f === "Basketball" && <span aria-hidden="true">🏀 </span>}
                  {f === "Pickleball" && <span aria-hidden="true">🏓 </span>}
                  {f}
                </button>
              );
            })}
          </div>

          <Link
            to="/admin/bookings"
            className="inline-flex min-h-[36px] flex-shrink-0 items-center gap-1.5
                       whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold
                       text-white shadow-cta transition hover:opacity-90
                       focus-visible:outline-none focus-visible:ring-2
                       focus-visible:ring-ring sm:px-4 sm:py-2.5 sm:text-sm"
            style={{ background: CRIMSON }}
          >
            Manage bookings
            <ArrowUpRight
              className="h-3.5 w-3.5 sm:h-4 sm:w-4"
              aria-hidden="true"
            />
          </Link>
        </div>
      </div>

      {/* ── KPI cards ─────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
        {isLoading ? (
          [1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 rounded-lg sm:h-36" />
          ))
        ) : (
          <>
            <KpiCard
              title="Total Bookings"
              value={kpis.totalBookings}
              sub="All sports"
              icon={<ClipboardList className="h-4 w-4 sm:h-5 sm:w-5" />}
              accent={CRIMSON}
              sparkPoints={sparkPoints.total}
            />
            <KpiCard
              title="Pending"
              value={kpis.pending}
              sub="Awaiting approval"
              icon={<CalendarClock className="h-4 w-4 sm:h-5 sm:w-5" />}
              accent="#d97706"
              sparkPoints={sparkPoints.pending}
            />
            <KpiCard
              title="Active Courts"
              value={kpis.activeCourts}
              sub={`of ${kpis.totalCourts ?? "—"} total`}
              icon={<Trophy className="h-4 w-4 sm:h-5 sm:w-5" />}
              accent={GREEN}
              sparkPoints={sparkPoints.courts}
            />
            <KpiCard
              title="Revenue"
              value={`Rs. ${(kpis.revenue || 0).toLocaleString()}`}
              sub="Confirmed + completed"
              icon={<DollarSign className="h-4 w-4 sm:h-5 sm:w-5" />}
              accent="#7c3aed"
              sparkPoints={sparkPoints.revenue}
            />
          </>
        )}
      </div>

      {/* ── Charts row ────────────────────────────────────── */}
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-3">
        {/* Booking trend */}
        <section
          className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-6 lg:col-span-2"
          aria-label="Booking trend chart"
        >
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="label-eyebrow">{trendSubLabel}</span>
              <h2 className="mt-1 font-display text-xl sm:text-2xl">
                Booking trend
              </h2>
            </div>

            <div className="flex items-center gap-2">
              {/* Live badge */}
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                style={{ background: GREEN + "18", color: GREEN }}
              >
                <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                Live
              </span>

              {/* Range — mobile dropdown */}
              <div className="relative sm:hidden">
                <select
                  value={trendRange}
                  onChange={(e) => setTrendRange(e.target.value)}
                  className="appearance-none rounded-lg border border-border bg-card
                             py-1.5 pl-3 pr-7 text-xs font-semibold text-foreground
                             shadow-card focus:outline-none focus:ring-2 focus:ring-ring"
                  aria-label="Trend range"
                >
                  {TREND_RANGES.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2 top-1/2 h-3 w-3
                             -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
              </div>

              {/* Range — desktop pills */}
              <div
                className="hidden sm:inline-flex items-center gap-0.5 rounded-lg
                           border border-border bg-card p-0.5 shadow-card"
              >
                {TREND_RANGES.map((r) => {
                  const active = trendRange === r.value;
                  return (
                    <button
                      key={r.value}
                      onClick={() => setTrendRange(r.value)}
                      className="rounded-md px-3 py-1.5 text-xs font-semibold
                                 transition-all duration-150
                                 focus-visible:outline-none focus-visible:ring-2
                                 focus-visible:ring-ring"
                      style={
                        active
                          ? { background: CRIMSON, color: "#fff" }
                          : { color: "hsl(var(--muted-foreground))" }
                      }
                      aria-pressed={active}
                    >
                      {r.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </header>

          <div className="mt-4 w-full sm:mt-6">
            {isLoading || trend.length === 0 ? (
              isLoading ? (
                <Skeleton className="h-full rounded-lg" />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  No trend data yet
                </div>
              )
            ) : (
              <ResponsiveContainer width="100%" height={208}>
                <LineChart
                  data={trend}
                  margin={{ left: -16, right: 8, top: 8, bottom: 0 }}
                >
                  <XAxis
                    dataKey="day"
                    tick={{
                      fontSize: 10,
                      fontWeight: 600,
                      fill: "hsl(var(--muted-foreground))",
                    }}
                    tickFormatter={(v) => {
                      if (!v) return "";
                      if (trendRange === "year") return v.slice(0, 7); // YYYY-MM → "YYYY-MM"
                      if (trendRange === "month") {
                        const idx = trend.findIndex((d) => d.day === v);
                        return idx % 5 === 0 ? v.slice(5) : ""; // MM-DD every 5th to avoid crowding
                      }
                      return v.slice(5); // week: MM-DD
                    }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{
                      fontSize: 10,
                      fill: "hsl(var(--muted-foreground))",
                    }}
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Line
                    type="monotone"
                    dataKey="count"
                    stroke={CRIMSON}
                    strokeWidth={2.5}
                    dot={{ fill: CRIMSON, r: 3, strokeWidth: 0 }}
                    activeDot={{ r: 5, strokeWidth: 0 }}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* Sport breakdown — unchanged ─────────────────── */}
        <section
          className="rounded-lg border border-border bg-card p-4 shadow-card sm:p-6"
          aria-label="Sport breakdown chart"
        >
          <span className="label-eyebrow">Sport mix</span>
          <h2 className="mt-1 font-display text-xl sm:text-2xl">Breakdown</h2>

          {isLoading ? (
            <Skeleton className="mt-4 h-48 rounded-lg" />
          ) : (
            <>
              <div className="relative mt-4">
                <ResponsiveContainer width="100%" height={176}>
                  <PieChart>
                    <Pie
                      data={
                        pieData.length ? pieData : [{ name: "None", value: 1 }]
                      }
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={72}
                      dataKey="value"
                      strokeWidth={2}
                      stroke="hsl(var(--card))"
                      isAnimationActive={false}
                    >
                      {pieData.map((e, i) => (
                        <Cell
                          key={i}
                          fill={PIE_COLORS[e.name.toLowerCase()] || "#e5e7eb"}
                        />
                      ))}
                    </Pie>
                  </PieChart>
                </ResponsiveContainer>

                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <div className="font-display text-2xl tracking-tight sm:text-3xl">
                    {breakdown.total || 0}
                  </div>
                  <div className="label-eyebrow text-[10px]">Total</div>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                {[
                  ["basketball", "Basketball", "🏀"],
                  ["pickleball", "Pickleball", "🏓"],
                ].map(([k, label, emoji]) => (
                  <div
                    key={k}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className="inline-flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 flex-shrink-0 rounded-full"
                        style={{ background: PIE_COLORS[k] }}
                        aria-hidden="true"
                      />
                      <span className="font-semibold">
                        <span aria-hidden="true">{emoji} </span>
                        {label}
                      </span>
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {breakdown[k]?.count || 0} ·{" "}
                      {breakdown[k]?.percentage || 0}%
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4">
                <div>
                  <div className="label-eyebrow">Confirmed</div>
                  <div
                    className="mt-1 font-display text-xl sm:text-2xl"
                    style={{ color: GREEN }}
                  >
                    {statusSum.confirmed || 0}
                  </div>
                </div>
                <div>
                  <div className="label-eyebrow">Completed</div>
                  <div
                    className="mt-1 font-display text-xl sm:text-2xl"
                    style={{ color: "#185FA5" }}
                  >
                    {statusSum.completed || 0}
                  </div>
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {/* ── Recent Bookings ───────────────────────────────── */}
      <section
        className="overflow-hidden rounded-lg border border-border bg-card shadow-card"
        aria-label="Recent bookings"
      >
        <header className="flex items-center justify-between border-b border-border px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex items-center gap-2">
            <Activity
              className="h-4 w-4 flex-shrink-0"
              style={{ color: CRIMSON }}
              aria-hidden="true"
            />
            <h2 className="font-display text-lg sm:text-2xl">
              Recent bookings
            </h2>
          </div>
          <Link
            to="/admin/bookings"
            className="inline-flex items-center gap-1 whitespace-nowrap text-sm
                       font-semibold transition hover:opacity-70
                       focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            style={{ color: CRIMSON }}
          >
            View all
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </header>

        {/* Desktop table */}
        <div className="hidden overflow-x-auto sm:block">
          <table className="w-full text-sm">
            <thead className="bg-muted text-left">
              <tr className="text-xs uppercase tracking-wider text-muted-foreground">
                {["ID", "Customer", "Sport", "Date / Time", "Status"].map(
                  (h) => (
                    <th
                      key={h}
                      scope="col"
                      className="whitespace-nowrap px-5 py-3 font-semibold sm:px-6"
                    >
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {[1, 2, 3, 4, 5].map((j) => (
                      <td key={j} className="px-5 py-4 sm:px-6">
                        <Skeleton className="h-4 w-24" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : recentSlice.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-14 text-center text-sm text-muted-foreground"
                  >
                    No bookings yet.
                  </td>
                </tr>
              ) : (
                recentSlice.map((b) => (
                  <tr
                    key={b.id}
                    className="transition-colors hover:bg-muted/40"
                  >
                    <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-muted-foreground sm:px-6">
                      {b.display_id}
                    </td>
                    <td className="px-5 py-3 sm:px-6">
                      <div className="flex items-center gap-3">
                        <div
                          className="grid h-9 w-9 flex-none place-items-center rounded-full font-bold text-sm"
                          style={{ background: CRIMSON + "18", color: CRIMSON }}
                          aria-hidden="true"
                        >
                          {b.name?.[0]?.toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium">{b.name}</div>
                          <div className="max-w-[140px] truncate text-xs text-muted-foreground lg:max-w-none">
                            {b.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 sm:px-6">
                      <SportBadge sport={b.sport_type} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-xs text-muted-foreground sm:px-6">
                      {b.requested_date} ·{" "}
                      {String(b.requested_time || "").slice(0, 5)}
                    </td>
                    <td className="px-5 py-3 sm:px-6">
                      <Badge status={b.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile card list */}
        <div className="divide-y divide-border sm:hidden">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="p-4">
                <Skeleton className="h-16 rounded-lg" />
              </div>
            ))
          ) : recentSlice.length === 0 ? (
            <p className="px-4 py-12 text-center text-sm text-muted-foreground">
              No bookings yet.
            </p>
          ) : (
            recentSlice.map((b) => <BookingCard key={b.id} b={b} />)
          )}
        </div>
      </section>
    </div>
  );
}
