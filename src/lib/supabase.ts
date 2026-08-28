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
 * Uploads a document file directly to Supabase Storage 'documents' bucket.
 * Returns public URL on success.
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
    const { data: publicUrlData } = supabase.storage.from('documents').getPublicUrl(data.path);
    return publicUrlData.publicUrl;
  } catch (err) {
    console.error('Storage upload exception:', err);
    return null;
  }
};

/**
 * Uploads an avatar image to Supabase Storage 'avatars' bucket.
 */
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
    const { data: publicUrlData } = supabase.storage.from('avatars').getPublicUrl(data.path);
    return publicUrlData.publicUrl;
  } catch (err) {
    console.error('Avatar upload exception:', err);
    return null;
  }
};
