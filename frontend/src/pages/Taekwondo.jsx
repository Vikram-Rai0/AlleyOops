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

import Navbar from "../components/public/Navbar";
import Footer from "../components/public/Footer";
import TaekwondoImg from "../assets/taekwondo.jpg";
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
/*                                  COMPONENT                                 */
/* -------------------------------------------------------------------------- */

export default function Taekwondo() {
  return (
    <div className="min-h-screen bg-white text-[#191825]">
      <Navbar />

      {/* ------------------------------------------------------------------ */}
      {/* HERO                                                                */}
      {/* ------------------------------------------------------------------ */}

      <section
        aria-labelledby="taekwondo-heading"
        className="relative isolate overflow-hidden bg-[#191825] text-white"
      >
        {/* ZoomImage gives the hero background a subtle scale-in on load */}
        <ZoomImage>
          <img
            src={TaekwondoImg}
            alt="Taekwondo students training at SportZone"
            loading="eager"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover opacity-55"
          />
        </ZoomImage>

        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/55 to-black/95" />

        <div className="container-page relative py-24 sm:py-28 md:py-40">
          {/* Eyebrow fades in first */}
          <BlurReveal delay={0}>
            <span className="label-eyebrow inline-flex items-center gap-2 text-white/70">
              <Sparkles
                className="h-3.5 w-3.5 text-[#C8341A]"
                aria-hidden="true"
              />
              Kukkiwon-certified · WT style
            </span>
          </BlurReveal>

          {/* Heading follows with a short stagger */}
          <BlurReveal delay={0.1}>
            <h1
              id="taekwondo-heading"
              className="mt-4 max-w-4xl font-display text-5xl uppercase leading-[0.95] tracking-wide sm:text-6xl md:text-7xl lg:text-8xl"
            >
              Taekwondo.
              <br />
              <span className="text-[#C8341A]">Forge your spirit.</span>
            </h1>
          </BlurReveal>

          {/* Subtext */}
          <BlurReveal delay={0.2}>
            <p className="mt-6 max-w-xl text-base text-white/80 sm:text-lg">
              Train under master instructors in Kathmandu&apos;s most
              disciplined dojang.
            </p>
          </BlurReveal>

          {/* CTA buttons — MagneticButton adds the hover pull effect */}
          <BlurReveal delay={0.3}>
            <div className="mt-10 flex flex-wrap gap-4">
              <MagneticButton>
                <a
                  href="#programs"
                  className="group inline-flex items-center gap-2 rounded-md bg-[#C8341A] px-7 py-4 font-semibold text-white transition-transform duration-200 hover:bg-[#b02e17] hover:motion-safe:scale-[1.02] focus:outline-none focus:ring-2 focus:ring-[#C8341A] focus:ring-offset-2 focus:ring-offset-black"
                >
                  Explore programs
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </a>
              </MagneticButton>

              <MagneticButton>
                <a
                  href="#contact"
                  className="inline-flex items-center gap-2 rounded-md border border-white/30 bg-white/5 px-7 py-4 font-semibold text-white backdrop-blur transition-colors duration-200 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-black"
                >
                  Free trial class
                </a>
              </MagneticButton>
            </div>
          </BlurReveal>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* PILLARS                                                             */}
      {/* ------------------------------------------------------------------ */}

      <section className="container-page py-20 md:py-24">
        <BlurReveal>
          <span className="label-eyebrow">Why train with us</span>
          <h2 className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl">
            More than martial arts.
          </h2>
        </BlurReveal>

        {/* Cards stagger in one-by-one as the section scrolls into view */}
        <StaggerContainer className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <StaggerItem key={pillar.title}>
                <article className="rounded-lg border border-gray-200 bg-white p-7 shadow-sm transition-transform duration-200 hover:-translate-y-1">
                  <div className="grid h-12 w-12 place-items-center rounded-lg bg-[#C8341A]/10 text-[#C8341A]">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 font-display text-2xl">{pillar.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-gray-600">
                    {pillar.description}
                  </p>
                </article>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* PROGRAMS                                                            */}
      {/* ------------------------------------------------------------------ */}

      <section id="programs" className="bg-[#F9F8F5] py-20 md:py-24">
        <div className="container-page">
          <BlurReveal>
            <span className="label-eyebrow">Programs</span>
            <h2 className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl">
              Built for every age.
            </h2>
          </BlurReveal>

          <StaggerContainer className="mt-14 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {programs.map((program) => (
              <StaggerItem key={program.id}>
                <article className="rounded-lg border border-gray-200 bg-white p-8 shadow-sm transition-transform duration-200 hover:-translate-y-1">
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
                        className="h-4 w-4 text-[#C8341A]"
                        aria-hidden="true"
                      />
                      <span>{program.schedule}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock
                        className="h-4 w-4 text-[#C8341A]"
                        aria-hidden="true"
                      />
                      <span>{program.duration}</span>
                    </div>
                  </div>

                  <div className="mt-8 flex items-center justify-between border-t border-gray-200 pt-5">
                    <span className="font-display text-2xl text-[#C8341A]">
                      {program.price}
                    </span>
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

      {/* ------------------------------------------------------------------ */}
      {/* BELTS                                                               */}
      {/* ------------------------------------------------------------------ */}

      <section className="container-page py-20 md:py-24">
        <div className="grid gap-12 lg:grid-cols-2">
          {/* Left column slides in from the right */}
          <SlideRight>
            <div>
              <span className="label-eyebrow">The path</span>
              <h2 className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl">
                From white belt to black belt.
              </h2>

              <ul className="mt-8 space-y-4">
                {[
                  "Quarterly belt exams",
                  "Official Kukkiwon certification",
                  "Tournament participation",
                  "Free dobok on enrollment",
                ].map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-3 text-sm text-gray-700"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-600"
                      aria-hidden="true"
                    />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          </SlideRight>

          {/* Belt card scales up into view */}
          <ScaleReveal>
            <div className="rounded-lg border border-gray-200 bg-white p-8 shadow-sm">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Target
                  className="h-4 w-4 text-[#C8341A]"
                  aria-hidden="true"
                />
                Belt progression
              </div>

              {/* Belt rows stagger in once the card is revealed */}
              <StaggerContainer className="mt-6 space-y-3">
                {belts.map((belt, index) => (
                  <StaggerItem key={belt.name}>
                    <div className="flex items-center gap-4 rounded-lg border border-gray-200 bg-white px-4 py-3">
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-gray-100 text-sm font-medium">
                        {index + 1}
                      </span>
                      <div
                        className="h-2.5 flex-1 rounded-full"
                        style={{
                          backgroundColor: belt.color,
                          border: `1px solid ${belt.border}`,
                        }}
                      />
                      <span className="w-16 text-right font-display text-lg">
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

      {/* ------------------------------------------------------------------ */}
      {/* INSTRUCTORS                                                         */}
      {/* ------------------------------------------------------------------ */}

      <section className="bg-[#191825] py-20 text-white md:py-24">
        <div className="container-page">
          <BlurReveal>
            <span className="label-eyebrow text-white/60">Masters</span>
            <h2 className="mt-2 font-display text-4xl uppercase sm:text-5xl md:text-6xl">
              Train with certified masters.
            </h2>
          </BlurReveal>

          <StaggerContainer className="mt-14 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {instructors.map((instructor) => (
              <StaggerItem key={instructor.id}>
                <article className="rounded-lg border border-white/10 bg-white/5 p-7 backdrop-blur-sm">
                  <div className="grid h-14 w-14 place-items-center rounded-full bg-[#C8341A]/20 text-[#C8341A]">
                    <Award className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 font-display text-2xl">
                    {instructor.name}
                  </h3>
                  <p className="text-sm text-white/60">{instructor.role}</p>
                  <div className="mt-4 flex items-center gap-3 text-xs uppercase tracking-widest text-white/50">
                    <span>{instructor.rank}</span>
                    <span>{instructor.years}</span>
                  </div>
                </article>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* ------------------------------------------------------------------ */}
      {/* CTA                                                                 */}
      {/* ------------------------------------------------------------------ */}

      <section id="contact" className="bg-[#C8341A] text-white">
        <div className="container-page py-20 text-center">
          {/* Whole CTA block scales up as it enters the viewport */}
          <ScaleReveal>
            <h2 className="mx-auto max-w-3xl font-display text-4xl uppercase sm:text-5xl md:text-6xl lg:text-7xl">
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
                  className="inline-flex items-center gap-2 rounded-md bg-white px-8 py-4 font-semibold text-[#C8341A] transition-colors duration-200 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#C8341A]"
                >
                  Call +977 1 4001234
                </a>
              </MagneticButton>

              <MagneticButton>
                <Link
                  to="/"
                  className="inline-flex items-center gap-2 rounded-md border border-white/40 bg-white/5 px-8 py-4 font-semibold transition-colors duration-200 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#C8341A]"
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