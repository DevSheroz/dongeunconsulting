import React, { useEffect } from 'react';
import { Loader2 } from 'lucide-react';

/**
 * Covers the page while a server write is in flight. Account changes go
 * through Edge Functions that can take several seconds on a cold start; with
 * nothing on screen people reloaded mid-request and lost the result.
 */
export const BusyOverlay: React.FC<{ message: string | null }> = ({ message }) => {
  useEffect(() => {
    if (!message) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [message]);

  if (!message) return null;

  return (
    <div
      className="animate-fade-in fixed inset-0 z-[60] grid place-items-center bg-ink/35 px-4 backdrop-blur-[2px]"
      role="status"
      aria-live="polite"
    >
      <div className="animate-scale-up font-display flex items-center gap-3 rounded-2xl bg-white px-5 py-4 shadow-xl ring-1 ring-line">
        <Loader2 className="h-5 w-5 flex-shrink-0 animate-spin text-brand" />
        <div>
          <p className="text-[14px] font-semibold text-ink">{message}</p>
          <p className="text-[12px] text-slate-500">Sahifani yopmang, bir necha soniya.</p>
        </div>
      </div>
    </div>
  );
};
