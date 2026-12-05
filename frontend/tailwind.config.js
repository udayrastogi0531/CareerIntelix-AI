/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      opacity: {
        "3": "0.03",
        "8": "0.08",
        "12": "0.12",
        "15": "0.15",
        "35": "0.35",
        "45": "0.45",
        "85": "0.85"
      },
      fontFamily: {
        heading: ["Inter", "system-ui", "sans-serif"],
        body: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"]
      },
      colors: {
        ink: "#080D18",
        panel: "#111827",
        surface: "#1E293B",
        mint: "#10B981",
        ember: "#EF4444",
        neon: "#22D3EE",
        accent: "#2563EB"
      },
      boxShadow: {
        panel: "0 20px 44px -20px rgba(37, 99, 235, 0.28)"
      }
    }
  },
  plugins: []
};
