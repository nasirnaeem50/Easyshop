/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#252824",
        paper: "#f7f7f4",
        moss: "#54745b",
        sage: "#e8ede5",
        coral: "#e7785d",
      },
      fontFamily: {
        sans: ["DM Sans", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Playfair Display", "Georgia", "serif"],
      },
      boxShadow: {
        soft: "0 16px 50px rgba(37, 40, 36, 0.08)",
      },
    },
  },
  plugins: [],
};
