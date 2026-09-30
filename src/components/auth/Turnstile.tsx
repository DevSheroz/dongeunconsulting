import { useEffect, useImperativeHandle, useRef, forwardRef } from 'react';

/**
 * Cloudflare Turnstile CAPTCHA.
 *
 * Supabase Auth verifies the token server-side once "Enable CAPTCHA
 * protection" is switched on (Authentication → Attack Protection) with the
 * Turnstile secret key. From then on every password sign-in without a valid
 * token is refused, whatever the client does.
 *
 * Renders nothing when VITE_TURNSTILE_SITE_KEY is unset, so the widget can ship
 * before the dashboard switch is flipped. Ship it FIRST: enabling CAPTCHA in
 * Supabase while the deployed client sends no token locks everyone out.
 *
 * A token is single-use; call reset() after every sign-in attempt.
 */

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opts: Record<string, unknown>) => string;
      reset: (id?: string) => void;
      remove: (id?: string) => void;
    };
  }
}

export const TURNSTILE_SITE_KEY: string = (import.meta.env.VITE_TURNSTILE_SITE_KEY || '').trim();

const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

let scriptPromise: Promise<void> | null = null;
const loadScript = () => {
  if (window.turnstile) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise<void>((resolve, reject) => {
      const s = document.createElement('script');
      s.src = SCRIPT_SRC;
      s.async = true;
      s.defer = true;
      s.onload = () => resolve();
      s.onerror = () => {
        scriptPromise = null;
        reject(new Error('Turnstile yuklanmadi'));
      };
      document.head.appendChild(s);
    });
  }
  return scriptPromise;
};

export interface TurnstileHandle {
  reset: () => void;
}

interface TurnstileProps {
  onToken: (token: string | null) => void;
  /** Called with Cloudflare's error code (e.g. 110200 = domain not allowed for this site key). */
  onError?: (code: string) => void;
  theme?: 'light' | 'dark';
}

export const Turnstile = forwardRef<TurnstileHandle, TurnstileProps>(({ onToken, onError, theme = 'light' }, ref) => {
  const container = useRef<HTMLDivElement>(null);
  const widgetId = useRef<string | null>(null);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  useImperativeHandle(ref, () => ({
    reset: () => {
      onTokenRef.current(null);
      if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current);
    },
  }));

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return;
    let cancelled = false;
    loadScript()
      .then(() => {
        if (cancelled || !container.current || !window.turnstile) return;
        widgetId.current = window.turnstile.render(container.current, {
          sitekey: TURNSTILE_SITE_KEY,
          theme,
          // Fills the form column instead of a fixed 300px box, and stays
          // hidden unless Cloudflare actually needs the visitor to click.
          size: 'flexible',
          appearance: 'interaction-only',
          callback: (token: string) => onTokenRef.current(token),
          'expired-callback': () => onTokenRef.current(null),
          'error-callback': (code: string) => {
            console.warn(`[Turnstile] error ${code} — see https://developers.cloudflare.com/turnstile/troubleshooting/client-side-errors/error-codes/`);
            onTokenRef.current(null);
            onErrorRef.current?.(String(code));
          },
        });
      })
      .catch(() => {
        onTokenRef.current(null);
        onErrorRef.current?.('script');
      });
    return () => {
      cancelled = true;
      if (widgetId.current && window.turnstile) window.turnstile.remove(widgetId.current);
      widgetId.current = null;
    };
  }, [theme]);

  if (!TURNSTILE_SITE_KEY) return null;
  // Rounded and clipped to sit with the form's inputs; empty (zero height)
  // while the check runs invisibly.
  return <div ref={container} className="w-full overflow-hidden rounded-xl" />;
});

Turnstile.displayName = 'Turnstile';
