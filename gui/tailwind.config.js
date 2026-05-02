/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dark: {
          900: '#0A0A0A',
          800: '#121212',
          700: '#1A1A1A',
        },
        accent: {
          primary: '#2563eb',
          secondary: '#0ea5e9',
        }
      }
    },
  },
  plugins: [],
}
