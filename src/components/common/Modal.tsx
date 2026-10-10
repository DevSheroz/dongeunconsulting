import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** ReactNode so a title can lead with an icon component, not an emoji. */
  title: React.ReactNode;
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '4xl' | '5xl' | '1028px';
  /**
   * False while something must finish (a request in flight): the X is
   * disabled, and Escape and backdrop clicks are ignored.
   */
  dismissible?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  maxWidth = 'lg',
  dismissible = true,
}) => {
  const requestClose = () => {
    if (dismissible) onClose();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && dismissible) onClose();
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, dismissible]);

  // Stays mounted for the length of the exit animation after isOpen turns
  // false, so closing fades out instead of vanishing. Callers that unmount the
  // Modal themselves still close instantly; only the entrance plays for them.
  const [mounted, setMounted] = useState(isOpen);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (isOpen) {
      setMounted(true);
      setLeaving(false);
      return;
    }
    if (!mounted) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setMounted(false);
      return;
    }
    setLeaving(true);
    const t = window.setTimeout(() => {
      setMounted(false);
      setLeaving(false);
    }, 160);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  if (!mounted && !isOpen) return null;

  const maxWidthClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
    '4xl': 'max-w-4xl',
    '5xl': 'max-w-5xl',
    '1028px': 'max-w-[1028px]',
  };

  return createPortal(
    <div className={`fixed inset-0 z-[99999] overflow-y-auto ${leaving ? 'pointer-events-none' : ''}`}>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[99998] ${leaving ? 'de-fade-out' : 'animate-fade-in'}`}
        onClick={requestClose}
      />

      <div className="flex min-h-full items-center justify-center p-3 sm:p-6 py-6 z-[99999] relative">
        <div
          className={`relative w-full ${maxWidthClasses[maxWidth]} transform rounded-3xl bg-white text-left shadow-2xl transition-all border border-slate-200/80 overflow-hidden ${leaving ? 'de-pop-out' : 'animate-scale-up'} z-[99999] my-auto`}
        >
          {/* Header (Only rendered if title is provided) */}
          {title ? (
            <div className="flex items-center justify-between border-b border-slate-100 p-4 sm:p-5 bg-slate-50/50">
              <h3 className="flex items-center gap-2 text-sm sm:text-base font-black text-slate-900 pr-2">
                {title}
              </h3>
              <button
                type="button"
                onClick={requestClose}
                disabled={!dismissible}
                aria-label="Yopish"
                title={dismissible ? undefined : 'Yuborish tugashini kuting'}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 transition-[color,background-color,opacity] active:scale-95 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={requestClose}
              disabled={!dismissible}
              className="absolute top-4 right-4 z-20 rounded-full p-2 bg-black/30 text-white/80 hover:bg-black/60 hover:text-white transition-all backdrop-blur-xs shadow-lg"
              title="Yopish"
            >
              <X className="w-5 h-5" />
            </button>
          )}

          {/* Content Body */}
          <div className={`${title ? 'p-6 max-h-[78vh]' : 'p-0 max-h-[88vh]'} overflow-y-auto`}>
            {children}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
