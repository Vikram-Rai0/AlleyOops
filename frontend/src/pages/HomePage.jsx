// src/pages/HomePage.jsx
import { useState, useEffect, useCallback, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSocket } from "../hooks/useSocket";
import { format, addDays } from "date-fns";
import { publicApi } from "../api/index";
import { ArrowRight } from "lucide-react";
import Navbar from "../components/public/Navbar";
import Footer from "../components/public/Footer";
import { getDayOptions } from "../utils/dateOptions";
import { usePageVisible } from "../hooks/usePageVisible";
import FadeUp from "../components/animations/FadeUp";
import StaggerContainer from "../components/animations/StaggerContainer";
import StaggerItem from "../components/animations/StaggerItem";
import MagneticButton from "../components/animations/MagneticButton";
import ZoomImage from "../components/animations/ZoomImage";
import ScaleReveal from "../components/animations/ScaleReveal";
import BlurReveal from "../components/animations/BlurReveal";
import SlideRight from "../components/animations/SlideRight";
import { BasketballIcon, PickleballIcon, TaekwondoIcon } from "../components/ui/SportIcons";
import slide2 from "../assets/hero1.jpg";
import slide3 from "../assets/hero2.jpg";
import slide4 from "../assets/hero3.jpg";
import slide5 from "../assets/hero4.jpg";
import slide6 from "../assets/hero5.png";


const HERO_SLIDES = [
  {
    img: slide6,
    eyebrow: "SPORTZONE KATHMANDU · EST. 2018",
    headline: "BOOK YOUR\nCOURT TODAY",
    sub: "Open every day 6AM–8PM. Instant booking, confirmed within 24 hours.",
  },
  {
    img: slide2,
    eyebrow: "PREMIUM BASKETBALL",
    headline: "3×3 HALF\nCOURT RENTAL",
    sub: "Professional hoop setup, LED lighting, and a tournament-ready surface in Lazimpat.",
  },
  {
    img: slide3,
    eyebrow: "COMPETE · TRAIN · IMPROVE",
    headline: "PLAY YOUR\nBEST GAME",
    sub: "The only premium indoor court in central Kathmandu, built for players who are serious.",
  },
  {
    img: slide4,
    eyebrow: "PICKLEBALL · NOW IN KATHMANDU",
    headline: "PICKLEBALL\nIS HERE",
    sub: "Nepal's fastest-growing racquet sport. Same court, same rate. Paddles available on request.",
  },
  {
    img: slide5,
    eyebrow: "ONE COURT · TWO SPORTS",
    headline: "BASKETBALL\n& PICKLEBALL",
    sub: "One booking. One premium court. Choose your sport on the day.",
  },
];
/* ─── Hero ──────────────────────────────────────────────────── */
function Hero() {
  const [current, setCurrent] = useState(0);
  const total = HERO_SLIDES.length;

  const goTo = useCallback(
    (idx) => setCurrent(((idx % total) + total) % total),
    [total]
  );

  useEffect(() => {
    const id = setInterval(() => setCurrent((c) => (c + 1) % total), 3000);
    return () => clearInterval(id);
  }, [total]);

  return (
    <section className="relative isolate overflow-hidden text-white">
      {/* ── Keyframes ────────────────────────────────────────── */}
      <style>{`
        @keyframes hKBIn {
          from { transform: scale(1.00) translate(0px,   0px); }
          to   { transform: scale(1.10) translate(-10px, -5px); }
        }
        @keyframes hKBOut {
          from { transform: scale(1.10) translate(-10px, -5px); }
          to   { transform: scale(1.00) translate(0px,   0px); }
        }
        .hero-kb-even { animation: hKBIn  8s ease-in-out infinite alternate; }
        .hero-kb-odd  { animation: hKBOut 8s ease-in-out infinite alternate; }

        .hero-wrap {
          height: 100vh;
          height: 100svh;
          min-height: 580px;
          max-height: 920px;
        }

        @media (prefers-reduced-motion: reduce) {
          .hero-kb-even,
          .hero-kb-odd { animation: none; }
        }
      `}</style>

      {/* ── Slide stack ──────────────────────────────────────── */}
      <div className="hero-wrap relative">

        {HERO_SLIDES.map((slide, i) => (
          <div
            key={i}
            aria-hidden={i !== current}
            className="absolute inset-0 transition-opacity duration-1000 ease-in-out"
            style={{ opacity: i === current ? 1 : 0 }}
          >
            <img
              src={slide.img}
              alt={slide.eyebrow}
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : "low"}
              decoding="async"
              className={`absolute inset-0 w-full h-full object-cover object-center ${i % 2 === 0 ? "hero-kb-even" : "hero-kb-odd"
                }`}
            />
          </div>
        ))}

        {/* ── Gradient overlay ─────────────────────────────── */}
        <div className="pointer-events-none absolute inset-0 z-10">
          <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-black/10" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />
        </div>

        {/* ── Static text content ──────────────────────────── */}
        <div className="absolute inset-0 z-20 flex items-end pb-20 sm:pb-24 md:pb-28">
          <div className="container-page w-full">
            <div className="max-w-2xl">
              <span className="block font-sans text-[10px] sm:text-[11px] font-bold
                               tracking-[0.26em] uppercase text-white/50 mb-3">
                SPORTZONE KATHMANDU · EST. 2018
              </span>
              <h1
                className="font-display uppercase font-semibold leading-[0.88]
                           tracking-wide text-white mb-5 whitespace-pre-line"
                style={{ fontSize: "clamp(3.2rem, 6vw, 5.5rem)" }}
              >
                {"BOOK YOUR\nCOURT TODAY"}
              </h1>
              <p className="text-white/70 text-sm sm:text-[15px] max-w-md mb-8 leading-relaxed">
                Open every day 6AM–8PM. Instant booking, confirmed within 24 hours.
              </p>
              <div className="flex flex-wrap gap-3">
                <MagneticButton>
                  <Link
                    to="/book"
                    className="inline-flex items-center gap-2 rounded-md bg-[#C8341A]
                               px-7 py-[14px] text-sm font-semibold shadow-cta
                               transition hover:bg-[#b02e17] hover:scale-[1.02]"
                  >
                    Book a Court →
                  </Link>
                </MagneticButton>
                <a
                  href="#availability"
                  className="inline-flex items-center gap-2 rounded-md border
                             border-white/30 bg-white/5 px-7 py-[14px] text-sm
                             font-semibold text-white backdrop-blur transition
                             hover:bg-white/10"
                >
                  View live availability
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* ── Prev arrow ───────────────────────────────────── */}
        <button
          onClick={() => goTo(current - 1)}
          aria-label="Previous slide"
          className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 z-30
                     w-10 h-10 sm:w-11 sm:h-11 rounded-full
                     bg-white/10 hover:bg-white/25 border border-white/20
                     backdrop-blur-sm flex items-center justify-center text-white
                     transition-all duration-200 hover:scale-110 active:scale-95"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path d="M11 14L6 9l5-5" stroke="currentColor" strokeWidth="1.75"
              strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {/* ── Next arrow ───────────────────────────────────── */}
        <button
          onClick={() => goTo(current + 1)}
          aria-label="Next slide"
          className="absolute right-4 sm:right-6 top-1/2 -translate-y-1/2 z-30
                     w-10 h-10 sm:w-11 sm:h-11 rounded-full
                     bg-white/10 hover:bg-white/25 border border-white/20
                     backdrop-blur-sm flex items-center justify-center text-white
                     transition-all duration-200 hover:scale-110 active:scale-95"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path d="M7 4l5 5-5 5" stroke="currentColor" strokeWidth="1.75"
              strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {/* ── Dot / pill indicators ────────────────────────── */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center gap-[7px]">
          {HERO_SLIDES.map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              aria-label={`Go to slide ${i + 1}`}
              aria-current={i === current ? "true" : undefined}
              className={`rounded-full transition-all duration-300 ${i === current
                  ? "w-7 h-[5px] bg-white"
                  : "w-[5px] h-[5px] bg-white/35 hover:bg-white/60"
                }`}
            />
          ))}
        </div>

        {/* ── Slide counter (desktop only) ─────────────────── */}
        <div className="absolute top-7 right-8 z-30 hidden sm:flex items-center gap-2.5
                        text-[10px] font-bold tracking-[0.22em] text-white/40">
          <span className="text-white/90">{String(current + 1).padStart(2, "0")}</span>
          <span className="w-7 h-px bg-white/25" />
          <span>{String(total).padStart(2, "0")}</span>
        </div>
      </div>

      {/* ── Stats bar ────────────────────────────────────────── */}
      <div className="relative border-t border-white/10 bg-[#191825] backdrop-blur">
        <StaggerContainer className="container-page grid grid-cols-3 divide-x divide-white/10">
          {[
            ["1", "Courts"],
            ["6AM–8PM", "Open Daily"],
            ["2h", "Confirmation"],
          ].map(([val, label]) => (
            <StaggerItem key={label}>
              <div className="flex items-center gap-4 px-4 py-6 md:px-8">
                <div>
                  <div className="font-display text-3xl font-semibold md:text-4xl">{val}</div>
                  <div className="text-xs uppercase tracking-widest text-white/60">{label}</div>
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}

/* ─── Sports ─────────────────────────────────────────────────── */
function Sports() {
  const navigate = useNavigate();
  const sports = [
    {
      name: "Basketball",
      icon: <BasketballIcon color="#C8341A" size={44} />,
      tag: "Half_court_3x3",
      desc: "Modern 3x3 Half basketball court, professional hoop setup, LED lighting, and a tournament-ready playing surface.",
      rate: "Rs. 1,000/hr",
      color: "#C8341A",
    },
    {
      name: "Pickleball",
      icon: <PickleballIcon color="#1D7245" size={44} />,
      tag: "TRENDING",
      desc: "Same premium surface, lined for pickleball with regulation nets and paddles on request.",
      rate: "Rs. 1,000/hr",
      color: "#1D7245",
    },
  ];

  return (
    <section
      id="sports"
      className="py-20 sm:py-27 bg-[#FCFCFA] px-5 sm:px-8 lg:px-10"
    >
      <div className="max-w-[77rem] mx-auto">
        {/* Section header */}
        <FadeUp>
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10 sm:mb-12">
            <div>
              <p className="text-[12px] font-bold tracking-[0.2em] uppercase text-gray-600 mb-3">
                What we offer
              </p>
              <h2
                className="font-display font-bold uppercase leading-[0.88] text-gray-900 scale-y-110"
                style={{ fontSize: "clamp(28px,5vw,52px)" }}
              >
                Two Sports - One Best-Class Court.
              </h2>
            </div>
            <MagneticButton>
              <button
                onClick={() => navigate("/book")}
                className="self-start sm:self-auto text-[#C8341A] font-bold text-sm flex items-center gap-1.5 group"
              >
                Book now{" "}
                <span className="group-hover:translate-x-1 transition-transform">
                  →
                </span>
              </button>
            </MagneticButton>
          </div>
        </FadeUp>

        {/* Sport cards */}
        <StaggerContainer className="grid md:grid-cols-2 gap-4 sm:gap-6">
          {sports.map((s) => (
            <StaggerItem key={s.name}>
              <div
                onClick={() => navigate("/book")}
                className="group bg-white border border-gray-200 shadow-sm rounded-lg p-7 sm:p-8 cursor-pointer hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 relative overflow-hidden"
              >
                <div
                  className="absolute top-0 left-0 right-0 h-[3px] opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  style={{ background: s.color }}
                />
                <div className="flex items-start justify-between mb-5">
                  {/* <span className="mb-5 block">{s.icon}</span> */}
                  <span
                    className="text-[9px] font-semibold tracking-[0.15em] uppercase px-2.5 py-1 rounded-full"
                    style={{ background: s.color + "15", color: s.color }}
                  >
                    {s.tag}
                  </span>
                </div>
                <h3 className="font-display font-bold uppercase text-xl sm:text-2xl tracking-wide mb-3 text-gray-900">
                  {s.name}
                </h3>
                <p className="text-gray-600 text-sm leading-relaxed mb-8">
                  {s.desc}
                </p>
                <div className="flex items-center justify-between border-t border-gray-200 pt-5">
                  <span
                    className="font-display font-semibold text-lg sm:text-xl"
                    style={{ color: s.color }}
                  >
                    {s.rate}
                  </span>
                  <span className="text-sm font-bold" style={{ color: s.color }}>
                    Book now →
                  </span>
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}

/* ─── How It Works ───────────────────────────────────────────── */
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
    <section className="py-20 sm:py-28 bg-[#F9F8F5] px-5 sm:px-8 lg:px-10">
      <div className="max-w-[77rem] mx-auto">
        {/* Section header */}
        <FadeUp>
          <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-gray-600 mb-3">
            How it works
          </p>
          <h2
            className="font-display uppercase scale-y-110 font-bold text-gray-900 leading-[0.9]"
            style={{ fontSize: "clamp(26px,4vw,48px)" }}
          >
            Booking in Four Simple Steps.
          </h2>
        </FadeUp>

        {/* Steps */}
        <StaggerContainer className="grid grid-cols-2 md:grid-cols-4 gap-8 sm:gap-10 mt-10 sm:mt-15">
          {steps.map((s, i) => (
            <StaggerItem key={s.n}>
              <div className="relative">
                {i < steps.length - 1 && (
                  <div className="hidden md:block absolute top-6 left-[calc(100%+8px)] h-[1px] w-[calc(100%-16px)] bg-gray-100" />
                )}
                <p className="font-display font-black text-4xl sm:text-5xl text-[#C8341A]/20 leading-none mb-4">
                  {s.n}
                </p>
                <div className="w-6 h-[2px] bg-[#C8341A] mb-4" />
                <h3 className="font-display font-black uppercase text-lg lg:text-base tracking-wide mb-2 text-gray-900 leading-tight">
                  {s.title}
                </h3>
                <p className="text-md md:text-md text-gray-600 leading-relaxed">
                  {s.desc}
                </p>
              </div>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}

/* ─── Availability ───────────────────────────────────────────── */
function Availability() {
  const navigate = useNavigate();
  const pageVisible = usePageVisible();

  const qc = useQueryClient();
  const invalidateSlots = useCallback(() => {
    qc.invalidateQueries({ queryKey: ["publicSlots"] });
  }, [qc]);

  useSocket({
    publicSlotEvents: true,
    onSlotUpdated: invalidateSlots,
    onSlotsBatch: invalidateSlots,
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
    queryFn: () => publicApi.getSlots(),
    select: (r) => r.data.data || { today: [], tomorrow: [], day_after: [] },
    staleTime: 15_000,
    refetchInterval: pageVisible ? 45_000 : false,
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
      className="py-20 sm:py-28 bg-white px-5 sm:px-8 lg:px-10"
    >
      <div className="max-w-[77rem] mx-auto">
        {/* Section header */}
        <FadeUp>
          <div className="flex items-center gap-2.5 mb-3">
            <span className="w-2 h-2 rounded-full bg-[#C8341A] animate-pulse" />
            <p className="text-[12px] font-bold tracking-[0.2em] uppercase text-[#C8341A]">
              Live Availability
            </p>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-4">
            <h2
              className="font-display uppercase text-gray-900 font-bold scale-y-110 leading-[0.88]"
              style={{ fontSize: "clamp(26px,4.5vw,52px)" }}
            >
              Real-Time Court Schedule.
            </h2>
          </div>
          <p className="text-gray-600 text-md max-w-lg mb-8 sm:mb-10 leading-relaxed">
            One court, both sports. If a slot is taken it's unavailable for all
            sports.
          </p>
        </FadeUp>

        {/* Day picker + counts — interactive, no mount animation */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-5">
          <div className="flex gap-3">
            {dayOptions.map((d) => (
              <button
                key={d.key}
                onClick={() => setActiveDay(d.key)}
                className={`flex flex-col items-center justify-center w-16 sm:w-18 h-[74px] sm:h-[82px] rounded-md border-2 transition-all ${activeDay === d.key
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
        <ScaleReveal>
          <div className="bg-gradient-to-b from-[#FEFEFE] via-[#FAF9F7] to-[#F9F8F5] rounded-lg border border-gray-100 shadow-sm p-5 sm:p-7">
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
                <p className="text-3xl mb-3">🏀</p>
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
                        px-2 py-2.5 rounded-[10px] border transition-all duration-150 gap-1.5
                        ${booked
                          ? "border-red-100 bg-red-50/60 text-[#D33422] cursor-not-allowed"
                          : pending
                            ? "border-amber-100 bg-amber-50/40 text-[#b97106] cursor-not-allowed"
                            : available
                              ? "border-[#a8c1b4] bg-[#f6fbf8] text-[#1D7245] cursor-pointer hover:bg-[#1D7245] hover:text-white hover:border-[#1D7245] hover:-translate-y-0.5 hover:shadow-[0_6px_16px_rgba(29,114,69,0.18)] active:scale-95"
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
        </ScaleReveal>
      </div>
    </section>
  );
}

/* ─── Location ───────────────────────────────────────────────── */
function Location() {
  return (
    <section
      id="location"
      className="py-20 sm:py-28 bg-[#F9F8F5] px-5 sm:px-8 lg:px-10"
    >
      <div className="max-w-[77rem] mx-auto">
        <div className="grid md:grid-cols-2 gap-8 sm:gap-14 lg:gap-10 items-start">

          {/* Info panel slides in from the left */}
          <SlideRight>
            <div>
              <p className="text-[12px] font-bold tracking-[0.2em] uppercase text-gray-600 mb-3">
                Find us
              </p>
              <h2
                className="font-display uppercase text-gray-900 font-bold scale-y-110 mb-7 sm:mb-8 leading-[0.88]"
                style={{ fontSize: "clamp(34px,5vw,64px)" }}
              >
                Lazimpat, Kathmandu.
              </h2>
              <p className="text-gray-600 text-md leading-relaxed mb-8 max-w-md">
                Centrally located, walking distance from Lazimpat hotels. Free
                on-site parking, lockers and showers.
              </p>
              <div className="space-y-4 mb-8 md:mb-10">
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
                      className="text-[11px] font-bold text-gray-600 bg-gray-50 border border-gray-100 px-3 py-1.5 rounded-full"
                    >
                      {a}
                    </span>
                  ),
                )}
              </div>
              <MagneticButton>
                <a
                  href="https://www.google.com/maps/place/Alley+Oops/@27.7302572,85.3473209,17z"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2.5 bg-[#0d0d0d] hover:bg-[#1a1a1a] text-white text-sm font-bold px-5 py-3 rounded-lg transition-all hover:-translate-y-0.5 hover:shadow-lg"
                >
                  ↗ Get Directions
                </a>
              </MagneticButton>
            </div>
          </SlideRight>

          {/* Map zooms in from scale */}
          <ZoomImage className="rounded-lg overflow-hidden shadow-xl w-full h-[280px] sm:h-[380px] md:h-[600px] lg:h-[560px]">
            <iframe
              title="Map"
              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3531.5798060102366!2d85.3473209!3d27.7302572!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x39eb197f8d0e1c59%3A0x4548d978b797fbfc!2sAlley%20Oops!5e0!3m2!1sen!2snp!4v1778132232355!5m2!1sen!2snp"
              className="w-full h-full border-0"
              allowFullScreen
              loading="lazy"
            />
          </ZoomImage>
        </div>
      </div>
    </section>
  );
}

/* ─── Training ───────────────────────────────────────────────── */
function Training() {
  const offerings = [
    {
      name: "Basketball",
      icon: "fa-solid fa-basketball",
      color: "#C8341A",
      desc: "NBA-spec court, pro coaching, and structured programs for all ages.",
      href: "/basketball",
    },
    {
      name: "Pickleball",
      icon: "fa-solid fa-table-tennis",
      color: "#16a34a",
      desc: "Fastest-growing racquet sport. Beginner to competitive — all welcome.",
      href: "/pickleball",
    },
    {
      name: "Taekwondo",
      icon: "fa-solid fa-person-walking",
      color: "#C8341A",
      desc: "Kukkiwon-certified masters. Belt progression for kids, teens & adults.",
      href: "/taekwondo",
    },
  ];

  return (
    <section className="relative isolate overflow-hidden bg-[#191825] text-white">
      <div className="container-page py-20 md:py-28">
        {/* Header */}
        <FadeUp>
          <span className="label-eyebrow text-white/60">
            Three Sports One Destination
          </span>
          <h2 className="mt-2 font-display text-4xl md:text-5xl lg:text-6xl uppercase leading-[0.92] tracking-wide">
            Traning by <span className="text-[#C8341A]">AlleyOops</span>
          </h2>
          <p className="mt-4 max-w-xl text-white/70 text-sm leading-relaxed">
            Whether you're on the court, at the net, or on the mat — we have a
            best program for you.
          </p>
        </FadeUp>

        {/* Offering cards */}
        <StaggerContainer className="mt-12 grid sm:grid-cols-3 gap-5">
          {offerings.map((o) => (
            <StaggerItem key={o.name}>
              <Link
                to={o.href}
                className="group rounded-lg border border-white/10 bg-white/5 p-7 backdrop-blur
                           hover:bg-white/10 hover:-translate-y-1.5 transition-all duration-300 block"
              >
                {/* <span className="text-4xl mb-5 block">{o.icon}</span> */}
                <h3 className="font-display text-2xl uppercase tracking-wide mb-2">
                  {o.name}
                </h3>
                <p className="text-white/60 text-sm leading-relaxed mb-6">
                  {o.desc}
                </p>
                <span
                  className="text-sm font-bold flex items-center gap-1.5 group-hover:gap-3 transition-all"
                  style={{ color: o.color }}
                >
                  Learn more →
                </span>
              </Link>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}

/* ─── CTA ────────────────────────────────────────────────────── */
function CTA() {
  return (
    <section className="relative overflow-hidden py-20 sm:py-24 px-5 sm:px-8 lg:px-10 text-white">

      {/* ── Background video ─────────────────────────────────── */}
      <video
        autoPlay
        loop
        muted
        playsInline
        className="absolute inset-0 w-full h-full object-cover object-center"
      >
        <source src={ctaBg} type="video/mp4" />
      </video>

      {/* ── Overlays: brand-red tint + dark scrim for readability ── */}
      <div className="absolute inset-0 bg-[#C8341A]/75" />
      <div className="absolute inset-0 bg-black/30" />

      {/* ── Diagonal line texture (same as before, kept subtle) ── */}
      <div
        className="absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(45deg,#fff 0,#fff 1px,transparent 1px,transparent 40px)",
        }}
      />

      {/* ── Content ──────────────────────────────────────────── */}
      <div className="relative z-10 text-center max-w-4xl mx-auto">

        <BlurReveal>
          <h2
            className="font-display font-black uppercase text-white leading-[0.88] mb-4 sm:mb-5"
            style={{ fontSize: "clamp(34px,6vw,76px)" }}
          >
            Ready to Play? Lock in
            <br />
            Your Court Now.
          </h2>
        </BlurReveal>

        <FadeUp delay={0.2}>
          <p className="text-white/65 text-sm sm:text-[15px] mb-8 sm:mb-10 font-light">
            No deposit required. Pay cash on arrival.
          </p>
          <MagneticButton>
            <Link
              to="/book"
              className="inline-flex items-center gap-2.5 bg-white text-[#C8341A] font-black
                         px-8 sm:px-10 py-3.5 sm:py-4 rounded-lg text-sm sm:text-[15px]
                         hover:bg-red-50 transition-all hover:-translate-y-0.5
                         hover:shadow-2xl hover:shadow-black/20"
            >
              Book a Court →
            </Link>
          </MagneticButton>
        </FadeUp>

      </div>
    </section>
  );
}

/* ─── Page ───────────────────────────────────────────────────── */
export default function HomePage() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Sports />
        <HowItWorks />
        <Availability />
        <Location />
        <Training />
        <CTA />
      </main>
      <Footer />
    </>
  );
}