import type { Config } from "tailwindcss";

// CITADEL brand palette (from citadelgroupafrica.com).
// Colours are CSS variables (see app/globals.css) so the app can switch between
// the white "light" theme and the "navy" theme at runtime.
const c = (name: string) => `rgb(var(--c-${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: ["selector", '[data-theme="navy"]'],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: c("canvas"),
        surface: {
          DEFAULT: c("surface"),
          raised: c("surface-raised"),
          hover: c("surface-hover"),
        },
        border: {
          DEFAULT: c("border"),
          strong: c("border-strong"),
        },
        ink: {
          primary: c("ink-primary"),
          secondary: c("ink-secondary"),
          muted: c("ink-muted"),
        },
        accent: {
          DEFAULT: c("accent"),
          hover: c("accent-hover"),
          dim: c("accent-dim"),
        },
        logo: c("logo"),
        profit: c("profit"),
        loss: c("loss"),
        warn: c("warn"),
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
