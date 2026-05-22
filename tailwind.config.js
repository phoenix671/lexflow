/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#F2B759",
        "primary-dark": "#d4983a",
        secondary: "#0A4A3C",
        "secondary-light": "#1a6b58",
        bg: "#FAFAF8",
        surface: "#FFFFFF",
        border: "#E5E0D8",
        "text-primary": "#1A1A1A",
        "text-secondary": "#6B6660",
        "text-on-primary": "#1A1A1A",
        "text-on-secondary": "#FFFFFF",
      }
    },
  },
  plugins: [],
}
