import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "var(--font-bengali)",
          "var(--font-latin)",
          "system-ui",
          "sans-serif",
        ],
      },
      colors: {
        brand: {
          50: "#eef7ff",
          100: "#d9edff",
          200: "#bce0ff",
          300: "#8ecdff",
          400: "#59b0ff",
          500: "#338fff",
          600: "#1b6df5",
          700: "#1455e1",
          800: "#1745b6",
          900: "#193d8f",
          950: "#142857",
        },
        ink: {
          50: "#f6f7f9",
          100: "#eceef2",
          200: "#d5dae2",
          300: "#b1bac8",
          400: "#8794a9",
          500: "#68778f",
          600: "#535f76",
          700: "#444e60",
          800: "#3b4351",
          900: "#343a45",
          950: "#23272e",
        },
      },
      boxShadow: {
        card: "0 1px 2px rgba(16,24,40,.04), 0 8px 24px -12px rgba(16,24,40,.12)",
        pop: "0 12px 40px -12px rgba(20,40,87,.25)",
      },
    },
  },
  plugins: [],
};

export default config;
