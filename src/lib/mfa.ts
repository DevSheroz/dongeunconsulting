import { supabase, isSupabaseConfigured } from './supabase';

/**
 * TWO-FACTOR AUTHENTICATION (TOTP)
 *
 * The factor, challenge and assurance level are Supabase Auth's own. A session
 * that has passed TOTP carries `aal: 'aal2'` in its JWT, and the database reads
 * that claim: once security_settings.enforce_admin_mfa is on, auth_role()
 * returns NULL for an ADMIN on aal1, so the check cannot be skipped by editing
 * the client.
 *
 * Backup codes are not a Supabase feature; they go through the
 * mfa-backup-codes Edge Function.
 */

export interface TotpFactor {
  id: string;
  friendly_name?: string;
  status: 'verified' | 'unverified';
  created_at: string;
}

export interface AssuranceLevel {
  current: 'aal1' | 'aal2' | null;
  next: 'aal1' | 'aal2' | null;
}

const errorText = (err: any, fallback: string) => err?.message || fallback;

export const getAssuranceLevel = async (): Promise<AssuranceLevel> => {
  if (!isSupabaseConfigured() || !supabase) return { current: null, next: null };
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  return { current: data?.currentLevel ?? null, next: data?.nextLevel ?? null };
};

export const listTotpFactors = async (): Promise<TotpFactor[]> => {
  if (!isSupabaseConfigured() || !supabase) return [];
  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error) return [];
  return (data?.all ?? []).filter((f: any) => f.factor_type === 'totp') as TotpFactor[];
};

/** Whether ADMIN sessions must have passed 2FA. False when unreadable. */
export const isAdminMfaEnforced = async (): Promise<boolean> => {
  if (!isSupabaseConfigured() || !supabase) return false;
  const { data, error } = await supabase.rpc('admin_mfa_enforced');
  return !error && data === true;
};

export interface TotpEnrollment {
  factorId: string;
  qrCode: string;
  secret: string;
}

/**
 * Starts TOTP enrolment. An abandoned earlier attempt leaves an unverified
 * factor behind, which would make enroll() fail, so those are cleared first.
 */
export const startTotpEnrollment = async (): Promise<{ data?: TotpEnrollment; error?: string }> => {
  if (!isSupabaseConfigured() || !supabase) return { error: 'Server bilan aloqa yo‘q' };
  for (const f of await listTotpFactors()) {
    if (f.status === 'unverified') await supabase.auth.mfa.unenroll({ factorId: f.id });
  }
  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: 'totp',
    // The name authenticator apps show above the code. Without it Supabase
    // uses the host of the project's Site URL, which was localhost:3000.
    issuer: 'dongeunconsulting.com',
    friendlyName: `Authenticator ${new Date().toISOString().slice(0, 10)}`,
  });
  if (error || !data) return { error: errorText(error, '2FA ni boshlab bo‘lmadi') };
  return { data: { factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret } };
};

/** Verifies a 6-digit code. On success the session is upgraded to aal2. */
export const verifyTotp = async (factorId: string, code: string): Promise<{ error?: string }> => {
  if (!isSupabaseConfigured() || !supabase) return { error: 'Server bilan aloqa yo‘q' };
  const clean = code.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(clean)) return { error: '6 xonali kodni kiriting' };
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: clean });
  if (error) {
    if (error.status === 429) return { error: 'Juda ko‘p urinish. Birozdan so‘ng qayta urining.' };
    return { error: 'Kod noto‘g‘ri yoki muddati o‘tgan' };
  }
  return {};
};

/** Removing a verified factor requires an aal2 session; Supabase enforces it. */
export const removeTotpFactor = async (factorId: string): Promise<{ error?: string }> => {
  if (!isSupabaseConfigured() || !supabase) return { error: 'Server bilan aloqa yo‘q' };
  const { error } = await supabase.auth.mfa.unenroll({ factorId });
  return error ? { error: errorText(error, '2FA ni o‘chirib bo‘lmadi') } : {};
};

const invokeBackupCodes = async (body: Record<string, unknown>) => {
  if (!isSupabaseConfigured() || !supabase) return { error: 'Server bilan aloqa yo‘q' } as any;
  const { data, error } = await supabase.functions.invoke('mfa-backup-codes', { body });
  if (error) {
    const detail = await error.context?.json?.().catch(() => null);
    return { error: detail?.error || error.message };
  }
  if (data?.error) return { error: data.error };
  return { data };
};

export const generateBackupCodes = async (): Promise<{ codes?: string[]; error?: string }> => {
  const res = await invokeBackupCodes({ action: 'generate' });
  return res.error ? { error: res.error } : { codes: res.data?.codes ?? [] };
};

export const backupCodesRemaining = async (): Promise<number | null> => {
  const res = await invokeBackupCodes({ action: 'status' });
  return res.error ? null : (res.data?.remaining ?? 0);
};

/** Removes the caller's TOTP factors in exchange for one unused backup code. */
export const redeemBackupCode = async (code: string): Promise<{ error?: string }> => {
  const res = await invokeBackupCodes({ action: 'redeem', code });
  if (res.error) return { error: res.error };
  // The factor list changed server-side; pick up a fresh session so the
  // client's assurance level reflects it.
  await supabase.auth.refreshSession();
  return {};
};

export interface StaffMfaStatus {
  user_id: string;
  full_name: string;
  email: string;
  role: string;
  has_totp: boolean;
  backup_codes_left: number;
}

export const fetchStaffMfaStatus = async (): Promise<StaffMfaStatus[]> => {
  if (!isSupabaseConfigured() || !supabase) return [];
  const { data, error } = await supabase.rpc('admin_mfa_status');
  return error || !Array.isArray(data) ? [] : (data as StaffMfaStatus[]);
};

export const setAdminMfaEnforced = async (enabled: boolean): Promise<{ error?: string }> => {
  if (!isSupabaseConfigured() || !supabase) return { error: 'Server bilan aloqa yo‘q' };
  const { error } = await supabase.rpc('set_admin_mfa_enforced', { enabled });
  return error ? { error: error.message } : {};
};
