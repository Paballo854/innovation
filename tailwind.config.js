/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['DM Sans', 'sans-serif'],
        display: ['Sora', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        brand: {
          50:  '#eefbf3',
          100: '#d6f5e3',
          200: '#b0eaca',
          300: '#7dd9ac',
          400: '#48c188',
          500: '#25a56d',
          600: '#188558',
          700: '#146a48',
          800: '#13543b',
          900: '#114531',
          950: '#08271c',
        },
        surface: {
          0:   '#ffffff',
          50:  '#f7f9f8',
          100: '#eef2f0',
          200: '#dde6e2',
          300: '#c4d4cd',
          400: '#8fa89f',
          500: '#6b8880',
          600: '#4f6b63',
          700: '#3a5249',
          800: '#1e2d27',
          900: '#111c17',
          950: '#090e0c',
        }
      },
    },
  },
  plugins: [],
}
