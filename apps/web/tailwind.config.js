/** @type {import('tailwindcss').Config} */
const config = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
  ],
  darkMode: "class", // ✅ enables manual dark mode toggle
  theme: {
    extend: {},
  },
  plugins: [],
};

export default config;
