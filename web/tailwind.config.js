export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ember: {
          50: "#fff1ed",
          100: "#ffe0d6",
          400: "#ff7357",
          500: "#ff5a3d",
          600: "#e74327"
        },
        ink: "#101828",
        lagoon: {
          400: "#25bbb9",
          500: "#19a7a5",
          600: "#128b89"
        }
      },
      boxShadow: {
        soft: "0 24px 80px rgba(15, 23, 42, 0.14)"
      }
    }
  },
  plugins: []
};
