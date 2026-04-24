/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./views/**/*.ejs",
    "./public/**/*.js",
  ],
  theme: {
    extend: {
      colors: {
        slatecore: {
          900: "#0d1b2a",
          800: "#12263a",
          700: "#1b3350",
        },
        care: {
          500: "#18a999",
          400: "#1ec4b4",
          300: "#65d6cb",
        },
        pulse: {
          500: "#ff6b6b",
          400: "#ff8a80",
        },
      },
      fontFamily: {
        display: ["Outfit", "sans-serif"],
        body: ["Source Sans 3", "sans-serif"],
      },
      boxShadow: {
        panel: "0 24px 45px rgba(9, 18, 32, 0.32)",
      },
    },
  },
  plugins: [],
};
