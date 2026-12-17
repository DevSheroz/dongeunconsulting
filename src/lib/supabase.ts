import { createClient } from '@supabase/supabase-js';

export const getSupabaseUrl = (): string => {
  const url = import.meta.env.VITE_SUPABASE_URL || '';
  return url.trim();
};

export const getSupabaseAnonKey = (): string => {
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';
  return key.trim();
};

export const isSupabaseConfigured = (): boolean => {
  const url = getSupabaseUrl();
  const key = getSupabaseAnonKey();

  const isValidUrl = Boolean(url) && url.startsWith('https://') && !url.includes('YOUR_SUPABASE_PROJECT_URL');
  const isValidKey = Boolean(key) && key.length > 20 && !key.includes('YOUR_SUPABASE_PUBLISHABLE_KEY');

  return isValidUrl && isValidKey;
};

const rawUrl = getSupabaseUrl();
const rawKey = getSupabaseAnonKey();

/**
 * Makes the session immune to a wrong computer clock.
 *
 * Auth responses carry `expires_at`, an absolute time on the server's clock,
 * and supabase-js compares it with Date.now(). On a PC whose clock ran about an
 * hour ahead (a wrong Windows time zone with the time set by hand), every new
 * token looked expired the moment it arrived: the browser renewed it hundreds
 * of times an hour, hit the auth rate limit (429), and supabase-js then dropped
 * the session - logging the user out mid-task.
 *
 * Without `expires_at`, supabase-js computes it as Date.now() + expires_in
 * (auth-js lib/fetch.js), so the expiry is measured on the same clock it is
 * later checked against, however wrong that clock is. The server still
 * enforces the real expiry; only the browser's renewal timing changes.
 */
const skewSafeFetch: typeof fetch = async (input, init) => {
  const res = await fetch(input, init);
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  if (!res.ok || !url.includes('/auth/v1/')) return res;
  if (!(res.headers.get('content-type') || '').includes('application/json')) return res;

  const body = await res.clone().json().catch(() => null);
  if (!body || typeof body !== 'object' || typeof body.expires_in !== 'number' || !('expires_at' in body)) {
    return res;
  }
  delete body.expires_at;

  const headers = new Headers(res.headers);
  headers.delete('content-length');
  headers.delete('content-encoding');
  return new Response(JSON.stringify(body), { status: res.status, statusText: res.statusText, headers });
};

// Initialize client with configured URL and Key directly
let client;
if (rawUrl && rawKey) {
  try {
    client = createClient(rawUrl, rawKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'dongeun_supabase_auth_token',
      },
      global: { fetch: skewSafeFetch },
    });
  } catch (e) {
    console.warn('Supabase client initialization warning:', e);
    client = null;
  }
} else {
  client = null;
}

export const supabase = client as any;

/**
 * STORAGE
 *
 * Both buckets are private. Uploads therefore return a storage *path*, not a
 * URL, and the path is what gets persisted. A viewable URL is minted on demand
 * by the getSigned*Url helpers below and expires - never store one.
 *
 * The buckets used to be public with a policy allowing anyone to upload, which
 * meant a student's passport scan was readable by anyone who knew or guessed
 * its URL.
 */
export const uploadDocumentFile = async (file: File, filePath: string): Promise<string | null> => {
  if (!isSupabaseConfigured() || !supabase) return null;
  try {
    const { data, error } = await supabase.storage.from('documents').upload(filePath, file, {
      upsert: true,
    });
    if (error) {
      console.error('Supabase Storage document upload error:', error.message);
      return null;
    }
    return data.path;
  } catch (err) {
    console.error('Storage upload exception:', err);
    return null;
  }
};

export const uploadAvatarFile = async (file: File, filePath: string): Promise<string | null> => {
  if (!isSupabaseConfigured() || !supabase) return null;
  try {
    const { data, error } = await supabase.storage.from('avatars').upload(filePath, file, {
      upsert: true,
    });
    if (error) {
      console.error('Supabase Storage avatar upload error:', error.message);
      return null;
    }
    return data.path;
  } catch (err) {
    console.error('Avatar upload exception:', err);
    return null;
  }
};

/**
 * Best-effort cleanup of a replaced avatar. Needs the avatars_storage_delete
 * policy (rls_policies.sql); without it the call is refused and the old file
 * simply stays in the bucket, which is harmless.
 */
export const removeAvatarFile = async (path: string): Promise<void> => {
  if (!isSupabaseConfigured() || !supabase || !path || /^(data:|blob:|https?:)/.test(path)) return;
  const { error } = await supabase.storage.from('avatars').remove([path]);
  if (error) console.warn('Old avatar not removed:', error.message);
};

/** Mints a temporary readable URL for a stored path. Call at render time. */
const signedUrl = async (
  bucket: 'documents' | 'avatars',
  path: string,
  expiresInSeconds: number
): Promise<string | null> => {
  if (!isSupabaseConfigured() || !supabase || !path) return null;
  // Anything already absolute predates private buckets; hand it back unchanged.
  if (path.startsWith('http')) return path;
  try {
    const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expiresInSeconds);
    if (error) {
      console.error(`Supabase Storage signed URL error (${bucket}):`, error.message);
      return null;
    }
    return data.signedUrl;
  } catch (err) {
    console.error('Signed URL exception:', err);
    return null;
  }
};

export const getSignedDocumentUrl = (path: string, expiresInSeconds = 3600) =>
  signedUrl('documents', path, expiresInSeconds);

export const getSignedAvatarUrl = (path: string, expiresInSeconds = 3600) =>
  signedUrl('avatars', path, expiresInSeconds);

/**
 * USER PROVISIONING
 *
 * Creating an account for someone else needs the service_role key, which must
 * never exist in the browser. This delegates to the create-staff-user Edge
 * Function, which holds that key server-side and checks that the caller is an
 * ADMIN before doing anything.
 *
 * Replaces saveEmployee()'s localStorage-only record, which produced a
 * "user" that existed in exactly one browser and could never really log in.
 */
/**
 * The roles create-staff-user will provision. Deliberately narrower than
 * UserRole: BOSH_RAHBAR and RAHBAR exist in the UI but are not in the Edge
 * Function's ALLOWED_ROLES, so requesting one would fail server-side. Keep
 * this in sync with ALLOWED_ROLES in supabase/functions/create-staff-user.
 */
export const PROVISIONABLE_ROLES = [
  'STUDENT',
  'CONSULTANT',
  'CALL_CENTER',
  'DIRECTOR',
  'ADMIN',
  'ACCOUNTANT',
] as const;

export type ProvisionableRole = (typeof PROVISIONABLE_ROLES)[number];

export interface CreateUserInput {
  email: string;
  full_name: string;
  role: ProvisionableRole;
  username?: string;
  phone?: string;
  /** MUTAXASSISLIK / LAVOZIMI - a job title only; it never affects `role`. */
  specialization?: string;
  password?: string;
  send_invite?: boolean;
  student_id?: string;
}

export interface CreateUserResult {
  success: boolean;
  error?: string;
  user?: { id: string; email: string; username: string; full_name: string; role: string };
}

export const createStaffUser = async (input: CreateUserInput): Promise<CreateUserResult> => {
  if (!isSupabaseConfigured() || !supabase) {
    return { success: false, error: 'Server bilan aloqa yo‘q - foydalanuvchi yaratib bo‘lmaydi.' };
  }
  try {
    const { data, error } = await supabase.functions.invoke('create-staff-user', {
      body: input,
    });
    if (error) {
      // Edge Function errors carry their message in the response body.
      const detail = await error.context?.json?.().catch(() => null);
      return { success: false, error: detail?.error || error.message };
    }
    if (data?.error) return { success: false, error: data.error };
    return { success: true, user: data?.user };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Kutilmagan xatolik' };
  }
};

/**
 * Changes a user's role.
 *
 * role decides what RLS lets someone see, so the column is not writable from
 * the browser - authenticated has no UPDATE privilege on it. This is the only
 * route, and the function requires an ADMIN caller.
 */
export const updateStaffRole = async (
  userId: string,
  role: ProvisionableRole
): Promise<CreateUserResult> => {
  if (!isSupabaseConfigured() || !supabase) {
    return { success: false, error: 'Server bilan aloqa yo‘q - rolni o‘zgartirib bo‘lmaydi.' };
  }
  try {
    const { data, error } = await supabase.functions.invoke('admin-update-role', {
      body: { user_id: userId, role },
    });
    if (error) {
      const detail = await error.context?.json?.().catch(() => null);
      return { success: false, error: detail?.error || error.message };
    }
    if (data?.error) return { success: false, error: data.error };
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Kutilmagan xatolik' };
  }
};

/**
 * Sets a new password for an existing account.
 *
 * Only the service_role key may write to auth.users, so this has to go through
 * the server. Editing the password field alone would rewrite a local record
 * while the real credential stayed as it was.
 */
export const resetStaffPassword = async (
  userId: string,
  password: string
): Promise<CreateUserResult> => {
  if (!isSupabaseConfigured() || !supabase) {
    return { success: false, error: 'Server bilan aloqa yo‘q - parol almashtirib bo‘lmaydi.' };
  }
  try {
    const { data, error } = await supabase.functions.invoke('admin-reset-password', {
      body: { user_id: userId, password },
    });
    if (error) {
      const detail = await error.context?.json?.().catch(() => null);
      return { success: false, error: detail?.error || error.message };
    }
    if (data?.error) return { success: false, error: data.error };
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Kutilmagan xatolik' };
  }
};

/**
 * Deletes both halves of an account via the delete-staff-user Edge Function.
 *
 * Removing only the profile row would leave a usable credential behind - the
 * person could still sign in, they would simply have no role. Only the
 * service_role key can delete from auth.users, so this must go through the
 * server.
 */
export const deleteStaffUser = async (userId: string): Promise<CreateUserResult> => {
  if (!isSupabaseConfigured() || !supabase) {
    return { success: false, error: 'Server bilan aloqa yo‘q - o‘chirib bo‘lmaydi.' };
  }
  try {
    const { data, error } = await supabase.functions.invoke('delete-staff-user', {
      body: { user_id: userId },
    });
    if (error) {
      const detail = await error.context?.json?.().catch(() => null);
      return { success: false, error: detail?.error || error.message };
    }
    if (data?.error) return { success: false, error: data.error };
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Kutilmagan xatolik' };
  }
};
