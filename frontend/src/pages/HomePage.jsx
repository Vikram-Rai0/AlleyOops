// src/pages/HomePage.jsx
import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSocket } from "../hooks/useSocket";
import { format } from "date-fns";
import { publicApi } from "../api/index";
import { ArrowDown, ArrowRight } from "lucide-react";
import PublicLayout from "../layouts/PublicLayout";
import { getDayOptions } from "../utils/dateOptions";
import { usePageVisible } from "../hooks/usePageVisible";

// All hero images are served from /public/ as plain string paths.
// This lets the <link rel="preload"> in index.html and loading="lazy"
// on slides 2-5 work correctly. JS imports would bypass both.
const HERO_SLIDES = [
  { img: "/hero5.webp" }, // 75 KB — LCP image, matched by preload in index.html
  { img: "/hero1.webp" }, // 37 KB
  { img: "/hero2.webp" }, // 174 KB
  { img: "/hero3.webp" }, // 105 KB
  { img: "/hero4.webp" }, // 281 KB 
];

function Hero() {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const pageVisible = usePageVisible();
  const total = HERO_SLIDES.length;

  const goTo = useCallback(
    (idx) => setCurrent(((idx % total) + total) % total),
    [total],
  );

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => setReduceMotion(media.matches);

    updatePreference();
    media.addEventListener("change", updatePreference);
    return () => media.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (paused || reduceMotion || !pageVisible) return undefined;

    const id = window.setInterval(() => {
      setCurrent((slide) => (slide + 1) % total);
    }, 5000);

    return () => window.clearInterval(id);
  }, [paused, reduceMotion, pageVisible, total]);

  return (
    <section
      className="relative isolate w-full overflow-hidden bg-[#17171B] text-white"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
    >
      {/* Slide stack */}
      <div className="relative h-[min(82svh,740px)] min-h-[520px] sm:min-h-[580px]">
        {HERO_SLIDES.map((slide, i) => (
          <div
            key={i}
            aria-hidden={i !== current}
            className="absolute inset-0 transition-opacity duration-200 ease-out"
            style={{ opacity: i === current ? 1 : 0 }}
          >
            <img
              src={slide.img}
              alt=""
              aria-hidden="true"
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : "low"}
              decoding={i === 0 ? "sync" : "async"}
              width="1920"
              height="1080"
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
          </div>
        ))}

        <div
          className="pointer-events-none absolute inset-0 z-10 bg-[#111114]/55"
          aria-hidden="true"
        />

        {/* Static text content */}
        <div className="absolute inset-0 z-20 flex items-center">
          <div className="container-page w-full">
            <div className="max-w-3xl">
              <span
                className="mb-4 block text-[11px] font-semibold uppercase
                 tracking-[0.18em] text-white/75"
              >
                AlleyOops · Lazimpat, Kathmandu
              </span>
              <h1
                className="mb-5 max-w-3xl whitespace-pre-line font-display
                 text-white uppercase font-semibold leading-[0.92] tracking-wide"
                style={{ fontSize: "clamp(3rem, 6.5vw, 5rem)" }}
              >
                {"BOOK YOUR\nCOURT TODAY"}
              </h1>
              <p className="mb-8 max-w-lg text-sm leading-6 text-white/80 sm:text-base">
                Choose a court time and send a booking request. Our team will
                confirm within 24 hours.
              </p>

              <div className="flex flex-col gap-3 xs:flex-row">
                <Link
                  to="/book"
                  className="inline-flex min-h-12 items-center justify-center gap-3
                    rounded-md bg-[#C8341A] px-6 text-sm font-semibold text-white
                    transition-colors duration-150 hover:bg-[#ad2b17]
                    focus-visible:outline-none focus-visible:ring-2
                    focus-visible:ring-white focus-visible:ring-offset-2
                    focus-visible:ring-offset-[#17171B]"
                >
                  Book a court <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <a
                  href="#availability"
                  className="inline-flex min-h-12 items-center justify-center
                    rounded-md border border-white/35 px-6 text-sm font-semibold
                    text-white transition-colors duration-150 hover:bg-white/10
                    focus-visible:outline-none focus-visible:ring-2
                    focus-visible:ring-white"
                >
                  Check availability
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Prev arrow */}
        <button
          type="button"
          onClick={() => goTo(current - 1)}
          aria-label="Previous slide"
          className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 z-30
                     w-10 h-10 sm:w-11 sm:h-11 rounded-full
                     bg-black/35 hover:bg-black/50 border border-white/20
                     flex items-center justify-center text-white
                     transition-colors duration-150
                     focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 18 18"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M11 14L6 9l5-5"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {/* Next arrow */}
        <button
          type="button"
          onClick={() => goTo(current + 1)}
          aria-label="Next slide"
          className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 z-30
                     w-10 h-10 sm:w-11 sm:h-11 rounded-full
                     bg-black/35 hover:bg-black/50 border border-white/20
                     flex items-center justify-center text-white
                     transition-colors duration-150
                     focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 18 18"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M7 4l5 5-5 5"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {/* Dot / pill indicators — p/m trick gives 44px tap area, 5px visual */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center gap-[7px]">
          {HERO_SLIDES.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Go to slide ${i + 1}`}
              aria-current={i === current ? "true" : undefined}
              className="p-[19px] -m-[19px] rounded-full flex items-center justify-center"
            >
              <span
                className={`block rounded-full transition-all duration-300 ${i === current
                  ? "w-7 h-[5px] bg-white"
                  : "w-[5px] h-[5px] bg-white/35 hover:bg-white/60"
                  }`}
              />
            </button>
          ))}
        </div>

        {/* Slide counter (desktop only) */}
        <div
          className="absolute top-7 right-8 z-30 hidden sm:flex items-center gap-2.5
                        text-[10px] font-bold tracking-[0.22em] text-white/60"
        >
          <span className="text-white/90">
            {String(current + 1).padStart(2, "0")}
          </span>
          <span className="w-7 h-px bg-white/25" />
          <span>{String(total).padStart(2, "0")}</span>
        </div>
      </div>

      {/* Stats bar */}
      <div className="relative grid grid-cols-1 border-t border-white/10 bg-[#191825] sm:grid-cols-3">
        
          {[
            ["1", "Shared court"],
            ["7am–10pm", "Open daily"],
            ["24 hours", "Typical confirmation"],
          ].map(([val, label]) => (
            
              <div
                key={label}
                className="flex items-center gap-4 border-white/10 px-5 py-5 sm:border-r sm:px-8 sm:py-6 last:border-r-0"
              >
                <div>
                  <div className="font-display text-2xl font-semibold tracking-wide sm:text-3xl">
                    {val}
                  </div>
                  <div className="text-xs uppercase tracking-widest text-white/75">
                    {label}
                  </div>
                </div>
              </div>
            
          ))}
        
      </div>
    </section>
  );
}
function Sports() {
  const sports = [
    {
      name: "Basketball",
      img: "/hero5.webp",
      tag: "3×3 half court",
      desc: "An outdoor 3×3 court with LED lighting and a tournament-ready playing surface.",
      rate: "Rs. 1,000 per hour",
    },
    {
      name: "Pickleball",
      img: "/hero3.webp",
      tag: "Pickleball court",
      desc: "A shared court lined for pickleball, with a regulation net and paddles available on request.",
      rate: "Rs. 1,000 per hour",
    },
  ];

  return (
    <section
      id="sports"
      className="scroll-mt-[var(--navbar-h)] bg-[#F7F6F2] px-5 py-16 sm:px-8 sm:py-20 lg:px-10"
    >
      <div className="max-w-[77rem] mx-auto min-w-0">
        {/* Section header */}
        
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10 sm:mb-12">
            <div>
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A52A1A]">
                What we offer
              </p>
              <h2
                className="font-display font-bold uppercase leading-[0.95] text-gray-900"
                style={{ fontSize: "clamp(2rem,4vw,3rem)" }}
              >
                Two sports. One court.
              </h2>
            </div>
            
              <Link
                to="/book"
                className="group inline-flex min-h-11 items-center gap-2 self-start
                  text-sm font-semibold text-[#A52A1A] hover:text-[#7E2014]
                  focus-visible:outline-none focus-visible:ring-2
                  focus-visible:ring-[#A52A1A] sm:self-auto"
              >
                Book a court <ArrowRight size={16} aria-hidden="true" />
              </Link>
            
          </div>
        

        {/* Sport cards */}
        
          <div className="grid gap-5 sm:grid-cols-2">
            {sports.map((s) => (
              <Link
                key={s.name}
                to="/book"
                className="group overflow-hidden rounded-lg border border-[#deddd7] bg-white
                  transition-colors duration-150 hover:border-[#A52A1A]/60
                  focus-visible:outline-none focus-visible:ring-2
                  focus-visible:ring-[#A52A1A]"
              >
                {/* Image header */}
                <div className="relative h-44 overflow-hidden sm:h-52">
                  <img
                    src={s.img}
                    alt={s.name}
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                  />
                  <div
                    className="pointer-events-none absolute inset-0 bg-black/5"
                  />
                  <span className="absolute left-4 top-4 bg-[#17171B]/85 px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
                    {s.tag}
                  </span>
                </div>

                {/* Content + button */}
                <div className="p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="mb-2 font-display text-2xl font-bold uppercase tracking-wide text-gray-900">
                        {s.name}
                      </h3>
                      <p className="max-w-xl text-sm leading-6 text-gray-600">
                        {s.desc}
                      </p>
                    </div>
                    <ArrowRight
                      size={18}
                      className="mt-1 shrink-0 text-[#A52A1A]"
                      aria-hidden="true"
                    />
                  </div>
                  <p className="mt-5 border-t border-gray-200 pt-4 text-sm font-semibold text-gray-900">
                    {s.rate}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        
      </div>
    </section>
  );
}

/* --- How It Works --- */
function HowItWorks() {
  const steps = [
    {
      n: "01",
      title: "Choose Your Sport",
      desc: "Basketball or pickleball – same court, your call.",
    },
    {
      n: "02",
      title: "Pick a Day",
      desc: "See live availability up to 3 days ahead.",
    },
    {
      n: "03",
      title: "Submit Your Details",
      desc: "Quick form, no account required.",
    },
    {
      n: "04",
      title: "Get Confirmation",
      desc: "We confirm within 24 hours. Pay cash on arrival.",
    },
  ];

  return (
    <section className="bg-white px-5 py-16 sm:px-8 sm:py-20 lg:px-10">
      <div className="max-w-[77rem] mx-auto min-w-0">
        {/* Section header */}
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A52A1A]">
            How it works
          </p>
          <h2
            className="mb-9 font-display font-bold uppercase leading-[0.95] text-gray-900"
            style={{ fontSize: "clamp(2rem,4vw,3rem)" }}
          >
            From schedule to court.
          </h2>

        {/* Steps */}
          <div className="grid gap-6 sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-4 lg:gap-x-8">
            {steps.map((s, i) => (
              <div key={s.n} className="relative pb-2 sm:pb-0">
                {i < steps.length - 1 && (
                  <div
                    className="absolute bottom-[-18px] left-[7px] h-10 w-px bg-gray-300 sm:hidden"
                    aria-hidden="true"
                  >
                    <ArrowDown
                      className="absolute bottom-[-7px] left-[-7px] h-4 w-4 text-gray-400"
                      strokeWidth={1.5}
                    />
                  </div>
                )}
                <div className="mb-4 flex items-center pl-8 sm:pl-0">
                  <p className="text-xs font-semibold tracking-[0.12em] text-[#A52A1A]">
                    {s.n}
                  </p>
                  {i < steps.length - 1 && (
                    <div
                      className={[
                        "ml-3 h-px flex-1 bg-gray-300",
                        i % 2 === 0 ? "hidden sm:block" : "hidden",
                        "lg:block",
                      ].join(" ")}
                      aria-hidden="true"
                    >
                      <ArrowRight
                        className="float-right -mt-[7px] -mr-1 h-4 w-4 text-gray-400"
                        strokeWidth={1.5}
                      />
                    </div>
                  )}
                </div>
                <h3 className="mb-2 font-display text-xl font-bold uppercase tracking-wide text-gray-900">
                  {s.title}
                </h3>
                <p className="max-w-xs text-sm leading-6 text-gray-600">
                  {s.desc}
                </p>
              </div>
            
            ))}
          </div>
        
      </div>
    </section>
  );
}

function applyLiveSlotUpdates(old, updates) {
  if (!old?.data?.data || !Array.isArray(updates)) return old;
  const byId = new Map(updates.map((slot) => [Number(slot.slotId), slot]));
  const transform = (slots) =>
    Array.isArray(slots)
      ? slots.map((slot) =>
          byId.has(Number(slot.id))
            ? { ...slot, status: byId.get(Number(slot.id)).status }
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

/* --- Availability --- */
function Availability() {
  const navigate = useNavigate();
  const pageVisible = usePageVisible();

  const qc = useQueryClient();
  const invalidateSlots = useCallback(() => {
    qc.invalidateQueries({ queryKey: ["publicSlots"] });
  }, [qc]);

  useSocket({
    publicSlotEvents: true,
    onSlotUpdated: (slot) => {
      qc.setQueriesData(
        { queryKey: ["publicSlots"] },
        (old) => applyLiveSlotUpdates(old, [slot]),
      );
      invalidateSlots();
    },
    onSlotsBatch: (slots) => {
      qc.setQueriesData(
        { queryKey: ["publicSlots"] },
        (old) => applyLiveSlotUpdates(old, slots),
      );
      invalidateSlots();
    },
    onSlotsRefresh: invalidateSlots,
  });

  const [activeDay, setActiveDay] = useState("today");
  const [midnightVersion, setMidnightVersion] = useState(0);
  const [dayOptions, setDayOptions] = useState(getDayOptions);

  useEffect(() => {
    const now = new Date();
    const nextMidnight = new Date();
    nextMidnight.setHours(24, 0, 0, 0);
    const delay = nextMidnight.getTime() - now.getTime();

    const timer = setTimeout(() => {
      setDayOptions(getDayOptions());
      setMidnightVersion((v) => v + 1);
    }, delay);

    return () => clearTimeout(timer);
  }, [midnightVersion]);

  const {
    data: slotData = { today: [], tomorrow: [], day_after: [] },
    isLoading,
  } = useQuery({
    queryKey: ["publicSlots"],
    queryFn: () => publicApi.getSlots({ fresh: 1 }),
    select: (r) => r.data.data || { today: [], tomorrow: [], day_after: [] },
    staleTime: 0,
    // Socket invalidates on slot changes; long poll is a fallback only.
    refetchInterval: pageVisible ? 10_000 : false,
  });

  const slots =
    activeDay === "today"
      ? slotData.today
      : activeDay === "tomorrow"
        ? slotData.tomorrow
        : slotData.day_after || [];

  const slotMap = {};
  for (const s of slots) slotMap[String(s.start_time).slice(0, 5)] = s;

  const hours = Array.from({ length: 16 }, (_, i) => {
    const h = 7 + i;
    const pad = String(h).padStart(2, "0");
    const period = h < 12 ? "AM" : "PM";
    const startH = h > 12 ? h - 12 : h === 0 ? 12 : h;
    const endRaw = h + 1;
    const endH = endRaw > 12 ? endRaw - 12 : endRaw === 0 ? 12 : endRaw;
    const endPeriod = endRaw < 12 ? "AM" : "PM";
    return { pad, period, startH, endH, endPeriod };
  });
  const getStatus = (padH) => slotMap[padH + ":00"]?.status || null;

  const statusCount = {
    available: slots.filter((s) => s.status === "available").length,
    booked: slots.filter((s) => s.status === "booked").length,
    pending: slots.filter((s) => s.status === "pending").length,
  };

  return (
    <section
      id="availability"
      className="scroll-mt-[var(--navbar-h)] bg-[#F7F6F2] px-5 py-16 sm:px-8 sm:py-20 lg:px-10"
    >
      <div className="max-w-[77rem] mx-auto min-w-0">
        {/* Section header */}
        
          <div className="mb-3 flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-[#A52A1A]" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A52A1A]">
              Live Availability
            </p>
          </div>
          <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="font-display font-bold uppercase leading-[0.95] text-gray-900"
              style={{ fontSize: "clamp(2rem,4vw,3rem)" }}>
              Real-Time Court Schedule.
            </h2>
          </div>
          <p className="mb-8 max-w-xl text-sm leading-6 text-gray-600 sm:mb-10">
            One court, both sports. If a slot is taken it's unavailable for all
            sports.
          </p>
        

        {/* Day picker + counts */}
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex gap-3">
            {dayOptions.map((d) => (
              <button
                key={d.key}
                onClick={() => setActiveDay(d.key)}
                className={`flex h-[74px] w-16 flex-col items-center justify-center rounded-md border ${activeDay === d.key
                  ? "border-[#C8341A] bg-[#C8341A] shadow-sm"
                  : "border-gray-200 bg-white/60 hover:border-gray-300"
                  }`}
              >
                <span
                  className={`text-[9px] sm:text-[10px] font-bold uppercase tracking-wide ${activeDay === d.key ? "text-white" : "text-gray-600"
                    }`}
                >
                  {d.label}
                </span>
                <span
                  className={`text-xl sm:text-2xl font-extrabold leading-none my-0.5 ${activeDay === d.key ? "text-white" : "text-gray-800"
                    }`}
                >
                  {format(d.date, "d")}
                </span>
                <span
                  className={`text-[9px] sm:text-[10px] font-semibold uppercase tracking-widest ${activeDay === d.key ? "text-white/90" : "text-gray-600"
                    }`}
                >
                  {format(d.date, "MMM")}
                </span>
              </button>
            ))}
          </div>
          <div className="sm:ml-auto flex items-center gap-4 sm:gap-5 text-[11px] text-gray-600 font-semibold flex-wrap">
            {!isLoading && slots.length > 0 && (
              <div className="flex items-center gap-4 text-xs font-bold">
                <span className="flex items-center gap-1.5 text-[#1D7245]">
                  <span className="w-2 h-2 bg-[#1D7245] rounded-full" />
                  {statusCount.available} open
                </span>
                {statusCount.pending > 0 && (
                  <span className="flex items-center gap-1.5 text-amber-600">
                    <span className="w-2 h-2 bg-[#F9A410] rounded-full" />
                    {statusCount.pending} pending
                  </span>
                )}
                {statusCount.booked > 0 && (
                  <span className="flex items-center gap-1.5 text-red-600">
                    <span className="w-2 h-2 bg-[#D33422] rounded-full" />
                    {statusCount.booked} booked
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Slots grid */}
        
          <div className="border border-gray-200 bg-white p-4 sm:p-6">
            {isLoading ? (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2 sm:gap-2.5">
                {Array.from({ length: 16 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-[82px] rounded-[10px] bg-gray-100 animate-pulse"
                  />
                ))}
              </div>
            ) : slots.length === 0 ? (
              <div className="text-center py-14">
                <p className="text-3xl mb-3"></p>
                <p className="text-sm text-gray-400 font-medium">
                  No slots scheduled for this day yet.
                </p>
                <p className="text-xs text-gray-300 mt-1">Check back soon.</p>
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2 sm:gap-2.5">
                {hours.map(({ pad, period, startH, endH, endPeriod }) => {
                  const status = getStatus(pad);
                  const available = status === "available";
                  const pending = status === "pending";
                  const booked = status === "booked";
                  return (
                    <button
                      key={pad}
                      onClick={() => available && navigate("/book")}
                      disabled={!available}
                      className={`
                        flex flex-col items-center justify-between min-h-[82px]
                        px-2 py-2.5 rounded-md border transition-colors duration-150 gap-1.5
                        ${booked
                          ? "border-red-100 bg-red-50/60 text-[#D33422] cursor-not-allowed"
                          : pending
                            ? "border-amber-100 bg-amber-50/40 text-[#b97106] cursor-not-allowed"
                            : available
                              ? "border-[#a8c1b4] bg-[#f6fbf8] text-[#1D7245] cursor-pointer hover:border-[#1D7245] hover:bg-[#1D7245] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D7245]"
                              : "border-gray-100 bg-gray-50 text-gray-300 cursor-not-allowed"
                        }
                      `}
                    >
                      <span className="text-[10px] font-bold tracking-[0.12em] uppercase opacity-55 leading-none">
                        {period}
                      </span>
                      <p className="text-[13px] font-bold leading-snug tracking-tight text-center">
                        {startH}:00 – {endH}:00
                        {endPeriod !== period && (
                          <sup className="text-[9px] font-bold opacity-60 ml-0.5">
                            {endPeriod}
                          </sup>
                        )}
                      </p>
                      <div className="w-5 h-px bg-current opacity-15" />
                      <span className="text-[10px] font-bold uppercase tracking-[0.08em] opacity-75 leading-none">
                        {booked
                          ? "Booked"
                          : pending
                            ? "Pending"
                            : available
                              ? "Available"
                              : "—"}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            <p className="text-center text-[11px] text-gray-600 mt-6 font-medium">
              Tap any open slot to start your booking · Same court, both sports
              · Times in NPT
            </p>
          </div>
        
      </div>
    </section>
  );
}

/* --- Location --- */
function Location() {
  return (
    <section
      id="location"
      className="scroll-mt-[var(--navbar-h)] overflow-hidden bg-white px-5 py-16 sm:px-8 sm:py-20 lg:px-10"
    >

      <div className="max-w-[77rem] mx-auto min-w-0">
        <div className="grid items-start gap-8 md:grid-cols-2 lg:gap-14">
          
            <div>
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A52A1A]">
                Find us
              </p>
              <h2
                className="mb-6 font-display font-bold uppercase leading-[0.95] text-gray-900"
                style={{ fontSize: "clamp(2rem,4vw,3rem)" }}
              >
                Lazimpat, Kathmandu.
              </h2>
              <p className="text-gray-600 text-md leading-relaxed mb-8 max-w-md">
                Centrally located, walking distance from Lazimpat hotels. Free
                on-site parking, lockers and showers.
              </p>
              <div className="mb-8 space-y-4">
                {[
                  [
                    "📍",
                    "SportZone Kathmandu",
                    "Lazimpat Marg, Kathmandu 44600, Nepal",
                  ],
                  ["🕐", "Open daily", "7:00 AM – 10:00 PM"],
                  ["📞", "9769361113", "hello@sportzone.np"],
                ].map(([icon, line1, line2]) => (
                  <div key={icon} className="flex gap-4 items-start">
                    <span className="text-base flex-shrink-0 mt-0.5 w-6 text-center">
                      {icon}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-gray-800">
                        {line1}
                      </p>
                      <p className="text-sm text-gray-600 mt-0.5">{line2}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 mb-8">
                {["Free parking", "Lockers", "Showers", "Open 7 days"].map(
                  (a) => (
                    <span
                      key={a}
                      className="border border-gray-200 px-3 py-1.5 text-[11px] font-medium text-gray-600"
                    >
                      {a}
                    </span>
                  ),
                )}
              </div>
              
                <a
                  href="https://www.google.com/maps/place/Alley+Oops/@27.7302572,85.3473209,17z"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center gap-2.5 rounded-md bg-[#17171B] px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#303036] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A52A1A] focus-visible:ring-offset-2"
                >
                  ↗ Get Directions
                </a>
              
            </div>
          

          
            <iframe
              title="Map"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3531.5798060102366!2d85.3473209!3d27.7302572!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x39eb197f8d0e1c59%3A0x4548d978b797fbfc!2sAlley%20Oops!5e0!3m2!1sen!2snp!4v1778132232355!5m2!1sen!2snp"
              className="aspect-[4/3] min-h-[300px] w-full border border-gray-200 md:aspect-auto md:h-[420px]"
              allowFullScreen
              loading="lazy"
            />
          
        </div>
      </div>
    </section>
  );
}

/* --- Training --- */
function Training() {
  const offerings = [
    {
      name: "Basketball",
      color: "#C8341A",
      img: "/b1.webp",
      desc: "NBA-spec court, pro coaching, and structured programs for all ages.",
      href: "/basketball",
    },
    {
      name: "Pickleball",
      color: "#16a34a",
      img: "/p1.webp",
      desc: "Fastest-growing racquet sport. Beginner to competitive — all welcome.",
      href: "/pickleball",
    },
    {
      name: "Taekwondo",
      color: "#C8341A",
      img: "/t1.webp",
      desc: "Kukkiwon-certified masters. Belt progression for kids, teens & adults.",
      href: "/taekwondo",
    },
  ];
  return (
    <section className="relative isolate overflow-hidden bg-[#17171B] text-white">
      <div className="container-page py-20 md:py-28">
        {/* Header */}
        <div className="mb-9 max-w-2xl">
          <span className="label-eyebrow text-[#E78672]">
            Coaching & classes
          </span>
          <h2 className="mt-2 font-display text-4xl font-semibold uppercase leading-[0.95] tracking-wide sm:text-5xl">
            Learn your next sport.
          </h2>
          <p className="mt-4 max-w-xl text-white/70 text-sm leading-relaxed">
            Explore coaching in basketball, pickleball, and taekwondo, with
            programmes for beginners and experienced players.
          </p>
        </div>

        {/* Offering cards */}
        <div
          role="list"
          aria-label="Training programmes"
          className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-3
            sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0
            lg:grid-cols-3"
        >
            {offerings.map((o) => (
            
              <Link
                key={o.name}
                role="listitem"
                to={o.href}
                className="group block min-w-[82%] max-w-[360px] snap-start overflow-hidden
                  rounded-lg border border-white/15 bg-white/[0.03]
                  transition-colors duration-150 hover:border-white/35 hover:bg-white/[0.06]
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E78672]
                  sm:min-w-0 sm:max-w-none"
              >

                {/* Image header */}
                <div className="relative h-40 overflow-hidden sm:h-44">
                  <img
                    src={o.img}
                    alt={o.name}
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                  />
                </div>
                {/* Content + button */}
                <div className="p-5 sm:p-6">
                  <h3 className="mb-2 font-display text-xl font-semibold uppercase tracking-wide text-white">
                    {o.name}
                  </h3>
                  <p className="text-white/60 text-sm leading-relaxed mb-5">
                    {o.desc}
                  </p>
                  <div className="border-t border-white/10 pt-4">
                    <span
                      className="flex items-center gap-2 text-sm font-semibold"
                      style={{ color: o.color }}
                    >
                      Learn more <ArrowRight size={15} aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </Link>
            
            ))}
        </div>
      </div>
    </section>
  );
}

/* --- CTA --- */
function CTA() {
  return (
    <section className="border-t border-gray-200 bg-[#F7F6F2] px-5 py-14 sm:px-8 lg:px-10">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#A52A1A]">
            Ready when you are
          </p>
          <h2 className="font-display text-3xl font-semibold uppercase leading-tight text-gray-900 sm:text-4xl">
            Find your time on court.
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Send a request online; pay when you arrive.
          </p>
        </div>
        <Link
          to="/book"
          className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-md
            bg-[#A52A1A] px-6 text-sm font-semibold text-white
            transition-colors duration-150 hover:bg-[#7E2014]
            focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A52A1A]
            focus-visible:ring-offset-2"
        >
          Book a court <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

/* --- Page --- */
export default function HomePage() {
  return (
    <PublicLayout>
      <Hero />
      <Sports />
      <HowItWorks />
      <Availability />
      <Location />
      <Training />
      <CTA />
    </PublicLayout>
  );
}
