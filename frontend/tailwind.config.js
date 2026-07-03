/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        // Soft lavender-white neutrals
        paper: "#F8F6FC",
        surface: "#FFFFFF",
        ink: "#241C35",
        muted: "#8B84A3",
        faint: "#C4BDDD",
        line: "#E6E0F5",

        // Primary: royal violet
        primary: {
          DEFAULT: "#7C3AED",
          dark: "#5B21B6",
          light: "#EDE9FE",
        },

        // Accent: fuchsia — used sparingly, for scores & key highlights
        accent: {
          DEFAULT: "#C026D3",
          dark: "#A21CAF",
          light: "#FAE8FF",
        },

        success: "#16A34A",
        successLight: "#E7F6EC",
        danger: "#DC2626",
        dangerLight: "#FDEBEB",
        warn: "#D97706",
        warnLight: "#FCF1DC",
      },
      fontFamily: {
        display: ["Fraunces", "serif"],
        body: ["Inter", "sans-serif"],
        mono: ["IBM Plex Mono", "monospace"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(36, 28, 53, 0.04), 0 8px 24px -12px rgba(36, 28, 53, 0.10)",
        pop: "0 12px 32px -8px rgba(36, 28, 53, 0.22)",
      },
      borderRadius: {
        xl2: "1.25rem",
      },
    },
  },
  plugins: [],
};
