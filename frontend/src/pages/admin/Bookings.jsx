import { useState, useCallback, useEffect, useRef, forwardRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  CheckCircle2, XCircle, Flag, CalendarDays,
  Clock, User, RotateCcw, Undo2, Search, X, MoreHorizontal,
  ChevronDown,
} from "lucide-react";
import { adminApi, courtApi } from "../../api/index";
import { useAuth } from "../../context/AuthContext";
import { useDebounce } from "../../hooks/useDebounce";
import { CRIMSON, GREEN, AMBER, BLUE } from "../../constants/brand";
import Highlight from "../../components/ui/Highlight";
import Badge from "../../components/ui/Badge";
import Modal from "../../components/ui/Modal";
import Pagination from "../../components/ui/Pagination";
import { TableSkeleton } from "../../components/ui/Skeleton";
import { useConfirm } from "../../hooks/useConfirm";
import { useSocket } from "../../hooks/useSocket";
import { usePageVisible } from "../../hooks/usePageVisible";
import { nstDateStr, nstDate } from "../../utils/nst.js";

const STATUS_CONFIG = {
  all: { label: "All", tabBg: "#1C1C1C" },
  pending: { label: "Pending", tabBg: "#D5A967" },
  confirmed: { label: "Confirmed", tabBg: GREEN },
  completed: { label: "Completed", tabBg: BLUE },
  auto_completed: { label: "Auto-Completed", tabBg: "#60687F" },
  rejected: { label: "Rejected", tabBg: CRIMSON },
};
const STATUSES = Object.keys(STATUS_CONFIG);
const LOCKED = new Set(["completed", "auto_completed"]);

const MIN_SEARCH_CHARS = 2;
const PAYMENT_LABELS = {
  unpaid: "Unpaid",
  pending: "Awaiting payment",
  paid: "Paid",
  failed: "Failed",
  cancelled: "Cancelled",
  expired: "Expired",
  review_required: "Review required",
  unknown: "Not recorded",
};

// ── Date filter constants & helpers ─────────────────────────
const DATE_FILTER_OPTIONS = [
  { value: "all", label: "All Bookings" },
  { value: "today", label: "Today" },
  { value: "tomorrow", label: "Tomorrow" },
  { value: "dayAfterTomorrow", label: "Day After Tomorrow" },
];

/**
 * Returns a local "YYYY-MM-DD" string for the given filter value,
 * using the browser's local timezone so it stays accurate in Nepal (UTC+5:45).
 */
function getDateForFilter(filterValue) {
  const offsets = { today: 0, tomorrow: 1, dayAfterTomorrow: 2 };
  const offset = offsets[filterValue];
  if (offset === undefined) return undefined;
  return nstDateStr(offset);
}

// ── Date / time formatters ─────────────────────────────────────
function formatDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(`${dateStr}T00:00`);
  if (isNaN(d)) return dateStr;
  return d.toLocaleDateString("en-GB", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
}

function formatDateShort(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(`${dateStr}T00:00`);
  if (isNaN(d)) return dateStr;
  return d.toLocaleDateString("en-GB", {
    weekday: "short", day: "numeric", month: "short",
  });
}

function formatTimeRange(startTime, durationHours) {
  if (!startTime) return "—";
  const [h, m] = String(startTime).split(":").map(Number);
  const fmt = (hh, mm) => {
    const period = hh < 12 ? "AM" : "PM";
    const h12 = hh % 12 === 0 ? 12 : hh % 12;
    return `${String(h12).padStart(2, "0")}:${String(mm).padStart(2, "0")} ${period}`;
  };
  const start = fmt(h, m || 0);
  if (!durationHours) return start;
  const totalMins = h * 60 + (m || 0) + durationHours * 60;
  const endH = Math.floor(totalMins / 60) % 24;
  const endM = totalMins % 60;
  return `${start} – ${fmt(endH, endM)}`;
}

// ── StatusBadge ───────────────────────────────────────────────
function StatusBadge({ status }) {
  if (status === "auto_completed") {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full bg-[#b0c006] px-2.5 py-0.5 text-[11px] font-semibold"
        style={{ background: "#F3F4F6", color: "#92400E" }}
      >
        Auto-Completed
      </span>
    );
  }
  return <Badge status={status} />;
}

function PaymentSummary({ booking }) {
  const method = booking.payment_method === "esewa" ? "eSewa" : "Cash in Hand";
  const paymentStatus =
    PAYMENT_LABELS[booking.payment_status] || "Not recorded";

  return (
    <div className="min-w-[150px] text-xs">
      <p className="font-semibold text-foreground">{method}</p>
      <p className="mt-0.5 text-muted-foreground">{paymentStatus}</p>
      <p className="mt-0.5 font-medium text-foreground">
        Rs. {Number(booking.total_amount || 0).toLocaleString()}
      </p>
      {booking.gateway_status && booking.payment_method === "esewa" && (
        <p className="mt-0.5 text-[10px] text-muted-foreground">
          eSewa: {booking.gateway_status}
        </p>
      )}
      {booking.transaction_code && booking.payment_method === "esewa" && (
        <p className="mt-0.5 text-[10px] text-muted-foreground">
          Code: {booking.transaction_code}
        </p>
      )}
      {booking.reference_id && (
        <p className="mt-0.5 break-all font-mono text-[10px] text-muted-foreground">
          Ref: {booking.reference_id}
        </p>
      )}
      {booking.transaction_uuid && (
        <p className="mt-0.5 break-all font-mono text-[10px] text-muted-foreground">
          Txn: {booking.transaction_uuid}
        </p>
      )}
    </div>
  );
}

// ── StatusTabs ────────────────────────────────────────────────
function StatusTabs({ value, onChange, counts }) {
  return (
    <div className="flex gap-1 rounded-lg border border-border bg-card p-1 shadow-card">
      {STATUSES.map((s) => {
        const active = value === s;
        const count = counts[s] ?? null;
        const cfg = STATUS_CONFIG[s];
        return (
          <button
            key={s}
            onClick={() => onChange(s)}
            style={active ? { backgroundColor: cfg.tabBg } : {}}
            className={[
              "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5",
              "text-[13px] font-medium capitalize transition-[background,color] duration-100",
              "whitespace-nowrap flex-shrink-0",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active
                ? "text-white shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            ].join(" ")}
          >
            {cfg.label}
            {count != null && (
              <span
                className={[
                  "inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full",
                  "text-[11px] font-semibold leading-none",
                  active
                    ? "bg-white/20 text-white"
                    : "bg-muted-foreground/10 text-muted-foreground",
                ].join(" ")}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

// ── SearchBar ─────────────────────────────────────────────────
const SearchBar = forwardRef(function SearchBar(
  { value, onChange, resultCount, isSearching, isTooShort },
  ref,
) {
  const hasQuery = value.trim().length > 0;

  return (
    <div className="relative flex flex-col gap-1">
      <div className="relative flex items-center">
        <div className="pointer-events-none absolute left-3.5 flex items-center">
          {isSearching ? (
            <svg className="h-4 w-4 animate-spin text-muted-foreground" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
            </svg>
          ) : (
            <Search className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          )}
        </div>
        <input
          ref={ref}
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder='Search name, email, phone, ID… ( / )'
          aria-label="Search bookings"
          aria-describedby={hasQuery ? "search-result-count" : undefined}
          className={[
            "h-9 w-full rounded-lg border bg-card pl-9 text-sm",
            hasQuery ? "pr-20" : "pr-3",
            "transition-[border-color,box-shadow] duration-150 placeholder:text-muted-foreground",
            "focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent",
            hasQuery && !isTooShort ? "border-ring" : "border-input",
          ].join(" ")}
        />
        {hasQuery && !isSearching && !isTooShort && (
          <span
            id="search-result-count"
            aria-live="polite"
            className="pointer-events-none absolute right-8 text-[11px] font-medium text-muted-foreground tabular-nums"
          >
            {resultCount}
          </span>
        )}
        {hasQuery && (
          <button
            type="button"
            onClick={() => {
              onChange("");
              if (ref && "current" in ref) ref.current?.focus();
            }}
            aria-label="Clear search"
            className="absolute right-2.5 rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
      
        {isTooShort && (
          <p
            className="pl-1 text-[11px] text-muted-foreground"
            role="status"
          >
            Type at least {MIN_SEARCH_CHARS} characters to search
          </p>
        )}
      
    </div>
  );
});

function isBookingPast(booking) {
  const d = nstDate(0);
  const nowStr = `${nstDateStr(0)}T${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
  return `${booking.requested_date}T${String(booking.requested_time).slice(0, 5)}` < nowStr;
}

// ── RowMenu ───────────────────────────────────────────────────
function RowMenu({
  booking,
  onApprove, onReject, onUnreject, onUnconfirm, onComplete, onMarkPaid,
  rejectPending, unrejectPending, unconfirmPending, completePending, markPaidPending,
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  const { status } = booking;

  useEffect(() => {
    if (!open) return;
    const h = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const h = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [open]);

  const canMarkCashPaid =
    booking.payment_method === "cash" &&
    ["unpaid", "unknown"].includes(booking.payment_status) &&
    ["confirmed", "completed"].includes(status);

  if (LOCKED.has(status) && !canMarkCashPaid) {
    return <span className="inline-block px-2 text-xs italic text-muted-foreground">—</span>;
  }

  const items = [];
  if (status === "pending") {
    if (booking.payment_method === "cash") {
      items.push({
        label: "Approve", icon: <CheckCircle2 className="h-3.5 w-3.5" />, color: GREEN,
        onClick: () => { setOpen(false); onApprove(); },
      });
      items.push({
        label: "Reject", icon: <XCircle className="h-3.5 w-3.5" />, color: CRIMSON,
        danger: true, disabled: rejectPending,
        onClick: () => { setOpen(false); onReject(); },
      });
    }
  }
  if (status === "confirmed") {
    items.push({
      label: "Mark Complete", icon: <Flag className="h-3.5 w-3.5" />, color: BLUE,
      disabled: completePending,
      onClick: () => { setOpen(false); onComplete(); },
    });
    if (booking.payment_method === "cash" && booking.payment_status !== "paid") {
      items.push({
        label: "Revert to Pending", icon: <Undo2 className="h-3.5 w-3.5" />, color: AMBER,
        disabled: unconfirmPending,
        onClick: () => { setOpen(false); onUnconfirm(); },
      });
    }
  }
  if (status === "rejected" && booking.payment_method === "cash") {
    const isPast = isBookingPast(booking);
    items.push({
      label: "Restore to Pending",
      icon: <RotateCcw className="h-3.5 w-3.5" />,
      color: isPast ? "hsl(var(--muted-foreground))" : AMBER,
      disabled: unrejectPending || isPast,
      title: isPast ? "Cannot restore — booking time has already passed" : undefined,
      onClick: () => { setOpen(false); onUnreject(); },
    });
  }
  if (canMarkCashPaid) {
    items.push({
      label: "Mark Cash Paid",
      icon: <CheckCircle2 className="h-3.5 w-3.5" />,
      color: GREEN,
      disabled: markPaidPending,
      onClick: () => { setOpen(false); onMarkPaid(); },
    });
  }

  if (!items.length) {
    return <span className="inline-block px-2 text-xs italic text-muted-foreground">—</span>;
  }

  return (
    <div ref={menuRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Booking actions"
        aria-haspopup="menu"
        aria-expanded={open}
        className={[
          "grid h-9 w-9 place-items-center rounded-lg border transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          open
            ? "border-border bg-muted text-foreground"
            : "border-transparent text-muted-foreground hover:border-border hover:bg-muted hover:text-foreground",
        ].join(" ")}
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>

      
        {open && (
          <div
            role="menu"
            className="absolute right-0 z-50 mt-1.5 min-w-[168px] overflow-hidden rounded-lg border border-border bg-card shadow-elevated"
          >
            {items.map((item) => (
              <button
                key={item.label}
                role="menuitem"
                type="button"
                disabled={item.disabled}
                title={item.title}
                onClick={item.onClick}
                className={[
                  "flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm font-medium",
                  "transition-colors focus-visible:outline-none",
                  "disabled:cursor-not-allowed disabled:opacity-50",
                  item.danger
                    ? "hover:bg-red-50 focus-visible:bg-red-50"
                    : "hover:bg-muted focus-visible:bg-muted",
                ].join(" ")}
                style={{ color: item.color }}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </div>
        )}
      
    </div>
  );
}

// ── MobileBookingCard ─────────────────────────────────────────
// expandedId / onToggle implement single-open accordion externally.
function MobileBookingCard({
  b, search,
  expandedId, onToggle,
  onApprove, onReject, onUnreject, onUnconfirm, onComplete, onMarkPaid,
  rejectPending, unrejectPending, unconfirmPending, completePending, markPaidPending,
}) {
  const isExpanded = expandedId === b.id;
  // Only show expand arrow if the booking has email or notes
  const hasExpandable = !!(b.email || b.notes);

  return (
    <div
      className="px-4 py-3.5 hover:bg-off-white/60 transition-colors"
    >
      {/* ── Row 1: avatar + name + status badge ── */}
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div
          className="grid h-10 w-10 flex-none place-items-center rounded-full font-bold text-sm"
          style={{ background: `${CRIMSON}18`, color: CRIMSON }}
          aria-hidden="true"
        >
          {b.name?.[0]?.toUpperCase()}
        </div>

        {/* Name + ID */}
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="font-semibold text-sm text-foreground  leading-tight truncate">
            <Highlight text={b.name} query={search} />
          </p>
          {/* Phone */}
          {b.phone && (
            <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
              <span className="sr-only">Phone:</span>
              <Highlight text={b.phone} query={search} />
            </p>
          )}
          <p className="font-mono text-[11px] text-crimson mt-0.5">
            <Highlight text={b.display_id} query={search} />
          </p>
        </div>

        {/* Status badge + action menu — stacked right */}
        <div className="flex flex-col items-end gap-0.5  flex-shrink-0">
          <StatusBadge status={b.status} />
          <RowMenu
            booking={b}
            onApprove={onApprove}
            onReject={onReject}
            onUnreject={onUnreject}
            onUnconfirm={onUnconfirm}
            onComplete={onComplete}
            onMarkPaid={onMarkPaid}
            rejectPending={rejectPending}
            unrejectPending={unrejectPending}
            unconfirmPending={unconfirmPending}
            completePending={completePending}
            markPaidPending={markPaidPending}
          />
        </div>

      </div>
      {/* ── Row 2: details grid (indented past avatar) ── */}
      <div className="mt-2.5 ml-[52px] space-y-1.5">
        {/* Sport + Date + Time — wrap gracefully */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          {/* Sport pill */}
          <span
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
            style={
              b.sport_type === "basketball"
                ? { background: `${CRIMSON}15`, color: CRIMSON }
                : { background: `${GREEN}15`, color: GREEN }
            }
          >
            {b.sport_type === "basketball" ? "" : ""}
            <span className="capitalize">{b.sport_type}</span>
          </span>

          {/* Date */}
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <CalendarDays className="h-3 w-3 flex-none" aria-hidden="true" />
            {formatDateShort(b.requested_date)}
          </span>

          {/* Time */}
          <span className="inline-flex items-center gap-1 font-mono text-xs text-muted-foreground">
            <Clock className="h-3 w-3 flex-none" aria-hidden="true" />
            {formatTimeRange(b.requested_time, b.duration)}
          </span>
        </div>
        <div className="border-t border-border pt-2">
          <PaymentSummary booking={b} />
        </div>
      </div>

      {/* ── Expand toggle (only if email or notes exist) ── */}
      {hasExpandable && (
        <div className="mt-2.5 ml-[52px]">
          <button
            type="button"
            onClick={() => onToggle(b.id)}
            aria-expanded={isExpanded}
            aria-label={isExpanded ? "Hide details" : "Show more details"}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded"
          >
            <span
              className="inline-flex"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </span>
            {isExpanded ? "Less" : "More"}
          </button>
        </div>
      )}

      {/* ── Expandable section: email + notes ── */}
      
        {isExpanded && hasExpandable && (
          <div
            key="expanded"
            className="overflow-hidden"
          >
            <div className="ml-[52px] mt-2 space-y-1.5 border-t border-border pt-2.5">
              {b.email && (
                <div className="flex items-start gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60 w-10 flex-shrink-0 pt-px">
                    Email
                  </span>
                  <p className="text-xs text-muted-foreground break-all">
                    <Highlight text={b.email} query={search} />
                  </p>
                </div>
              )}
              {b.notes && (
                <div className="flex items-start gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground/60 w-10 flex-shrink-0 pt-px">
                    Notes
                  </span>
                  <p className="text-xs text-muted-foreground">
                    {b.notes}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      
    </div>
  );
}

// ── Mobile skeleton ───────────────────────────────────────────
function MobileCardSkeleton({ rows = 5 }) {
  return (
    <div className="divide-y divide-border animate-pulse">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="px-4 py-3.5 space-y-2.5">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-muted flex-none" />
            <div className="flex-1 space-y-1.5 min-w-0">
              <div className="h-3.5 w-2/5 rounded bg-muted" />
              <div className="h-3 w-1/4 rounded bg-muted" />
            </div>
            <div className="h-5 w-16 rounded-full bg-muted flex-none" />
          </div>
          <div className="ml-[52px] flex gap-2">
            <div className="h-5 w-20 rounded-full bg-muted" />
            <div className="h-5 w-24 rounded bg-muted" />
            <div className="h-5 w-20 rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ── DateFilterDropdown ────────────────────────────────────────
function DateFilterDropdown({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const isActive = value !== "all";

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const h = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [open]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const h = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", h);
    return () => document.removeEventListener("keydown", h);
  }, [open]);

  const selected = DATE_FILTER_OPTIONS.find((o) => o.value === value);

  return (
    <div ref={ref} className="relative flex-shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Filter bookings by date"
        className={[
          "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3",
          "text-sm font-medium whitespace-nowrap",
          "transition-[border-color,background-color,box-shadow] duration-150",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isActive
            ? "border-ring bg-card text-foreground"
            : open
              ? "border-border bg-muted text-foreground"
              : "border-input bg-card text-foreground hover:border-border hover:bg-muted",
        ].join(" ")}
      >
        <CalendarDays
          className="h-3.5 w-3.5 flex-none"
          style={{ color: isActive ? CRIMSON : undefined }}
          aria-hidden="true"
        />
        <span>{selected?.label}</span>
        <span
          className="inline-flex"
        >
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
        </span>
      </button>

      
        {open && (
          <div
            role="listbox"
            aria-label="Date range filter"
            className="absolute left-0 z-50 mt-1.5 min-w-[216px] overflow-hidden rounded-lg border border-border bg-card shadow-elevated"
          >
            {DATE_FILTER_OPTIONS.map((opt) => {
              const isSelected = value === opt.value;
              // Show the actual local date next to each relative label
              const dateSub = opt.value !== "all"
                ? formatDateShort(getDateForFilter(opt.value))
                : null;
              return (
                <button
                  key={opt.value}
                  role="option"
                  type="button"
                  aria-selected={isSelected}
                  onClick={() => { onChange(opt.value); setOpen(false); }}
                  className={[
                    "flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left text-sm",
                    "transition-colors focus-visible:outline-none focus-visible:bg-muted",
                    isSelected
                      ? "bg-muted font-semibold text-foreground"
                      : "font-medium text-foreground hover:bg-muted",
                  ].join(" ")}
                >
                  {/* Selection indicator dot — invisible when not selected */}
                  <span
                    className="h-1.5 w-1.5 flex-none rounded-full transition-opacity duration-100"
                    style={{
                      background: CRIMSON,
                      opacity: isSelected ? 1 : 0,
                    }}
                  />
                  <span className="flex-1">{opt.label}</span>
                  {dateSub && (
                    <span className="text-[11px] font-normal tabular-nums text-muted-foreground">
                      {dateSub}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      
    </div>
  );
}

// ── ApproveModal ──────────────────────────────────────────────
function ApproveModal({ booking, open, onClose, onApprove }) {
  const { data: courts = [], isLoading: courtsLoading } = useQuery({
    queryKey: ["admin-courts"],
    queryFn: () => courtApi.getAll({ limit: 10 }),
    select: (r) => r.data.data || [],
    enabled: open,
  });
  const court =
    courts.find((c) => Number(c.id) === Number(booking?.court_id)) ??
    courts.find((c) => c.status === "active") ??
    courts[0] ??
    null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Approve Booking"
      subtitle={`Confirm ${booking?.name}'s reservation`}
      footer={
        <>
          <button
            onClick={onClose}
            className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-semibold transition hover:bg-muted"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              if (!court) { toast.error("No active court found."); return; }
              onApprove(court.id);
            }}
            disabled={courtsLoading || !court}
            className="inline-flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
            style={{ background: GREEN }}
          >
            <CheckCircle2 className="h-4 w-4" />
            Confirm Booking
          </button>
        </>
      }
    >
      {booking && (
        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-off-white p-4 text-sm">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                <User className="h-3.5 w-3.5" />{booking.name}
              </span>
              <span className="inline-flex items-center gap-1.5">
                {booking.sport_type === "basketball" ? "" : ""}
                <span className="capitalize">{booking.sport_type}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5" />
                {formatDate(booking.requested_date)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                {formatTimeRange(booking.requested_time, booking.duration)}
              </span>
            </div>
          </div>
          <div>
            <p className="label-eyebrow mb-2">Assigned Court</p>
            {courtsLoading ? (
              <div className="h-12 animate-pulse rounded-lg bg-muted" />
            ) : court ? (
              <div className="flex items-center gap-3 rounded-lg border border-border bg-off-white px-4 py-3 text-sm">
                <span className="h-2 w-2 flex-shrink-0 rounded-full" style={{ background: GREEN }} />
                <span className="font-semibold text-foreground">{court.court_name}</span>
                <span className="ml-auto font-mono text-xs text-muted-foreground">
                  Rs. {Number(court.hourly_rate).toLocaleString()}/hr
                </span>
              </div>
            ) : (
              <p className="text-sm text-destructive">No active court found.</p>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

// ── Main ──────────────────────────────────────────────────────
export default function Bookings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const pageVisible = usePageVisible();
  const [status, setStatus] = useState(() => searchParams.get("status") || "all");
  const [page, setPage] = useState(() => Number(searchParams.get("page")) || 1);
  const [searchRaw, setSearchRaw] = useState(() => searchParams.get("q") || "");
  // Date filter — persisted in URL as ?date=today|tomorrow|dayAfterTomorrow
  const [dateFilter, setDateFilter] = useState(() => searchParams.get("date") || "all");

  // Accordion state: tracks which card ID is expanded on mobile
  const [expandedCardId, setExpandedCardId] = useState(null);

  const handleCardToggle = useCallback((id) => {
    setExpandedCardId((prev) => (prev === id ? null : id));
  }, []);

  // ── Sync all filter state → URL params ───────────────────
  useEffect(() => {
    const next = new URLSearchParams();
    if (status !== "all") next.set("status", status);
    if (page > 1) next.set("page", String(page));
    if (searchRaw.trim()) next.set("q", searchRaw.trim());
    if (dateFilter !== "all") next.set("date", dateFilter);
    setSearchParams(next, { replace: true });
  }, [status, page, searchRaw, dateFilter, setSearchParams]);

  const searchEffective = searchRaw.trim().length >= MIN_SEARCH_CHARS ? searchRaw.trim() : "";
  const search = useDebounce(searchEffective, 400);
  const isTooShort = searchRaw.trim().length > 0 && searchRaw.trim().length < MIN_SEARCH_CHARS;
  const searchInputRef = useRef(null);

  const { admin } = useAuth();
  const qc = useQueryClient();
  const { confirm, ConfirmUI } = useConfirm();

  // Reset to page 1 whenever any filter changes
  useEffect(() => {
    const timeout = setTimeout(() => setPage(1), 0);
    return () => clearTimeout(timeout);
  }, [status, search, dateFilter]);

  // Collapse any open card when the list changes (tab/search/date/page)
  useEffect(() => {
    const timeout = setTimeout(() => setExpandedCardId(null), 0);
    return () => clearTimeout(timeout);
  }, [status, search, page, dateFilter]);

  // '/' keyboard shortcut → focus search
  useEffect(() => {
    const handler = (e) => {
      if (
        e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA" &&
        document.activeElement?.tagName !== "SELECT"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  const invalidate = useCallback(() => {
    qc.invalidateQueries({ queryKey: ["adminBookings"] });
    qc.invalidateQueries({ queryKey: ["dashboard"] });
  }, [qc]);

  useSocket({
    isAuthenticated: !!admin,
    onBookingNew: useCallback(() => {
      invalidate();
      toast("New booking received!", { icon: "🔔" });
    }, [invalidate]),
    onBookingUpdated: useCallback(({ id, status: newStatus, paymentStatus }) => {
      // A status change can move a booking in or out of the active filter.
      // Refetch every filtered query so status tabs and counts stay consistent.
      qc.invalidateQueries({ queryKey: ["adminBookings"] });
      qc.setQueriesData({ queryKey: ["adminBookings"] }, (old) => {
        if (!old?.data) return old;
        return {
          ...old,
          data: {
            ...old.data,
            data: old.data.data?.map((b) =>
              b.id === id
                ? {
                    ...b,
                    status: newStatus,
                    ...(paymentStatus ? { payment_status: paymentStatus } : {}),
                  }
                : b,
            ),
          },
        };
      });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    }, [qc]),
    onDashboardRefresh: useCallback(() => {
      qc.invalidateQueries({ queryKey: ["dashboard"] });
    }, [qc]),
  });

  const queryOpts = {
    enabled: !!admin,
    retry: false,
    staleTime: 15_000,
    refetchInterval: pageVisible ? 15_000 : false,
  };

  // dateFilter is included in the query key so React Query re-fetches on change.
  // getDateForFilter runs inside queryFn so the date string is computed at
  // fetch-time (correct for midnight edge cases).
  const { data, isLoading } = useQuery({
    queryKey: ["adminBookings", status, page, search, dateFilter],
    queryFn: () =>
      adminApi.getBookings({
        status: status === "all" ? undefined : status,
        search: search || undefined,
        page,
        limit: 10,
        date: getDateForFilter(dateFilter),
      }),
    select: (r) => r.data,
    placeholderData: (prev) => prev,
    ...queryOpts,
  });

  const bookings = data?.data || [];
  const pagination = data?.pagination || {};
  const sc = data?.statusCounts;
  const tabCounts = {
    all: sc?.all ?? null,
    pending: sc?.pending ?? null,
    confirmed: sc?.confirmed ?? null,
    completed: sc?.completed ?? null,
    auto_completed: sc?.auto_completed ?? null,
    rejected: sc?.rejected ?? null,
  };

  const isSearching = searchEffective !== search && searchEffective.length > 0;

  const [approvingId, setApprovingId] = useState(null);
  const [approvingBooking, setApprovingBooking] = useState(null);

  // ── Mutations ─────────────────────────────────────────────
  const approveMut = useMutation({
    mutationFn: ({ id, court_id }) => adminApi.approveBooking(id, { court_id: Number(court_id) }),
    onSuccess: () => {
      toast.success("Booking confirmed!");
      invalidate();
      setApprovingId(null);
      setApprovingBooking(null);
    },
    onError: (err) => toast.error(err.response?.data?.message || "Failed to approve."),
  });

  const rejectMut = useMutation({
    mutationFn: (id) => adminApi.rejectBooking(id),
    onSuccess: () => { toast.success("Booking rejected."); invalidate(); },
    onError: (e) => toast.error(e.response?.data?.message || "Failed to reject."),
  });

  const unrejectMut = useMutation({
    mutationFn: (id) => adminApi.unrejectBooking(id),
    onSuccess: () => { toast.success("Booking restored to pending."); invalidate(); },
    onError: (e) => toast.error(e.response?.data?.message || "Failed to restore."),
  });

  const unconfirmMut = useMutation({
    mutationFn: (id) => adminApi.unconfirmBooking(id),
    onSuccess: () => { toast.success("Booking moved back to pending."); invalidate(); },
    onError: (e) => toast.error(e.response?.data?.message || "Failed to unconfirm."),
  });

  const completeMut = useMutation({
    mutationFn: (id) => adminApi.completeBooking(id),
    onSuccess: () => { toast.success("Marked as completed!"); invalidate(); },
    onError: (e) => toast.error(e.response?.data?.message || "Failed to complete."),
  });

  const markPaidMut = useMutation({
    mutationFn: (id) => adminApi.markCashPaymentPaid(id),
    onSuccess: () => {
      toast.success("Cash payment marked as paid.");
      invalidate();
    },
    onError: (e) =>
      toast.error(e.response?.data?.message || "Failed to update payment."),
  });

  const handleReject = async (b) => {
    const ok = await confirm({
      title: "Reject Booking",
      message: `Reject ${b.name}'s ${b.sport_type} booking on ${formatDate(b.requested_date)} at ${formatTimeRange(b.requested_time, b.duration)}? The slot will be freed.`,
      confirmLabel: "Reject Booking",
    });
    if (ok) rejectMut.mutate(b.id);
  };

  const handleUnreject = async (b) => {
    const ok = await confirm({
      title: "Restore Booking",
      message: `Move ${b.name}'s rejected booking back to pending for re-review?`,
      confirmLabel: "Restore to Pending",
    });
    if (ok) unrejectMut.mutate(b.id);
  };

  const handleUnconfirm = async (b) => {
    const ok = await confirm({
      title: "Move Back to Pending",
      message: `Move ${b.name}'s confirmed booking back to pending?`,
      confirmLabel: "Move to Pending",
    });
    if (ok) unconfirmMut.mutate(b.id);
  };

  const handleComplete = async (b) => {
    const ok = await confirm({
      title: "Mark as Completed",
      message: `Mark ${b.name}'s booking as completed? This cannot be undone.`,
      confirmLabel: "Mark Completed",
    });
    if (ok) completeMut.mutate(b.id);
  };

  const handleMarkPaid = async (b) => {
    const ok = await confirm({
      title: "Mark Cash Payment as Paid",
      message: `Confirm that you received Rs. ${Number(b.total_amount || 0).toLocaleString()} in cash from ${b.name}?`,
      confirmLabel: "Mark Paid",
    });
    if (ok) markPaidMut.mutate(b.id);
  };

  const COLS = ["ID", "Customer", "Phone", "Sport", "Date & Time", "Status", "Payment", "Actions"];

  // Shared action props for both table RowMenu and mobile cards
  const rowActionProps = (b) => ({
    onApprove: () => { setApprovingId(b.id); setApprovingBooking(b); },
    onReject: () => handleReject(b),
    onUnreject: () => handleUnreject(b),
    onUnconfirm: () => handleUnconfirm(b),
    onComplete: () => handleComplete(b),
    onMarkPaid: () => handleMarkPaid(b),
    rejectPending: rejectMut.isPending,
    unrejectPending: unrejectMut.isPending,
    unconfirmPending: unconfirmMut.isPending,
    completePending: completeMut.isPending,
    markPaidPending: markPaidMut.isPending,
  });

  // Contextual empty-state copy that reflects both active filters
  const activeDateLabel =
    DATE_FILTER_OPTIONS.find((o) => o.value === dateFilter)?.label ?? "";
  const emptyMessage = search
    ? `No bookings matched "${search}"${dateFilter !== "all" ? ` for ${activeDateLabel.toLowerCase()}` : ""}. Try a different name, email, or phone number.`
    : `No${status !== "all" ? ` ${STATUS_CONFIG[status]?.label.toLowerCase()}` : ""} bookings found${dateFilter !== "all" ? ` for ${activeDateLabel.toLowerCase()}` : ""}.`;

  return (
    <div className="space-y-5">
      {ConfirmUI}

      {/* ── Page header ──────────────────────────────────── */}
      <div className="hidden md:block">
        <span className="label-eyebrow">Operations</span>
        <h1 className="mt-1 font-display text-4xl tracking-wide">Bookings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Approve, reject, and manage reservations.
        </p>
      </div>
      <div className="md:hidden">
        <span className="label-eyebrow">Operations</span>
        <h1 className="mt-1 font-display text-3xl tracking-wide">Bookings</h1>
      </div>

      {/* ── Toolbar ──────────────────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-3">
        {/* Status tabs — overflow-x-auto enables horizontal scroll on mobile */}
        <div className="min-w-0 flex-1 overflow-x-auto pb-0.5">
          <StatusTabs value={status} onChange={(s) => setStatus(s)} counts={tabCounts} />
        </div>

        {/*
          Right-side controls: date filter + search.
          On mobile these share one row so the search input
          stretches to fill remaining space.
          On sm+ they sit inline with the tabs.
        */}
        <div className="flex items-start gap-2 flex-shrink-0">
          <DateFilterDropdown value={dateFilter} onChange={setDateFilter} />
          <div className="flex-1 sm:flex-none sm:w-56 lg:w-72">
            <SearchBar
              ref={searchInputRef}
              value={searchRaw}
              onChange={setSearchRaw}
              resultCount={pagination.total ?? 0}
              isSearching={isSearching}
              isTooShort={isTooShort}
            />
          </div>
        </div>
      </div>

      {/* ── Active search banner ──────────────────────────── */}
      
        {search && (
          <div
            className="flex items-center justify-between rounded-lg border border-dashed px-4 py-2.5 text-sm"
            style={{ borderColor: `${CRIMSON}40`, background: `${CRIMSON}08`, color: CRIMSON }}
          >
            <span className="min-w-0 truncate">
              Results for <strong className="font-semibold">"{search}"</strong>
              {dateFilter !== "all" && (
                <span className="ml-1 font-normal opacity-75">
                  · {activeDateLabel}
                </span>
              )}
              {pagination.total != null && (
                <span className="ml-1 font-normal text-muted-foreground">
                  — {pagination.total} {pagination.total === 1 ? "match" : "matches"}
                </span>
              )}
            </span>
            <button
              onClick={() => setSearchRaw("")}
              className="ml-3 flex-shrink-0 rounded p-0.5 transition-colors hover:bg-black/5 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      

      {/* ── Table + Cards section ─────────────────────────── */}
      <section className="overflow-hidden rounded-lg border border-border bg-card shadow-card">

        {/* ════ MOBILE card list (hidden on md+) ════ */}
        <div className="md:hidden divide-y divide-border">
          {isLoading ? (
            <MobileCardSkeleton rows={5} />
          ) : bookings.length === 0 ? (
            <p className="px-5 py-16 text-center text-sm text-muted-foreground">
              {emptyMessage}
            </p>
          ) : (
            bookings.map((b) => (
              <MobileBookingCard
                key={b.id}
                b={b}
                search={search}
                expandedId={expandedCardId}
                onToggle={handleCardToggle}
                {...rowActionProps(b)}
              />
            ))
          )}
        </div>

        {/* ════ DESKTOP table (hidden below md) ════ */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-off-white text-left">
              <tr className="text-xs uppercase tracking-wider text-muted-foreground">
                {COLS.map((h, i) => (
                  <th
                    key={h}
                    className={[
                      "px-5 py-3 font-semibold whitespace-nowrap",
                      i === COLS.length - 1 ? "w-12 text-center" : "",
                    ].join(" ")}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              {isLoading ? (
                <TableSkeleton rows={5} cols={COLS.length} />
              ) : bookings.length === 0 ? (
                <tr>
                  <td colSpan={COLS.length} className="px-5 py-16 text-center text-sm text-muted-foreground">
                    {emptyMessage}
                  </td>
                </tr>
              ) : (
                bookings.map((b) => {
                  const rowStyle =
                    b.status === "auto_completed"
                      ? { background: "#FFFBEB" }
                      : undefined;

                  return (
                    <tr
                        key={b.id}
                        style={rowStyle}
                        className="transition hover:bg-off-white/60"
                      >
                        <td className="px-5 py-3.5 font-mono text-xs text-muted-foreground whitespace-nowrap">
                          <Highlight text={b.display_id} query={search} />
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div
                              className="grid h-9 w-9 flex-none place-items-center rounded-full font-bold text-sm"
                              style={{ background: `${CRIMSON}18`, color: CRIMSON }}
                              aria-hidden="true"
                            >
                              {b.name?.[0]?.toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="font-medium text-foreground whitespace-nowrap">
                                <Highlight text={b.name} query={search} />
                              </div>
                              <div className="truncate text-xs text-muted-foreground max-w-[160px]">
                                <Highlight text={b.email} query={search} />
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap text-sm text-muted-foreground">
                          {b.phone
                            ? <Highlight text={b.phone} query={search} />
                            : <span className="italic opacity-40">—</span>}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                            style={
                              b.sport_type === "basketball"
                                ? { background: `${CRIMSON}15`, color: CRIMSON }
                                : { background: `${GREEN}15`, color: GREEN }
                            }
                          >
                            {b.sport_type === "basketball" ? "" : ""}
                            <span className="capitalize">{b.sport_type}</span>
                          </span>
                        </td>
                        <td className="px-5 py-3.5 whitespace-nowrap">
                          <span className="block text-sm font-medium text-foreground">
                            {formatDate(b.requested_date)}
                          </span>
                          <span className="block font-mono text-xs text-muted-foreground mt-0.5">
                            {formatTimeRange(b.requested_time, b.duration)}
                          </span>
                        </td>
                        <td className="px-5 py-3.5">
                          <StatusBadge status={b.status} />
                        </td>
                        <td className="px-5 py-3.5">
                          <PaymentSummary booking={b} />
                        </td>
                        <td className="px-3 py-3.5 text-center">
                          <RowMenu booking={b} {...rowActionProps(b)} />
                        </td>
                      </tr>
                    );
                  })
              )}
            </tbody>
          </table>
        </div>

        {/* ── Pagination footer ─────────────────────────── */}
        {(pagination.totalPages > 1 || bookings.length > 0) && (
          <div className="flex flex-col gap-2.5 border-t border-border px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <span className="text-muted-foreground text-center sm:text-left">
              {search ? (
                <>
                  <strong className="text-foreground">{pagination.total ?? 0}</strong>{" "}
                  result{(pagination.total ?? 0) !== 1 ? "s" : ""}
                </>
              ) : (
                <>
                  Page <strong className="text-foreground">{pagination.page}</strong>{" "}
                  of {pagination.totalPages} · {pagination.total} total
                </>
              )}
            </span>
            {pagination.totalPages > 1 && (
              <div className="flex justify-center sm:justify-end">
                <Pagination
                  page={page}
                  totalPages={pagination.totalPages}
                  total={pagination.total}
                  limit={pagination.limit}
                  onPage={setPage}
                />
              </div>
            )}
          </div>
        )}
      </section>

      {/* ── Approve modal ─────────────────────────────────── */}
      <ApproveModal
        open={!!approvingId}
        booking={approvingBooking}
        onClose={() => { setApprovingId(null); setApprovingBooking(null); }}
        onApprove={(court_id) => approveMut.mutate({ id: approvingId, court_id })}
      />
    </div>
  );
}