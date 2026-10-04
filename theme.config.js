/**
 * The colours behind light and dark mode, read by tailwind.config.js and by
 * scripts/generate-theme.mjs (which writes src/theme.css). After a change here,
 * run `node scripts/generate-theme.mjs`.
 */

/** Tailwind palette families the app uses; each switches with the theme. */
export const FAMILIES = [
  'slate', 'emerald', 'amber', 'sky', 'blue', 'red', 'purple',
  'rose', 'indigo', 'cyan', 'teal', 'orange', 'pink',
];

export const SHADES = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];

/**
 * Brand colours, used as bg-brand, text-ink, border-line ... instead of the
 * hex values the pages used to carry. `darkText` is for text and icons where
 * the background shade would be too dark to read.
 */
export const TOKENS = {
  surface: { light: '#FFFFFF', dark: '#121A2C' },
  canvas: { light: '#F5F7FB', dark: '#0B1120' },
  panel: { light: '#F8FAFD', dark: '#151E33' },
  mist: { light: '#F1F4FA', dark: '#1A2440' },
  line: { light: '#E3E8F2', dark: '#26314A' },
  'line-soft': { light: '#EDF1F7', dark: '#1D273E' },
  'line-strong': { light: '#D8E0EF', dark: '#34415F' },
  'line-muted': { light: '#B9C4DC', dark: '#4A5878' },
  ink: { light: '#0F1B3D', dark: '#050A16', darkText: '#E7ECF6' },
  brand: { light: '#1A47B8', dark: '#2F5FD0', darkText: '#8FB0FF' },
  'brand-hover': { light: '#153B9C', dark: '#2853BE', darkText: '#A8C2FF' },
  'brand-press': { light: '#123285', dark: '#244AAE' },
  'brand-tint': { light: '#EEF2FC', dark: '#1A2752', darkText: '#EEF2FC' },
  danger: { light: '#B3263A', dark: '#C8364B', darkText: '#F58C9B' },
  'danger-strong': { light: '#9B1C2E', dark: '#A82A3E', darkText: '#F7A8B3' },
  'danger-tint': { light: '#FCEEF0', dark: '#3A1820' },
};
