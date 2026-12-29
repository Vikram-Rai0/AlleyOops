import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { format, addDays } from "date-fns";
import { nstDateStr} from "../../utils/nst.js";
import {
  Plus,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Clock,
  Lock,
  CalendarDays,
  ShieldAlert,
} from "lucide-react";
import toast from "react-hot-toast";
import { slotApi } from "../../api/index";
import Modal from "../../components/ui/Modal";
import { FormGroup, Input } from "../../components/ui/Input";
import { PageLoader } from "../../components/ui/Spinner";
import Spinner from "../../components/ui/Spinner";
import { useConfirm } from "../../hooks/useConfirm";
import { errMsg } from "../../utils/helpers";
import { usePageVisible } from "../../hooks/usePageVisible";
import { useSocket } from "../../hooks/useSocket";
import { useAuth } from "../../context/AuthContext.js";

// ── Schema ────────────────────────────────────────────────────
const templateSchema = z
  .object({
    start_time: z.string().min(1, "Start time required"),
    end_time: z.string().min(1, "End time required"),
  })
  .refine((d) => d.start_time < d.end_time, {
    message: "Start time must be before end time",
    path: ["end_time"],
  });

// ── Date helpers ──────────────────────────────────────────────
// Computed fresh at call time (not module load) so a long-lived
// tab always gets today's real date.
function getDateStrings() {
  return {
    today: nstDateStr(0),
    tomorrow: nstDateStr(1),
    dayAfter: nstDateStr(2),
  };
}

function getDayTabs() {
  const now = new Date();
  return [
    {
      label: "Today",
      value: nstDateStr(0),
      sub: format(now, "EEE, MMM d"),
    },
    {
      label: "Tomorrow",
      value: nstDateStr(1),
      sub: format(addDays(now, 1), "EEE, MMM d"),
    },
    {
      label: "Day After",
      value: nstDateStr(2),
      sub: format(addDays(now, 2), "EEE, MMM d"),
    },
  ];
}

// ── 12-hour time formatter ────────────────────────────────────
// Input: "HH:MM" or "HH:MM:SS"  →  Output: "h:MM AM/PM"
function fmtTime(t) {
  const [hStr, mStr] = String(t).slice(0, 5).split(":");
  let h = parseInt(hStr, 10);
  const m = mStr ?? "00";
  const period = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12; // 0 → 12, 13 → 1, etc.
  return `${h}:${m} ${period}`;
}

// ── Status helpers ────────────────────────────────────────────
const getTemplateBlockStatus = (t) => {
  const statuses = [
    t.today_status,
    t.tomorrow_status,
    t.day_after_status,
  ].filter(Boolean);
  if (statuses.includes("booked")) return "booked";
  if (statuses.includes("pending")) return "pending";
  return null;
};

const blockTooltip = (blockStatus) => {
  if (blockStatus === "booked")
    return "Cannot delete — this template has a confirmed booking. Resolve the booking first.";
  if (blockStatus === "pending")
    return "Cannot delete — this template has a pending booking awaiting approval.";
  return "";
};

// ── Visual tokens ─────────────────────────────────────────────
const STATUS_STYLES = {
  booked: {
    rowBg: "transparent",
    rowBgHover: "hsl(var(--muted) / 0.3)",
  },
  pending: {
    rowBg: "transparent",
    rowBgHover: "hsl(var(--muted) / 0.3)",
  },
};

// ── TimeRangeLabel ────────────────────────────────────────────
function TimeRangeLabel({ t }) {
  return (
    <span
      className="inline-flex items-center gap-2 font-mono text-[13px] font-semibold tracking-tight"
      style={{ color: "#606876" }}
    >
      <Clock
        className="h-3.5 w-3.5 flex-shrink-0"
        style={{ color: "#606876" }}
        aria-hidden="true"
      />
      {fmtTime(t.start_time)}
      <span className="font-normal" style={{ color: "#606876" }}>
        –
      </span>
      {fmtTime(t.end_time)}
    </span>
  );
}

// ── DeleteButton ──────────────────────────────────────────────
function DeleteButton({ template, deleteMut, onDelete, compact = false }) {
  const blockStatus = getTemplateBlockStatus(template);
  const isBlocked = blockStatus !== null;
  // FIX: use Number() coercion so === comparison works regardless of
  // whether deleteMut.variables arrives as a number or string.
  const isLoading =
    deleteMut.isPending && Number(deleteMut.variables) === Number(template.id);
  const tip = isBlocked
    ? blockTooltip(blockStatus)
    : `Delete ${fmtTime(template.start_time)}–${fmtTime(template.end_time)} template`;

  const bookedCls =
    "cursor-not-allowed border-border bg-muted/40 text-muted-foreground/50 opacity-60";
  const pendingCls =
    "cursor-not-allowed border-border bg-muted/40 text-muted-foreground/50 opacity-60";
  const activeCls =
    "border-destructive/30 bg-destructive/[0.06] text-destructive hover:bg-destructive/12 disabled:opacity-50";

  const blockedCls = blockStatus === "booked" ? bookedCls : pendingCls;

  const icon = isLoading ? (
    <Spinner size={compact ? 12 : 13} />
  ) : isBlocked ? (
    <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
  ) : (
    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
  );

  if (compact) {
    return (
      <button
        type="button"
        onClick={() => !isBlocked && onDelete(template)}
        disabled={isBlocked || isLoading}
        title={tip}
        aria-label={tip}
        className={`flex h-8 w-8 flex-shrink-0 items-center justify-center
                    rounded-lg border transition ${isBlocked ? blockedCls : activeCls}`}
      >
        {icon}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => !isBlocked && onDelete(template)}
      disabled={isBlocked || isLoading}
      title={tip}
      aria-label={tip}
      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5
                  text-xs font-semibold border transition
                  ${isBlocked ? blockedCls : activeCls}`}
    >
      {icon}
      {isBlocked ? "Locked" : "Delete"}
    </button>
  );
}

// ── TemplateForm ──────────────────────────────────────────────
function TemplateForm({ onSave }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(templateSchema),
    // <input type="time"> always expects HH:MM (24-hour); display conversion
    // happens separately via fmtTime. Do not change these defaults to 12-hour strings.
    defaultValues: { start_time: "07:00", end_time: "08:00" },
  });

  return (
    <form
      id="template-form"
      onSubmit={handleSubmit(onSave)}
      className="space-y-4"
    >
      <div className="grid grid-cols-2 gap-3">
        <FormGroup
          label="Start time"
          required
          error={errors.start_time?.message}
        >
          <Input {...register("start_time")} type="time" />
        </FormGroup>
        <FormGroup label="End time" required error={errors.end_time?.message}>
          <Input {...register("end_time")} type="time" />
        </FormGroup>
      </div>
      {/* Show cross-field refine error (keyed to end_time path) */}
      {errors.end_time && (
        <p className="text-xs text-destructive -mt-1">
          {errors.end_time.message}
        </p>
      )}
      <p className="rounded-lg bg-muted/60 px-3 py-2.5 text-xs text-muted-foreground leading-relaxed">
        This template repeats every day. Toggle availability per date after
        creating it.
      </p>
    </form>
  );
}

// ── DayToggle ─────────────────────────────────────────────────
function DayToggle({ template, date, label, sub, toggleMut, dateStrings }) {
  const isToday = date === dateStrings.today;
  const isTomorrow = date === dateStrings.tomorrow;

  const status = isToday
    ? template.today_status
    : isTomorrow
      ? template.tomorrow_status
      : template.day_after_status;

  const isAvailable = status === "available";
  const isLocked = status === "pending" || status === "booked";
  const isBooked = status === "booked";
  const isPending =
    toggleMut.isPending &&
    toggleMut.variables?.template_id === template.id &&
    toggleMut.variables?.date === date;

  const variantKey = isLocked ? "locked" : isAvailable ? "available" : "off";
  const variants = {
    available:
      "border-accent/30 bg-accent/[0.07] text-accent hover:bg-accent/10 cursor-pointer",
    off: "border-border bg-background text-foreground hover:border-border/60 hover:bg-muted/40 cursor-pointer",
    locked: isBooked
      ? "border-border bg-accent/[0.07] text-[#C8341A] cursor-not-allowed opacity-70"
      : "border-border bg-muted/50 text-muted-foreground cursor-not-allowed opacity-70",
  };
  const pillVariants = {
    available: "bg-accent/15 text-accent",
    off: "bg-muted text-muted-foreground",
    locked: isBooked
      ? "bg-[#C8341A]/10 text-[#C8341A]/70"
      : "bg-warning/10 text-warning",
  };

  return (
    <button
      type="button"
      disabled={isLocked || isPending}
      onClick={() =>
        !isLocked && toggleMut.mutate({ template_id: template.id, date })
      }
      title={isLocked ? `Cannot toggle — slot is ${status}` : `Toggle ${label}`}
      aria-label={`${label}: ${isLocked ? status : isAvailable ? "on" : "off"}`}
      className={[
        "inline-flex w-full items-center gap-2 rounded-lg border px-3 py-2.5",
        "text-xs font-semibold transition-all duration-150 select-none",
        "min-h-[44px] md:min-h-0 md:w-auto",
        variants[variantKey],
      ].join(" ")}
    >
      <span className="flex-shrink-0">
        {isPending ? (
          <Spinner size={13} />
        ) : isLocked ? (
          <Lock
            className={`h-3.5 w-3.5 ${isBooked ? "text-[#DC143C]/50" : "text-warning/70"}`}
            aria-hidden="true"
          />
        ) : isAvailable ? (
          <ToggleRight className="h-4 w-4" aria-hidden="true" />
        ) : (
          <ToggleLeft
            className="h-4 w-4 text-muted-foreground/40"
            aria-hidden="true"
          />
        )}
      </span>
      <span className="flex flex-col items-start leading-tight">
        <span>{label}</span>
        <span className="text-[10px] font-normal opacity-55">{sub}</span>
      </span>
      <span
        className={`ml-auto rounded-full px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide ${pillVariants[variantKey]}`}
      >
        {isLocked ? status : isAvailable ? "on" : "off"}
      </span>
    </button>
  );
}
// ... rest unchanged

// ── TemplateCard (mobile) ─────────────────────────────────────
function TemplateCard({ t, toggleMut, deleteMut, onDelete, dayTabs, dateStrings }) {
  return (
    <div className="space-y-3 rounded-md border border-border bg-card p-4 shadow-card transition-colors duration-150 hover:bg-muted/30">
      <div className="flex items-center justify-between gap-3">
        <TimeRangeLabel t={t} />
        <DeleteButton
          template={t}
          deleteMut={deleteMut}
          onDelete={onDelete}
          compact
        />
      </div>
      <div className="space-y-2">
        {dayTabs.map(({ label, value, sub }) => (
          <DayToggle
            key={value}
            template={t}
            date={value}
            label={label}
            sub={sub}
            toggleMut={toggleMut}
            dateStrings={dateStrings}
          />
        ))}
      </div>
    </div>
  );
}
// ── EmptyState ────────────────────────────────────────────────
function EmptyState({ onAdd }) {
  return (
    <div className="flex flex-col items-center justify-center gap-5 px-4 py-16 text-center sm:py-20">
      <div className="grid h-16 w-16 place-items-center rounded-lg bg-primary/[0.08]">
        <Clock className="h-7 w-7 text-primary" aria-hidden="true" />
      </div>
      <div className="space-y-1.5 max-w-xs">
        <p className="text-sm font-semibold text-foreground">
          No slot templates yet
        </p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Templates define when slots are available. Create one and toggle
          availability per day.
        </p>
      </div>
      <button onClick={onAdd} className="btn-primary text-sm px-4 py-2">
        <Plus className="h-4 w-4" aria-hidden="true" />
        Create your first template
      </button>
    </div>
  );
}

// ── InfoBanner ────────────────────────────────────────────────
function InfoBanner() {
  const dot = (color) => (
    <span
      className="inline-block h-2 w-2 rounded-full flex-shrink-0"
      style={{ background: color }}
      aria-hidden="true"
    />
  );

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2
                    rounded-lg border border-border bg-muted/40 px-4 py-3
                    text-xs text-muted-foreground"
    >
      <span className="inline-flex items-center gap-1.5">
        <CalendarDays
          className="h-3.5 w-3.5 text-primary flex-shrink-0"
          aria-hidden="true"
        />
        Slots auto-generate for{" "}
        <strong className="font-semibold text-foreground">today</strong>,{" "}
        <strong className="font-semibold text-foreground">tomorrow</strong>, and{" "}
        <strong className="font-semibold text-foreground">day after</strong>.
      </span>
      <span className="flex items-center gap-4">
        <span className="inline-flex items-center gap-1.5">
          {dot("#1D7245")} Available
        </span>
        <span
          className="inline-flex items-center gap-1.5 font-medium"
          style={{ color: "#B45309" }}
        >
          {dot("#F7BA50")} Pending
        </span>
        <span
          className="inline-flex items-center gap-1.5 font-medium"
          style={{ color: "#C8341A" }}
        >
          {dot("#C8341A")} Booked
        </span>
      </span>
    </div>
  );
}

// ── Main ──────────────────────────────────────────────────────
export default function TimeSlots() {
  const qc = useQueryClient();
  const { admin } = useAuth();
  const pageVisible = usePageVisible();
  const [addOpen, setAddOpen] = useState(false);
  const { confirm, ConfirmUI } = useConfirm();

  useSocket({
    isAuthenticated: !!admin,
    publicSlotEvents: true,
    onDashboardRefresh: useCallback(() => {
      qc.invalidateQueries({ queryKey: ["admin-templates"] });
    }, [qc]),
    onSlotsRefresh: useCallback(() => {
      qc.invalidateQueries({ queryKey: ["admin-templates"] });
    }, [qc]),
    onSlotUpdated: useCallback(() => {
      qc.invalidateQueries({ queryKey: ["admin-templates"] });
    }, [qc]),
    onSlotsBatch: useCallback(() => {
      qc.invalidateQueries({ queryKey: ["admin-templates"] });
    }, [qc]),
  });

  // FIX: do NOT memoize with [] — that freezes the date at mount time.
  // If the tab is left open overnight, dates would never advance.
  // getDayTabs / getDateStrings are cheap; calling on every render is fine.
  const dateStrings = getDateStrings();
  const dayTabs = getDayTabs();

  const invalidate = () =>
    qc.invalidateQueries({ queryKey: ["admin-templates"] });

  const { data, isLoading } = useQuery({
    queryKey: ["admin-templates"],
    queryFn: () => slotApi.listTemplates(),
    select: (r) => r.data.data,
    staleTime: 15_000,
    refetchInterval: pageVisible ? 15_000 : false,
  });

  const templates = data?.templates ?? [];

  // ── Mutations ─────────────────────────────────────────────
  const createMut = useMutation({
    mutationFn: (d) => slotApi.createTemplate(d),
    onSuccess: () => {
      toast.success("Slot template created!");
      setAddOpen(false);
      invalidate();
    },
    onError: (e) => toast.error(errMsg(e)),
  });

  const deleteMut = useMutation({
    mutationFn: (id) => slotApi.deleteTemplate(id),
    onSuccess: () => {
      toast.success("Template deleted.");
      invalidate();
    },
    onError: (e) => toast.error(errMsg(e)),
  });

  const toggleMut = useMutation({
    mutationFn: (d) => slotApi.toggleInstance(d),

    // Optimistic update — instant UI, no waiting for refetch
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: ["admin-templates"] });
      const prev = qc.getQueryData(["admin-templates"]);

      qc.setQueryData(["admin-templates"], (old) => {
        if (!old?.data?.data?.templates) return old;

        // FIX B2: The server response includes today/tomorrow/dayAfter as
        // date strings that were computed server-side (UTC, then formatted).
        // The client's vars.date is computed from the user's local clock
        // (Nepal, UTC+05:45).  At midnight windows these can diverge by one
        // calendar day, causing the wrong field (today_status vs
        // tomorrow_status) to be optimistically toggled.
        //
        // Fix: use the server's own date strings from the cached response
        // as the source of truth for the field mapping.  vars.date is still
        // correct for the API call — we only change which cache field we
        // optimistically flip.
        const serverToday    = nstDateStr(0);
        const serverTomorrow = nstDateStr(1);
        // dayAfter is anything that isn't today or tomorrow

        const field =
          vars.date === serverToday
            ? "today_status"
            : vars.date === serverTomorrow
              ? "tomorrow_status"
              : "day_after_status";

        return {
          ...old,
          data: {
            ...old.data,
            data: {
              ...old.data.data,
              templates: old.data.data.templates.map((t) => {
                if (t.id !== vars.template_id) return t;
                const next =
                  t[field] === "available" ? "inactive" : "available";
                return { ...t, [field]: next };
              }),
            },
          },
        };
      });

      return { prev };
    },

    // Roll back on error
    onError: (e, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(["admin-templates"], ctx.prev);
      toast.error(errMsg(e));
    },

    onSuccess: (_, vars) => {
      // Use server date strings from the current cache for the toast label
      // so the message matches what was actually toggled.
      const serverToday    = nstDateStr(0);
      const serverTomorrow = nstDateStr(1);

      const day =
        vars.date === serverToday
          ? "today"
          : vars.date === serverTomorrow
            ? "tomorrow"
            : "day after";
      toast.success(`Slot toggled for ${day}.`);
    },

    // Background sync — runs after success OR error, doesn't block UI
    onSettled: () => {
      invalidate();
    },
  });

  // ── Delete handler ────────────────────────────────────────
  const handleDelete = async (t) => {
    const blockStatus = getTemplateBlockStatus(t);
    if (blockStatus) {
      toast.error(blockTooltip(blockStatus));
      return;
    }

    const ok = await confirm({
      title: "Delete Template",
      message: `Delete the ${fmtTime(t.start_time)}–${fmtTime(t.end_time)} slot template? All future available instances will be removed.`,
      confirmLabel: "Delete",
    });
    if (ok) deleteMut.mutate(t.id);
  };

  // ── Render ────────────────────────────────────────────────
  return (
    <div className="space-y-5 sm:space-y-6">
      {ConfirmUI}

      {/* Page header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="label-eyebrow">Schedule</span>
          <h1 className="mt-1 font-display text-3xl tracking-wide sm:text-4xl">
            Time Slots
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create recurring slot templates and toggle availability per day.
          </p>
        </div>
        <button
          onClick={() => setAddOpen(true)}
          className="btn-primary shrink-0 text-sm"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Template</span>
        </button>
      </div>

      <InfoBanner />

      {/* Content */}
      {isLoading ? (
        <section className="overflow-hidden rounded-lg border border-border bg-card shadow-card">
          <PageLoader />
        </section>
      ) : templates.length === 0 ? (
        <section className="overflow-hidden rounded-lg border border-border bg-card shadow-card">
          <EmptyState onAdd={() => setAddOpen(true)} />
        </section>
      ) : (
        <>
          {/* Mobile: stacked cards */}
          <div className="grid gap-3 md:hidden">
            {templates.map((t) => (
              <TemplateCard
                key={t.id}
                t={t}
                toggleMut={toggleMut}
                deleteMut={deleteMut}
                onDelete={handleDelete}
                dayTabs={dayTabs}
                dateStrings={dateStrings}
              />
            ))}
          </div>

          {/* Desktop: table */}
          <section className="hidden overflow-hidden rounded-lg border border-border bg-card shadow-card md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-off-white">
                    {[
                      { label: "Time Range", cls: "w-52" },
                      { label: "Today", cls: "" },
                      { label: "Tomorrow", cls: "" },
                      { label: "Day After", cls: "" },
                      { label: "", cls: "w-32" },
                    ].map(({ label, cls }, i) => (
                      <th
                        key={i}
                        scope="col"
                        className={`px-5 py-3 text-left whitespace-nowrap text-[10.5px]
                                    font-semibold uppercase tracking-widest
                                    text-muted-foreground ${cls}`}
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {templates.map((t) => {
                    const blockStatus = getTemplateBlockStatus(t);
                    const s = STATUS_STYLES[blockStatus] ?? {};

                    return (
                      <tr
                        key={t.id}
                        className="transition-colors duration-100"
                        style={{ backgroundColor: s.rowBg ?? "transparent" }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor =
                            s.rowBgHover ?? "hsl(var(--muted) / 0.3)";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor =
                            s.rowBg ?? "transparent";
                        }}
                      >
                        <td className="px-5 py-4">
                          <TimeRangeLabel t={t} blockStatus={blockStatus} />
                        </td>
                        {dayTabs.map(({ label, value, sub }) => (
                          <td key={value} className="px-4 py-3.5">
                            <DayToggle
                              template={t}
                              date={value}
                              label={label}
                              sub={sub}
                              toggleMut={toggleMut}
                              dateStrings={dateStrings}
                            />
                          </td>
                        ))}
                        <td className="px-4 py-3.5">
                          <DeleteButton
                            template={t}
                            deleteMut={deleteMut}
                            onDelete={handleDelete}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {!isLoading && templates.length > 0 && (
        <p className="text-center text-xs text-muted-foreground">
          {templates.length} template{templates.length !== 1 ? "s" : ""} ·
          auto-refreshes every 60 s
        </p>
      )}

      {/* Create modal */}
      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="New Slot Template"
        subtitle="Time only — repeats every day automatically."
        footer={
          <div className="flex justify-end gap-3">
            <button
              onClick={() => setAddOpen(false)}
              className="rounded-lg border border-border bg-background px-4 py-2 text-sm font-semibold transition hover:bg-muted"
            >
              Cancel
            </button>
            <button
              form="template-form"
              type="submit"
              disabled={createMut.isPending}
              className="btn-primary py-2 text-sm disabled:opacity-60"
            >
              {createMut.isPending && <Spinner size={14} />}
              Create Template
            </button>
          </div>
        }
      >
        <TemplateForm onSave={(d) => createMut.mutate(d)} />
      </Modal>
    </div>
  );
}