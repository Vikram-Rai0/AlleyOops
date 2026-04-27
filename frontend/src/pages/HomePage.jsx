import { Link } from "react-router-dom";

const SPORTS = [
  {
    slug: "basketball",
    emoji: "🏀",
    name: "Basketball",
    desc: "Regulation FIBA-spec multi-purpose court with cushioned acrylic surface, professional hoops, and full floodlighting.",
    rate: "RS. 1,500",
    tag: "Bookable",
    iconBg: "#FFF3E0",
  },
  {
    slug: "pickleball",
    emoji: "🏓",
    name: "Pickleball",
    desc: "Premium surface lined for pickleball with regulation nets. Suitable for beginners to advanced players.",
    rate: "RS. 900",
    tag: "Bookable",
    iconBg: "#E8F5E9",
  },
  {
    slug: "taekwondo",
    emoji: "🥋",
    name: "Taekwondo",
    desc: "Fully matted training area with experienced instructors. Group and private sessions available.",
    rate: "Contact",
    tag: "Contact Us",
    iconBg: "#E3F2FD",
  },
];

const STEPS = [
  {
    n: "01",
    title: "Choose a sport",
    desc: "Select your preferred sport and court.",
  },
  {
    n: "02",
    title: "Pick your slot",
    desc: "Choose a convenient date and time.",
  },
  {
    n: "03",
    title: "Submit request",
    desc: "Enter your details and confirm booking.",
  },
  {
    n: "04",
    title: "Show up & play",
    desc: "Pay on arrival and enjoy your game.",
  },
];

export default function HomePage() {
  return (
    <div className="bg-white">

      {/* HERO */}
      <section className="relative min-h-screen flex items-center bg-[var(--black)]">
        <div className="relative z-10 max-w-[1200px] mx-auto px-6 pt-28 pb-20 w-full">

          <p className="text-xs uppercase text-red-400 mb-4">
            SportZone · Premium Sports Facility
          </p>

          <h1 className="text-6xl font-bold text-white mb-6 max-w-xl">
            BOOK YOUR COURT <span className="text-red-500">TODAY</span>
          </h1>

          <p className="text-white/60 mb-10 max-w-md">
            Professional courts. Easy booking. Play anytime.
          </p>

          <div className="flex gap-4 flex-wrap">
            <Link
              to="/book-court"
              className="bg-red-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-red-500"
            >
              Book Now
            </Link>

            <Link
              to="/availability"
              className="border border-white/20 text-white px-6 py-3 rounded-lg"
            >
              View Availability
            </Link>
          </div>
        </div>
      </section>

      {/* SPORTS */}
      <section className="py-20 px-6 bg-gray-50">
        <div className="max-w-[1200px] mx-auto">
          <h2 className="text-4xl font-bold mb-10">Our Sports</h2>

          <div className="grid md:grid-cols-3 gap-6">
            {SPORTS.map((s) => (
              <div key={s.slug} className="bg-white rounded-xl shadow-sm p-6">
                <div
                  className="w-14 h-14 flex items-center justify-center text-2xl rounded-lg mb-4"
                  style={{ background: s.iconBg }}
                >
                  {s.emoji}
                </div>

                <h3 className="text-xl font-semibold mb-2">{s.name}</h3>
                <p className="text-sm text-gray-600 mb-4">{s.desc}</p>

                <div className="flex justify-between items-center">
                  <span className="text-red-600 font-bold">
                    {s.rate}
                    {s.rate !== "Contact" && <span className="text-sm text-gray-500"> /hr</span>}
                  </span>

                  <Link
                    to={s.slug !== "taekwondo" ? "/book-court" : "/contact"}
                    className="text-sm font-semibold text-black hover:text-red-600"
                  >
                    {s.slug !== "taekwondo" ? "Book" : "Contact"}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* STEPS */}
      <section className="py-20 px-6">
        <div className="max-w-[1200px] mx-auto">
          <h2 className="text-4xl font-bold mb-10">How It Works</h2>

          <div className="grid md:grid-cols-4 gap-6">
            {STEPS.map((s) => (
              <div key={s.n}>
                <p className="text-2xl font-bold text-red-600 mb-2">{s.n}</p>
                <p className="font-semibold mb-2">{s.title}</p>
                <p className="text-sm text-gray-600">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 text-center bg-black text-white">
        <h2 className="text-4xl font-bold mb-4">Ready to Play?</h2>
        <p className="text-white/60 mb-8">
          Book your court now and start playing.
        </p>

        <Link
          to="/book-court"
          className="bg-red-600 px-8 py-3 rounded-lg font-semibold hover:bg-red-500"
        >
          Book a Court
        </Link>
      </section>
    </div>
  );
}