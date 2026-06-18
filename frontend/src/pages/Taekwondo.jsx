import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Award,
  Shield,
  Zap,
  Calendar,
  Clock,
  CheckCircle2,
  Sparkles,
  Target,
  Heart,
  Trophy,
} from "lucide-react";

import PublicLayout from "../layouts/PublicLayout";
import { PiMedalMilitaryLight } from "react-icons/pi";
import { LiaUserNinjaSolid } from "react-icons/lia";

import StaggerContainer from "../components/animations/StaggerContainer";
import StaggerItem from "../components/animations/StaggerItem";
import MagneticButton from "../components/animations/MagneticButton";
import ZoomImage from "../components/animations/ZoomImage";
import ScaleReveal from "../components/animations/ScaleReveal";
import BlurReveal from "../components/animations/BlurReveal";
import SlideRight from "../components/animations/SlideRight";

/* -------------------------------------------------------------------------- */
/*                                   DATA                                     */
/* -------------------------------------------------------------------------- */

// Add your actual taekwondo webp slide images in /public/
const TKD_SLIDES = [
  { img: "/t1.webp" },
  { img: "/t2.webp" },
  { img: "/t3.webp" },
];

const pillars = [
  {
    icon: Shield,
    title: "Discipline",
    description:
      "Build mental focus and respect through structured traditional practice.",
  },
  {
    icon: Zap,
    title: "Power & Speed",
    description: "Explosive kicks, fast footwork, and athletic conditioning.",
  },
  {
    icon: Heart,
    title: "Confidence",
    description:
      "Self-defense skills that translate to real-world self-belief.",
  },
  {
    icon: Trophy,
    title: "Competition Ready",
    description: "Pathway from beginner forms to WT-style sparring.",
  },
];

const ACCENT = "#C8341A";

const programs = [
  {
    id: 1,
    tag: "Ages 5–9",
    title: "Little Tigers",
    icon: "🥋",
    description: "Playful introduction to balance, coordination, and respect.",
    schedule: "Mon · Wed · Fri · 4:30 – 5:30 PM",
    duration: "60 min sessions",
    price: "Rs. 4,600/month",
  },
  {
    id: 2,
    tag: "Ages 10–15",
    title: "Junior Warriors",
    icon: <LiaUserNinjaSolid style={{ color: ACCENT }} />,
    description: "Forms, sparring, and full kicking curriculum.",
    schedule: "Mon · Wed · Fri · 5:30 – 7:00 PM",
    duration: "90 min sessions",
    price: "Rs. 5,600/month",
  },
  {
    id: 3,
    tag: "Ages 16+",
    title: "Adult Black Belt Track",
    icon: <PiMedalMilitaryLight style={{ color: ACCENT }} />,
    description: "Advanced sparring and conditioning.",
    schedule: "Tue · Thu · Sat · 6:30 – 8:00 PM",
    duration: "90 min sessions",
    price: "Rs. 6,600/month",
  },
];

const belts = [
  { name: "White", color: "#FFFFFF", border: "#d1d5db" },
  { name: "Yellow", color: "#EAB308", border: "#EAB308" },
  { name: "Green", color: "#16a34a", border: "#16a34a" },
  { name: "Blue", color: "#2563EB", border: "#2563EB" },
  { name: "Red", color: "#DC2626", border: "#DC2626" },
  { name: "Black", color: "#111827", border: "#111827" },
];

const instructors = [
  {
    id: 1,
    name: "Master Rajan Shrestha",
    rank: "5th Dan Kukkiwon",
    years: "18 yrs",
    role: "Head Instructor",
  },
  {
    id: 2,
    name: "Sabin Tamang",
    rank: "3rd Dan",
    years: "9 yrs",
    role: "Junior & Sparring Coach",
  },
  {
    id: 3,
    name: "Anjali Gurung",
    rank: "2nd Dan",
    years: "6 yrs",
    role: "Little Tigers Lead",
  },
];

/* -------------------------------------------------------------------------- */
/*                          HERO SLIDER (mirrors HomePage)                    */
/* -------------------------------------------------------------------------- */

function TaekwondoHero() {
  const [current, setCurrent] = useState(0);
  const total = TKD_SLIDES.length;

  const goTo = useCallback(
    (idx) => setCurrent(((idx % total) + total) % total),
    [total],
  );

  // Auto-advance every 3 s — identical to HomePage Hero
  useEffect(() => {
    const id = setInterval(() => setCurrent((c) => (c + 1) % total), 3000);
    return () => clearInterval(id);
  }, [total]);

  return (
    <section
      aria-labelledby="taekwondo-heading"
      className="relative isolate overflow-hidden text-white"
    >
      {/* Ken-Burns keyframes — copied 1-to-1 from HomePage */}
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

        .tkd-hero-wrap {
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

      {/* Slide stack */}
      <div className="tkd-hero-wrap relative">
        {TKD_SLIDES.map((slide, i) => (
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
              className={`absolute inset-0 w-full h-full object-cover object-center ${i % 2 === 0 ? "hero-kb-even" : "hero-kb-odd"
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
                  Kukkiwon-certified · WT style
                </span>
              </BlurReveal>

              <BlurReveal delay={0.1}>
                <h1
                  id="taekwondo-heading"
                  className="font-display uppercase font-semibold leading-[0.88]
                             tracking-wide text-white mb-5 whitespace-pre-line"
                  style={{ fontSize: "clamp(3.2rem, 6vw, 5.5rem)" }}
                >
                  {"TAEKWONDO.\nFORGE YOUR SPIRIT."}
                </h1>
              </BlurReveal>

              <BlurReveal delay={0.2}>
                <p className="text-white/70 text-sm sm:text-[15px] max-w-md mb-8
                              leading-relaxed mx-auto sm:mx-0">
                  Train under master instructors in Kathmandu&apos;s most
                  disciplined dojang.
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
                    Free trial class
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
          {TKD_SLIDES.map((_, i) => (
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

      {/* Stats bar — mirrors HomePage's dark stats bar */}
      <div className="relative border-t border-white/10 bg-[#191825] backdrop-blur">
        <StaggerContainer className="container-page grid grid-cols-3 divide-x divide-white/10">
          {[
            ["3", "Programs"],
            ["6AM–8PM", "Open Daily"],
            ["Kukkiwon", "Certified"],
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

/* -------------------------------------------------------------------------- */
/*                                  PAGE                                      */
/* -------------------------------------------------------------------------- */

export default function Taekwondo() {
  return (
    <PublicLayout darkHero>
      <div className="min-h-screen bg-white text-[#191825]">

        {/* HERO — full slider matching HomePage */}
        <TaekwondoHero />

        {/* PILLARS */}
        <section className="container-page py-16 md:py-24">
          <BlurReveal>
            <span className="label-eyebrow block text-center sm:text-left">Why train with us</span>
            <h2 className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl text-center sm:text-left font-semibold">
              More than martial arts.
            </h2>
          </BlurReveal>

          <StaggerContainer className="mt-10 sm:mt-12 grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            {pillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <StaggerItem key={pillar.title}>
                  <article className="rounded-lg border border-gray-200 bg-white p-5 sm:p-7 shadow-sm transition-transform duration-200 hover:-translate-y-1">
                    <div className="grid h-11 w-11 sm:h-12 sm:w-12 place-items-center rounded-lg bg-[#C8341A]/10 text-[#C8341A]">
                      <Icon className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 sm:mt-5 font-display text-xl sm:text-2xl">{pillar.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-gray-600">{pillar.description}</p>
                  </article>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </section>

        {/* PROGRAMS */}
        <section id="programs" className="bg-[#F9F8F5] py-16 md:py-24">
          <div className="container-page">
            <BlurReveal>
              <span className="label-eyebrow block text-center sm:text-left">Programs</span>
              <h2 className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl text-center sm:text-left font-semibold">
                Built for every age.
              </h2>
            </BlurReveal>

            <StaggerContainer className="mt-10 sm:mt-14 grid gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
              {programs.map((program) => (
                <StaggerItem key={program.id}>
                  <article className="rounded-lg border border-gray-200 bg-white p-5 sm:p-8 shadow-sm transition-transform duration-200 hover:-translate-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-3xl sm:text-4xl" aria-hidden="true">{program.icon}</span>
                      <span className="rounded-full border border-gray-200 px-3 py-1 text-[10px] font-bold uppercase tracking-wide">
                        {program.tag}
                      </span>
                    </div>
                    <h3 className="mt-5 sm:mt-6 font-display text-2xl sm:text-3xl">{program.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-gray-600">{program.description}</p>
                    <div className="mt-5 sm:mt-6 space-y-3 text-sm text-gray-700">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 flex-shrink-0 text-[#C8341A]" aria-hidden="true" />
                        <span>{program.schedule}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 flex-shrink-0 text-[#C8341A]" aria-hidden="true" />
                        <span>{program.duration}</span>
                      </div>
                    </div>
                    <div className="mt-6 sm:mt-8 flex items-center justify-between border-t border-gray-200 pt-4 sm:pt-5">
                      <span className="font-display text-xl sm:text-2xl text-[#C8341A]">{program.price}</span>
                      <MagneticButton>
                        <a
                          href="#contact"
                          className="text-sm font-semibold transition-colors duration-200 hover:text-[#C8341A] focus:outline-none focus:text-[#C8341A]"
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

        {/* BELTS */}
        <section className="container-page py-16 md:py-24">
          <div className="grid gap-10 sm:gap-12 lg:grid-cols-2">
            <SlideRight>
              <div className="text-center sm:text-left">
                <span className="label-eyebrow block">The path</span>
                <h2 className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl font-semibold">
                  From white belt to black belt.
                </h2>
                <ul className="mt-6 sm:mt-8 space-y-3 sm:space-y-4 inline-block text-left">
                  {[
                    "Quarterly belt exams",
                    "Official Kukkiwon certification",
                    "Tournament participation",
                    "Free dobok on enrollment",
                  ].map((feature) => (
                    <li key={feature} className="flex items-start gap-3 text-sm text-gray-700">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-600" aria-hidden="true" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </SlideRight>

            <ScaleReveal>
              <div className="rounded-lg border border-gray-200 bg-white p-5 sm:p-8 shadow-sm">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Target className="h-4 w-4 text-[#C8341A]" aria-hidden="true" />
                  Belt progression
                </div>
                <StaggerContainer className="mt-5 sm:mt-6 space-y-2 sm:space-y-3">
                  {belts.map((belt, index) => (
                    <StaggerItem key={belt.name}>
                      <div className="flex items-center gap-3 sm:gap-4 rounded-lg border border-gray-200 bg-white px-3 sm:px-4 py-2.5 sm:py-3">
                        <span className="grid h-7 w-7 sm:h-8 sm:w-8 flex-shrink-0 place-items-center rounded-full bg-gray-100 text-sm font-medium">
                          {index + 1}
                        </span>
                        <div
                          className="h-2.5 flex-1 rounded-full"
                          style={{ backgroundColor: belt.color, border: `1px solid ${belt.border}` }}
                        />
                        <span className="w-14 sm:w-16 text-right font-display text-base sm:text-lg">
                          {belt.name}
                        </span>
                      </div>
                    </StaggerItem>
                  ))}
                </StaggerContainer>
              </div>
            </ScaleReveal>
          </div>
        </section>

        {/* INSTRUCTORS */}
        <section className="bg-[#191825] py-16 text-white md:py-24">
          <div className="container-page">
            <BlurReveal>
              <span className="label-eyebrow block text-center sm:text-left text-white/60">Masters</span>
              <h2 className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl text-center sm:text-left font-semibold">
                Train with certified masters.
              </h2>
            </BlurReveal>
            <StaggerContainer className="mt-10 sm:mt-14 grid gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
              {instructors.map((instructor) => (
                <StaggerItem key={instructor.id}>
                  <article className="rounded-lg border border-white/10 bg-white/5 p-5 sm:p-7 backdrop-blur-sm">
                    <div className="grid h-12 w-12 sm:h-14 sm:w-14 place-items-center rounded-full bg-[#C8341A]/20 text-[#C8341A]">
                      <Award className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 sm:mt-5 font-display text-xl sm:text-2xl">{instructor.name}</h3>
                    <p className="text-sm text-white/60">{instructor.role}</p>
                    <div className="mt-3 sm:mt-4 flex items-center gap-3 text-xs uppercase tracking-widest text-white/50">
                      <span>{instructor.rank}</span>
                      <span>·</span>
                      <span>{instructor.years}</span>
                    </div>
                  </article>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </section>

        {/* CTA */}
        <section id="contact" className="bg-[#C8341A] text-white">
          <div className="container-page py-16 sm:py-20 text-center">
            <ScaleReveal>
              <h2 className="mx-auto max-w-3xl font-display text-4xl uppercase sm:text-5xl md:text-6xl lg:text-7xl font-semibold">
                Your first class is on us.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-white/85">
                Walk in for a free trial class.
              </p>
            </ScaleReveal>
            <BlurReveal delay={0.15}>
              <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                <MagneticButton>
                  <a
                    href="tel:+97714001234"
                    className="inline-flex items-center justify-center gap-2 rounded-3xl sm:rounded-3xl bg-white w-64 sm:w-auto px-8 py-4 font-semibold text-[#C8341A] transition-colors duration-200 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#C8341A]"
                  >
                    Call +977 1 4001234
                  </a>
                </MagneticButton>
                <MagneticButton>
                  <Link
                    to="/"
                    className="inline-flex items-center justify-center gap-2 rounded-3xl sm:rounded-3xl border border-white/40 bg-white/5 w-64 sm:w-auto px-8 py-4 font-semibold transition-colors duration-200 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#C8341A]"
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