/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        maven: {
          50: '#eef4fb',
          100: '#d9e6f5',
          200: '#b8d0eb',
          300: '#8ab3dc',
          400: '#5a91ca',
          500: '#3a74b5',
          600: '#2b5d98',
          700: '#234b7b',
          800: '#1e3a5f',
          900: '#1a3250',
          950: '#112036',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px 0 rgb(0 0 0 / 0.04), 0 1px 2px -1px rgb(0 0 0 / 0.04)',
        'card-hover': '0 10px 25px -5px rgb(30 58 95 / 0.08), 0 8px 10px -6px rgb(30 58 95 / 0.04)',
        premium: '0 4px 24px -4px rgb(30 58 95 / 0.12)',
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
