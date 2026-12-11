import type { Config } from "tailwindcss";

// CITADEL brand palette (from citadelgroupafrica.com):
// white canvas, royal/navy blue as the single brand colour.
const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#F4F6FB",
        surface: {
          DEFAULT: "#FFFFFF",
          raised: "#F8FAFD",
          hover: "#EDF1F9",
        },
        border: {
          DEFAULT: "#E2E7F1",
          strong: "#C9D1E3",
        },
        ink: {
          primary: "#0B1340",
          secondary: "#4A5470",
          muted: "#7A839A",
        },
        accent: {
          DEFAULT: "#0B1A8C",
          hover: "#1428B0",
          dim: "#E3E8FA",
        },
        brand: {
          DEFAULT: "#0B1A8C",
          navy: "#012B7F",
        },
        profit: "#0F9D63",
        loss: "#D93A4F",
        warn: "#C9820F",
      },
      fontFamily: {
        sans: ["var(--font-sans)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      boxShadow: {
        card: "0 1px 2px 0 rgba(11,19,64,0.06)",
      },
      borderRadius: {
        xl: "14px",
      },
    },
  },
  plugins: [],
};

export default config;
