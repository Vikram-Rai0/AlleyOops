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
  Target,
  Heart,
  Trophy,
} from "lucide-react";

import PublicLayout from "../layouts/PublicLayout";
import { PiMedalMilitaryLight } from "react-icons/pi";
import { LiaUserNinjaSolid } from "react-icons/lia";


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
      {/* Hero height */}
      <style>{`
        .sport-hero-wrap {
          height: 100vh;
          height: 100svh;
          min-height: 580px;
          max-height: 920px;
        }
      `}</style>

{/* Slide stack */}
      <div className="sport-hero-wrap relative">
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
              className="absolute inset-0 w-full h-full object-cover object-center"
            />
          </div>
        ))}

        <div
          className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-[#191825]/90 via-[#191825]/35 to-[#191825]/20"
          aria-hidden="true"
        />

        {/* Text content */}
        <div className="absolute inset-0 z-20 flex items-center pb-35 sm:pb-34 md:pb-38">
          <div className="container-page w-full">
            <div className="max-w-2xl mx-auto sm:mx-0 text-center sm:text-left">

              
                <span
                  className="block font-sans text-[10px] sm:text-[11px] font-bold
                             tracking-[0.26em] uppercase text-white/70 mb-3"
                >
                  Kukkiwon-certified · WT style
                </span>
              

              
                <h1
                  id="taekwondo-heading"
                  className="font-display uppercase font-semibold leading-[0.88]
                             tracking-wide text-white mb-5 whitespace-pre-line"
                  style={{ fontSize: "clamp(3.2rem, 6vw, 5.5rem)" }}
                >
                  {"TAEKWONDO.\nFORGE YOUR SPIRIT."}
                </h1>
              

              
                <p className="text-white/70 text-sm sm:text-[15px] max-w-md mb-8
                              leading-relaxed mx-auto sm:mx-0">
                  Train under master instructors in Kathmandu&apos;s most
                  disciplined dojang.
                </p>
              

              
                <div className="flex flex-wrap gap-3 justify-center sm:justify-start">
                  
                    <a
                      href="#programs"
                      className="group inline-flex items-center justify-center gap-2
                                 rounded-md bg-[#C8341A]
                                 w-64 sm:w-auto px-7 py-[14px] text-sm font-semibold
                                 shadow-cta transition hover:bg-[#b02e17]
                                 focus:outline-none focus:ring-2 focus:ring-[#C8341A]
                                 focus:ring-offset-2 focus:ring-offset-black"
                    >
                      Explore programs
                      <ArrowRight
                        className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </a>
                  

                  <a
                    href="#contact"
                    className="inline-flex items-center justify-center gap-2
                               rounded-md border border-white/30
                               bg-white/5 w-64 sm:w-auto px-7 py-[14px] text-sm
                               font-semibold text-white transition
                               hover:bg-white/10
                               focus:outline-none focus:ring-2 focus:ring-white
                               focus:ring-offset-2 focus:ring-offset-black"
                  >
                    Free trial class
                  </a>
                </div>
              
            </div>
          </div>
        </div>

        {/* Prev arrow */}
        <button
          onClick={() => goTo(current - 1)}
          aria-label="Previous slide"
          className="absolute left-4 sm:left-6 top-1/2 -translate-y-1/2 z-30
                     w-10 h-10 sm:w-11 sm:h-11 rounded-full
                     bg-black/35 hover:bg-black/50 border border-white/20 flex items-center justify-center text-white
                     transition-colors duration-200"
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
                     bg-black/35 hover:bg-black/50 border border-white/20 flex items-center justify-center text-white
                     transition-colors duration-200"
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
      <div className="relative border-t border-white/10 bg-[#191825]">
        <div className="mx-auto grid w-full max-w-5xl grid-cols-3 divide-x divide-white/10 px-4 sm:px-6 lg:px-8">
          {[
            ["3", "Programs"],
            ["6AM–8PM", "Open Daily"],
            ["Kukkiwon", "Certified"],
          ].map(([val, label]) => (
              <div className="min-w-0 px-2 py-5 text-left sm:px-4 md:py-6">
                <div className="whitespace-nowrap font-display text-xl font-semibold sm:text-2xl md:text-3xl">{val}</div>
                <div className="text-[9px] uppercase tracking-widest text-white/75 sm:text-xs">{label}</div>
              </div>
          ))}
        </div>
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
          
            <span className="label-eyebrow block text-center sm:text-left">Why train with us</span>
            <h2 className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl text-center sm:text-left font-semibold">
              More than martial arts.
            </h2>
          

          
            <div className="mx-auto mt-8 grid max-w-6xl grid-cols-1 items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {pillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                
                  <article className="h-full rounded-lg border border-gray-200 bg-white p-5 sm:p-6 shadow-sm transition-transform duration-200 hover:-translate-y-1">
                    <div className="grid h-11 w-11 sm:h-12 sm:w-12 place-items-center rounded-lg bg-[#C8341A]/10 text-[#C8341A]">
                      <Icon className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 sm:mt-5 font-display text-xl sm:text-2xl">{pillar.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-gray-600">{pillar.description}</p>
                  </article>
                
              );
            })}
            </div>
          
        </section>

        {/* PROGRAMS */}
        <section id="programs" className="bg-[#F9F8F5] py-16 md:py-24">
          <div className="container-page">
            
              <span className="label-eyebrow block text-center sm:text-left">Programs</span>
              <h2 className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl text-center sm:text-left font-semibold">
                Built for every age.
              </h2>
            

            
              <div className="mt-8 grid grid-cols-1 items-stretch gap-5 md:grid-cols-2 xl:grid-cols-3">
              {programs.map((program) => (
                
                  <article className="flex h-full min-w-0 flex-col gap-4 rounded-lg border border-gray-200 bg-white p-5 shadow-sm transition-transform duration-200 hover:-translate-y-1 sm:p-6">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-3xl sm:text-4xl" aria-hidden="true">{program.icon}</span>
                      <span className="rounded-full border border-gray-200 px-3 py-1 text-[10px] font-bold uppercase tracking-wide">
                        {program.tag}
                      </span>
                    </div>
                    <h3 className="font-display text-2xl sm:text-3xl">{program.title}</h3>
                    <p className="text-sm leading-relaxed text-gray-600">{program.description}</p>
                    <div className="space-y-3 text-sm text-gray-700">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 flex-shrink-0 text-[#C8341A]" aria-hidden="true" />
                        <span>{program.schedule}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 flex-shrink-0 text-[#C8341A]" aria-hidden="true" />
                        <span>{program.duration}</span>
                      </div>
                    </div>
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 pt-4">
                      <span className="font-display text-xl sm:text-2xl text-[#C8341A]">{program.price}</span>
                      
                        <a
                          href="#contact"
                          className="text-sm font-semibold transition-colors duration-200 hover:text-[#C8341A] focus:outline-none focus:text-[#C8341A]"
                        >
                          Enroll →
                        </a>
                      
                    </div>
                  </article>
                
              ))}
              </div>
            
          </div>
        </section>

        {/* BELTS */}
        <section className="container-page py-16 md:py-24">
          <div className="grid gap-10 sm:gap-12 lg:grid-cols-2">
            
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
            

            
              <div className="rounded-lg border border-gray-200 bg-white p-5 sm:p-8 shadow-sm">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Target className="h-4 w-4 text-[#C8341A]" aria-hidden="true" />
                  Belt progression
                </div>
                
                  {belts.map((belt, index) => (
                    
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
                    
                  ))}
                
              </div>
            
          </div>
        </section>

        {/* INSTRUCTORS */}
        <section className="bg-[#191825] py-16 text-white md:py-24">
          <div className="container-page">
            
              <span className="label-eyebrow block text-center sm:text-left text-white/60">Masters</span>
              <h2 className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl text-center sm:text-left font-semibold">
                Train with certified masters.
              </h2>
            
            <div className="mx-auto mt-8 grid max-w-5xl grid-cols-1 items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {instructors.map((instructor) => (
                
                  <article className="h-full min-w-0 rounded-lg border border-white/10 bg-white/5 p-5 sm:p-6">
                    <div className="grid h-12 w-12 sm:h-14 sm:w-14 place-items-center rounded-full bg-[#C8341A]/20 text-[#C8341A]">
                      <Award className="h-6 w-6 sm:h-7 sm:w-7" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 sm:mt-5 font-display text-xl sm:text-2xl">{instructor.name}</h3>
                    <p className="text-sm text-white/60">{instructor.role}</p>
                    <div className="mt-3 sm:mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs uppercase tracking-widest text-white/50">
                      <span>{instructor.rank}</span>
                      <span>·</span>
                      <span>{instructor.years}</span>
                    </div>
                  </article>
                
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section id="contact" className="bg-[#C8341A] text-white">
          <div className="container-page py-16 sm:py-20 text-center">
            
              <h2 className="mx-auto max-w-3xl font-display text-4xl uppercase sm:text-5xl md:text-6xl lg:text-7xl font-semibold">
                Your first class is on us.
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-white/85">
                Walk in for a free trial class.
              </p>
            
            
              <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
                
                  <a
                    href="tel:+97714001234"
                    className="inline-flex items-center justify-center gap-2 rounded-md bg-white w-64 sm:w-auto px-8 py-4 font-semibold text-[#C8341A] transition-colors duration-200 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#C8341A]"
                  >
                    Call +977 1 4001234
                  </a>
                
                
                  <Link
                    to="/"
                    className="inline-flex items-center justify-center gap-2 rounded-md border border-white/40 bg-white/5 w-64 sm:w-auto px-8 py-4 font-semibold transition-colors duration-200 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#C8341A]"
                  >
                    Back to home
                  </Link>
                
              </div>
            
          </div>
        </section>

      </div>
    </PublicLayout>
  );
}