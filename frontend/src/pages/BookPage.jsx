import { useState, useMemo, useCallback, useEffect } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSocket } from "../hooks/useSocket";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format } from "date-fns";
import toast from "react-hot-toast";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { publicApi } from "../api/index";
import { ensureCsrfToken } from "../api/client";
import PublicLayout from "../layouts/PublicLayout";
import { getDayOptions } from "../utils/dateOptions";
import { usePageVisible } from "../hooks/usePageVisible";
import {
  clearBookingDraft,
  readBookingDraft,
} from "../utils/bookingDraft";

/* ─── Date tabs hook ─────────────────────────────────────────── */
function useDateTabs() {
  return useMemo(() => {
    const options = getDayOptions();
    const [d0, d1, d2] = options;

    const todayStr = d0.dateStr;
    const tomorrowStr = d1.dateStr;
    const day2Str = d2.dateStr;

    return {
      TODAY_STR: todayStr,
      TOMORROW_STR: tomorrowStr,
      DAY2_STR: day2Str,
      DAY_TABS: options.map((opt) => ({
        label: opt.label,
        value: opt.dateStr,
        date: opt.date,
      })),
      getDayLabel: (dateStr) => {
        if (dateStr === todayStr) return "Today";
        if (dateStr === tomorrowStr) return "Tomorrow";
        if (dateStr === day2Str) return "Day After Tomorrow";
        return dateStr;
      },
    };
  }, []);
}

/* ─── ALL_HOURS ──────────────────────────────────────────────── */
const ALL_HOURS = Array.from({ length: 15 }, (_, i) => {
  const h = 7 + i;
  const pad = String(h).padStart(2, "0") + ":00";
  const period = h < 12 ? "AM" : "PM";
  const startH = h > 12 ? h - 12 : h;
  const endRaw = h + 1;
  const endH = endRaw > 12 ? endRaw - 12 : endRaw;
  const endPeriod = endRaw < 12 ? "AM" : "PM";
  return { pad, period, startH, endH, endPeriod };
});

function applySlotUpdatesToQueryData(old, updates) {
  if (!old?.data?.data || !Array.isArray(updates)) return old;
  const updateBySlotId = new Map(updates.map((slot) => [Number(slot.slotId), slot]));
  const transform = (slots) =>
    Array.isArray(slots)
      ? slots.map((slot) =>
          updateBySlotId.get(Number(slot.id))
            ? {
                ...slot,
                status: updateBySlotId.get(Number(slot.id)).status,
              }
            : slot,
        )
      : slots;

  return {
    ...old,
    data: {
      ...old.data,
      data: {
        today: transform(old.data.data.today),
        tomorrow: transform(old.data.data.tomorrow),
        day_after: transform(old.data.data.day_after),
      },
    },
  };
}

const ALL_PADS = ALL_HOURS.map((h) => h.pad);

// step1Schema — match backend Nepali phone regex
const step1Schema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name is too long"),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, ""))
    .refine(
      (v) => /^(977)?[9][6-9]\d{8}$/.test(v),
      "Enter a valid mobile number ",
    )
    .transform((v) => v.replace(/^977/, "")),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Check your email address")
    .max(100)
    .or(z.literal(""))
    .optional(),
});

const step2Schema = z.object({
  sport_type: z.enum(["basketball", "pickleball"], {
    errorMap: () => ({ message: "Pick a sport to continue" }),
  }),
  court_id: z.coerce.number().int().positive(),
  // FIX: max was 3 but UI shows buttons 1–5 and backend allows up to 5.
  duration: z.coerce.number().int().min(1).max(5),
  requested_date: z.string().min(1, "Choose a day"),
  requested_time: z.preprocess(
    (v) => v ?? "",
    z.string().min(1, "Pick a time slot"),
  ),
  notes: z
    .string()
    .trim()
    .max(240, "Keep notes under 240 characters")
    .regex(/^[^<>{}]*$/, "Notes contain invalid characters")
    .optional(),
});

/* ─── fieldClass (shared) ────────────────────────────────────── */
/**
 * Returns the className string for a text input.
 *
 * Border logic:
 *   - Neutral (gray)  → field untouched and form not yet submitted
 *   - Red             → field has changed (dirty) OR form was submitted, AND there is an error
 *   - Green           → field has changed (dirty) AND there is no error
 *                       optional fields also require non-empty content to earn green
 *
 * @param {string}  name       - react-hook-form field name
 * @param {object}  formState  - { errors, dirtyFields, isSubmitted }
 * @param {Function} getValues - react-hook-form getValues
 * @param {boolean} optional   - keeps optional fields neutral when empty
 */
const getFieldClass = (name, { errors, dirtyFields, isSubmitted }, getValues, optional = false) => {
  const base =
    "w-full px-4 py-3 border rounded-lg text-base sm:text-sm outline-none transition-colors duration-150 focus:border-gray-400 focus:ring-1 focus:ring-gray-200";

  const hasError = !!errors[name];
  const isDirty = !!dirtyFields[name];
  const isActive = isDirty || isSubmitted;
  const showError = hasError && isActive;
  const val = getValues(name);
  const hasContent = val != null && val !== "";
  const showValid = !hasError && isDirty && (!optional || hasContent);

  if (showError || showValid)
    return `${base} border-gray-300 bg-white`;
  return `${base} border-gray-200`;
};

/* ─── FieldError ─────────────────────────────────────────────── */
// Renders a red error message that blinks on each submit attempt.
// - submitCount=0 (real-time validation): error appears without animation
// - submitCount>0 (user tried to submit): blink plays to draw attention
// - prefers-reduced-motion: blink is suppressed entirely
function FieldError({ message, submitCount = 0 }) {
  if (!message) return null;

  return (
    <p
      key={submitCount > 0 ? `fe-${submitCount}` : "fe"}
      className="text-red-600 text-xs mt-1.5 flex items-center gap-1.5 select-none"
    >
      <AlertCircle size={11} className="flex-shrink-0 mt-px" />
      {message}
    </p>
  );
}

/* ─── StepIndicator ──────────────────────────────────────────── */
function StepIndicator({ step }) {
  return (
    <div className="space-y-2.5 mb-8">
      {["Details", "Sport & Time", "Review", "Payment"].map((label, i) => {
        const n = i + 1;
        const done = step > n;
        const current = step === n;
        return (
          <div key={n} className="flex items-center gap-3">
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 transition-all
                  ${done ? "bg-[#1D7245] text-white" : current ? "bg-red-600 text-white" : "bg-gray-200 text-gray-600"}`}
            >
              {done ? "✓" : n}
            </div>
            <span
              className={`text-sm font-medium ${current ? "text-gray-900" : done ? "text-[#1D7245]" : "text-gray-600"}`}
            >
              {label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* ─── PaymentNotice ──────────────────────────────────────────── */
function PaymentNotice() {
  return (
    <div className="bg-[#F9F8F5] border border-gray-200 rounded-lg p-4 flex gap-3">
      <span className="text-gray-500 text-lg flex-shrink-0" aria-hidden="true">i</span>
      <div>
        <p className="text-sm font-semibold text-gray-800">
          Choose how you’d like to pay.
        </p>
        <p className="text-xs text-gray-600 mt-0.5">
          eSewa confirms after payment; cash bookings need staff approval.
        </p>
      </div>
    </div>
  );
}

/* ─── Step 1 ─────────────────────────────────────────────────── */
function Step1({ onNext, initialData = {} }) {
  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, dirtyFields, isSubmitted, submitCount },
  } = useForm({
    resolver: zodResolver(step1Schema),
    mode: "onChange",
    defaultValues: {
      name: initialData.name ?? "",
      phone: initialData.phone ?? "",
      email: initialData.email ?? "",
    },
  });

  const fieldClass = (name, optional = false) =>
    getFieldClass(name, { errors, dirtyFields, isSubmitted }, getValues, optional);

  return (
    <form onSubmit={handleSubmit(onNext)}>
      <div className="space-y-5">
        {/* Name */}
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-widest text-gray-600 mb-1.5">
            Full Name <span className="text-red-600">*</span>
          </label>
          <input
            {...register("name")}
            placeholder="Your name"
            className={fieldClass("name")}
          />
          <FieldError
            message={errors.name?.message}
            submitCount={submitCount}
          />
        </div>

        {/* Phone + Email */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-widest text-gray-600 mb-1.5">
              Phone <span className="text-red-600">*</span>
            </label>
            <input
              {...register("phone")}
              placeholder="+977 98XXXXXXXX"
              className={fieldClass("phone")}
            />
            <FieldError
              message={errors.phone?.message}
              submitCount={submitCount}
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-widest text-gray-600 mb-1.5">
              Email{" "}
              <span className="text-gray-400 font-normal normal-case">
                (optional)
              </span>
            </label>
            <input
              {...register("email")}
              type="email"
              placeholder="you@example.com"
              className={fieldClass("email", true)}
            />
            <FieldError
              message={errors.email?.message}
              submitCount={submitCount}
            />
          </div>
        </div>
      </div>

      <div className="flex justify-between items-center mt-8">
        <Link
          to="/"
          className="text-sm text-gray-600 hover:text-gray-700 transition-colors"
        >
          ← Back
        </Link>
        <button
          type="submit"
          className="bg-red-600 hover:bg-red-700 text-white font-semibold px-6 py-2.5 rounded-lg text-sm transition-all hover:shadow-lg hover:shadow-red-600/30"
        >
          Continue
        </button>
      </div>
    </form>
  );
}

/* ─── SlotGrid ───────────────────────────────────────────────── */
function SlotGrid({ slots, selectedTime, duration, onSelect, onBlockError }) {
  const slotMap = {};
  for (const s of slots) {
    slotMap[String(s.start_time).slice(0, 5)] = s;
  }

  const selectedIdx = selectedTime ? ALL_PADS.indexOf(selectedTime) : -1;
  const selectedBlock =
    selectedIdx >= 0 ? ALL_PADS.slice(selectedIdx, selectedIdx + duration) : [];

  const handleClick = (pad) => {
    const idx = ALL_PADS.indexOf(pad);
    const block = ALL_PADS.slice(idx, idx + duration);

    if (block.length < duration) {
      onBlockError("Not enough slots left — pick an earlier start time.");
      return;
    }
    for (const h of block) {
      const s = slotMap[h];
      if (!s || s.status === "inactive") {
        onBlockError(`${h} isn't available. Try a different start time.`);
        return;
      }
      if (s.status === "booked") {
        onBlockError(
          `${h} is already taken. Choose a free ${duration}-hour window.`,
        );
        return;
      }
      if (s.status === "pending") {
        onBlockError(
          `${h} is being held for another booking. Try a different time.`,
        );
        return;
      }
    }
    onBlockError(null);
    onSelect(pad);
  };

  return (
    <div>
      {/* Legend */}
      <div className="flex items-center gap-3 mb-3 text-[11px] font-semibold flex-wrap">
        <span className="flex items-center gap-1.5 text-[#1D7245]">
          <span className="w-2 h-2 rounded-full bg-[#1D7245] inline-block" />{" "}
          Available
        </span>
        <span className="flex items-center gap-1.5 text-amber-600">
          <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />{" "}
          Pending
        </span>
        <span className="flex items-center gap-1.5 text-[#D33422]">
          <span className="w-2 h-2 rounded-full bg-[#D33422] inline-block" />{" "}
          Booked
        </span>
        {duration > 1 && (
          <span className="text-gray-400 italic font-normal">
            Tap a slot to start your {duration}h block
          </span>
        )}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
        {ALL_HOURS.map(({ pad, period, startH, endH, endPeriod }) => {
          const slot = slotMap[pad];
          const status = slot?.status || null;
          const isStart = pad === selectedTime;
          const inBlock = selectedBlock.includes(pad);
          const blocked = !slot || status !== "available";

          let cls = "";
          if (!slot || status === "inactive") {
            cls =
              "border border-gray-100 bg-gray-50 text-gray-300 cursor-not-allowed";
          } else if (status === "booked") {
            cls =
              "border border-red-100 bg-red-50/60 text-[#D33422] cursor-not-allowed";
          } else if (status === "pending") {
            cls =
              "border border-amber-100 bg-amber-50/40 text-[#b97106] cursor-not-allowed";
          } else if (isStart) {
            cls = "border border-[#D33422] bg-[#D33422] text-white shadow-sm";
          } else if (inBlock) {
            cls =
              "border border-red-200 bg-red-100 text-red-700 ring-1 ring-red-200";
          } else {
            cls = [
              "border border-[#a8c1b4] bg-[#f6fbf8] text-[#1D7245]",
              "hover:bg-[#1D7245] hover:text-white hover:border-[#1D7245]",
              "hover:-translate-y-0.5 hover:shadow-md hover:shadow-green-600/15",
              "cursor-pointer active:scale-95",
            ].join(" ");
          }

          let statusLabel = "—";
          if (isStart && duration > 1) statusLabel = `${duration}h`;
          else if (inBlock && !isStart) statusLabel = "incl.";
          else if (status === "booked") statusLabel = "Booked";
          else if (status === "pending") statusLabel = "Pending";
          else if (status === "available") statusLabel = "Open";

          return (
            <button
              key={pad}
              type="button"
              disabled={blocked}
              onClick={() => !blocked && handleClick(pad)}
              className={`flex flex-col items-center justify-between min-h-[58px] px-1 py-2 rounded-lg transition-all duration-150 gap-0.5 ${cls}`}
            >
              <span className="text-[9px] uppercase tracking-widest leading-none">
                {period}
              </span>
              <p className="text-[12px] font-bold leading-tight tracking-tight text-center whitespace-nowrap">
                {startH}:00–{endH}:00
                {endPeriod !== period && (
                  <sup className="text-[9px] font-bold ml-[1px]">
                    {endPeriod}
                  </sup>
                )}
              </p>
              <div className="w-4 h-px bg-current opacity-15" />
              <span className="text-[8px] font-bold uppercase tracking-wide opacity-75 leading-none">
                {statusLabel}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ─── Step 2 ─────────────────────────────────────────────────── */
function Step2({ onNext, onBack, courts, initialData = {} }) {
  const { TODAY_STR, TOMORROW_STR, DAY_TABS } = useDateTabs();
  const {
    register,
    handleSubmit,
    control,
    setValue,
    getValues,
    formState: { errors, dirtyFields, isSubmitted, submitCount },
  } = useForm({
    resolver: zodResolver(step2Schema),
    mode: "onChange",
    defaultValues: {
      sport_type: initialData.sport_type ?? "",
      duration: initialData.duration ?? 1,
      court_id: initialData.court_id ?? courts[0]?.id ?? "",
      requested_date: initialData.requested_date ?? TODAY_STR,
      requested_time: initialData.requested_time ?? "",
      notes: initialData.notes ?? "",
    },
  });

  const [blockError, setBlockError] = useState(null);
  const selectedDate = useWatch({ control, name: "requested_date" });
  const courtId = useWatch({ control, name: "court_id" });
  const duration = useWatch({ control, name: "duration" }) || 1;
  const time = useWatch({ control, name: "requested_time" });
  const notes = useWatch({ control, name: "notes" }) ?? "";
  const sportType = useWatch({ control, name: "sport_type" });
  const selectedCourt = courts.find((court) => court.id === Number(courtId));

  useEffect(() => {
    if (!courtId && courts.length) {
      setValue("court_id", courts[0].id, {
        shouldValidate: true,
        shouldDirty: false,
      });
    }
  }, [courtId, courts, setValue]);

  const pageVisible = usePageVisible();

  const {
    data: slotData = { today: [], tomorrow: [], day_after: [] },
    isLoading,
  } = useQuery({
    queryKey: ["publicSlots", courtId],
    queryFn: () => publicApi.getSlots({ court_id: courtId, fresh: 1 }),
    select: (r) => r.data.data || { today: [], tomorrow: [], day_after: [] },
    enabled: Boolean(courtId),
    staleTime: 0,
    refetchInterval: pageVisible ? 10_000 : false,
  });

  const slots =
    selectedDate === TODAY_STR
      ? slotData.today
      : selectedDate === TOMORROW_STR
        ? slotData.tomorrow
        : slotData.day_after || [];

  const handleDurationChange = (d) => {
    setValue("duration", d, { shouldValidate: true, shouldDirty: true });
    setValue("requested_time", "", { shouldValidate: false });
    setBlockError(null);
  };

  const handleDayChange = (value) => {
    setValue("requested_date", value, {
      shouldValidate: true,
      shouldDirty: true,
    });
    setValue("requested_time", "", { shouldValidate: false });
    setBlockError(null);
  };

  const handleCourtChange = (value) => {
    setValue("court_id", Number(value), {
      shouldValidate: true,
      shouldDirty: true,
    });
    setValue("requested_time", "", { shouldValidate: false });
    setBlockError(null);
  };

  const fieldClass = (name, optional = false) =>
    getFieldClass(name, { errors, dirtyFields, isSubmitted }, getValues, optional);

  const formatTime12 = (pad) => {
    if (!pad) return "";
    const h = Number(pad.slice(0, 2));
    const hd = h === 0 ? 12 : h > 12 ? h - 12 : h;
    const p = h < 12 ? "AM" : "PM";
    return `${hd}:00 ${p}`;
  };

  const endPad = time
    ? String(Number(time.slice(0, 2)) + duration).padStart(2, "0") + ":00"
    : "";

  const sportHasError = !!errors.sport_type && isSubmitted;

  return (
    <form onSubmit={handleSubmit(onNext)}>
      <div className="space-y-6">
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-widest text-gray-600 mb-2">
            Court <span className="text-red-600">*</span>
          </label>
          <select
            {...register("court_id", { valueAsNumber: true })}
            value={courtId || ""}
            onChange={(event) => handleCourtChange(event.target.value)}
            disabled={!courts.length}
            className={fieldClass("court_id")}
          >
            {!courts.length && <option value="">No active courts available</option>}
            {courts.map((court) => (
              <option key={court.id} value={court.id}>
                {court.court_name} — Rs. {Number(court.hourly_rate).toLocaleString()}/hr
              </option>
            ))}
          </select>
          {selectedCourt && (
            <p className="mt-1.5 text-xs text-gray-500">
              Current price: Rs. {Number(selectedCourt.hourly_rate).toLocaleString()} per hour
            </p>
          )}
        </div>

        {/* ── Sport ──────────────────────────────────────────────── */}
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-widest text-gray-600 mb-2">
            Sport <span className="text-red-600">*</span>
          </label>
          <div
            className={`grid grid-cols-2 gap-3 rounded-lg transition-colors duration-150 ${sportHasError ? "border border-gray-300 p-1 -m-1" : ""
              }`}
          >
            {[
              { value: "basketball", label: "Basketball" },
              { value: "pickleball", label: "Pickleball" },
            ].map((s) => (
              <label
                key={s.value}
                className={`flex items-center gap-2.5 border rounded-lg px-4 py-3 cursor-pointer transition-all text-sm font-semibold
                    ${sportType === s.value
                    ? "border-red-600 bg-red-50 text-red-700"
                    : "border-gray-200 hover:border-gray-300"
                  }`}
              >
                <input
                  type="radio"
                  value={s.value}
                  {...register("sport_type")}
                  className="accent-red-600"
                />
                {s.label}
              </label>
            ))}
          </div>
          <FieldError
            message={errors.sport_type?.message}
            submitCount={submitCount}
          />
        </div>

        {/* ── Duration ───────────────────────────────────────────── */}
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-widest text-gray-600 mb-2">
            How many hours?
          </label>
          <div className="flex gap-2 flex-wrap">
            {[1, 2, 3, 4, 5].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleDurationChange(d)}
                className={`w-11 h-11 rounded-lg border text-sm font-bold transition-all
                    ${duration === d
                    ? "bg-red-600 text-white border-red-600 shadow-sm shadow-red-600/30"
                    : "border-gray-200 text-gray-600 hover:border-gray-300"
                  }`}
              >
                {d}h
              </button>
            ))}
          </div>
          {duration > 1 && (
            <p className="text-xs text-gray-400 mt-1.5">
              Pick a start time — we'll hold {duration} consecutive hours from
              there.
            </p>
          )}
          {selectedCourt && (
            <p className="mt-2 text-sm font-semibold text-gray-800">
              Estimated total: Rs.{" "}
              {(Number(selectedCourt.hourly_rate) * duration).toLocaleString()}
            </p>
          )}
        </div>

        {/* ── Day ────────────────────────────────────────────────── */}
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-widest text-gray-600 mb-2">
            Day <span className="text-red-600">*</span>
          </label>
          <div className="flex gap-3">
            {DAY_TABS.map((d) => (
              <button
                key={d.value}
                type="button"
                onClick={() => handleDayChange(d.value)}
                // FIX: w-15/w-17 are not in Tailwind's default spacing scale.
                // Replaced with w-16/w-[72px] which are valid.
                className={`flex flex-col items-center justify-center w-16 sm:w-[72px] h-[60px] sm:h-[70px] rounded-md border-2 transition-all
                  ${selectedDate === d.value
                    ? "border-[#C8341A] bg-[#C8341A] shadow-sm"
                    : "border-gray-200 bg-white/60 hover:border-gray-300"
                  }`}
              >
                <span
                  className={`text-[9px] sm:text-[10px] font-bold uppercase tracking-wide ${selectedDate === d.value ? "text-white" : "text-gray-600"
                    }`}
                >
                  {d.label}
                </span>
                <span
                  className={`text-xl sm:text-2xl font-extrabold leading-none my-0.5 ${selectedDate === d.value ? "text-white" : "text-gray-800"
                    }`}
                >
                  {format(d.date, "d")}
                </span>
                <span
                  className={`text-[9px] sm:text-[10px] font-semibold uppercase tracking-widest ${selectedDate === d.value ? "text-white/90" : "text-gray-600"
                    }`}
                >
                  {format(d.date, "MMM")}
                </span>
              </button>
            ))}
          </div>
          <FieldError
            message={errors.requested_date?.message}
            submitCount={submitCount}
          />
        </div>

        {/* ── Time Slot Grid ──────────────────────────────────────── */}
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-widest text-gray-600 mb-2">
            Pick a Start Time <span className="text-red-600">*</span>
          </label>

          {isLoading ? (
            <div className="flex items-center gap-2 py-4 text-xs text-gray-400">
              <div className="w-4 h-4 border-2 border-gray-100 border-t-red-600 rounded-full animate-spin" />
              Loading available slots…
            </div>
          ) : (
            <SlotGrid
              slots={slots}
              selectedTime={time}
              duration={duration}
              onSelect={(t) => {
                setValue("requested_time", t, {
                  shouldValidate: true,
                  shouldDirty: true,
                });
                setBlockError(null);
              }}
              onBlockError={(msg) => {
                setBlockError(msg);
                setValue("requested_time", "", { shouldValidate: false });
              }}
            />
          )}

          {/* Error box: blockError or RHF schema error — text blinks on submit */}
          {(blockError || errors.requested_time) && (
            <div className="flex items-start gap-2 mt-2 bg-red-50 border border-red-100 rounded-lg px-3 py-2.5">
              <AlertCircle
                size={14}
                className="text-red-600 flex-shrink-0 mt-0.5"
              />
              <p
                key={submitCount > 0 ? `slot-err-${submitCount}` : "slot-err"}
                className="text-red-600 text-xs leading-snug"
              >
                {blockError || errors.requested_time?.message}
              </p>
            </div>
          )}

          {/* Success confirmation */}
          {time && !blockError && (
            <div className="flex items-center gap-2 mt-2 bg-green-50 border border-green-100 rounded-lg px-3 py-2.5">
              <CheckCircle2
                size={14}
                className="text-[#1D7245] flex-shrink-0"
              />
              <p className="text-green-700 text-xs">
                <strong>{formatTime12(time)}</strong> selected
                {duration > 1 && (
                  <>
                    {" "}
                    — runs until <strong>{formatTime12(endPad)}</strong> (
                    {duration}h)
                  </>
                )}
              </p>
            </div>
          )}
        </div>

        {/* ── Notes ──────────────────────────────────────────────── */}
        <div>
          <div className="flex justify-between items-center mb-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-widest text-gray-600">
              Notes (optional)
            </label>
            <span className="text-xs text-gray-400">{notes.length}/240</span>
          </div>
          <textarea
            {...register("notes")}
            maxLength={240}
            placeholder="Anything we should know? (e.g. number of players, special requests)"
            className={`${fieldClass("notes", true)} resize-none h-24`}
          />
          <FieldError
            message={errors.notes?.message}
            submitCount={submitCount}
          />
        </div>
      </div>

      <div className="flex justify-between items-center mt-8">
        <button
          type="button"
          onClick={onBack}
          className="text-sm text-gray-600 hover:text-gray-700 transition-colors"
        >
          ← Back
        </button>
        <button
          type="submit"
          className="bg-red-600 hover:bg-red-700 text-white font-semibold px-6 py-2.5 rounded-lg text-sm transition-all hover:shadow-lg hover:shadow-red-600/30"
        >
          Continue
        </button>
      </div>
    </form>
  );
}

/* ─── Step 3 ─────────────────────────────────────────────────── */
function Step3({
  data,
  courts,
  onBack,
  onNext,
  checkoutValidation,
  onRetryValidation,
  onChangeTime,
}) {
  const { getDayLabel } = useDateTabs();
  const court = courts.find((item) => item.id === Number(data.court_id));
  const estimatedTotal =
    Number(court?.hourly_rate ?? 0) * Number(data.duration ?? 1);

  const startHour = Number(data.requested_time?.slice(0, 2));
  const endHour24 = startHour + data.duration;

  const to12 = (h24) => {
    const period = h24 < 12 ? "AM" : "PM";
    const h = h24 === 0 ? 12 : h24 > 12 ? h24 - 12 : h24;
    return `${h}:00 ${period}`;
  };

  const rows = [
    ["Name", data.name],
    ["Phone", data.phone],
    ["Email", data.email || "—"],
    ["Sport", data.sport_type === "basketball" ? "Basketball" : "Pickleball"],
    ["Court", court?.court_name ?? "—"],
    ["Day", getDayLabel(data.requested_date)],
    ["Date", data.requested_date],
    ["Time", `${to12(startHour)} – ${to12(endHour24)}`],
    ["Duration", `${data.duration} hour${data.duration > 1 ? "s" : ""}`],
    ["Notes", data.notes || "—"],
  ];

  return (
    <div className="w-full">
      <h3 className="font-display font-black uppercase text-lg sm:text-xl mb-5 text-gray-900 tracking-wide">
        Confirm Your Booking
      </h3>

      <div className="border border-gray-200 rounded-lg overflow-hidden mb-6 bg-white shadow-sm">
        {rows.map(([k, v]) => (
          <div
            key={k}
            className="grid grid-cols-1 sm:grid-cols-2 border-b border-gray-100 last:border-0"
          >
            <span className="px-4 sm:px-5 py-2.5 sm:py-3.5 text-[11px] font-bold uppercase tracking-[0.18em] text-gray-600 bg-gray-50">
              {k}
            </span>
            <span className="px-4 sm:px-5 py-3 text-sm text-gray-800 font-medium bg-white break-words">
              {v}
            </span>
          </div>
        ))}
        <div className="flex items-center justify-between bg-[#F9F8F5] px-4 sm:px-5 py-3">
          <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-600">
            Estimated total
          </span>
          <span className="text-sm font-bold text-gray-900">
            Rs. {estimatedTotal.toLocaleString()}
          </span>
        </div>
      </div>

      {checkoutValidation?.status === "checking" && (
        <p className="mb-5 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
          Rechecking current availability and court price…
        </p>
      )}
      {checkoutValidation?.status === "unavailable" && (
        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <p>
            {checkoutValidation.reason === "court"
              ? "This court is no longer available."
              : "That time is no longer available. Choose another slot to continue."}
          </p>
          <button
            type="button"
            onClick={onChangeTime}
            className="mt-2 font-semibold underline underline-offset-2"
          >
            Choose another time
          </button>
        </div>
      )}
      {checkoutValidation?.status === "error" && (
        <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p>We couldn’t refresh your booking details. Please try again.</p>
          <button
            type="button"
            onClick={onRetryValidation}
            className="mt-2 font-semibold underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}
      {checkoutValidation?.priceChanged && (
        <p className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          The court price changed while you were signing in. Review the updated
          total above before confirming.
        </p>
      )}

      <div className="flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="w-full sm:w-auto text-sm font-medium text-gray-600 hover:text-gray-900
              px-4 py-2.5 border border-gray-200 rounded-lg bg-white hover:bg-gray-50
              transition-all duration-200"
        >
          Back
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={
            ["checking", "unavailable", "error"].includes(
              checkoutValidation?.status,
            )
          }
          className="w-full sm:w-auto bg-red-600 hover:bg-red-700 disabled:opacity-60
              disabled:cursor-not-allowed text-white font-semibold px-6 py-2.5 rounded-lg
              text-sm transition-all duration-200 shadow-sm hover:shadow-md
              flex items-center justify-center gap-2"
        >
          Continue to payment
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}

/* ─── Success ────────────────────────────────────────────────── */
function Success({ booking, onReset }) {
  const startHour = Number(booking.requested_time?.slice(0, 2));
  const endTime = `${String(startHour + booking.duration).padStart(2, "0")}:00`;

  const status = booking.status || "pending";
  const statusLabel =
    status === "confirmed" ? "Confirmed" :
    status === "completed" ? "Completed" :
    status === "rejected" ? "Rejected" :
    status === "auto_completed" ? "Auto-Completed" :
    "Pending";
  const statusMessage =
    status === "confirmed" ? "Your booking has been confirmed." :
    status === "completed" ? "Your booking has been completed." :
    status === "rejected" ? "Your booking was rejected." :
    status === "auto_completed" ? "This booking has expired automatically." :
    booking.payment_method === "esewa"
      ? "Your eSewa payment is pending verification."
      : "Your cash booking is awaiting staff approval.";

  return (
    <div
      className="flex flex-col items-center text-center py-2 px-2 sm:px-3"
    >
      <div className="w-16 h-16 bg-[#E8F0EC] rounded-full flex items-center justify-center mb-5">
        <CheckCircle2 className="w-9 h-9 text-[#1D7245]" />
      </div>
      <h2 className="font-display font-bold uppercase text-3xl text-gray-900 mb-3">
        Booking Received!
      </h2>
      <p className="text-gray-600 text-md leading-relaxed mb-5 max-w-md">
        Thanks {booking.name} — {statusMessage}
      </p>

      <div className="bg-[#F9F8F5] rounded-md px-6 py-3 mb-8 w-full max-w-md border border-gray-100">
        <p className="text-[12px] font-bold uppercase tracking-widest text-gray-600 mb-1">
          Booking ID
        </p>
        <p className="font-display font-bold text-3xl text-[#D33422]">
          {booking.displayId}
        </p>
        <p className="text-sm text-gray-600 mt-2">
          {booking.sport_type === "basketball" ? "Basketball" : "Pickleball"} ·{" "}
          {booking.court_name} · {booking.requested_date} ·{" "}
          {booking.requested_time?.slice(0, 5)} –{" "}
          {endTime} · {booking.duration}h
        </p>
        <p className="text-sm font-semibold text-gray-800 mt-2">
          Total: Rs. {Number(booking.totalAmount).toLocaleString()}
        </p>
        <span className="inline-block mt-2 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-bold uppercase tracking-wide border border-amber-100">
          {statusLabel}
        </span>
      </div>

      <div className="flex flex-col gap-3 w-full max-w-md">
        <Link
          to="/"
          className="text-center border border-gray-200 text-gray-700 font-semibold py-2.5 rounded-md text-sm bg-[#F9F8F5] hover:bg-gray-50 transition-colors"
        >
          Back to home
        </Link>
        <button
          onClick={onReset}
          className="bg-red-600 hover:bg-red-700 text-white font-semibold py-2.5 rounded-md text-sm transition-colors"
        >
          Book another
        </button>
      </div>
    </div>
  );
}

const isAvailableBlock = (slots, requestedTime, duration) => {
  const requestedDuration = Number(duration);
  if (
    !Number.isInteger(requestedDuration) ||
    requestedDuration < 1 ||
    requestedDuration > 5 ||
    !/^\d{2}:\d{2}/.test(String(requestedTime))
  ) {
    return false;
  }
  const slotByStart = new Map(
    slots.map((slot) => [String(slot.start_time).slice(0, 5), slot]),
  );
  const [startHour, startMinute] = String(requestedTime)
    .slice(0, 5)
    .split(":")
    .map(Number);
  let startMinutes = startHour * 60 + startMinute;

  for (let index = 0; index < requestedDuration; index += 1) {
    const start = `${String(Math.floor(startMinutes / 60)).padStart(2, "0")}:${String(startMinutes % 60).padStart(2, "0")}`;
    const slot = slotByStart.get(start);
    if (!slot || slot.status !== "available") return false;

    startMinutes += 60;
    const expectedEnd = `${String(Math.floor(startMinutes / 60)).padStart(2, "0")}:${String(startMinutes % 60).padStart(2, "0")}`;
    if (String(slot.end_time).slice(0, 5) !== expectedEnd) return false;
  }

  return true;
};

const refreshCheckoutDetails = async (data, queryClient) => {
  const courtId = Number(data.court_id);
  if (!Number.isSafeInteger(courtId) || courtId < 1) {
    return { available: false, reason: "court" };
  }

  const [courtsResponse, slotsResponse] = await Promise.all([
    publicApi.getCourts({ limit: 100 }),
    publicApi.getSlots({ court_id: courtId, fresh: 1 }),
  ]);
  queryClient.setQueryData(["publicCourts"], courtsResponse);
  queryClient.setQueryData(["publicSlots", courtId], slotsResponse);

  const courts = courtsResponse.data?.data ?? [];
  const court = courts.find((item) => item.id === courtId);
  if (!court) return { available: false, reason: "court" };

  const day = getDayOptions().find(
    (option) => option.dateStr === data.requested_date,
  );
  const slots = slotsResponse.data?.data?.[day?.key] ?? [];
  const available = isAvailableBlock(
    slots,
    data.requested_time,
    data.duration,
  );

  return {
    available,
    reason: available ? null : "slot",
    court,
    total: Number(court.hourly_rate) * Number(data.duration),
  };
};

/* ─── Step 4: Payment ────────────────────────────────────────── */
function Step4({
  data,
  courts,
  onBack,
  onSubmit,
  onPaymentMethodChange,
  loading,
  checkoutValidation,
}) {
  const court = courts.find((item) => item.id === Number(data.court_id));
  const estimatedTotal =
    Number(court?.hourly_rate ?? 0) * Number(data.duration ?? 1);

  return (
    <div className="w-full">
      <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">
        Step 4 of 4
      </p>
      <h3 className="mb-2 font-display text-xl font-black uppercase tracking-wide text-gray-900 sm:text-2xl">
        Choose Payment
      </h3>
      <p className="mb-6 text-sm leading-6 text-gray-600">
        Select how you want to complete this booking.
      </p>

      <div className="mb-5 flex items-center justify-between border-y border-gray-200 py-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-500">
            Total
          </p>
          <p className="mt-1 text-sm font-medium text-gray-600">
            {court?.court_name ?? "Selected court"} · {data.duration} hour
            {data.duration > 1 ? "s" : ""}
          </p>
        </div>
        <p className="text-xl font-bold text-gray-900">
          Rs. {estimatedTotal.toLocaleString()}
        </p>
      </div>

      <fieldset className="mb-5">
        <legend className="sr-only">Payment method</legend>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[
            {
              value: "esewa",
              title: "Pay with eSewa",
              detail: "Secure online payment. Confirmation follows payment verification.",
            },
            {
              value: "cash",
              title: "Cash in Hand",
              detail: "Staff approval is required. Pay when you arrive.",
            },
          ].map((method) => {
            const selected = data.payment_method === method.value;
            return (
              <label
                key={method.value}
                className={`relative cursor-pointer border p-4 transition-colors ${
                  selected
                    ? "border-red-600 bg-red-50/50"
                    : "border-gray-200 bg-white hover:border-gray-400"
                }`}
              >
                <input
                  type="radio"
                  name="payment_method"
                  value={method.value}
                  checked={selected}
                  onChange={() => onPaymentMethodChange(method.value)}
                  className="absolute right-4 top-4 accent-red-600"
                />
                <span className="block pr-8 text-sm font-semibold text-gray-900">
                  {method.title}
                </span>
                <span className="mt-1.5 block text-xs leading-relaxed text-gray-600">
                  {method.detail}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="mb-5 border-l-2 border-amber-400 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-900 sm:text-sm">
        {data.payment_method === "esewa"
          ? "Your booking is confirmed only after eSewa verifies the payment."
          : "Your booking remains pending until staff approves it."}
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onBack}
          className="w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-600 transition-colors hover:border-gray-300 hover:text-gray-900 sm:w-auto"
        >
          Back
        </button>
        <button
          type="button"
          onClick={() => onSubmit(data.payment_method)}
          disabled={
            loading ||
            ["checking", "unavailable", "error"].includes(
              checkoutValidation?.status,
            )
          }
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {(loading || checkoutValidation?.status === "checking") && (
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
          )}
          {loading
            ? data.payment_method === "esewa"
              ? "Preparing eSewa…"
              : "Submitting…"
            : checkoutValidation?.status === "checking"
              ? "Checking availability…"
              : data.payment_method === "esewa"
                ? "Review and pay with eSewa"
                : "Review and submit"}
        </button>
      </div>
    </div>
  );
}

/* ─── BookPage ───────────────────────────────────────────────── */
export default function BookPage() {
  const [initialDraft, setInitialDraft] = useState(() => readBookingDraft());
  const [step, setStep] = useState(() => (initialDraft ? 4 : 1));
  const [formData, setFormData] = useState(() =>
    initialDraft
      ? {
          ...initialDraft.formData,
          payment_method: initialDraft.paymentMethod,
        }
      : {},
  );
  const [success, setSuccess] = useState(null);
  const [loading, setLoading] = useState(false);
  const [validationRetry, setValidationRetry] = useState(0);
  const [checkoutValidation, setCheckoutValidation] = useState(() =>
    initialDraft ? { status: "checking" } : { status: "idle" },
  );
  const queryClient = useQueryClient();
  const pageVisible = usePageVisible();

  useSocket({
    publicCourtEvents: true,
    publicSlotEvents: true,
    publicBookingEvents: true,
    onCourtUpdated: useCallback(() => {
      queryClient.invalidateQueries({ queryKey: ["publicCourts"] });
      queryClient.invalidateQueries({ queryKey: ["publicSlots"] });
    }, [queryClient]),
    onSlotUpdated: useCallback((slot) => {
      queryClient.setQueriesData(
        { queryKey: ["publicSlots"] },
        (old) => applySlotUpdatesToQueryData(old, [slot]),
      );
      queryClient.invalidateQueries({ queryKey: ["publicSlots"] });
    }, [queryClient]),
    onSlotsBatch: useCallback((slots) => {
      queryClient.setQueriesData(
        { queryKey: ["publicSlots"] },
        (old) => applySlotUpdatesToQueryData(old, slots),
      );
      queryClient.invalidateQueries({ queryKey: ["publicSlots"] });
    }, [queryClient]),
    onSlotsRefresh: useCallback(() => {
      queryClient.invalidateQueries({ queryKey: ["publicSlots"] });
    }, [queryClient]),
    onBookingUpdated: useCallback(({ id, displayId, status, paymentStatus }) => {
      setSuccess((current) => {
        if (!current) return current;
        const matchesId =
          current.bookingId != null &&
          Number(current.bookingId) === Number(id);
        const matchesDisplayId =
          current.displayId != null &&
          String(current.displayId) === String(displayId);
        if (!matchesId && !matchesDisplayId) return current;
        return {
          ...current,
          status,
          paymentStatus: paymentStatus || current.paymentStatus,
        };
      });
    }, []),
  });

  const { data: courts = [] } = useQuery({
    queryKey: ["publicCourts"],
    queryFn: () => publicApi.getCourts({ limit: 100 }),
    select: (response) => response.data.data || [],
    staleTime: 15_000,
    refetchInterval: pageVisible ? 15_000 : false,
  });

  const { data: liveBookingStatus } = useQuery({
    queryKey: ["publicBookingStatus", success?.bookingId],
    queryFn: () => publicApi.getBookingStatus(success.bookingId),
    select: (response) => response.data?.data,
    enabled: Boolean(success?.bookingId),
    staleTime: 5_000,
    refetchInterval: success?.bookingId && pageVisible ? 10_000 : false,
  });

  useEffect(() => {
    if (!liveBookingStatus) return;
    setSuccess((current) =>
      current
        ? {
            ...current,
            status: liveBookingStatus.status || current.status,
            paymentStatus:
              liveBookingStatus.paymentStatus || current.paymentStatus,
          }
        : current,
    );
  }, [liveBookingStatus]);

  useEffect(() => {
    if (!initialDraft) return undefined;
    let active = true;

    refreshCheckoutDetails(initialDraft.formData, queryClient)
      .then((result) => {
        if (!active) return;
        if (!result.available) {
          setCheckoutValidation({
            status: "unavailable",
            reason: result.reason,
          });
          return;
        }
        const oldTotal = Number(initialDraft.quotedTotal);
        const priceChanged =
          Number.isFinite(oldTotal) &&
          Math.round(oldTotal * 100) !== Math.round(result.total * 100);
        setCheckoutValidation({
          status: "ready",
          priceChanged,
        });
      })
      .catch(() => {
        if (active) setCheckoutValidation({ status: "error" });
      });

    return () => {
      active = false;
    };
  }, [initialDraft, queryClient, validationRetry]);

  // Scroll to top on every step change
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);
  const handleStep1 = (data) => {
    setFormData((p) => ({ ...p, ...data }));
    setStep(2);
  };

  const handleStep2 = (data) => {
    setFormData((p) => ({ ...p, ...data, payment_method: p.payment_method || "cash" }));
    setStep(3);
  };

  const handleSubmit = async (paymentMethod) => {
    const submission = { ...formData, payment_method: paymentMethod };
    const selectedCourt = courts.find(
      (court) => court.id === Number(submission.court_id),
    );
    const quotedTotal =
      Number(selectedCourt?.hourly_rate ?? 0) * Number(submission.duration ?? 1);
    if (
      ["checking", "unavailable", "error"].includes(
        checkoutValidation.status,
      )
    ) {
      return;
    }

    setLoading(true);
    setCheckoutValidation({ status: "checking" });
    try {
      const currentDetails = await refreshCheckoutDetails(
        submission,
        queryClient,
      );
      if (!currentDetails.available) {
        setCheckoutValidation({
          status: "unavailable",
          reason: currentDetails.reason,
        });
        return;
      }
      if (
        Math.round(currentDetails.total * 100) !==
        Math.round(quotedTotal * 100)
      ) {
        setCheckoutValidation({ status: "ready", priceChanged: true });
        return;
      }

      await ensureCsrfToken();
      const payload = { ...submission };
      if (!payload.email) delete payload.email;
      payload.expected_total = quotedTotal.toFixed(2);
      const res = await publicApi.createBooking(payload);
      const booking = res.data.data;
      clearBookingDraft();
      setInitialDraft(null);

      if (paymentMethod === "esewa") {
        const paymentForm = booking?.esewaForm;
        if (!paymentForm?.action || !paymentForm?.fields) {
          throw new Error("The eSewa payment form could not be prepared.");
        }

        const form = document.createElement("form");
        form.method = "POST";
        form.action = paymentForm.action;
        Object.entries(paymentForm.fields).forEach(([name, value]) => {
          const input = document.createElement("input");
          input.type = "hidden";
          input.name = name;
          input.value = value;
          form.appendChild(input);
        });
        document.body.appendChild(form);
        form.submit();
        return;
      }

      if (booking?.slotIds?.length) {
        const heldSlots = booking.slotIds.map((slotId) => ({
          slotId,
          status: "pending",
        }));
        queryClient.setQueriesData(
          { queryKey: ["publicSlots"] },
          (old) => applySlotUpdatesToQueryData(old, heldSlots),
        );
        queryClient.invalidateQueries({ queryKey: ["publicSlots"] });
      }

      setSuccess({
        ...formData,
        court_name: courts.find((court) => court.id === Number(formData.court_id))?.court_name,
        displayId: booking?.displayId || booking?.bookingId,
        bookingId: booking?.bookingId,
        status: "pending",
        totalAmount: booking?.totalAmount,
      });
      toast.success("Booking received!");
    } catch (err) {
      if (err.response?.status === 409) {
        try {
          const currentDetails = await refreshCheckoutDetails(
            submission,
            queryClient,
          );
          setCheckoutValidation(
            currentDetails.available
              ? { status: "ready", priceChanged: true }
              : {
                  status: "unavailable",
                  reason: currentDetails.reason,
                },
          );
        } catch {
          setCheckoutValidation({ status: "error" });
        }
      } else {
        setCheckoutValidation({ status: "ready" });
      }
      toast.error(
        err.response?.data?.message ||
        "Something went wrong — please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setStep(1);
    setFormData({});
    setSuccess(null);
    setInitialDraft(null);
    setCheckoutValidation({ status: "idle" });
    clearBookingDraft();
  };

  return (
    <PublicLayout bgColor="#F9F8F5" padTop>
      {success ? (
        <div className="max-w-2xl mx-auto px-6 py-16">
          <div className="bg-white rounded-lg border border-gray-100 p-8 shadow-sm">
            <Success booking={success} onReset={handleReset} />
          </div>
        </div>
      ) : (
        <>
          {/* ── Mobile header ─────────────────────────────────────── */}
          <div className="md:hidden px-4 sm:px-6 pt-6 pb-2">
            <a
              href="/"
              className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-800 mb-5 transition-colors"
            >
              ← Back
            </a>
            <p className="text-[12px] font-bold tracking-widest uppercase text-gray-600 mb-1">
              Reservation
            </p>
            <h1 className="font-display font-bold uppercase text-gray-900 leading-[0.9] mb-2 text-3xl">
              Book a Court.
            </h1>
            <p className="text-sm text-gray-600 mb-6 leading-relaxed">
              Complete your reservation in four clear steps.
            </p>
            <StepIndicator step={step} />
            <PaymentNotice />
          </div>

          {/* ── Main grid ─────────────────────────────────────────── */}
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-12 grid md:grid-cols-5 gap-8 md:gap-10 items-start">
            {/* Desktop sidebar */}
            <div className="hidden md:block md:col-span-2">
              <a
                href="/"
                className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-800 mb-6 transition-colors"
              >
                ← Back
              </a>
              <p className="text-[12px] font-bold tracking-widest uppercase text-gray-600 mb-1">
                Reservation
              </p>
              <h1 className="font-display font-bold uppercase text-gray-900 leading-[0.9] mb-3 text-4xl sm:text-5xl">
                Book a Court.
              </h1>
              <p className="text-md text-gray-600 mb-8 leading-relaxed">
                Complete your reservation in four clear steps.
              </p>
              <StepIndicator step={step} />
              <PaymentNotice />
            </div>

            {/* Form panel */}
            <div className="md:col-span-3 col-span-full w-full h-full max-w-5xl">
              <div className="w-full min-h-96 rounded-lg border border-zinc-200 bg-white p-6 md:p-10">
                
                  {step === 1 && (
                    <div
                      key="s1"
                    >
                      <Step1
                        initialData={formData}
                        onNext={handleStep1}
                      />
                    </div>
                  )}
                  {step === 2 && (
                    <div
                      key="s2"
                    >
                      <Step2
                        courts={courts}
                        initialData={formData}
                        onNext={handleStep2}
                        onBack={() => setStep(1)}
                      />
                    </div>
                  )}
                  {step === 3 && (
                    <div
                      key="s3"
                    >
                      <Step3
                        data={formData}
                        courts={courts}
                        onBack={() => setStep(2)}
                        onNext={() => setStep(4)}
                        checkoutValidation={checkoutValidation}
                        onRetryValidation={() => {
                          setCheckoutValidation({ status: "checking" });
                          setValidationRetry((count) => count + 1);
                        }}
                        onChangeTime={() => {
                          setInitialDraft(null);
                          setFormData((current) => ({
                            ...current,
                            requested_time: "",
                          }));
                          setCheckoutValidation({ status: "idle" });
                          clearBookingDraft();
                          setStep(2);
                        }}
                      />
                    </div>
                  )}
                  {step === 4 && (
                    <div key="s4">
                      <Step4
                        data={formData}
                        courts={courts}
                        onBack={() => setStep(3)}
                        onSubmit={handleSubmit}
                        onPaymentMethodChange={(payment_method) =>
                          setFormData((current) => ({ ...current, payment_method }))
                        }
                        loading={loading}
                        checkoutValidation={checkoutValidation}
                      />
                    </div>
                  )}
                
              </div>
            </div>
          </div>
        </>
      )}
    </PublicLayout>
  );

}