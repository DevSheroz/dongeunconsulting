/**
 * Visual language of the ADMIN panel, taken from the login page
 * (src/pages/auth/LoginPage.tsx): brand blue #1A47B8, ink #0F1B3D, page
 * #F5F7FB, hairlines #D8E0EF, Manrope for headings.
 *
 * Only the ADMIN shell and admin-only pages use these, so the other roles'
 * screens are unaffected while the new style is being reviewed.
 */

import { createContext, useContext } from 'react';

/**
 * True below AdminShell. Shared pages (Guruhlar, Profil, CRM, …) read it to
 * pick the new look without knowing about roles; everywhere else it is false.
 */
export const AdminShellContext = createContext(false);
export const useInAdminShell = () => useContext(AdminShellContext);

export const ui = {
  page: 'font-display text-ink',
  card: 'rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgba(15,27,61,0.04)]',
  cardHeader: 'flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-line-soft',
  cardTitle: 'text-[15px] font-bold text-ink',
  cardSubtitle: 'mt-0.5 text-[13px] text-slate-500',
  eyebrow: 'inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-brand',
  h1: 'text-[1.75rem] leading-tight font-extrabold tracking-[-0.02em] text-ink',
  primaryButton:
    'inline-flex whitespace-nowrap h-10 items-center justify-center gap-2 rounded-xl bg-brand px-4 text-[14px] font-bold text-white shadow-[0_1px_0_rgba(15,27,61,0.2)] transition-[color,background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.97] hover:bg-brand-hover active:bg-brand-press focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/30 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer',
  secondaryButton:
    'inline-flex whitespace-nowrap h-9 items-center justify-center gap-1.5 rounded-xl border border-line-strong bg-white px-3 text-[13px] font-semibold text-ink transition-[color,background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.97] hover:border-brand hover:text-brand focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/15 cursor-pointer',
  dangerButton:
    'inline-flex whitespace-nowrap h-10 items-center justify-center gap-2 rounded-xl bg-danger px-4 text-[14px] font-bold text-white transition-[color,background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.97] hover:bg-danger-strong focus:outline-none focus-visible:ring-4 focus-visible:ring-danger/30 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer',
  /** For actions on the brand-blue PageHeader banner, where the blue primary would vanish. */
  bannerButton:
    'inline-flex whitespace-nowrap h-10 items-center justify-center gap-2 rounded-xl bg-white px-4 text-[14px] font-bold text-brand shadow-[0_1px_2px_rgba(15,27,61,0.2)] transition-[color,background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.97] hover:bg-brand-tint focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer',
  input:
    'h-10 w-full rounded-xl border border-line-strong bg-white px-3.5 text-[14px] text-ink placeholder:text-slate-400 transition-colors focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15',
  iconButton:
    'grid h-9 w-9 place-items-center rounded-xl text-slate-400 transition-[color,background-color,border-color,box-shadow,transform] duration-150 active:scale-90 hover:bg-mist hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 cursor-pointer',
  th: 'px-5 py-3 text-[12px] font-semibold text-slate-500',
  td: 'px-5 py-3.5 text-[14px]',
};

/** Badge colours per role, so the users table reads at a glance. */
export const roleBadge: Record<string, string> = {
  ADMIN: 'bg-danger-tint text-danger-strong ring-danger/20',
  ACCOUNTANT: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  DIRECTOR: 'bg-brand-tint text-brand ring-brand/20',
  BOSH_RAHBAR: 'bg-brand-tint text-brand ring-brand/20',
  RAHBAR: 'bg-brand-tint text-brand ring-brand/20',
  CONSULTANT: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  CALL_CENTER: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  STUDENT: 'bg-slate-100 text-slate-600 ring-slate-500/20',
};

export const roleBadgeClass = (role?: string) =>
  `inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-semibold ring-1 ring-inset ${
    roleBadge[role || ''] || roleBadge.STUDENT
  }`;

export const initials = (name?: string) =>
  (name || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('') || '?';
