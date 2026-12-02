/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        navy: {
          950: '#070D19',
          900: '#0B1324',
          850: '#101B33',
          800: '#162442',
          700: '#22355D',
        },
      },
      boxShadow: {
        glow: '0 10px 30px -10px rgba(16, 185, 129, 0.25)',
        purple: '0 10px 30px -10px rgba(139, 92, 246, 0.2)',
      },
    },
  },
  plugins: [],
}
