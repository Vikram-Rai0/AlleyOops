// src/pages/PickleballPage.jsx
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
import Navbar from "../components/public/Navbar";
import Footer from "../components/public/Footer";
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

/* ─── Component ─────────────────────────────────────────────── */
export default function PickleballPage() {
  return (
    <div className="min-h-screen bg-white text-[#191825]">
      <Navbar />

      {/* ────────────────────────────────────────────────────── */}
      {/* HERO                                                   */}
      {/* ────────────────────────────────────────────────────── */}
      <section
        aria-labelledby="pickleball-heading"
        className="relative isolate overflow-hidden bg-[#191825] text-white"
      >
        {/* Deep green-tinted radial background */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 80% 60% at 55% 35%, #052e16 0%, #191825 55%, #0d0d16 100%)",
          }}
          aria-hidden="true"
        />
        {/* Grid overlay */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg,#fff 0,#fff 1px,transparent 1px,transparent 50px)," +
              "repeating-linear-gradient(90deg,#fff 0,#fff 1px,transparent 1px,transparent 50px)",
          }}
          aria-hidden="true"
        />
        {/* Soft green glow */}
        <div
          className="pointer-events-none absolute -left-24 top-10 h-[460px] w-[460px]
                     rounded-full opacity-[0.08] blur-3xl"
          style={{ background: ACCENT }}
          aria-hidden="true"
        />

        <div className="container-page relative py-28 sm:py-32 md:py-44">
          {/* Eyebrow */}
          <BlurReveal delay={0}>
            <span className="label-eyebrow inline-flex items-center gap-2 text-white/70">
              <Sparkles
                className="h-3.5 w-3.5"
                style={{ color: ACCENT }}
                aria-hidden="true"
              />
              Fastest-growing racquet sport · All ages welcome
            </span>
          </BlurReveal>

          {/* Heading */}
          <BlurReveal delay={0.1}>
            <h1
              id="pickleball-heading"
              className="mt-4 max-w-4xl font-display text-5xl uppercase leading-[0.92]
                         tracking-wide sm:text-6xl md:text-7xl lg:text-8xl"
            >
              Pickleball.
              <br />
              <span style={{ color: ACCENT }}>Get addicted.</span>
            </h1>
          </BlurReveal>

          {/* Subtext */}
          <BlurReveal delay={0.2}>
            <p className="mt-6 max-w-xl text-base text-white/80 sm:text-lg">
              Kathmandu&apos;s dedicated pickleball program — structured
              coaching, open mixers, and competitive play for every rating level.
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
                  Explore programs
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </a>
              </MagneticButton>
            </div>
          </BlurReveal>
        </div>

        {/* Stat strip — items stagger in as a row */}
        <div className="relative border-t border-white/10 bg-[#191825]/60 backdrop-blur">
          <StaggerContainer className="container-page grid grid-cols-3 divide-x divide-white/10">
            {[
              ["5+", "Skill Levels"],
              ["All Ages", "Welcome"],
              ["Open", "Mixers Weekly"],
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
      {/* WHY PICKLEBALL                                         */}
      {/* ────────────────────────────────────────────────────── */}
      <section className="container-page py-20 md:py-24">
        <BlurReveal>
          <span className="label-eyebrow">Why pickleball</span>
          <h2 className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl">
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
            <h2 className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl">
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

          {/* Skill rating ladder slides in from right */}
          <SlideRight>
            <div>
              <span className="label-eyebrow">The path</span>
              <h2 className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl">
                Know your rating.
              </h2>
              <p className="mt-4 max-w-md text-gray-600 leading-relaxed">
                Pickleball uses a numeric rating system. Our coaches assess you
                on day one and place you in the right group — no ego, just fast
                progress.
              </p>

              {/* Rows stagger in under the sliding column */}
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

          {/* Equipment card scales up */}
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
            <h2 className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl">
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
                  className="inline-flex items-center gap-2 rounded-md bg-white px-8 py-4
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

      <Footer />
    </div>
  );
}