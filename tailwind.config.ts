import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        indigo: {
          950: "#090d16",
          900: "#0F172A", // Deep Indigo Navy
          800: "#1E293B",
          700: "#334155",
        },
        cyan: {
          400: "#22D3EE",
          500: "#06B6D4", // Electric Rotor Cyan
          glow: "#00F0FF",
        },
        canvas: {
          DEFAULT: "#F1F5F9", // Warm Slate Canvas
          pure: "#FFFFFF",    // Pure Card
          border: "#E2E8F0",  // Slate Border
          muted: "#64748B",   // Muted Secondary Text
        },
        aviation: {
          emerald: "#10B981", // Correct / Pass
          crimson: "#EF4444", // Incorrect / Fail
          amber: "#F59E0B",   // Review / Caution
          sky: "#0284C7",
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Roboto", "sans-serif"],
        mono: ["var(--font-mono)", "JetBrains Mono", "monospace"],
      },
      boxShadow: {
        card: "0 1px 3px rgba(0, 0, 0, 0.05)",
        cardHover: "0 4px 12px -2px rgba(15, 23, 42, 0.08)",
        glow: "0 0 15px rgba(6, 182, 212, 0.35)",
      },
      borderRadius: {
        xl: "12px",
        lg: "8px",
        md: "6px",
      },
    },
  },
  plugins: [],
};

export default config;
