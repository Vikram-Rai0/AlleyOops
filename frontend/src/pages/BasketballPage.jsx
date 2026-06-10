// src/pages/BasketballPage.jsx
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
import Navbar from "../components/public/Navbar";
import Footer from "../components/public/Footer";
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

/* ─── Component ─────────────────────────────────────────────── */
export default function BasketballPage() {
  return (
    <div className="min-h-screen bg-white text-[#191825]">
      <Navbar />

      <main id="main-content">
        {/* ────────────────────────────────────────────────────── */}
        {/* HERO                                                   */}
        {/* ────────────────────────────────────────────────────── */}
        <section
          aria-labelledby="basketball-heading"
          className="relative isolate overflow-hidden bg-[#191825] text-white"
        >
          {/* Background gradient */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 80% 60% at 60% 40%, #3a1208 0%, #191825 60%, #0d0d16 100%)",
            }}
            aria-hidden="true"
          />
          {/* Subtle court-line pattern */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.04]"
            style={{
              backgroundImage:
                "repeating-linear-gradient(0deg,#fff 0,#fff 1px,transparent 1px,transparent 60px)," +
                "repeating-linear-gradient(90deg,#fff 0,#fff 1px,transparent 1px,transparent 60px)",
            }}
            aria-hidden="true"
          />
          {/* Large faded ball glow */}
          <div
            className="pointer-events-none absolute -right-20 -top-20 h-[600px] w-[600px]
                       rounded-full opacity-[0.06] blur-3xl"
            style={{ background: ACCENT }}
            aria-hidden="true"
          />

          <div className="container-page relative py-28 sm:py-32 md:py-44">
            {/* Eyebrow */}
            <BlurReveal delay={0}>
              <span className="label-eyebrow inline-flex items-center gap-2 text-white/70">
                <Sparkles
                  className="h-3.5 w-3.5 text-[#C8341A]"
                  aria-hidden="true"
                />
                NBA-spec court · Pro coaching staff
              </span>
            </BlurReveal>

            {/* Heading */}
            <BlurReveal delay={0.1}>
              <h1
                id="basketball-heading"
                className="mt-4 max-w-4xl font-display text-5xl uppercase leading-[0.92]
                           tracking-wide sm:text-6xl md:text-7xl lg:text-8xl"
              >
                Basketball.
                <br />
                <span style={{ color: ACCENT }}>Train like a pro.</span>
              </h1>
            </BlurReveal>

            {/* Subtext */}
            <BlurReveal delay={0.2}>
              <p className="mt-6 max-w-xl text-base text-white/80 sm:text-lg">
                Kathmandu&apos;s most advanced basketball program — from first
                dribbles to professional-level conditioning.
              </p>
            </BlurReveal>

            {/* CTA */}
            <BlurReveal delay={0.3}>
              <div className="mt-10 flex flex-wrap gap-4">
                <MagneticButton>
                  <a
                    href="#programs"
                    className="group inline-flex items-center gap-2 rounded-md px-7 py-4
                               font-semibold text-white transition-transform duration-200
                               hover:motion-safe:scale-[1.02]
                               focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-black"
                    style={{ background: ACCENT }}
                  >
                    View programs
                    <ArrowRight
                      className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </a>
                </MagneticButton>
              </div>
            </BlurReveal>
          </div>

          {/* Stat strip */}
          <div className="relative border-t border-white/10 bg-[#191825]/60 backdrop-blur">
            <StaggerContainer className="container-page grid grid-cols-3 divide-x divide-white/10">
              {[
                ["3", "Training Levels"],
                ["NBA-Spec", "Court"],
                ["1,600+", "Lux Lighting"],
              ].map(([val, label]) => (
                <StaggerItem key={label}>
                  <div className="flex items-center gap-4 px-4 py-6 md:px-8">
                    <div>
                      <div className="font-display text-2xl font-semibold md:text-3xl">
                        {val}
                      </div>
                      <div className="text-xs uppercase tracking-widest text-white/60">
                        {label}
                      </div>
                    </div>
                  </div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>

        {/* ────────────────────────────────────────────────────── */}
        {/* PILLARS                                                */}
        {/* ────────────────────────────────────────────────────── */}
        <section aria-labelledby="pillars-heading" className="container-page py-20 md:py-24">
          <BlurReveal>
            <span className="label-eyebrow">Why train with us</span>
            <h2 id="pillars-heading" className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl">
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
              <h2 id="programs-heading" className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl">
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
            {/* Left: text + features list slides in */}
            <SlideRight>
              <div>
                <span className="label-eyebrow">The court</span>
                <h2 id="court-heading" className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl">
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

            {/* Right: stat grid scales up, items stagger inside */}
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
              <h2 id="coaches-heading" className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl">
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
              <h2 id="cta-heading" className="mx-auto max-w-3xl font-display text-4xl uppercase sm:text-5xl md:text-6xl lg:text-7xl">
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
                    className="inline-flex items-center gap-2 rounded-md bg-white px-8 py-4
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
                    className="inline-flex items-center gap-2 rounded-md border border-white/40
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

      <Footer />
    </div>
  );
}