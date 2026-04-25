export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ember: {
          50: "#fff1ed",
          100: "#ffe0d6",
          500: "#ff5a3d",
          600: "#e74327"
        },
        ink: "#101828",
        lagoon: "#19a7a5"
      },
      boxShadow: {
        soft: "0 24px 80px rgba(15, 23, 42, 0.14)"
      }
    }
  },
  plugins: []
};
