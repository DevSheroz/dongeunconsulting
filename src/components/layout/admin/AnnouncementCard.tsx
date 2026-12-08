import React, { useEffect, useState } from 'react';
import { X, Zap } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { ANNOUNCEMENTS, Announcement, dismissAnnouncement, fetchDismissedAnnouncements } from '../../../lib/announcements';

/** Lets the page settle before the card slides in, so it reads as news, not clutter. */
const SHOW_AFTER_MS = 1200;
/** Matches .de-fade-out in index.css. */
const EXIT_MS = 160;

interface Props {
  /** The maintenance strip is pinned to the bottom; sit above it. */
  raised: boolean;
}

/**
 * Bottom-right card announcing something new (src/lib/announcements.ts). Shown
 * once per user: closing it or pressing its button records that in the
 * database, so it does not come back on this or any other device.
 */
export const AnnouncementCard: React.FC<Props> = ({ raised }) => {
  const { user, role } = useAuth();
  const [card, setCard] = useState<Announcement | null>(null);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    setCard(null);
    setLeaving(false);
    if (!user?.id || !role) return;
    let cancelled = false;
    let timer: number | undefined;
    fetchDismissedAnnouncements().then((closed) => {
      // Unreadable marks mean "unknown", not "none closed": stay quiet rather
      // than show a card the user may already have dismissed.
      if (cancelled || !closed) return;
      const next = ANNOUNCEMENTS.find((a) => a.roles.includes(role) && !closed.has(a.id));
      if (next) timer = window.setTimeout(() => !cancelled && setCard(next), SHOW_AFTER_MS);
    });
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [user?.id, role]);

  if (!card) return null;

  const close = (runAction: boolean) => {
    if (leaving) return;
    dismissAnnouncement(card.id);
    if (runAction) card.action();
    setLeaving(true);
    window.setTimeout(() => setCard(null), EXIT_MS);
  };

  return (
    <section
      aria-labelledby="announcement-title"
      className={`fixed inset-x-4 z-40 sm:inset-x-auto sm:right-6 sm:w-[23rem] ${raised ? 'bottom-28' : 'bottom-4 sm:bottom-6'} ${leaving ? 'de-fade-out' : 'de-enter'}`}
    >
      <div className="relative flex gap-3 overflow-hidden rounded-2xl border border-line bg-white py-4 pl-4 pr-11 shadow-[0_16px_48px_rgba(15,27,61,0.18)]">
        {/* "What's new" marker: a dot on the title with a line running down the entry. */}
        <span aria-hidden="true" className="flex w-2.5 shrink-0 flex-col items-center pt-[7px]">
          <span className="relative h-2.5 w-2.5">
            <span className="de-beacon absolute inset-0 rounded-full bg-emerald-500" />
            <span className="de-pop relative block h-2.5 w-2.5 rounded-full bg-emerald-500 ring-4 ring-emerald-500/15" />
          </span>
          <span className="de-draw-down mt-2 w-px flex-1 rounded-full bg-emerald-200" />
        </span>

        <div className="min-w-0">
          {/* pre-line: a "\n" in a title starts a new line. */}
          <h2 id="announcement-title" className="whitespace-pre-line text-[15px] font-extrabold tracking-[-0.01em] text-ink">
            {card.title}
          </h2>
          <p className="mt-1 text-[13px] leading-relaxed text-slate-600">{card.text}</p>

          <button
            type="button"
            onClick={() => close(true)}
            className="group relative mt-3.5 inline-flex h-9 items-center gap-2 overflow-hidden rounded-xl bg-emerald-600 px-3.5 text-[13px] font-bold text-white shadow-[0_1px_0_rgba(15,27,61,0.2)] transition-[background-color,transform,box-shadow] duration-150 hover:-translate-y-px hover:bg-emerald-700 hover:shadow-[0_6px_16px_rgba(5,150,105,0.35)] active:translate-y-0 active:scale-[0.97] focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-600/30 cursor-pointer"
          >
            <span aria-hidden="true" className="de-shine" />
            <Zap className="de-zap h-4 w-4 fill-current" />
            {card.actionLabel}
          </button>
        </div>

        <button
          type="button"
          onClick={() => close(false)}
          aria-label="Yopish"
          title="Yopish - qayta ko‘rsatilmaydi"
          className="absolute right-2.5 top-2.5 grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition-[color,background-color,transform] duration-150 hover:bg-mist hover:text-ink active:scale-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
};
