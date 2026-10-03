import { useEffect, useState } from 'react';
import { getSignedAvatarUrl } from '../lib/supabase';

/**
 * avatar_url holds a path in the private `avatars` bucket, so it has to be
 * exchanged for a signed URL before an <img> can show it. Never store the
 * signed URL - it expires.
 *
 * Every upload gets a new path, so a path's image never changes and its signed
 * URL can be shared by every avatar on screen until shortly before it expires.
 *
 * Values written before the bucket was used - data: URIs and absolute URLs -
 * are returned as they are until the person uploads a new photo.
 */

const TTL_SECONDS = 3600;
const cache = new Map<string, { url: Promise<string | null>; expires: number }>();

const isDirect = (value: string) => /^(data:|blob:|https?:)/.test(value);

const resolve = (path: string): Promise<string | null> => {
  const hit = cache.get(path);
  if (hit && hit.expires > Date.now()) return hit.url;
  const url = getSignedAvatarUrl(path, TTL_SECONDS);
  // Renew a minute early, so an image never renders with a just-expired URL.
  cache.set(path, { url, expires: Date.now() + (TTL_SECONDS - 60) * 1000 });
  url.then((u) => {
    if (!u) cache.delete(path); // a failure should be retried, not remembered
  });
  return url;
};

export const useAvatarUrl = (value?: string | null): string | null => {
  const [url, setUrl] = useState<string | null>(() => (value && isDirect(value) ? value : null));

  useEffect(() => {
    if (!value) {
      setUrl(null);
      return;
    }
    if (isDirect(value)) {
      setUrl(value);
      return;
    }
    let cancelled = false;
    resolve(value).then((u) => {
      if (!cancelled) setUrl(u);
    });
    return () => {
      cancelled = true;
    };
  }, [value]);

  return url;
};
