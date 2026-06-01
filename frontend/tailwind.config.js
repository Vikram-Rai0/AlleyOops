/** @type {import('tailwindcss').Config} */
import animate from "tailwindcss-animate";

export default {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    /* ── Explicit breakpoints (mobile-first) ───────────────── */
    screens: {
      xs: "375px",    // small mobile  (iPhone SE, Galaxy S)
      sm: "640px",    // large mobile  (iPhone Plus, Pixel)
      md: "768px",    // tablet        (iPad portrait)
      lg: "1024px",   // laptop        (iPad landscape, 13" laptop)
      xl: "1280px",   // desktop       (1280px+)
      "2xl": "1400px",   // large desktop
    },

    container: {
      center: true,
      padding: {
        DEFAULT: "1rem",
        xs: "1rem",
        sm: "1.5rem",
        md: "2rem",
        lg: "2.5rem",
        xl: "3rem",
      },
      screens: { "2xl": "1400px" },
    },

    extend: {
      /* ── FONTS ─────────────────────────────────────────────── */
      fontFamily: {
        display: ["'Bebas Neue'", "'Barlow Condensed'", "sans-serif"],
        sans: ["'DM Sans'", "'Barlow'", "system-ui", "sans-serif"],
      },

      /* ── COLORS ─────────────────────────────────────────────── */
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",

        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",

        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
          hover: "hsl(var(--primary-hover))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },

        surface: {
          DEFAULT: "hsl(var(--surface))",
          2: "hsl(var(--surface-2))",
          3: "hsl(var(--surface-3))",
        },

        crimson: {
          DEFAULT: "hsl(var(--crimson))",
          dark: "hsl(var(--crimson-dark))",
          glow: "hsl(var(--crimson-glow))",
          soft: "hsl(var(--crimson-soft))",
        },
        charcoal: {
          DEFAULT: "hsl(var(--charcoal))",
          light: "hsl(var(--charcoal-light))",
        },
        "off-white": "hsl(var(--off-white))",

        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
        },
        warning: {
          DEFAULT: "hsl(var(--warning))",
          foreground: "hsl(var(--warning-foreground))",
        },

        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
      },

      /* ── BACKGROUND IMAGES ──────────────────────────────────── */
      backgroundImage: {
        "gradient-primary": "var(--gradient-primary)",
        "gradient-dark": "var(--gradient-dark)",
        "gradient-subtle": "var(--gradient-subtle)",
        "gradient-glow": "var(--gradient-glow)",
      },

      /* ── SHADOWS ────────────────────────────────────────────── */
      boxShadow: {
        xs: "var(--shadow-xs)",
        card: "var(--shadow-card)",
        elevated: "var(--shadow-elevated)",
        cta: "var(--shadow-cta)",
        "cta-hover": "var(--shadow-cta-hover)",
        glow: "var(--shadow-glow)",
        "inner-soft": "var(--shadow-inner-soft)",
      },

      /* ── EASING ─────────────────────────────────────────────── */
      transitionTimingFunction: {
        "out-expo": "cubic-bezier(0.16, 1, 0.3, 1)",
        "out-soft": "cubic-bezier(0.32, 0.72, 0, 1)",
        "spring": "cubic-bezier(0.34, 1.56, 0.64, 1)",
      },

      /* ── RADIUS ─────────────────────────────────────────────── */
      borderRadius: {
        sm: "calc(var(--radius) - 4px)",
        md: "calc(var(--radius) - 2px)",
        lg: "var(--radius)",
        xl: "calc(var(--radius) + 4px)",
        "2xl": "calc(var(--radius) + 8px)",
        "3xl": "calc(var(--radius) + 16px)",
      },

      /* ── SPACING extras ─────────────────────────────────────── */
      spacing: {
        "4.5": "1.125rem",
        "13": "3.25rem",
        "15": "3.75rem",
        "18": "4.5rem",
      },

      /* ── KEYFRAMES ──────────────────────────────────────────── */
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in-up": {
          from: { opacity: "0", transform: "translateY(28px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in-down": {
          from: { opacity: "0", transform: "translateY(-16px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "scale-in": {
          from: { opacity: "0", transform: "scale(0.94)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        "scale-in-spring": {
          "0%": { opacity: "0", transform: "scale(0.88)" },
          "60%": { opacity: "1", transform: "scale(1.03)" },
          "100%": { opacity: "1", transform: "scale(1)" },
        },
        float: {
          "0%,100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-8px)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "pulse-glow": {
          "0%,100%": { boxShadow: "0 0 0 0 hsl(var(--crimson) / 0.5)" },
          "50%": { boxShadow: "0 0 0 12px hsl(var(--crimson) / 0)" },
        },
        "pulse-dot": {
          "0%,100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.5", transform: "scale(0.85)" },
        },
        "slide-in-right": {
          from: { opacity: "0", transform: "translateX(20px)" },
          to: { opacity: "1", transform: "translateX(0)" },
        },
        "slide-in-left": {
          from: { opacity: "0", transform: "translateX(-20px)" },
          to: { opacity: "1", transform: "translateX(0)" },
        },
        "slide-up-fade": {
          from: { opacity: "0", transform: "translateY(12px) scale(0.97)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "draw-line": {
          from: { strokeDashoffset: "100%" },
          to: { strokeDashoffset: "0%" },
        },
        "count-up": {
          from: { opacity: "0", transform: "translateY(10px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "nav-underline": {
          from: { transform: "scaleX(0)" },
          to: { transform: "scaleX(1)" },
        },
      },

      /* ── ANIMATIONS ─────────────────────────────────────────── */
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.4s cubic-bezier(0.4,0,0.2,1) both",
        "fade-in-up": "fade-in-up 0.6s cubic-bezier(0.16,1,0.3,1) both",
        "fade-in-down": "fade-in-down 0.5s cubic-bezier(0.16,1,0.3,1) both",
        "scale-in": "scale-in 0.2s cubic-bezier(0.4,0,0.2,1) both",
        "scale-in-spring": "scale-in-spring 0.5s cubic-bezier(0.34,1.56,0.64,1) both",
        float: "float 4s ease-in-out infinite",
        shimmer: "shimmer 2.5s linear infinite",
        "pulse-glow": "pulse-glow 2s ease-out infinite",
        "pulse-dot": "pulse-dot 1.8s ease-in-out infinite",
        "slide-in-right": "slide-in-right 0.4s cubic-bezier(0.16,1,0.3,1) both",
        "slide-in-left": "slide-in-left 0.4s cubic-bezier(0.16,1,0.3,1) both",
        "slide-up-fade": "slide-up-fade 0.35s cubic-bezier(0.16,1,0.3,1) both",
        "count-up": "count-up 0.5s cubic-bezier(0.16,1,0.3,1) both",
        "nav-underline": "nav-underline 0.25s ease-out both",
      },
      
    },
  },
  plugins: [animate],
};