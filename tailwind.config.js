/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#1c44ff',
        'primary-hover': '#1535d4',
        secondary: '#e8ecff',
        'secondary-hover': '#d4daff',
        anthracite: '#1a1a2e',
        'app-bg': '#f5f6fa',
      },
      fontFamily: {
        sans: ['Rubik', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
