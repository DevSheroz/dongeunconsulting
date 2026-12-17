import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { User, UserRole } from '../types';
import { supabase, isSupabaseConfigured, uploadAvatarFile, removeAvatarFile } from '../lib/supabase';
import {
  getAssuranceLevel,
  listTotpFactors,
  isAdminMfaEnforced,
  verifyTotp,
  redeemBackupCode,
} from '../lib/mfa';
import { PRIVACY_POLICY_VERSION } from '../lib/onboarding';

/**
 * AUTHENTICATION
 *
 * Supabase Auth is the only way in. The previous implementation tried four
 * sources in turn - a hardcoded DEMO_USERS table, then Supabase, then employee
 * records in localStorage, then students matched on a `Parol:` line inside a
 * free-text notes field. Any of the three fallbacks would authenticate someone
 * with no server-side session at all, which is why creating staff appeared to
 * work while nothing reached the database.
 *
 * Three specific behaviours were removed and should not come back:
 *
 *   1. The useState initializer returned DEMO_USERS.konsultant.user when no
 *      session was stored, silently authenticating every first-time visitor as
 *      a CONSULTANT.
 *   2. A `useEffect` signed in with a shared hardcoded password and, on
 *      failure, called signUp() - retrying once a minute forever. It created
 *      unconfirmed accounts with no profile row and exhausted the project's
 *      email quota, which in turn blocked genuine password recovery.
 *   3. Passwords were compared against localStorage records in the browser.
 *
 * localStorage still holds the session (dongeun_auth_user), which is what it
 * is for. It no longer holds credentials or acts as an authority on identity -
 * the profile row in public.users decides the role, and RLS enforces it.
 *
 * TWO-FACTOR
 *
 * Someone with a verified TOTP factor is not signed in after the password
 * step: login() returns mfaRequired and the profile is held back until
 * verifyMfa() upgrades the session to aal2. A page reload in between signs
 * them out rather than resuming a half-finished sign-in.
 *
 * mfaSetupRequired is set for an ADMIN without an aal2 session while
 * enforcement is on. It only routes them to /setup-2fa; the actual refusal is
 * server-side, where auth_role() returns NULL for that session.
 */

type LoginResult = {
  success: boolean;
  error?: string;
  role?: UserRole;
  mfaRequired?: boolean;
};

interface AuthContextType {
  user: User | null;
  role: UserRole | null;
  loading: boolean;
  login: (email: string, password: string, captchaToken?: string) => Promise<LoginResult>;
  /** Second step of sign-in: a 6-digit TOTP code. */
  verifyMfa: (code: string) => Promise<LoginResult>;
  /** Second step via a one-time backup code; removes the lost authenticator. */
  loginWithBackupCode: (code: string) => Promise<LoginResult>;
  cancelMfa: () => void;
  mfaPending: boolean;
  mfaSetupRequired: boolean;
  /** Re-reads the session after the user enrols a factor. */
  refreshMfaState: () => Promise<void>;
  logout: () => void;
  /** Uploads a new profile photo to the avatars bucket, or removes it with null. */
  updateUserAvatar: (file: File | null) => Promise<{ error?: string }>;
  /** Saves the signed-in user's own name and phone to public.users. */
  updateProfile: (changes: { full_name: string; phone: string }) => Promise<{ error?: string }>;
  /** Records consent to the privacy policy (first sign-in, step 1). */
  acceptPrivacyPolicy: () => Promise<{ error?: string }>;
  /** Replaces the staff-issued password with the user's own (first sign-in, step 2). */
  changeOwnPassword: (newPassword: string) => Promise<{ error?: string }>;
  /** Whether the current session's password sign-in happened within `maxAgeMs`. */
  signedInRecently: (maxAgeMs: number) => Promise<boolean>;
  getRolePath: (role: UserRole) => string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/** Cached session, so a reload does not flash the login screen. */
const SESSION_KEY = 'dongeun_auth_user';

const readCachedUser = (): User | null => {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw || raw === 'undefined') return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.id && parsed.role ? (parsed as User) : null;
  } catch {
    return null;
  }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // No fallback user here. Someone with no session is signed out, full stop.
  const [user, setUser] = useState<User | null>(readCachedUser);
  const [loading, setLoading] = useState(false);
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [mfaSetupRequired, setMfaSetupRequired] = useState(false);
  // The profile of someone who has passed the password step but not TOTP.
  const pendingProfile = useRef<User | null>(null);

  const persist = (next: User | null) => {
    setUser(next);
    if (next) localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    else localStorage.removeItem(SESSION_KEY);
    window.dispatchEvent(new Event('dongeun_user_updated'));
  };

  /**
   * Builds the app's user from the auth identity plus its public.users profile.
   * A missing profile row is a hard failure rather than a defaulted STUDENT:
   * without it auth_role() is NULL server-side and every query returns nothing,
   * so signing the person in would only produce empty screens.
   */
  const loadProfile = async (authId: string, email: string): Promise<User | null> => {
    const { data, error } = await supabase.from('users').select('*').eq('id', authId).single();
    if (error || !data) return null;
    return {
      id: authId,
      username: data.username || email.split('@')[0],
      email: data.email || email,
      full_name: data.full_name || email,
      role: data.role as UserRole,
      phone: data.phone,
      avatar_url: data.avatar_url,
      // Absent keys stay undefined (column not deployed yet), never null.
      privacy_version: data.privacy_version,
      privacy_accepted_at: data.privacy_accepted_at,
      password_changed_at: data.password_changed_at,
    };
  };

  /** ADMIN on a session below aal2 while enforcement is on. */
  const needsAdminSetup = async (profile: User, currentLevel: string | null) =>
    profile.role === 'ADMIN' && currentLevel !== 'aal2' && (await isAdminMfaEnforced());

  /**
   * Called once the password has been accepted and the profile loaded. Either
   * completes the sign-in, or parks the profile until TOTP is verified.
   */
  const completeSignIn = async (profile: User): Promise<LoginResult> => {
    const aal = await getAssuranceLevel();
    if (aal.next === 'aal2' && aal.current !== 'aal2') {
      const factor = (await listTotpFactors()).find((f) => f.status === 'verified');
      if (factor) {
        pendingProfile.current = profile;
        setMfaFactorId(factor.id);
        return { success: false, mfaRequired: true };
      }
    }
    setMfaSetupRequired(await needsAdminSetup(profile, aal.current));
    persist(profile);
    return { success: true, role: profile.role };
  };

  /**
   * Reconcile the cached session against the server on load. If the Supabase
   * session is gone or the profile was deleted, the cached copy is stale and
   * the user is signed out rather than left holding a role they no longer have.
   */
  useEffect(() => {
    if (!isSupabaseConfigured() || !supabase) return;
    let cancelled = false;

    (async () => {
      const { data } = await supabase.auth.getSession();
      const session = data?.session;

      if (!session?.user) {
        if (!cancelled && user) persist(null);
        return;
      }

      const profile = await loadProfile(session.user.id, session.user.email || '');
      if (cancelled) return;
      if (!profile) {
        await supabase.auth.signOut({ scope: 'local' });
        persist(null);
        return;
      }

      // A session stuck between the password and the TOTP step is not resumed.
      const aal = await getAssuranceLevel();
      if (cancelled) return;
      if (aal.next === 'aal2' && aal.current !== 'aal2') {
        await supabase.auth.signOut({ scope: 'local' });
        persist(null);
        return;
      }
      setMfaSetupRequired(await needsAdminSetup(profile, aal.current));
      persist(profile);
    })();

    return () => {
      cancelled = true;
    };
    // Runs once on mount; `user` is intentionally not a dependency, since
    // persist() would otherwise retrigger it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * Follow supabase-js when it drops the session - a logout elsewhere, a
   * revoked or reused refresh token, a failed refresh. Without this the cached
   * profile kept the user "signed in" with no token: every write went out as
   * anon, was refused with 401, and the edit vanished on the next reload.
   * Only SIGNED_OUT is handled; sign-in is driven by login() and verifyMfa().
   * The callback must not call supabase.auth itself (it would deadlock).
   */
  useEffect(() => {
    if (!isSupabaseConfigured() || !supabase) return;
    const { data } = supabase.auth.onAuthStateChange((event: string) => {
      if (event !== 'SIGNED_OUT') return;
      pendingProfile.current = null;
      setMfaFactorId(null);
      setMfaSetupRequired(false);
      persist(null);
    });
    return () => data?.subscription?.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Keep tabs in the same browser consistent. */
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === SESSION_KEY) setUser(readCachedUser());
    };
    const onUpdated = () => setUser(readCachedUser());
    window.addEventListener('storage', onStorage);
    window.addEventListener('dongeun_user_updated', onUpdated);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('dongeun_user_updated', onUpdated);
    };
  }, []);

  const login = async (
    emailInput: string,
    passwordInput: string,
    captchaToken?: string
  ): Promise<LoginResult> => {
    if (!isSupabaseConfigured() || !supabase) {
      return { success: false, error: 'Server bilan aloqa yo‘q - tizimga kirib bo‘lmaydi.' };
    }

    const email = emailInput.trim().toLowerCase();
    const password = passwordInput;

    if (!email.includes('@')) {
      return { success: false, error: 'Email manzilini to‘liq kiriting (masalan: ism@dongeun.uz).' };
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
        // Required by Supabase once CAPTCHA protection is switched on in the
        // dashboard; ignored until then.
        options: captchaToken ? { captchaToken } : undefined,
      });
      if (error || !data?.user) {
        if (error?.status === 429) {
          return { success: false, error: 'Juda ko‘p urinish. Bir necha daqiqadan so‘ng qayta urining.' };
        }
        if (/captcha/i.test(error?.message || '')) {
          return { success: false, error: 'Xavfsizlik tekshiruvidan o‘ting (CAPTCHA) va qayta urining.' };
        }
        return { success: false, error: 'Email yoki parol noto‘g‘ri.' };
      }

      const profile = await loadProfile(data.user.id, data.user.email || email);
      if (!profile) {
        // Credential without a profile: sign back out so they are not left in
        // a half-authenticated state that shows empty screens.
        await supabase.auth.signOut({ scope: 'local' });
        return {
          success: false,
          error: 'Hisobingiz uchun profil topilmadi. Administratorga murojaat qiling.',
        };
      }

      return await completeSignIn(profile);
    } catch (err: any) {
      return { success: false, error: err?.message || 'Kutilmagan xatolik' };
    } finally {
      setLoading(false);
    }
  };

  const finishMfa = async (): Promise<LoginResult> => {
    const profile = pendingProfile.current;
    if (!profile) return { success: false, error: 'Sessiya topilmadi. Qaytadan kiring.' };
    const aal = await getAssuranceLevel();
    pendingProfile.current = null;
    setMfaFactorId(null);
    setMfaSetupRequired(await needsAdminSetup(profile, aal.current));
    persist(profile);
    return { success: true, role: profile.role };
  };

  const verifyMfa = async (code: string): Promise<LoginResult> => {
    if (!mfaFactorId) return { success: false, error: 'Sessiya topilmadi. Qaytadan kiring.' };
    setLoading(true);
    try {
      const { error } = await verifyTotp(mfaFactorId, code);
      if (error) return { success: false, error };
      return await finishMfa();
    } finally {
      setLoading(false);
    }
  };

  const loginWithBackupCode = async (code: string): Promise<LoginResult> => {
    if (!pendingProfile.current) return { success: false, error: 'Sessiya topilmadi. Qaytadan kiring.' };
    setLoading(true);
    try {
      const { error } = await redeemBackupCode(code);
      if (error) return { success: false, error };
      return await finishMfa();
    } finally {
      setLoading(false);
    }
  };

  const cancelMfa = () => {
    pendingProfile.current = null;
    setMfaFactorId(null);
    if (isSupabaseConfigured() && supabase) supabase.auth.signOut({ scope: 'local' });
  };

  const refreshMfaState = async () => {
    if (!user) return;
    const aal = await getAssuranceLevel();
    setMfaSetupRequired(await needsAdminSetup(user, aal.current));
  };

  const logout = () => {
    if (isSupabaseConfigured() && supabase) supabase.auth.signOut({ scope: 'local' });
    pendingProfile.current = null;
    setMfaFactorId(null);
    setMfaSetupRequired(false);
    persist(null);
  };

  /**
   * Uploads a new profile photo to the private `avatars` bucket, or removes it
   * when `file` is null. The profile row keeps only the storage path; screens
   * turn it into a signed URL with useAvatarUrl().
   *
   * This used to write the image itself into avatar_url as a base64 data URI -
   * megabytes inside a table row, copied into the cached session in
   * localStorage and sent to every client that read the users table.
   *
   * Each upload gets a fresh file name so a cached signed URL can never show
   * the previous picture; the old file is then deleted.
   */
  const updateUserAvatar = async (file: File | null): Promise<{ error?: string }> => {
    if (!user) return { error: 'Tizimga kirilmagan' };
    if (!isSupabaseConfigured() || !supabase) return { error: 'Server bilan aloqa yo‘q' };

    const previous = user.avatar_url || '';
    let path: string | null = null;

    if (file) {
      // The storage policies parse the first path segment: it must be our id.
      const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
      path = await uploadAvatarFile(file, `${user.id}/avatar-${Date.now()}.${ext}`);
      if (!path) return { error: 'Rasm yuklanmadi. Qaytadan urinib ko‘ring.' };
    }

    const { data, error } = await supabase
      .from('users')
      .update({ avatar_url: path })
      .eq('id', user.id)
      .select('id');
    if (error || !data?.length) {
      if (path) await removeAvatarFile(path);
      return { error: error?.message || 'Profil yangilanmadi' };
    }

    persist({ ...user, avatar_url: path || undefined });
    if (previous && previous !== path) await removeAvatarFile(previous);
    return {};
  };

  /**
   * The profile form used to write only to the cached session in
   * localStorage, so a change showed until the next load from the server and
   * then reverted. This writes the profile row. `.select()` turns an update
   * that RLS filtered to zero rows into a visible failure.
   */
  const updateProfile = async (changes: { full_name: string; phone: string }) => {
    if (!user) return { error: 'Tizimga kirilmagan' };
    if (!isSupabaseConfigured() || !supabase) return { error: 'Server bilan aloqa yo‘q' };
    const full_name = changes.full_name.trim();
    const phone = changes.phone.trim();
    if (!full_name) return { error: 'Ism kiritilmadi' };

    const { data, error } = await supabase
      .from('users')
      .update({ full_name, phone: phone || null, updated_at: new Date().toISOString() })
      .eq('id', user.id)
      .select('full_name, phone');
    if (error || !data || data.length === 0) {
      return { error: error?.message || 'Profil saqlanmadi' };
    }
    persist({ ...user, full_name: data[0].full_name, phone: data[0].phone ?? undefined });
    return {};
  };

  /** The server stamps the time; the profile keeps what it returned. */
  const acceptPrivacyPolicy = async () => {
    if (!user) return { error: 'Tizimga kirilmagan' };
    if (!isSupabaseConfigured() || !supabase) return { error: 'Server bilan aloqa yo‘q' };
    const { data, error } = await supabase.rpc('accept_privacy_policy', { p_version: PRIVACY_POLICY_VERSION });
    if (error) return { error: error.message };
    persist({
      ...user,
      privacy_version: Math.max(user.privacy_version ?? 0, PRIVACY_POLICY_VERSION),
      privacy_accepted_at: (data as string) || new Date().toISOString(),
    });
    return {};
  };

  /**
   * The first-sign-in password step does not ask for the old password: the
   * student typed it (or Chrome filled it) moments earlier. This is what makes
   * that true - an older session is sent back to sign in first.
   */
  const signedInRecently = async (maxAgeMs: number) => {
    if (!isSupabaseConfigured() || !supabase) return false;
    const { data } = await supabase.auth.getSession();
    const at = data?.session?.user?.last_sign_in_at;
    return !!at && Date.now() - new Date(at).getTime() <= maxAgeMs;
  };

  /**
   * Changes the real credential. password_changed_at is then set by the
   * trigger on auth.users (student_onboarding.sql), not by this client, and is
   * read back from the server. Callers check signedInRecently() first.
   */
  const changeOwnPassword = async (newPassword: string) => {
    if (!user) return { error: 'Tizimga kirilmagan' };
    if (!isSupabaseConfigured() || !supabase) return { error: 'Server bilan aloqa yo‘q' };
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      const msg = error.message || '';
      if ((error as any).code === 'same_password' || /different from the old/i.test(msg)) {
        return { error: 'Yangi parol sizga berilgan paroldan farq qilishi kerak.' };
      }
      if (/reauth|nonce/i.test(msg)) {
        return { error: 'Xavfsizlik uchun tizimdan chiqib, qayta kiring va parolni yana o‘zgartiring.' };
      }
      if (/weak|short|characters/i.test(msg)) return { error: 'Parol juda oddiy. Uzunroq va murakkabroq parol tanlang.' };
      return { error: msg || 'Parol o‘zgartirilmadi.' };
    }
    const fresh = await loadProfile(user.id, user.email);
    persist({
      ...(fresh || user),
      // If the read-back fails, the step is still done for this session.
      password_changed_at: fresh?.password_changed_at || new Date().toISOString(),
    });
    return {};
  };

  const getRolePath = (role: UserRole): string => {
    switch (role) {
      case 'STUDENT':
        return '/student';
      case 'CONSULTANT':
        return '/consultant';
      case 'CALL_CENTER':
        return '/call-center';
      case 'DIRECTOR':
      case 'BOSH_RAHBAR':
      case 'RAHBAR':
        return '/director';
      case 'ADMIN':
      case 'ACCOUNTANT':
        return '/admin';
      default:
        return '/login';
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user ? user.role : null,
        loading,
        login,
        verifyMfa,
        loginWithBackupCode,
        cancelMfa,
        mfaPending: mfaFactorId !== null,
        mfaSetupRequired,
        refreshMfaState,
        logout,
        updateUserAvatar,
        updateProfile,
        acceptPrivacyPolicy,
        changeOwnPassword,
        signedInRecently,
        getRolePath,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth AuthProvider ichida ishlatilishi kerak');
  }
  return context;
};
