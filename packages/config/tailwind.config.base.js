/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        emerald: {
          50: '#f2fce8',
          100: '#e1f8cb',
          200: '#c3f09b',
          300: '#9be460',
          400: '#74d62e',
          500: '#4eb814',
          600: '#16961e',
          700: '#107619',
          800: '#0f5c17',
          900: '#0c4b14',
          950: '#042a0a',
        },
        brand: {
          50: '#f2fce8',
          100: '#e1f8cb',
          200: '#c3f09b',
          300: '#9be460',
          400: '#74d62e',
          500: '#4eb814',
          600: '#16961e',
          700: '#107619',
          800: '#0f5c17',
          900: '#0c4b14',
          950: '#042a0a',
        },
        surface: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
          950: '#020617',
        }
      },
      fontFamily: {
        sans: [
          'var(--font-sans)',
          '"Open Sans"',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          'Roboto',
          '"Helvetica Neue"',
          'Arial',
          'sans-serif'
        ]
      }
    }
  },
  plugins: []
};
