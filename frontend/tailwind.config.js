/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        primary: {
          50: "#edfcf7",
          100: "#d4f7ea",
          200: "#aef0d7",
          300: "#76e4be",
          400: "#39d2a2",
          500: "#16ba8a",
          600: "#07976f",
          700: "#06795c",
          800: "#08604a",
          900: "#084f3e",
          950: "#06382e",
        },
        vault: {
          void: "#0A0F1A",
          vault: "#111827",
          steel: "#1E293B",
          muted: "#475569",
          frost: "#E2E8F0",
          mutedDark: "#94A3B8",
        },
        electric: {
          DEFAULT: "#00D4AA",
          hover: "#00A888",
          dark: "#00B38E",
          light: "#5AE6CA",
        },
        danger: "#F43F5E",
        warning: "#FBBF24",
        success: "#10B981",
      },
      fontFamily: {
        display: ["Space Grotesk", "system-ui", "sans-serif"],
        body: ["Space Grotesk", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
      borderRadius: {
        sm: "6px",
        md: "8px",
        lg: "12px",
        xl: "16px",
      },
      animation: {
        "fade-in": "fadeIn 0.15s ease-out",
        "bounce": "bounce 1s infinite",
        "spin-slow": "spin 3s linear infinite",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        bounce: {
          "0%, 100%": {
            transform: "translateY(-25%)",
            animationTimingFunction: "cubic-bezier(0.8, 0, 1, 1)",
          },
          "50%": {
            transform: "translateY(0)",
            animationTimingFunction: "cubic-bezier(0, 0, 0.2, 1)",
          },
        },
        spin: {
          "0%": { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
      },
    },
  },
  plugins: [],
}