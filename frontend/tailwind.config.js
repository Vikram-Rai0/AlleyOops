/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          red:    '#C0392B',
          'red-d':'#9B2F23',
          'red-l':'#E84040',
          green:  '#1A5C3A',
          'green-l':'#22773F',
          black:  '#0D0D0D',
          dark:   '#161616',
          grey:   '#6B7280',
          'grey-l':'#9CA3AF',
          'grey-ll':'#E5E7EB',
          cream:  '#FAF9F6',
          gold:   '#D4A843',
        },
      },
      fontFamily: {
        display: ["'Bebas Neue'", 'sans-serif'],
        syne:    ["'Syne'", 'sans-serif'],
        sans:    ["'DM Sans'", 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '2xl': '16px',
        '3xl': '24px',
      },
      boxShadow: {
        red:  '0 8px 32px rgba(192,57,43,.35)',
        'red-lg': '0 16px 48px rgba(192,57,43,.5)',
        md:   '0 4px 20px rgba(0,0,0,.10), 0 2px 8px rgba(0,0,0,.06)',
        lg:   '0 20px 60px rgba(0,0,0,.15), 0 8px 24px rgba(0,0,0,.08)',
      },
    },
  },
  plugins: [],
};