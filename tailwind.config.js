/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        atlas: {
          bg: "#0B0D11",
          card: "#12161F",
          panel: "#161B26",
          border: "#232A3B",
          hover: "#1D2331",
          gold: "#E2B857",
          goldDim: "#A6863A",
          goldGlow: "rgba(226, 184, 87, 0.25)",
          ivory: "#F1EBE1",
          charcoal: "#1A1F2B",
          accentBlue: "#3B82F6",
          accentEmerald: "#10B981",
          accentRed: "#EF4444"
        }
      },
      fontFamily: {
        serif: ['Cinzel', 'Georgia', 'serif'],
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      boxShadow: {
        'gold-glow': '0 0 20px -3px rgba(226, 184, 87, 0.3)',
        'inner-glow': 'inset 0 0 15px rgba(226, 184, 87, 0.1)',
      }
    },
  },
  plugins: [],
};
