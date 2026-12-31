/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          50: "#F2F6FC",
          100: "#E2EAF6",
          200: "#C2D2EA",
          300: "#94B1D8",
          400: "#6189C1",
          500: "#3F68A8",
          600: "#2E518C",
          700: "#264272",
          800: "#1B2A4A",
          900: "#121E38",
          950: "#0A1326",
        },
        ink: {
          DEFAULT: "#223047",
          soft: "#3D4C63",
          mute: "#66748B",
        },
        canvas: "#EDF1F7",
        line: "#E3E8F1",
        brand: {
          50: "#EEF4FF",
          100: "#DCE7FD",
          200: "#C0D4FC",
          300: "#94B8FA",
          400: "#6191F6",
          500: "#3D6BF0",
          600: "#2563EB",
          700: "#1D4ED8",
          800: "#1E40AF",
          900: "#1E3A8A",
        },
      },
      fontFamily: {
        sans: [
          "Pretendard Variable",
          "Pretendard",
          "-apple-system",
          "BlinkMacSystemFont",
          "Apple SD Gothic Neo",
          "Malgun Gothic",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        mono: [
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Consolas",
          "Liberation Mono",
          "monospace",
        ],
      },
      boxShadow: {
        xs: "0 1px 2px rgba(16, 24, 40, 0.05)",
        card: "0 1px 2px rgba(16, 24, 40, 0.05), 0 1px 3px rgba(16, 24, 40, 0.07)",
        soft: "0 2px 10px -2px rgba(16, 24, 40, 0.08), 0 6px 20px -6px rgba(16, 24, 40, 0.10)",
        pop: "0 20px 48px -12px rgba(10, 19, 38, 0.32), 0 6px 16px -6px rgba(10, 19, 38, 0.14)",
        glow: "0 0 0 4px rgba(37, 99, 235, 0.12)",
        "brand-sm": "0 6px 16px -4px rgba(37, 99, 235, 0.55), inset 0 1px 0 rgba(255,255,255,0.22)",
        "inner-line": "inset 0 0 0 1px rgba(16, 24, 40, 0.06)",
      },
      borderRadius: {
        xl: "12px",
        "2xl": "16px",
        "3xl": "22px",
      },
      letterSpacing: {
        tightest: "-0.035em",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(12px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-420px 0" },
          "100%": { backgroundPosition: "420px 0" },
        },
        "pulse-dot": {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.45", transform: "scale(0.82)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.55s cubic-bezier(0.22, 1, 0.36, 1) both",
        "fade-in": "fade-in 0.3s ease both",
        shimmer: "shimmer 1.5s linear infinite",
        "pulse-dot": "pulse-dot 1.8s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
