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
  page: 'font-display text-[#0F1B3D]',
  card: 'rounded-2xl border border-[#E3E8F2] bg-white shadow-[0_1px_2px_rgba(15,27,61,0.04)]',
  cardHeader: 'flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[#EDF1F7]',
  cardTitle: 'text-[15px] font-bold text-[#0F1B3D]',
  cardSubtitle: 'mt-0.5 text-[13px] text-slate-500',
  eyebrow: 'inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#1A47B8]',
  h1: 'text-[1.75rem] leading-tight font-extrabold tracking-[-0.02em] text-[#0F1B3D]',
  primaryButton:
    'inline-flex whitespace-nowrap h-10 items-center justify-center gap-2 rounded-xl bg-[#1A47B8] px-4 text-[14px] font-bold text-white shadow-[0_1px_0_rgba(15,27,61,0.2)] transition-[color,background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.97] hover:bg-[#153B9C] active:bg-[#123285] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1A47B8]/30 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer',
  secondaryButton:
    'inline-flex whitespace-nowrap h-9 items-center justify-center gap-1.5 rounded-xl border border-[#D8E0EF] bg-white px-3 text-[13px] font-semibold text-[#0F1B3D] transition-[color,background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.97] hover:border-[#1A47B8] hover:text-[#1A47B8] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1A47B8]/15 cursor-pointer',
  dangerButton:
    'inline-flex whitespace-nowrap h-10 items-center justify-center gap-2 rounded-xl bg-[#B3263A] px-4 text-[14px] font-bold text-white transition-[color,background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.97] hover:bg-[#9B1C2E] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#B3263A]/30 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer',
  /** For actions on the brand-blue PageHeader banner, where the blue primary would vanish. */
  bannerButton:
    'inline-flex whitespace-nowrap h-10 items-center justify-center gap-2 rounded-xl bg-white px-4 text-[14px] font-bold text-[#1A47B8] shadow-[0_1px_2px_rgba(15,27,61,0.2)] transition-[color,background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.97] hover:bg-[#EEF2FC] focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer',
  input:
    'h-10 w-full rounded-xl border border-[#D8E0EF] bg-white px-3.5 text-[14px] text-[#0F1B3D] placeholder:text-slate-400 transition-colors focus:border-[#1A47B8] focus:outline-none focus:ring-4 focus:ring-[#1A47B8]/15',
  iconButton:
    'grid h-9 w-9 place-items-center rounded-xl text-slate-400 transition-[color,background-color,border-color,box-shadow,transform] duration-150 active:scale-90 hover:bg-[#F1F4FA] hover:text-[#0F1B3D] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1A47B8]/40 cursor-pointer',
  th: 'px-5 py-3 text-[12px] font-semibold text-slate-500',
  td: 'px-5 py-3.5 text-[14px]',
};

/** Badge colours per role, so the users table reads at a glance. */
export const roleBadge: Record<string, string> = {
  ADMIN: 'bg-[#FCEEF0] text-[#9B1C2E] ring-[#B3263A]/20',
  DIRECTOR: 'bg-[#EEF2FC] text-[#1A47B8] ring-[#1A47B8]/20',
  BOSH_RAHBAR: 'bg-[#EEF2FC] text-[#1A47B8] ring-[#1A47B8]/20',
  RAHBAR: 'bg-[#EEF2FC] text-[#1A47B8] ring-[#1A47B8]/20',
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
