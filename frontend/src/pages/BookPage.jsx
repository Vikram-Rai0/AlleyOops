import { useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion, AnimatePresence } from "framer-motion";
import { format, addDays } from "date-fns";
import toast from "react-hot-toast";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { publicApi } from "../api/index";
import Navbar from "../components/public/Navbar";
import Footer from "../components/public/Footer";
import { useSocket } from "../hooks/useSocket";

/* ─── Constants ─────────────────────────────────────────────── */
const TODAY_STR = format(new Date(), "yyyy-MM-dd");
const TOMORROW_STR = format(addDays(new Date(), 1), "yyyy-MM-dd");
const DAY2_STR = format(addDays(new Date(), 2), "yyyy-MM-dd");

const DAY_TABS = [
    { label: "Today", sub: format(new Date(), "EEEE, MMM d"), value: TODAY_STR },
    {
        label: "Tomorrow",
        sub: format(addDays(new Date(), 1), "EEEE, MMM d"),
        value: TOMORROW_STR,
    },
    {
        label: "Day After",
        sub: format(addDays(new Date(), 2), "EEEE, MMM d"),
        value: DAY2_STR,
    },
];

/* ─── ALL_HOURS: object array (pad is the 24-h key sent to API) */
const ALL_HOURS = Array.from({ length: 16 }, (_, i) => {
    const h = 7 + i;
    const pad = String(h).padStart(2, "0") + ":00";
    const period = h < 12 ? "AM" : "PM";
    const startH = h > 12 ? h - 12 : h;
    const endRaw = h + 1;
    const endH = endRaw > 12 ? endRaw - 12 : endRaw;
    const endPeriod = endRaw < 12 ? "AM" : "PM";
    return { pad, period, startH, endH, endPeriod };
});

/* string-only array for indexOf / slice / includes */
const ALL_PADS = ALL_HOURS.map((h) => h.pad);

/* ─── Schemas ────────────────────────────────────────────────── */
const step1Schema = z.object({
    name: z
        .string()
        .min(2, "Name must be at least 2 characters")
        .max(50, "Name is too long"),
    phone: z
        .string()
        .min(9, "Enter a valid phone number")
        .max(10, "Phone is too long"),
    email: z
        .string()
        .email("Check your email address")
        .max(100)
        .or(z.literal(""))
        .optional(),
});

const step2Schema = z.object({
    sport_type: z.enum(["basketball", "pickleball"], {
        errorMap: () => ({ message: "Pick a sport to continue" }),
    }),
    duration: z.coerce.number().int().min(1).max(5),
    requested_date: z.string().min(1, "Choose a day"),
    requested_time: z.preprocess(
        (v) => v ?? "",
        z.string().min(1, "Pick a time slot"),
    ),
    notes: z.string().max(240, "Keep notes under 240 characters").optional(),
});

/* ─── Helpers ────────────────────────────────────────────────── */
const getDayLabel = (dateStr) => {
    if (dateStr === TODAY_STR) return "Today";
    if (dateStr === TOMORROW_STR) return "Tomorrow";
    if (dateStr === DAY2_STR) return "Day After Tomorrow";
    return dateStr;
};

const DATE_KEY_MAP = {
    [TODAY_STR]: "today",
    [TOMORROW_STR]: "tomorrow",
    [DAY2_STR]: "day_after",
};

function patchSlotData(old, updatedSlots) {
    if (!old) return old;
    const next = {
        today: [...(old.today || [])],
        tomorrow: [...(old.tomorrow || [])],
        day_after: [...(old.day_after || [])],
    };
    for (const s of updatedSlots) {
        const dateStr =
            typeof s.date === "string"
                ? s.date.slice(0, 10)
                : String(s.date).slice(0, 10);
        const key = DATE_KEY_MAP[dateStr];
        if (!key) continue;
        const idx = next[key].findIndex((r) => r.id === s.slotId);
        if (idx !== -1) next[key][idx] = { ...next[key][idx], status: s.status };
    }
    return next;
}

/* ─── StepIndicator ──────────────────────────────────────────── */
function StepIndicator({ step }) {
    return (
        <div className="space-y-2.5 mb-8">
            {["Details", "Sport & Time", "Confirm"].map((label, i) => {
                const n = i + 1;
                const done = step > n,
                    current = step === n;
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

/* ─── CashNotice ─────────────────────────────────────────────── */
function CashNotice() {
    return (
        <div className="bg-[#F9EFDE] border border-amber-100 rounded-lg p-4 flex gap-3">
            <span className="text-amber-600 text-lg flex-shrink-0">🧾</span>
            <div>
                <p className="text-sm font-semibold text-amber-800">
                    Cash payment only on arrival.
                </p>
                <p className="text-xs text-amber-600 mt-0.5">
                    No deposit required to reserve.
                </p>
            </div>
        </div>
    );
}

/* ─── Step 1 ─────────────────────────────────────────────────── */
function Step1({ onNext }) {
    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(step1Schema),
    });

    const field = (name) =>
        `w-full px-4 py-3 border rounded-lg text-sm outline-none transition-all
     focus:border-red-600 focus:ring-2 focus:ring-red-600/10
     ${errors[name] ? "border-red-400 bg-red-50" : "border-gray-200"}`;

    return (
        <form onSubmit={handleSubmit(onNext)}>
            <div className="space-y-5">
                <div>
                    <label className="block text-[11px] font-bold uppercase tracking-widest text-gray-600 mb-1.5">
                        Full Name <span className="text-red-600">*</span>
                    </label>
                    <input
                        {...register("name")}
                        placeholder="Your name"
                        className={field("name")}
                    />
                    {errors.name && (
                        <p className="text-red-600 text-xs mt-1">{errors.name.message}</p>
                    )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-[11px] font-bold uppercase tracking-widest text-gray-600 mb-1.5">
                            Phone <span className="text-red-600">*</span>
                        </label>
                        <input
                            {...register("phone")}
                            placeholder="+977 98XXXXXXXX"
                            className={field("phone")}
                        />
                        {errors.phone && (
                            <p className="text-red-600 text-xs mt-1">
                                {errors.phone.message}
                            </p>
                        )}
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
                            className={field("email")}
                        />
                        {errors.email && (
                            <p className="text-red-600 text-xs mt-1">
                                {errors.email.message}
                            </p>
                        )}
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
    /* build a lookup keyed by "HH:MM" */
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

                    /* status label at bottom of card */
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
                            className={`flex flex-col items-center justify-between
                min-h-[58px] px-1 py-2 rounded-lg
                transition-all duration-150 gap-0.5 ${cls}`}
                        >
                            {/* Period */}
                            <span className="text-[9px]  uppercase tracking-widest  leading-none">
                                {period}
                            </span>

                            {/* Start – End */}
                            <p className="text-[12px] font-bold leading-tight tracking-tight text-center whitespace-nowrap">
                                {startH}:00–{endH}:00
                                {endPeriod !== period && (
                                    <sup className="text-[9px] font-bold  ml-[1px]">
                                        {endPeriod}
                                    </sup>
                                )}
                            </p>

                            {/* Divider */}
                            <div className="w-4 h-px bg-current opacity-15" />

                            {/* Status */}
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
function Step2({ onNext, onBack }) {
    const {
        register,
        handleSubmit,
        watch,
        setValue,
        formState: { errors },
    } = useForm({
        resolver: zodResolver(step2Schema),
        defaultValues: {
            duration: 1,
            requested_date: TODAY_STR,
            requested_time: "",
            notes: "",
        },
    });

    const [blockError, setBlockError] = useState(null);
    const selectedDate = watch("requested_date");
    const duration = watch("duration") || 1;
    const time = watch("requested_time");
    const notes = watch("notes") ?? "";

    const qc = useQueryClient();

    useSocket({
        onSlotUpdated: useCallback(
            (slot) => {
                qc.setQueryData(["publicSlots"], (old) => patchSlotData(old, [slot]));
            },
            [qc],
        ),
        onSlotsBatch: useCallback(
            (slots) => {
                qc.setQueryData(["publicSlots"], (old) => patchSlotData(old, slots));
            },
            [qc],
        ),
    });

    const {
        data: slotData = { today: [], tomorrow: [], day_after: [] },
        isLoading,
    } = useQuery({
        queryKey: ["publicSlots"],
        queryFn: () => publicApi.getSlots(),
        select: (r) => r.data.data || { today: [], tomorrow: [], day_after: [] },
        staleTime: 10_000,
        refetchInterval: 20_000,
    });

    const slots =
        selectedDate === TODAY_STR
            ? slotData.today
            : selectedDate === TOMORROW_STR
                ? slotData.tomorrow
                : slotData.day_after || [];

    const handleDurationChange = (d) => {
        setValue("duration", d, { shouldValidate: true });
        setValue("requested_time", "", { shouldValidate: false });
        setBlockError(null);
    };

    const handleDayChange = (value) => {
        setValue("requested_date", value, { shouldValidate: true });
        setValue("requested_time", "", { shouldValidate: false });
        setBlockError(null);
    };

    /* 12-hour display for the confirmation banner */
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

    return (
        <form onSubmit={handleSubmit(onNext)}>
            <div className="space-y-6">
                {/* Sport */}
                <div>
                    <label className="block text-[11px] font-bold uppercase tracking-widest text-gray-600 mb-2">
                        Sport <span className="text-red-600">*</span>
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                        {[
                            { value: "basketball", label: "Basketball" },
                            { value: "pickleball", label: "Pickleball" },
                        ].map((s) => (
                            <label
                                key={s.value}
                                className={`flex items-center gap-2.5 border rounded-lg px-4 py-3 cursor-pointer transition-all text-sm font-semibold
                  ${watch("sport_type") === s.value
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
                    {errors.sport_type && (
                        <p className="text-red-600 text-xs mt-1">
                            {errors.sport_type.message}
                        </p>
                    )}
                </div>

                {/* Duration */}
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
                </div>

                {/* Day */}
                <div>
                    <label className="block text-[11px] font-bold uppercase tracking-widest text-gray-600 mb-2">
                        Day <span className="text-red-600">*</span>
                    </label>
                    <div className="flex gap-2 flex-wrap">
                        {DAY_TABS.map((d) => (
                            <button
                                key={d.value}
                                type="button"
                                onClick={() => handleDayChange(d.value)}
                                className={`flex flex-col items-start px-4 py-2.5 rounded-lg border-2 transition-all
                  ${selectedDate === d.value
                                        ? "border-red-600 bg-red-50"
                                        : "border-gray-200 hover:border-gray-300"
                                    }`}
                            >
                                <span
                                    className={`text-xs font-bold uppercase tracking-wide
                  ${selectedDate === d.value ? "text-red-600" : "text-gray-600"}`}
                                >
                                    {d.label}
                                </span>
                                <span
                                    className={`text-[11px] mt-0.5
                  ${selectedDate === d.value ? "text-red-600" : "text-gray-400"}`}
                                >
                                    {d.sub}
                                </span>
                            </button>
                        ))}
                    </div>
                    {errors.requested_date && (
                        <p className="text-red-600 text-xs mt-1">
                            {errors.requested_date.message}
                        </p>
                    )}
                </div>

                {/* Time Slot Grid */}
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
                                setValue("requested_time", t, { shouldValidate: true });
                                setBlockError(null);
                            }}
                            onBlockError={(msg) => {
                                setBlockError(msg);
                                setValue("requested_time", "", { shouldValidate: false });
                            }}
                        />
                    )}

                    {/* Error (block conflict or validation) */}
                    {(blockError || errors.requested_time) && (
                        <div className="flex items-start gap-2 mt-2 bg-red-50 border border-red-100 rounded-lg px-3 py-2.5">
                            <AlertCircle
                                size={14}
                                className="text-red-600 flex-shrink-0 mt-0.5"
                            />
                            <p className="text-red-600 text-xs leading-snug">
                                {blockError || errors.requested_time?.message}
                            </p>
                        </div>
                    )}

                    {/* Success banner */}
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

                {/* Notes */}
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
                        className="w-full px-4 py-3 border border-gray-200 rounded-lg text-sm outline-none
              focus:border-red-600 focus:ring-2 focus:ring-red-600/10 transition-all resize-none h-24"
                    />
                    {errors.notes && (
                        <p className="text-red-600 text-xs mt-1">{errors.notes.message}</p>
                    )}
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
function Step3({ data, onBack, onSubmit, loading }) {
    const startHour = Number(data.requested_time?.slice(0, 2));
    const endHour24 = startHour + data.duration;

    const to12 = (h24) => {
        const period = h24 < 12 ? "AM" : "PM";
        const h = h24 === 0 ? 12 : h24 > 12 ? h24 - 12 : h24;
        return `${h}:00 ${period}`;
    };

    const startTime12 = to12(startHour);
    const endTime12 = to12(endHour24);

    const rows = [
        ["Name", data.name],
        ["Phone", data.phone],
        ["Email", data.email || "—"],
        [
            "Sport",
            data.sport_type === "basketball" ? " Basketball" : "Pickleball",
        ],
        ["Day", getDayLabel(data.requested_date)],
        ["Date", data.requested_date],
        ["Time", `${startTime12} – ${endTime12}`],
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
            </div>

            <div className="bg-amber-50/80 border border-amber-200 rounded-lg p-3 sm:p-4 mb-5 flex gap-2 text-xs sm:text-sm text-amber-800 shadow-sm">
                <AlertCircle
                    size={14}
                    className="flex-shrink-0 mt-0.5 text-amber-600"
                />
                <p className="leading-relaxed">
                    Your slot will be <strong>pending</strong> until we confirm it. Pay
                    cash when you arrive — no deposit needed.
                </p>
            </div>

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
                    onClick={onSubmit}
                    disabled={loading}
                    className="w-full sm:w-auto bg-red-600 hover:bg-red-700 disabled:opacity-60
            disabled:cursor-not-allowed text-white font-semibold px-6 py-2.5 rounded-lg
            text-sm transition-all duration-200 shadow-sm hover:shadow-md
            flex items-center justify-center gap-2"
                >
                    {loading && (
                        <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    )}
                    Submit Booking
                </button>
            </div>
        </div>
    );
}

/* ─── Success ────────────────────────────────────────────────── */
function Success({ booking, onReset }) {
    const startHour = Number(booking.requested_time?.slice(0, 2));
    const endTime = `${String(startHour + booking.duration).padStart(2, "0")}:00`;

    return (
        <motion.div
            className="flex flex-col items-center text-center py-2 px-2 sm:px-3"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
        >
            <div className="w-16 h-16 bg-[#E8F0EC] rounded-full flex items-center justify-center mb-5">
                <CheckCircle2 className="w-9 h-9 text-[#1D7245]" />
            </div>
            <h2 className="font-display font-bold uppercase text-3xl text-gray-900 mb-3">
                Booking Received!
            </h2>
            <p className="text-gray-600 text-md leading-relaxed mb-5 max-w-md">
                Thanks {booking.name} — we've got your request and will confirm it
                shortly.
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
                    {booking.requested_date} · {booking.requested_time?.slice(0, 5)} –{" "}
                    {endTime} · {booking.duration}h
                </p>
                <span className="inline-block mt-2 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-bold uppercase tracking-wide border border-amber-100">
                    Pending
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
        </motion.div>
    );
}

/* ─── BookPage ───────────────────────────────────────────────── */
export default function BookPage() {
    const [step, setStep] = useState(1);
    const [formData, setFormData] = useState({});
    const [success, setSuccess] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleStep1 = (data) => {
        setFormData((p) => ({ ...p, ...data }));
        setStep(2);
    };
    const handleStep2 = (data) => {
        setFormData((p) => ({ ...p, ...data }));
        setStep(3);
    };

    const handleSubmit = async () => {
        setLoading(true);
        try {
            // Seed the csrf_token cookie for public users who never hit /admin/me
            await publicApi.getCsrf();

            const payload = { ...formData };
            if (!payload.email) delete payload.email;
            const res = await publicApi.createBooking(payload);
            setSuccess({
                ...formData,
                displayId: res.data.data?.displayId || res.data.data?.bookingId,
            });
            toast.success("Booking received!");
        } catch (err) {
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
    };

    return (
        <div className="flex min-h-screen flex-col bg-[#F9F8F5]">
            <Navbar />

            {success ? (
                <>
                    <main className="flex-1 pt-16">
                        <div className="max-w-2xl mx-auto px-6 py-16">
                            <div className="bg-white rounded-lg border border-gray-100 p-8 shadow-sm">
                                <Success booking={success} onReset={handleReset} />
                            </div>
                        </div>
                    </main>
                    <Footer />
                </>
            ) : (
                <>
                    <main className="flex-1 pt-16">
                        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 grid md:grid-cols-5 gap-8 md:gap-10 items-start">
                            {/* Left sidebar */}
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
                                    Three quick steps. We'll confirm within 24 hours.
                                </p>
                                <StepIndicator step={step} />
                                <CashNotice />
                            </div>

                            {/* Form panel */}
                            <div className="md:col-span-3 col-span-full w-full h-full max-w-5xl">
                                <div className="w-full min-h-96 rounded-lg border border-zinc-200/70 bg-white/90 backdrop-blur p-6 md:p-10 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                                    <AnimatePresence mode="wait">
                                        {step === 1 && (
                                            <motion.div
                                                key="s1"
                                                initial={{ opacity: 0, x: 16 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                exit={{ opacity: 0, x: -16 }}
                                                transition={{ duration: 0.2 }}
                                            >
                                                <Step1 onNext={handleStep1} />
                                            </motion.div>
                                        )}
                                        {step === 2 && (
                                            <motion.div
                                                key="s2"
                                                initial={{ opacity: 0, x: 16 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                exit={{ opacity: 0, x: -16 }}
                                                transition={{ duration: 0.2 }}
                                            >
                                                <Step2 onNext={handleStep2} onBack={() => setStep(1)} />
                                            </motion.div>
                                        )}
                                        {step === 3 && (
                                            <motion.div
                                                key="s3"
                                                initial={{ opacity: 0, x: 16 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                exit={{ opacity: 0, x: -16 }}
                                                transition={{ duration: 0.2 }}
                                            >
                                                <Step3
                                                    data={formData}
                                                    onBack={() => setStep(2)}
                                                    onSubmit={handleSubmit}
                                                    loading={loading}
                                                />
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            </div>
                        </div>
                    </main>
                    <Footer />
                </>
            )}
        </div>
    );
}