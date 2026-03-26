/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Bebas Neue"', 'cursive'],
        body: ['"DM Sans"', 'sans-serif'],
      },
      colors: {
        brand: {
          orange: '#FF6B35',
          dark: '#0F0F0F',
          card: '#1A1A1A',
          border: '#2A2A2A',
          muted: '#888888',
        },
      },
    },
  },
  plugins: [],
};