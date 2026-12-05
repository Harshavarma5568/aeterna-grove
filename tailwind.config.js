/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        forest: { DEFAULT: '#073D2B', deep: '#03271D' },
        organic: '#13864B',
        gold: { DEFAULT: '#E6B94F', soft: '#F2D78F' },
        cream: '#F8F4E9',
        butter: '#F3E3A6',
        charcoal: '#17251E',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Figtree', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        lift: '0 24px 60px -24px rgba(3,39,29,.45)',
        glow: '0 0 0 1px rgba(230,185,79,.35), 0 18px 50px -18px rgba(230,185,79,.35)',
      },
      borderRadius: { '4xl': '2rem' },
      keyframes: {
        drift: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        spinSlow: { to: { transform: 'rotate(360deg)' } },
      },
      animation: { drift: 'drift 6s ease-in-out infinite', spinSlow: 'spinSlow 18s linear infinite' },
    },
  },
  plugins: [],
};
