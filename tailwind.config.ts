import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Dark premium palette — grafite/preto base, dourado como acento
        ink: {
          950: '#0a0a0b',
          900: '#0f0f11',
          800: '#16161a',
          700: '#1d1d22',
          600: '#26262d',
          500: '#33333c',
        },
        gold: {
          300: '#f4e4b8',
          400: '#e8cf8f',
          500: '#d4af37', // dourado principal
          600: '#b8941f',
          700: '#8f7216',
        },
        line: 'rgba(255,255,255,0.08)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'sans-serif'],
        hero: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 1px 0 0 rgba(255,255,255,0.04) inset, 0 20px 40px -24px rgba(0,0,0,0.7)',
        gold: '0 8px 30px -8px rgba(212,175,55,0.35)',
      },
      backgroundImage: {
        'gold-sheen': 'linear-gradient(135deg, #f4e4b8 0%, #d4af37 45%, #b8941f 100%)',
        'radial-ink': 'radial-gradient(1200px 600px at 50% -10%, rgba(212,175,55,0.08), transparent 60%)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.5s ease-out both',
        shimmer: 'shimmer 2.5s linear infinite',
      },
    },
  },
  plugins: [],
} satisfies Config;
