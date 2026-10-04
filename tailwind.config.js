import { FAMILIES, SHADES, TOKENS } from './theme.config.js';

/**
 * Colours resolve to CSS variables (src/theme.css, generated from
 * theme.config.js) so dark mode is one class on <html>, not a dark: variant on
 * every element. Backgrounds, text and borders read separate variable sets;
 * see scripts/generate-theme.mjs for why.
 */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;
const palette = (set) =>
  Object.fromEntries(FAMILIES.map((fam) => [fam, Object.fromEntries(SHADES.map((s) => [s, v(`${set}-${fam}-${s}`)]))]));
const tokens = (set) => Object.fromEntries(Object.keys(TOKENS).map((name) => [name, v(`${set}-${name}`)]));

const textColors = { ...palette('t'), ...tokens('t') };
const lineColors = { ...palette('b'), ...tokens('c') };

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ...palette('c'),
        ...tokens('c'),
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
      // Cards and inputs are bg-white; in the dark they become the surface.
      // text-white stays white - it sits on brand-coloured buttons.
      backgroundColor: { white: v('c-surface') },
      textColor: textColors,
      placeholderColor: textColors,
      fill: textColors,
      stroke: textColors,
      borderColor: lineColors,
      ringColor: lineColors,
      divideColor: lineColors,
      outlineColor: lineColors,
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        display: ['Manrope', 'Inter', 'sans-serif'],
        hangul: ['"Noto Serif KR"', 'serif'],
      }
    },
  },
  plugins: [],
}
