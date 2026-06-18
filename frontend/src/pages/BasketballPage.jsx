// src/pages/BasketballPage.jsx
import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Zap,
  Users,
  Target,
  Trophy,
  Calendar,
  Clock,
  CheckCircle2,
  Sparkles,
  Star,
} from "lucide-react";
import PublicLayout from "../layouts/PublicLayout";
import { CiTrophy, CiStar } from "react-icons/ci";
import { PiBasketballLight } from "react-icons/pi";

import StaggerContainer from "../components/animations/StaggerContainer";
import StaggerItem from "../components/animations/StaggerItem";
import MagneticButton from "../components/animations/MagneticButton";
import ScaleReveal from "../components/animations/ScaleReveal";
import BlurReveal from "../components/animations/BlurReveal";
import SlideRight from "../components/animations/SlideRight";

/* ─── Brand accent ──────────────────────────────────────────── */
const ACCENT = "#C8341A";

/* ─── Hero slides ────────────────────────────────────────────── */
// Add your actual basketball webp slide images in /public/
const BB_SLIDES = [
  { img: "/b1.webp" },
  { img: "/b2.webp" },
  { img: "/b3.webp" },
];

/* ─── Data ───────────────────────────────────────────────────── */
const pillars = [
  {
    icon: Zap,
    title: "Speed & Agility",
    description:
      "Cone drills, ladder work, and explosive first-step training that translates directly to game speed.",
  },
  {
    icon: Target,
    title: "Skill Refinement",
    description:
      "Handles, shooting mechanics, court vision, and off-ball movement broken down to first principles.",
  },
  {
    icon: Users,
    title: "Team IQ",
    description:
      "Pick-and-roll reads, defensive rotations, and the unseen plays that win close games.",
  },
  {
    icon: Trophy,
    title: "Competitive Play",
    description:
      "Regular scrimmages, round-robins, and structured league play across all levels.",
  },
];

const programs = [
  {
    id: 1,
    tag: "Ages 6–11",
    title: "Mini Ballers",
    icon: <PiBasketballLight style={{ color: ACCENT }} />,
    description:
      "Dribbling fundamentals, layups, and joyful introduction to basketball IQ.",
    schedule: "Sat · Sun · 9:00 – 10:30 AM",
    duration: "90 min sessions",
    price: "Rs. 4,000/month",
  },
  {
    id: 2,
    tag: "Ages 12–17",
    title: "Rising Stars",
    icon: <CiStar style={{ color: ACCENT }} />,
    description:
      "Position-specific skills, competitive scrimmages, and physical conditioning.",
    schedule: "Mon · Wed · Fri · 4:00 – 6:00 PM",
    duration: "2 hr sessions",
    price: "Rs. 5,600/month",
  },
  {
    id: 3,
    tag: "Ages 18+",
    title: "Pro Performance",
    icon: <CiTrophy style={{ color: ACCENT }} />,
    description:
      "Film study, advanced analytics, and elite conditioning for serious players.",
    schedule: "Tue · Thu · Sat · 7:00 – 9:00 PM",
    duration: "2 hr sessions",
    price: "Rs. 7,000/month",
  },
];

const courtFeatures = [
  "NBA-regulation 28 × 15 m hardwood surface",
  "Cushioned acrylic flooring — joint-friendly",
  "Pro Spalding backboards & breakaway rims",
  "Full LED lighting at 1,600+ lux",
  "Shot clock & scoreboard",
  "Air-conditioned facility",
];

const coaches = [
  {
    id: 1,
    name: "Coach Suraj Malla",
    credential: "Ex-NBA G-League Scout",
    years: "14 yrs",
    role: "Head Coach",
  },
  {
    id: 2,
    name: "Prakash Tamang",
    credential: "Nepal National Team '19–22",
    years: "10 yrs",
    role: "Skills & Shooting Coach",
  },
  {
    id: 3,
    name: "Binita Rai",
    credential: "FIBA Level 2 Certified",
    years: "7 yrs",
    role: "Youth Development Lead",
  },
];

/* -------------------------------------------------------------------------- */
/*                         HERO SLIDER (mirrors TaekwondoPage)                */
/* -------------------------------------------------------------------------- */

function BasketballHero() {
  const [current, setCurrent] = useState(0);
  const total = BB_SLIDES.length;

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
  <section aria-labelledby="basketball-heading" className="relative isolate overflow-hidden text-white w-full">

      {/* Ken-Burns keyframes */}
      <style>{`
        @keyframes bbKBIn {
          from { transform: scale(1.00) translate(0px,   0px); }
          to   { transform: scale(1.10) translate(-10px, -5px); }
        }
        @keyframes bbKBOut {
          from { transform: scale(1.10) translate(-10px, -5px); }
          to   { transform: scale(1.00) translate(0px,   0px); }
        }
        .bb-kb-even { animation: bbKBIn  8s ease-in-out infinite alternate; }
        .bb-kb-odd  { animation: bbKBOut 8s ease-in-out infinite alternate; }

        .bb-hero-wrap {
          height: 100vh;
          height: 100svh;
          min-height: 580px;
          max-height: 920px;
        }

        @media (prefers-reduced-motion: reduce) {
          .bb-kb-even,
          .bb-kb-odd { animation: none; }
        }
      `}</style>

      {/* Slide stack */}
      <div className="bb-hero-wrap relative">
        {BB_SLIDES.map((slide, i) => (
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
              className={`absolute inset-0 w-full h-full object-cover object-center ${i % 2 === 0 ? "bb-kb-even" : "bb-kb-odd"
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
                    className="inline h-3 w-3 text-[#C8341A] mr-1.5"
                    aria-hidden="true"
                  />
                  NBA-spec court · Pro coaching staff
                </span>
              </BlurReveal>

              <BlurReveal delay={0.1}>
                <h1
                  id="basketball-heading"
                  className="font-display uppercase font-semibold leading-[0.88]
                             tracking-wide text-white mb-5 whitespace-pre-line"
                  style={{ fontSize: "clamp(3.2rem, 6vw, 5.5rem)" }}
                >
                  {"BASKETBALL.\nTRAIN LIKE A PRO."}
                </h1>
              </BlurReveal>

              <BlurReveal delay={0.2}>
                <p className="text-white/70 text-sm sm:text-[15px] max-w-md mb-8
                              leading-relaxed mx-auto sm:mx-0">
                  Kathmandu&apos;s most advanced basketball program — from first
                  dribbles to professional-level conditioning.
                </p>
              </BlurReveal>

              <BlurReveal delay={0.3}>
                <div className="flex flex-wrap gap-3 justify-center sm:justify-start">
                  <MagneticButton>
                    <a
                      href="#programs"
                      className="group inline-flex items-center justify-center gap-2
                                 rounded-3xl sm:rounded-3xl bg-[#C8341A]
                                 w-64 sm:w-auto px-7 py-[14px] text-sm font-semibold
                                 shadow-cta transition hover:bg-[#b02e17] hover:scale-[1.02]
                                 focus:outline-none focus:ring-2 focus:ring-[#C8341A]
                                 focus:ring-offset-2 focus:ring-offset-black"
                    >
                      View programs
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
                    Free trial session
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
          {BB_SLIDES.map((_, i) => (
            <button
              key={i}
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
            ["3", "Training Levels"],
            ["NBA-Spec", "Court"],
            ["1,600+", "Lux Lighting"],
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
export default function BasketballPage() {
  return (
    <PublicLayout darkHero>
      <div className="min-h-screen bg-white text-[#191825]">

        <main id="main-content">
          {/* HERO — full slider matching TaekwondoPage */}
          <BasketballHero />

          {/* ────────────────────────────────────────────────────── */}
          {/* PILLARS                                                */}
          {/* ────────────────────────────────────────────────────── */}
          <section aria-labelledby="pillars-heading" className="container-page py-20 md:py-24">
            <BlurReveal>
              <span className="label-eyebrow">Why train with us</span>
              <h2 id="pillars-heading" className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl font-semibold">
                More than just hoops.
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
                        style={{ background: ACCENT + "18", color: ACCENT }}
                      >
                        <Icon className="h-6 w-6" aria-hidden="true" />
                      </div>
                      <h3 className="mt-5 font-display text-2xl">{p.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-gray-600">
                        {p.description}
                      </p>
                    </article>
                  </StaggerItem>
                );
              })}
            </StaggerContainer>
          </section>

          {/* ────────────────────────────────────────────────────── */}
          {/* PROGRAMS                                               */}
          {/* ────────────────────────────────────────────────────── */}
          <section id="programs" aria-labelledby="programs-heading" className="bg-[#F9F8F5] py-20 md:py-24">
            <div className="container-page">
              <BlurReveal>
                <span className="label-eyebrow">Programs</span>
                <h2 id="programs-heading" className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl font-semibold">
                  Built for every level.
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
                            aria-label={`Enroll in ${program.title}`}
                            className="inline-flex items-center gap-1 text-sm font-semibold
                                       transition-colors duration-200 hover:opacity-70"
                            style={{ color: ACCENT }}
                          >
                            Enroll
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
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
          {/* COURT FEATURES                                         */}
          {/* ────────────────────────────────────────────────────── */}
          <section aria-labelledby="court-heading" className="container-page py-20 md:py-24">
            <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
              <SlideRight>
                <div>
                  <span className="label-eyebrow">The court</span>
                  <h2 id="court-heading" className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl font-semibold  ">
                    Professional-grade. Always.
                  </h2>
                  <p className="mt-4 max-w-md text-gray-600 leading-relaxed">
                    We invested in the same surfaces and equipment used by
                    professional teams so you can train without compromise.
                  </p>

                  <ul className="mt-8 space-y-4">
                    {courtFeatures.map((f) => (
                      <li
                        key={f}
                        className="flex items-start gap-3 text-sm text-gray-700"
                      >
                        <CheckCircle2
                          className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-600"
                          aria-hidden="true"
                        />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </SlideRight>

              <ScaleReveal>
                <StaggerContainer className="grid grid-cols-2 gap-4">
                  {[
                    { k: "28m", l: "Court length" },
                    { k: "15m", l: "Court width" },
                    { k: "6.75m", l: "3-point arc" },
                    { k: "1,600+", l: "Lux lighting" },
                  ].map((s) => (
                    <StaggerItem key={s.l}>
                      <div
                        className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm
                                   transition-transform duration-200 hover:-translate-y-1"
                      >
                        <div
                          className="font-display text-4xl tracking-wide"
                          style={{ color: ACCENT }}
                        >
                          {s.k}
                        </div>
                        <div className="mt-1 text-xs uppercase tracking-widest text-gray-600">
                          {s.l}
                        </div>
                      </div>
                    </StaggerItem>
                  ))}
                </StaggerContainer>
              </ScaleReveal>
            </div>
          </section>

          {/* ────────────────────────────────────────────────────── */}
          {/* COACHES                                                */}
          {/* ────────────────────────────────────────────────────── */}
          <section aria-labelledby="coaches-heading" className="bg-[#191825] py-20 text-white md:py-24">
            <div className="container-page">
              <BlurReveal>
                <span className="label-eyebrow text-white/75">Coaching staff</span>
                <h2 id="coaches-heading" className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl font-semibold">
                  Coached by the best.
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
                      <p className="text-sm text-white/75">{c.role}</p>
                      <div className="mt-4 flex items-center gap-3 text-xs uppercase tracking-widest text-white/60">
                        <span>{c.credential}</span>
                        <span aria-hidden="true">·</span>
                        <span>{c.years}</span>
                      </div>
                    </article>
                  </StaggerItem>
                ))}
              </StaggerContainer>
            </div>
          </section>

          {/* ────────────────────────────────────────────────────── */}
          {/* CTA                                                    */}
          {/* ────────────────────────────────────────────────────── */}
          <section id="contact" aria-labelledby="cta-heading" style={{ background: ACCENT }} className="text-white">
            <div className="container-page py-20 text-center">
              <ScaleReveal>
                <h2 id="cta-heading" className="mx-auto max-w-3xl font-display text-4xl uppercase sm:text-5xl md:text-6xl font-semibold lg:text-7xl">
                  Your first session is free.
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-white/85">
                  Drop in for a complimentary trial at any skill level — no
                  experience needed.
                </p>
              </ScaleReveal>

              <BlurReveal delay={0.15}>
                <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                  <MagneticButton>
                    <a
                      href="tel:+97714001234"
                      aria-label="Call us at +977 1 4001234"
                      className="inline-flex items-center gap-2 rounded-3xl bg-white px-8 py-4
                                 font-semibold text-[#C8341A] transition-colors duration-200
                                 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-white
                                 focus:ring-offset-2 focus:ring-offset-[#C8341A]"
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
        </main>

      </div>
    </PublicLayout>
  );
}