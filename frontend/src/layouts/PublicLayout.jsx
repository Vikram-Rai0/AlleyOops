import { useState, } from 'react';
import { Link, NavLink, } from 'react-router-dom';

const NAV_LINKS = [
    { to: '/', label: 'Home', end: true },
    { to: '/about', label: 'About', end: true },
    { to: '/sports', label: 'Sports', end: false },
    { to: '/book-court', label: 'Book Court', end: true },
    { to: '/contact', label: 'Contact', end: true },
];

function Navbar() {
    const [menuOpen, setMenuOpen] = useState(false);

    // Close mobile menu on route change


    return (
        <nav className="bg-brand-900 text-white shadow-lg" role="navigation" aria-label="Main navigation">
            <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
                <Link to="/" className="font-display text-2xl font-bold tracking-wide">
                    SPORT<span className="text-brand-500">ZONE</span>
                </Link>

                <div className="hidden md:flex items-center gap-6 text-sm font-medium">
                    {NAV_LINKS.map(({ to, label, end }) => (
                        <NavLink
                            key={to}
                            to={to}
                            end={end}
                            className={({ isActive }) =>
                                isActive
                                    ? 'text-brand-500 font-semibold'
                                    : 'text-slate-300 hover:text-white transition-colors'
                            }
                        >
                            {label}
                        </NavLink>
                    ))}
                    <Link
                        to="/book-court"
                        onClick={() => setMenuOpen(false)}
                        className="bg-brand-500 text-white text-center py-2 rounded-lg font-semibold mt-1"
                    >
                        Book Now
                    </Link>
                </div>

                <button
                    type="button"
                    className="md:hidden p-1"
                    onClick={() => setMenuOpen((v) => !v)}
                    aria-expanded={menuOpen}
                    aria-controls="mobile-menu"
                    aria-label="Toggle navigation menu"
                >
                    <div className="space-y-1.5">
                        <span className={`block w-6 h-0.5 bg-white transition-all duration-200 ${menuOpen ? 'rotate-45 translate-y-2' : ''}`} />
                        <span className={`block w-6 h-0.5 bg-white transition-all duration-200 ${menuOpen ? 'opacity-0' : ''}`} />
                        <span className={`block w-6 h-0.5 bg-white transition-all duration-200 ${menuOpen ? '-rotate-45 -translate-y-2' : ''}`} />
                    </div>
                </button>
            </div>

            {menuOpen && (
                <div id="mobile-menu" className="md:hidden px-4 pb-4 flex flex-col gap-3 text-sm border-t border-brand-700 pt-3">
                    {NAV_LINKS.map(({ to, label, end }) => (
                        <NavLink
                            key={to}
                            to={to}
                            end={end}
                            onClick={() => setMenuOpen(false)} // ✅ FIX
                            className={({ isActive }) =>
                                `py-1 ${isActive ? 'text-brand-500 font-semibold' : 'text-slate-300'}`
                            }
                        >
                            {label}
                        </NavLink>
                    ))}

                    <Link
                        to="/book-court"
                        onClick={() => setMenuOpen(false)} // ✅ FIX
                        className="bg-brand-500 text-white text-center py-2 rounded-lg font-semibold mt-1"
                    >
                        Book Now
                    </Link>
                </div>
            )}
        </nav>
    );
}

function Footer() {
    return (
        <footer className="bg-brand-900 text-slate-400 mt-20 py-10" role="contentinfo">
            <div className="max-w-6xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-8">
                <div>
                    <p className="font-display text-xl text-white font-bold mb-2">SPORTZONE</p>
                    <p className="text-sm">Your local sports facility for basketball, pickleball, and taekwondo.</p>
                </div>

                <div>
                    <p className="font-semibold text-white mb-3">Quick Links</p>
                    <div className="flex flex-col gap-1.5 text-sm">
                        {NAV_LINKS.map(({ to, label }) => (
                            <Link key={to} to={to} className="hover:text-white transition-colors">
                                {label}
                            </Link>
                        ))}
                    </div>
                </div>

                <div>
                    <p className="font-semibold text-white mb-3">Payment Info</p>
                    <p className="text-sm leading-relaxed">
                        💵 <strong className="text-white">Cash payments only.</strong><br />
                        Pay at the facility on your confirmed booking day.
                    </p>
                </div>
            </div>

            <div className="text-center text-xs mt-8 text-slate-600 border-t border-brand-800 pt-6">
                © {new Date().getFullYear()} SportZone. All rights reserved.{' '}
                <Link to="/admin/login" className="hover:text-slate-400 transition-colors">
                    Admin
                </Link>
            </div>
        </footer>
    );
}

export default function PublicLayout({ children }) {
    return (
        <div className="min-h-screen flex flex-col">
            <Navbar />
            <main className="flex-1">{children}</main>
            <Footer />
        </div>
    );
}