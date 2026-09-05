import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole } from '../types';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

/**
 * AUTHENTICATION
 *
 * Supabase Auth is the only way in. The previous implementation tried four
 * sources in turn — a hardcoded DEMO_USERS table, then Supabase, then employee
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
 *      failure, called signUp() — retrying once a minute forever. It created
 *      unconfirmed accounts with no profile row and exhausted the project's
 *      email quota, which in turn blocked genuine password recovery.
 *   3. Passwords were compared against localStorage records in the browser.
 *
 * localStorage still holds the session (dongeun_auth_user), which is what it
 * is for. It no longer holds credentials or acts as an authority on identity —
 * the profile row in public.users decides the role, and RLS enforces it.
 */

interface AuthContextType {
  user: User | null;
  role: UserRole | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string; role?: UserRole }>;
  logout: () => void;
  updateUserAvatar: (avatarUrl: string) => void;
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
    };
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
        await supabase.auth.signOut();
        persist(null);
        return;
      }
      persist(profile);
    })();

    return () => {
      cancelled = true;
    };
    // Runs once on mount; `user` is intentionally not a dependency, since
    // persist() would otherwise retrigger it.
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
    passwordInput: string
  ): Promise<{ success: boolean; error?: string; role?: UserRole }> => {
    if (!isSupabaseConfigured() || !supabase) {
      return { success: false, error: 'Supabase ulanmagan — tizimga kirib bo‘lmaydi.' };
    }

    const email = emailInput.trim().toLowerCase();
    const password = passwordInput;

    if (!email.includes('@')) {
      return { success: false, error: 'Email manzilini to‘liq kiriting (masalan: ism@dongeun.uz).' };
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data?.user) {
        return { success: false, error: 'Email yoki parol noto‘g‘ri.' };
      }

      const profile = await loadProfile(data.user.id, data.user.email || email);
      if (!profile) {
        // Credential without a profile: sign back out so they are not left in
        // a half-authenticated state that shows empty screens.
        await supabase.auth.signOut();
        return {
          success: false,
          error: 'Hisobingiz uchun profil topilmadi. Administratorga murojaat qiling.',
        };
      }

      persist(profile);
      return { success: true, role: profile.role };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Kutilmagan xatolik' };
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    if (isSupabaseConfigured() && supabase) supabase.auth.signOut();
    persist(null);
  };

  /**
   * Avatars live on the profile row, so a new picture follows the person to
   * every device instead of staying in the browser that uploaded it.
   */
  const updateUserAvatar = async (avatarUrl: string) => {
    if (!user) return;
    persist({ ...user, avatar_url: avatarUrl });
    if (isSupabaseConfigured() && supabase) {
      const { error } = await supabase.from('users').update({ avatar_url: avatarUrl }).eq('id', user.id);
      if (error) console.error('[Auth] Avatarni saqlashda xatolik:', error.message);
    }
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
        logout,
        updateUserAvatar,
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
