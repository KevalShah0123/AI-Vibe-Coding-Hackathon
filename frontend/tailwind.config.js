/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        display: ['"Outfit"', 'system-ui', 'sans-serif'],
      },
      colors: {
        surface: {
          900: '#0c0f14',
          800: '#121824',
          700: '#1a2230',
          600: '#243044',
        },
        accent: {
          DEFAULT: '#22d3ee',
          dim: '#06b6d4',
        },
      },
    },
  },
  plugins: [],
};
