/**
 * The agency's public address.
 *
 * Anything a student receives - a credential message, a Telegram share, a
 * printed link - must point at the official domain, never at wherever the
 * staff member happened to be browsing. window.location.origin looked like the
 * right answer but is not: on a Vercel preview build it yields the
 * *-vercel.app hostname, and in development it yields localhost, so the link
 * sent to a student would quietly depend on who sent it.
 *
 * Before that it was the literal string "http://localhost:5173/login", which
 * shipped to production and sent every student to a page on the sender's own
 * machine.
 *
 * VITE_PUBLIC_SITE_URL can override this (a staging domain, say); the default
 * is the live site, so a missing variable degrades to correct rather than to
 * localhost.
 */
const FALLBACK_SITE_URL = 'https://dongeunconsulting.com';

const configured = (import.meta.env.VITE_PUBLIC_SITE_URL || '').trim();

/** Origin with no trailing slash, e.g. https://dongeunconsulting.com */
export const SITE_URL = (configured || FALLBACK_SITE_URL).replace(/\/+$/, '');

/** Where a student signs in. */
export const LOGIN_URL = `${SITE_URL}/login`;
