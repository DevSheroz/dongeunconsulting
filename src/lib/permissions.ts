import { UserRole } from '../types';

/**
 * Roles that see the CRM but change nothing in it. ACCOUNTANT (Buxgalter)
 * sees what ADMIN sees.
 *
 * The lock is server-side: every write rule in supabase/rls_policies.sql asks
 * is_staff()/is_manager()/is_admin(), none of which include these roles, and
 * the account Edge Functions refuse them. What reads this list only hides the
 * buttons (useCanEdit) and stops a write before it is sent
 * (CentralDataContext), so the user is not offered actions the server would
 * refuse.
 *
 * Still allowed, as for every user: their own profile, password and avatar,
 * marking notifications read, and the help desk.
 */
export const READ_ONLY_ROLES: readonly UserRole[] = ['ACCOUNTANT'];

export const isReadOnlyRole = (role?: UserRole | string | null): boolean =>
  !!role && (READ_ONLY_ROLES as readonly string[]).includes(role);

export const READ_ONLY_MESSAGE = 'Sizda faqat ko‘rish huquqi bor - o‘zgartirish kiritib bo‘lmaydi.';
