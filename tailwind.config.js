/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        dongeun: {
          navy: '#0A192F',      // Deep Royal Navy Blue (#0A192F)
          darkBlue: '#1E293B',  // Slate Dark Blue (#1E293B)
          blue: '#1D4ED8',      // Royal Blue (#1D4ED8)
          royal: '#2563EB',     // Bright Royal Blue (#2563EB)
          accent: '#0284C7',    // Sky Accent (#0284C7)
          gold: '#38BDF8',      // Ice Sky Blue (#38BDF8)
          emerald: '#059669',
          lightBg: '#F8FAFC',
          card: '#FFFFFF',
        }
      },
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Manrope', 'Inter', 'sans-serif'],
        hangul: ['"Noto Serif KR"', 'serif'],
      }
    },
  },
  plugins: [],
}
