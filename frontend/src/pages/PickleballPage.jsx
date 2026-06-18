// src/pages/PickleballPage.jsx
import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Zap,
  Heart,
  Users,
  Trophy,
  Calendar,
  Clock,
  CheckCircle2,
  Sparkles,
  Star,
  Activity,
} from "lucide-react";
import PublicLayout from "../layouts/PublicLayout";
import { FaMedal } from "react-icons/fa";

import StaggerContainer from "../components/animations/StaggerContainer";
import StaggerItem from "../components/animations/StaggerItem";
import MagneticButton from "../components/animations/MagneticButton";
import ScaleReveal from "../components/animations/ScaleReveal";
import BlurReveal from "../components/animations/BlurReveal";
import SlideRight from "../components/animations/SlideRight";

/* ─── Brand accent ───────────────────────────────────────────── */
const ACCENT = "#1D7245";
const ACCENT_DARK = "#15803d";
const ACCENT_LIGHT = "#16a34a18";

/* ─── Hero slides ────────────────────────────────────────────── */
// Add your actual pickleball webp slide images in /public/
const PB_SLIDES = [
  { img: "/p1.webp" },
  { img: "/p2.webp" },
  { img: "/p3.webp" },
];

/* ─── Data ───────────────────────────────────────────────────── */
const pillars = [
  {
    icon: Zap,
    title: "Quick to Learn",
    description:
      "Most new players rally comfortably within their very first session — the rules are simple, the payoff is immediate.",
  },
  {
    icon: Heart,
    title: "Low Impact",
    description:
      "Smaller court, underhand serve, and slower ball make it kinder on knees and shoulders than tennis.",
  },
  {
    icon: Users,
    title: "Social by Nature",
    description:
      "Doubles format builds team chemistry fast. Our regular mixers are the best place to make new friends.",
  },
  {
    icon: Trophy,
    title: "Competitive Ceiling",
    description:
      "Once you&apos;re hooked, structured play, strategy clinics, and local tournaments await.",
  },
];

const programs = [
  {
    id: 1,
    tag: "Complete Beginners",
    title: "Rally Starters",
    icon: "🏓",
    description:
      "Rules, scoring, grip, and serve fundamentals. Walk in knowing nothing, leave able to rally.",
    schedule: "Sat · Sun · 8:00 – 9:30 AM",
    duration: "90 min sessions",
    price: "Rs. 3,600/month",
  },
  {
    id: 2,
    tag: "3.0 – 3.5 Level",
    title: "Dink & Drive",
    icon: "⚡",
    description:
      "Third-shot drops, transition zone play, stacking strategy, and poach drills.",
    schedule: "Mon · Wed · 5:00 – 6:30 PM",
    duration: "90 min sessions",
    price: "Rs. 5,000/month",
  },
  {
    id: 3,
    tag: "4.0+ Level",
    title: "Competition Ready",
    icon: <FaMedal />,
    description:
      "Advanced speed-up sequences, reset mechanics, video review, and tournament prep.",
    schedule: "Tue · Thu · Sat · 7:00 – 9:00 PM",
    duration: "2 hr sessions",
    price: "Rs. 6,600/month",
  },
];

const equipment = [
  "Selkirk & JOOLA loaner paddles (all levels)",
  "Regulation outdoor & indoor balls available",
  "Proper net height 34″ centre — always checked",
  "Non-marking court shoes available for rent",
  "Ball hoppers & targets for solo drilling",
  "Video analysis station (Competition level)",
];

const coaches = [
  {
    id: 1,
    name: "Coach Priya Adhikari",
    credential: "IPTPA Certified Instructor",
    years: "8 yrs",
    role: "Head Pickleball Coach",
  },
  {
    id: 2,
    name: "Niroj Shrestha",
    credential: "Nepal Open Runner-up '23",
    years: "6 yrs",
    role: "Competitive & Strategy Coach",
  },
  {
    id: 3,
    name: "Laxmi Thapa",
    credential: "USAPA Level 2 Certified",
    years: "5 yrs",
    role: "Beginner & Youth Lead",
  },
];

const ratings = [
  {
    level: "2.0",
    label: "Beginner",
    desc: "Just learning the rules and basic rallying.",
  },
  {
    level: "3.0",
    label: "Recreational",
    desc: "Can sustain rallies, working on consistency.",
  },
  {
    level: "3.5",
    label: "Intermediate",
    desc: "Developing dink game and court positioning.",
  },
  {
    level: "4.0",
    label: "Advanced",
    desc: "Speed-ups, resets, and tournament-ready strategy.",
  },
  {
    level: "4.5+",
    label: "Elite",
    desc: "Open competitive play and national events.",
  },
];

/* -------------------------------------------------------------------------- */
/*                         HERO SLIDER (mirrors TaekwondoPage)                */
/* -------------------------------------------------------------------------- */

function PickleballHero() {
  const [current, setCurrent] = useState(0);
  const total = PB_SLIDES.length;

  const goTo = useCallback(
    (idx) => setCurrent(((idx % total) + total) % total),
    [total],
  );

  // Auto-advance every 3 s
  useEffect(() => {
    const id = setInterval(() => setCurrent((c) => (c + 1) % total), 3000);
    return () => clearInterval(id);
  }, [total]);

  return (
    <section
      aria-labelledby="pickleball-heading"
      className="relative isolate overflow-hidden text-white"
    >
      {/* Ken-Burns keyframes */}
      <style>{`
        @keyframes pbKBIn {
          from { transform: scale(1.00) translate(0px,   0px); }
          to   { transform: scale(1.10) translate(-10px, -5px); }
        }
        @keyframes pbKBOut {
          from { transform: scale(1.10) translate(-10px, -5px); }
          to   { transform: scale(1.00) translate(0px,   0px); }
        }
        .pb-kb-even { animation: pbKBIn  8s ease-in-out infinite alternate; }
        .pb-kb-odd  { animation: pbKBOut 8s ease-in-out infinite alternate; }

        .pb-hero-wrap {
          height: 100vh;
          height: 100svh;
          min-height: 580px;
          max-height: 920px;
        }

        @media (prefers-reduced-motion: reduce) {
          .pb-kb-even,
          .pb-kb-odd { animation: none; }
        }
      `}</style>

      {/* Slide stack */}
      <div className="pb-hero-wrap relative">
        {PB_SLIDES.map((slide, i) => (
          <div
            key={i}
            aria-hidden={i !== current}
            className="absolute inset-0 transition-opacity duration-1000 ease-in-out"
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
              className={`absolute inset-0 w-full h-full object-cover object-center ${
                i % 2 === 0 ? "pb-kb-even" : "pb-kb-odd"
              }`}
            />
          </div>
        ))}

        {/* Gradient overlay — same dual-gradient as HomePage */}
        <div className="pointer-events-none absolute inset-0 z-10">
          <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-black/10" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />
        </div>

        {/* Text content */}
        <div className="absolute inset-0 z-20 flex items-center pb-35 sm:pb-34 md:pb-38">
          <div className="container-page w-full">
            <div className="max-w-2xl mx-auto sm:mx-0 text-center sm:text-left">

              <BlurReveal delay={0}>
                <span
                  className="block font-sans text-[10px] sm:text-[11px] font-bold
                             tracking-[0.26em] uppercase text-white/70 mb-3"
                >
                  <Sparkles
                    className="inline h-3 w-3 mr-1.5"
                    style={{ color: ACCENT }}
                    aria-hidden="true"
                  />
                  Fastest-growing racquet sport · All ages welcome
                </span>
              </BlurReveal>

              <BlurReveal delay={0.1}>
                <h1
                  id="pickleball-heading"
                  className="font-display uppercase font-semibold leading-[0.88]
                             tracking-wide text-white mb-5 whitespace-pre-line"
                  style={{ fontSize: "clamp(3.2rem, 6vw, 5.5rem)" }}
                >
                  {"PICKLEBALL.\nGET ADDICTED."}
                </h1>
              </BlurReveal>

              <BlurReveal delay={0.2}>
                <p className="text-white/70 text-sm sm:text-[15px] max-w-md mb-8
                              leading-relaxed mx-auto sm:mx-0">
                  Kathmandu&apos;s dedicated pickleball program — structured
                  coaching, open mixers, and competitive play for every rating level.
                </p>
              </BlurReveal>

              <BlurReveal delay={0.3}>
                <div className="flex flex-wrap gap-3 justify-center sm:justify-start">
                  <MagneticButton>
                    <a
                      href="#programs"
                      className="group inline-flex items-center justify-center gap-2
                                 rounded-3xl sm:rounded-3xl
                                 w-64 sm:w-auto px-7 py-[14px] text-sm font-semibold
                                 shadow-cta transition hover:scale-[1.02]
                                 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-black"
                      style={{ background: ACCENT }}
                    >
                      Explore programs
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </a>
                  </MagneticButton>

                  <a
                    href="#contact"
                    className="inline-flex items-center justify-center gap-2
                               rounded-3xl sm:rounded-3xl border border-white/30
                               bg-white/5 w-64 sm:w-auto px-7 py-[14px] text-sm
                               font-semibold text-white backdrop-blur transition
                               hover:bg-white/10
                               focus:outline-none focus:ring-2 focus:ring-white
                               focus:ring-offset-2 focus:ring-offset-black"
                  >
                    Join a mixer
                  </a>
                </div>
              </BlurReveal>
            </div>
          </div>
        </div>

        {/* Prev arrow */}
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

        {/* Next arrow */}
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

        {/* Dot / pill indicators — 44 px tap area trick */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center gap-[7px]">
          {PB_SLIDES.map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              aria-label={`Go to slide ${i + 1}`}
              aria-current={i === current ? "true" : undefined}
              className="p-[19px] -m-[19px] rounded-full flex items-center justify-center"
            >
              <span
                className={`block rounded-full transition-all duration-300 ${
                  i === current
                    ? "w-7 h-[5px] bg-white"
                    : "w-[5px] h-[5px] bg-white/35 hover:bg-white/60"
                }`}
              />
            </button>
          ))}
        </div>

        {/* Slide counter — desktop only */}
        <div
          className="absolute top-7 right-8 z-30 hidden sm:flex items-center gap-2.5
                     text-[10px] font-bold tracking-[0.22em] text-white/60"
        >
          <span className="text-white/90">{String(current + 1).padStart(2, "0")}</span>
          <span className="w-7 h-px bg-white/25" />
          <span>{String(total).padStart(2, "0")}</span>
        </div>
      </div>

      {/* Stats bar — mirrors TaekwondoPage's dark stats bar */}
      <div className="relative border-t border-white/10 bg-[#191825] backdrop-blur">
        <StaggerContainer className="container-page grid grid-cols-3 divide-x divide-white/10">
          {[
            ["5+",      "Skill Levels"],
            ["All Ages","Welcome"],
            ["Open",    "Mixers Weekly"],
          ].map(([val, label]) => (
            <StaggerItem key={label}>
              <div className="flex items-center gap-4 px-4 py-6 md:px-8">
                <div>
                  <div className="font-display text-2xl font-semibold md:text-3xl">{val}</div>
                  <div className="text-xs uppercase tracking-widest text-white/75">{label}</div>
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </div>
    </section>
  );
}

/* ─── Component ─────────────────────────────────────────────── */
export default function PickleballPage() {
  return (
    <PublicLayout darkHero>
      <div className="min-h-screen bg-white text-[#191825]">

        {/* HERO — full slider matching TaekwondoPage */}
        <PickleballHero />

        {/* ────────────────────────────────────────────────────── */}
        {/* WHY PICKLEBALL                                         */}
        {/* ────────────────────────────────────────────────────── */}
        <section className="container-page py-20 md:py-24">
          <BlurReveal>
            <span className="label-eyebrow">Why pickleball</span>
            <h2 className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl font-semibold leading-[0.88] ">
              Small court. Big fun.
            </h2>
          </BlurReveal>

          <StaggerContainer className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {pillars.map((p) => {
              const Icon = p.icon;
              return (
                <StaggerItem key={p.title}>
                  <article
                    className="rounded-lg border border-gray-200 bg-white p-7 shadow-sm
                               transition-transform duration-200 hover:-translate-y-1"
                  >
                    <div
                      className="grid h-12 w-12 place-items-center rounded-lg"
                      style={{ background: ACCENT_LIGHT, color: ACCENT }}
                    >
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <h3 className="mt-5 font-display text-2xl">{p.title}</h3>
                    <p
                      className="mt-2 text-sm leading-relaxed text-gray-600"
                      dangerouslySetInnerHTML={{ __html: p.description }}
                    />
                  </article>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </section>

        {/* ────────────────────────────────────────────────────── */}
        {/* PROGRAMS                                               */}
        {/* ────────────────────────────────────────────────────── */}
        <section id="programs" className="bg-[#F9F8F5] py-20 md:py-24">
          <div className="container-page">
            <BlurReveal>
              <span className="label-eyebrow">Programs</span>
              <h2 className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl font-semibold">
                Your level, your pace.
              </h2>
            </BlurReveal>

            <StaggerContainer className="mt-14 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {programs.map((program) => (
                <StaggerItem key={program.id}>
                  <article
                    className="rounded-lg border border-gray-200 bg-white p-8 shadow-sm
                               transition-transform duration-200 hover:-translate-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-4xl" aria-hidden="true">
                        {program.icon}
                      </span>
                      <span className="rounded-full border border-gray-200 px-3 py-1 text-[10px] font-bold uppercase tracking-wide">
                        {program.tag}
                      </span>
                    </div>

                    <h3 className="mt-6 font-display text-3xl">
                      {program.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-gray-600">
                      {program.description}
                    </p>

                    <div className="mt-6 space-y-3 text-sm text-gray-700">
                      <div className="flex items-center gap-2">
                        <Calendar
                          className="h-4 w-4"
                          style={{ color: ACCENT }}
                          aria-hidden="true"
                        />
                        <span>{program.schedule}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock
                          className="h-4 w-4"
                          style={{ color: ACCENT }}
                          aria-hidden="true"
                        />
                        <span>{program.duration}</span>
                      </div>
                    </div>

                    <div className="mt-8 flex items-center justify-between border-t border-gray-200 pt-5">
                      <span
                        className="font-display text-2xl"
                        style={{ color: ACCENT }}
                      >
                        {program.price}
                      </span>
                      <MagneticButton>
                        <a
                          href="#contact"
                          className="text-sm font-semibold transition-colors duration-200 hover:opacity-70"
                          style={{ color: ACCENT }}
                        >
                          Enroll →
                        </a>
                      </MagneticButton>
                    </div>
                  </article>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>

        {/* ────────────────────────────────────────────────────── */}
        {/* SKILL PATH + EQUIPMENT                                 */}
        {/* ────────────────────────────────────────────────────── */}
        <section className="container-page py-20 md:py-24">
          <div className="grid gap-12 lg:grid-cols-2">

            {/* Skill rating ladder */}
            <SlideRight>
              <div>
                <span className="label-eyebrow">The path</span>
                <h2 className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl font-semibold">
                  Know your rating.
                </h2>
                <p className="mt-4 max-w-md text-gray-600 leading-relaxed">
                  Pickleball uses a numeric rating system. Our coaches assess you
                  on day one and place you in the right group — no ego, just fast
                  progress.
                </p>

                <StaggerContainer className="mt-8 space-y-3">
                  {ratings.map((r, i) => (
                    <StaggerItem key={r.level}>
                      <div
                        className="flex items-center gap-4 rounded-lg border border-gray-200
                                   bg-white px-4 py-3.5 transition-transform duration-150 hover:-translate-y-0.5"
                      >
                        <span
                          className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-full
                                     font-display text-sm font-bold"
                          style={{ background: ACCENT_LIGHT, color: ACCENT }}
                        >
                          {r.level}
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm">{r.label}</p>
                          <p className="text-xs text-gray-600 truncate">{r.desc}</p>
                        </div>
                        {i === 0 && (
                          <span
                            className="ml-auto rounded-full px-2.5 py-0.5 text-[10px] font-bold
                                       uppercase tracking-wide"
                            style={{ background: ACCENT_LIGHT, color: ACCENT }}
                          >
                            Start here
                          </span>
                        )}
                      </div>
                    </StaggerItem>
                  ))}
                </StaggerContainer>
              </div>
            </SlideRight>

            {/* Equipment card */}
            <ScaleReveal>
              <div className="rounded-lg border border-gray-200 bg-[#F9F8F5] p-8">
                <div className="flex items-center gap-2 text-sm text-gray-600 mb-6">
                  <Activity
                    className="h-4 w-4"
                    style={{ color: ACCENT }}
                    aria-hidden="true"
                  />
                  Equipment provided
                </div>

                <h3 className="font-display text-3xl mb-2">
                  Everything you need — included.
                </h3>
                <p className="text-sm text-gray-600 mb-8 leading-relaxed">
                  Show up in athletic wear. We handle the rest.
                </p>

                <ul className="space-y-4">
                  {equipment.map((e) => (
                    <li key={e} className="flex items-start gap-3 text-sm text-gray-700">
                      <CheckCircle2
                        className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-600"
                        aria-hidden="true"
                      />
                      <span>{e}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </ScaleReveal>
          </div>
        </section>

        {/* ────────────────────────────────────────────────────── */}
        {/* COACHES                                                */}
        {/* ────────────────────────────────────────────────────── */}
        <section className="bg-[#191825] py-20 text-white md:py-24">
          <div className="container-page">
            <BlurReveal>
              <span className="label-eyebrow text-white/60">Coaching staff</span>
              <h2 className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl font-semibold">
                Certified. Passionate. Here for you.
              </h2>
            </BlurReveal>

            <StaggerContainer className="mt-14 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {coaches.map((c) => (
                <StaggerItem key={c.id}>
                  <article
                    className="rounded-lg border border-white/10 bg-white/5 p-7 backdrop-blur-sm
                               transition-transform duration-200 hover:-translate-y-1"
                  >
                    <div
                      className="grid h-14 w-14 place-items-center rounded-full"
                      style={{ background: ACCENT + "25", color: ACCENT }}
                    >
                      <Star className="h-7 w-7" aria-hidden="true" />
                    </div>
                    <h3 className="mt-5 font-display text-2xl">{c.name}</h3>
                    <p className="text-sm text-white/60">{c.role}</p>
                    <div className="mt-4 flex items-center gap-3 text-xs uppercase tracking-widest text-white/50">
                      <span>{c.credential}</span>
                      <span>·</span>
                      <span>{c.years}</span>
                    </div>
                  </article>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>

        {/* ────────────────────────────────────────────────────── */}
        {/* OPEN MIXER CTA STRIP                                   */}
        {/* ────────────────────────────────────────────────────── */}
        <section className="border-y border-gray-100 bg-white py-10">
          <ScaleReveal>
            <div className="container-page flex flex-col items-center justify-between gap-6 sm:flex-row">
              <div>
                <p className="label-eyebrow">Open mixer</p>
                <h3 className="mt-1 font-display text-2xl uppercase sm:text-3xl">
                  Every Sunday 10AM – 12PM
                </h3>
                <p className="mt-1 text-sm text-gray-600">
                  Drop-in doubles for all ratings. Rs. 600 per person — paddles
                  included.
                </p>
              </div>
              <MagneticButton>
                <a
                  href="tel:+97714001234"
                  className="inline-flex items-center gap-2 rounded-md bg-white px-8 py-4
                             font-semibold border border-gray-200 transition-colors duration-200
                             hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2"
                  style={{ color: ACCENT }}
                >
                  Call +977 1 4001234
                </a>
              </MagneticButton>
            </div>
          </ScaleReveal>
        </section>

        {/* ────────────────────────────────────────────────────── */}
        {/* CTA                                                    */}
        {/* ────────────────────────────────────────────────────── */}
        <section id="contact" style={{ background: ACCENT }} className="text-white">
          <div className="container-page py-20 text-center">
            <ScaleReveal>
              <h2 className="mx-auto max-w-3xl font-display text-4xl uppercase sm:text-5xl md:text-6xl lg:text-7xl">
                Your first rally is on us.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-white/85">
                Walk in for a free beginner session — no racquet, no experience
                needed.
              </p>
            </ScaleReveal>

            <BlurReveal delay={0.15}>
              <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                <MagneticButton>
                  <a
                    href="tel:+97714001234"
                    className="inline-flex items-center gap-2 rounded-3xl bg-white px-8 py-4
                               font-semibold transition-colors duration-200 hover:bg-green-50
                               focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2"
                    style={{ color: ACCENT }}
                  >
                    Call +977 1 4001234
                  </a>
                </MagneticButton>

                <MagneticButton>
                  <Link
                    to="/"
                    className="inline-flex items-center gap-2 rounded-3xl border border-white/40
                               bg-white/5 px-8 py-4 font-semibold transition-colors duration-200
                               hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white
                               focus:ring-offset-2"
                  >
                    Back to home
                  </Link>
                </MagneticButton>
              </div>
            </BlurReveal>
          </div>
        </section>

      </div>
    </PublicLayout>
  );
}