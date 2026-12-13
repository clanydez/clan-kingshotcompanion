/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "#10080a",
        surface: "#1a0e11",
        "surface-2": "#261418",
        fg: "#f7eeed",
        muted: "#c4a3a6",
        border: "#3f2428",
        primary: "var(--color-primary)",
        "primary-fg": "#1a0808",
        infantry: "#f0d0cc",
        cavalry: "#e15b56",
        archer: "#e08990",
        danger: "#ffb4ae",
        track: "#2a1619",
      },
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
