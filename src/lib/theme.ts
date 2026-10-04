import { useState } from 'react';

/**
 * Light / dark mode. Dark is the "dark" class on <html>, which swaps the
 * colour variables in src/theme.css. Light is the default whatever the device
 * is set to; dark is only ever chosen with the top-bar switch, and the choice
 * is remembered in this browser under dongeun_theme - a display preference,
 * not application data.
 */
export type Theme = 'light' | 'dark';

const KEY = 'dongeun_theme';

const storedTheme = (): Theme | null => {
  try {
    const value = localStorage.getItem(KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
};

const currentTheme = (): Theme => storedTheme() ?? 'light';

type ViewTransitionDocument = Document & {
  startViewTransition?: (update: () => void) => { ready: Promise<void>; finished: Promise<void> };
};

const setDarkClass = (theme: Theme) => document.documentElement.classList.toggle('dark', theme === 'dark');

/**
 * Elements with their own transition-colors (buttons, links) would otherwise
 * fade on their own after the flip and trail behind the rest. `theme-instant`
 * holds every transition off until the switch is done.
 */
const holdTransitions = () => {
  const root = document.documentElement;
  root.classList.add('theme-instant');
  return () => requestAnimationFrame(() => root.classList.remove('theme-instant'));
};

/**
 * Switches with the View Transitions API: the browser snapshots the page and
 * the new theme grows as a circle out of the switch, so every colour changes
 * at once. Transitioning colours element by element made text lag - most
 * text inherits its colour, so each nesting level re-started the fade from its
 * parent's half-faded value. Without the API, or under reduced motion, the
 * switch is instant.
 */
const switchTheme = (theme: Theme, origin?: { x: number; y: number }) => {
  const doc = document as ViewTransitionDocument;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const release = holdTransitions();
  if (!doc.startViewTransition || reduced) {
    setDarkClass(theme);
    release();
    return;
  }

  const x = origin?.x ?? window.innerWidth / 2;
  const y = origin?.y ?? 0;
  // Far enough to cover the farthest corner of the viewport.
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  const transition = doc.startViewTransition(() => setDarkClass(theme));
  transition.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 480, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    })
    .catch(() => {});
  transition.finished.then(release, release);
};

/** Runs once before the first render, so the page never flashes the wrong theme. */
export const initTheme = () => setDarkClass(currentTheme());

export const useTheme = () => {
  const [theme, setTheme] = useState<Theme>(currentTheme);

  /** `origin` is where the reveal starts - the centre of the switch. */
  const toggle = (origin?: { x: number; y: number }) => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(KEY, next);
    } catch {
      // Private mode: the switch still works for this visit.
    }
    switchTheme(next, origin);
    setTheme(next);
  };

  return { theme, toggle };
};
