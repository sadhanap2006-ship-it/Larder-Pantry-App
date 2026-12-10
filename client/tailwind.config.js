/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
          950: '#052e16',
        },
        oat: {
          50: '#FAF8F5',
          100: '#F5EFEB',
          200: '#EBE2D8',
          300: '#DED1C3',
          400: '#C7B5A1',
          500: '#AD9780',
          600: '#8C7762',
          700: '#6E5C4B',
          800: '#4A3E33',
          900: '#2A231C',
        },
        terracotta: {
          50: '#fdf4f3',
          100: '#fbe8e6',
          200: '#f7d5d0',
          300: '#efb4aa',
          400: '#e38879',
          500: '#d4604e',
          600: '#bf4533',
          700: '#a03626',
          800: '#852f23',
          900: '#6f2b21',
        },
        amberGold: {
          500: '#D97706',
          600: '#B45309',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        serif: ['Lora', 'Merriweather', 'Georgia', 'serif'],
      }
    },
  },
  plugins: [],
}
