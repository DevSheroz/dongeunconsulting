import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Clock, CreditCard, ShieldAlert } from 'lucide-react';
import { fetchNoticeState, noticeView, setNoticeShown, upcomingDeadline, type NoticeState } from '../../../lib/maintenanceNotice';

const REFRESH_MS = 5 * 60 * 1000;

/**
 * State for the maintenance fee banner. The row is not on realtime (it has no
 * API access), so it is re-read on focus, when the tab becomes visible and
 * every 5 minutes while visible; the clock ticks each minute so the banner
 * appears and disappears on its own at midnight.
 */
export const useMaintenanceNotice = () => {
  const [state, setState] = useState<NoticeState | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setNow(new Date());
    const next = await fetchNoticeState();
    if (next) setState(next);
  }, []);

  useEffect(() => {
    load();
    const onVisible = () => document.visibilityState === 'visible' && load();
    window.addEventListener('focus', load);
    document.addEventListener('visibilitychange', onVisible);
    const tick = window.setInterval(() => setNow(new Date()), 60 * 1000);
    const refresh = window.setInterval(() => document.visibilityState === 'visible' && load(), REFRESH_MS);
    return () => {
      window.removeEventListener('focus', load);
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(tick);
      window.clearInterval(refresh);
    };
  }, [load]);

  const view = noticeView(state, now);

  const toggle = async () => {
    setBusy(true);
    try {
      await setNoticeShown(!view.visible);
      await load();
    } catch (err) {
      console.error('[maintenance-notice]', err);
    } finally {
      setBusy(false);
    }
  };

  return { ...view, isOwner: !!state?.isOwner, canToggle: !!state?.canToggle, busy, toggle };
};

export const MaintenanceBanner: React.FC<{ dueLabel: string; daysLeft: number; missedMonth: string | null }> = ({
  dueLabel,
  daysLeft,
  missedMonth,
}) => (
  <div role="alert" className="animate-fade-in border-b border-danger/20 bg-danger-tint text-danger">
    <div className="mx-auto flex max-w-[1400px] items-start gap-3 px-4 py-2.5 sm:items-center sm:px-6 lg:px-8">
      <AlertTriangle className="mt-0.5 h-[18px] w-[18px] flex-shrink-0 sm:mt-0" />
      {missedMonth ? (
        <p className="min-w-0 flex-1 text-[13px] leading-snug">
          <span className="font-bold">{missedMonth} oyi uchun texnik xizmat to‘lovi amalga oshirilmadi.</span>{' '}
          Sayt istalgan vaqtda to‘xtatilishi mumkin. Keyingi muddat: {dueLabel}, 24:00.
        </p>
      ) : (
        <p className="min-w-0 flex-1 text-[13px] leading-snug">
          <span className="font-bold">Texnik xizmat to‘lovini {dueLabel}, soat 24:00 gacha amalga oshiring.</span>{' '}
          To‘lov o‘z vaqtida amalga oshirilmasa, sayt vaqtincha to‘xtatiladi.
        </p>
      )}
      <span className="de-pop flex-shrink-0 whitespace-nowrap rounded-full bg-danger px-2.5 py-1 text-[11px] font-bold text-white">
        {missedMonth ? 'To‘lov kechikdi' : daysLeft <= 1 ? 'Bugun oxirgi kun' : `${daysLeft} kun qoldi`}
      </span>
    </div>
  </div>
);

/** Days, hours, minutes, seconds of a non-negative span. */
const splitSpan = (ms: number) => {
  const secs = Math.max(0, Math.floor(ms / 1000));
  return [
    { value: Math.floor(secs / 86400), unit: 'kun' },
    { value: Math.floor((secs % 86400) / 3600), unit: 'soat' },
    { value: Math.floor((secs % 3600) / 60), unit: 'daqiqa' },
    { value: secs % 60, unit: 'soniya' },
  ];
};

/**
 * Live timer to the next 7th, 24:00, ticking each second. When the deadline
 * passes it rolls straight over to the next month's 7th.
 */
const Countdown: React.FC<{ next: boolean }> = ({ next }) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const { deadline, label } = upcomingDeadline(now);
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <span className="text-[12px] font-semibold text-danger">
        {next ? 'Keyingi muddat' : 'Muddat'}: {label}, 24:00
      </span>
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-danger">Qoldi</span>
        <div className="flex items-center gap-1">
          {splitSpan(deadline - now).map(({ value, unit }, i) => (
            <React.Fragment key={unit}>
              {i > 0 && <span className="text-[14px] font-extrabold text-danger/50">:</span>}
              <span className="flex min-w-[2.75rem] flex-col items-center rounded-lg bg-danger px-1.5 py-1 text-white">
                <span className="text-[16px] font-extrabold leading-none tabular-nums">
                  {String(value).padStart(2, '0')}
                </span>
                <span className="mt-0.5 text-[9px] font-semibold uppercase leading-none tracking-wide text-white/80">
                  {unit}
                </span>
              </span>
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
};

/**
 * The same reminder as a long bar floating at the bottom of the content
 * column, with a live countdown. Sticky rather than fixed, so it stays clear
 * of the sidebar and takes its own space below the page instead of covering
 * the last rows. It has no close button: it goes away only when the
 * developer marks the month paid.
 */
export const MaintenanceStrip: React.FC<{ missedMonth: string | null }> = ({ missedMonth }) => {
  const Icon = missedMonth ? ShieldAlert : Clock;
  return (
    <div className="sticky bottom-4 z-20 mx-4 mb-4 sm:mx-6 lg:mx-8">
      <div
        role="alert"
        className="de-enter mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-danger/25 border-l-4 border-l-danger bg-white px-4 py-3 shadow-[0_12px_40px_rgba(15,27,61,0.18)]"
      >
        <span className="relative grid h-10 w-10 flex-shrink-0 place-items-center rounded-xl bg-danger-tint text-danger">
          <span className="absolute inset-0 animate-ping rounded-xl bg-danger/20 motion-reduce:animate-none" />
          <Icon className="relative h-5 w-5" />
        </span>
        {missedMonth ? (
          <p className="min-w-0 flex-1 basis-56 text-[13px] leading-snug text-slate-500">
            <span className="font-extrabold text-ink">{missedMonth} oyi uchun texnik xizmat to‘lovi amalga oshirilmadi.</span>{' '}
            Sayt istalgan vaqtda to‘xtatilishi mumkin.
          </p>
        ) : (
          <p className="min-w-0 flex-1 basis-56 text-[13px] leading-snug text-slate-500">
            <span className="font-extrabold text-ink">Texnik xizmat to‘lovi muddati yaqinlashmoqda.</span>{' '}
            To‘lov o‘z vaqtida amalga oshirilmasa, sayt vaqtincha to‘xtatiladi va tizimdan foydalanib bo‘lmaydi.
          </p>
        )}
        <div className="flex-shrink-0">
          <Countdown next={!!missedMonth} />
        </div>
      </div>
    </div>
  );
};

/**
 * Top-bar switch, rendered only for the developer. Red while the banner is
 * showing. Once the account has 2FA, the database refuses the toggle from a
 * session that skipped it, and the button leads to the 2FA setup instead.
 */
export const MaintenanceToggle: React.FC<{
  visible: boolean;
  busy: boolean;
  needsMfa: boolean;
  onToggle: () => void;
}> = ({ visible, busy, needsMfa, onToggle }) => {
  const navigate = useNavigate();
  const label = needsMfa
    ? 'To‘lov bannerini boshqarish uchun 2FA bilan qayta kiring'
    : visible
      ? 'To‘lov bannerini olib tashlash'
      : 'To‘lov bannerini qaytarish';
  return (
    <button
      type="button"
      onClick={needsMfa ? () => navigate('/setup-2fa') : onToggle}
      disabled={busy}
      title={label}
      aria-label={label}
      aria-pressed={visible}
      className={`grid h-10 w-10 place-items-center rounded-xl border transition-[color,border-color,background-color,transform] duration-150 active:scale-90 focus:outline-none focus-visible:ring-4 disabled:opacity-60 disabled:cursor-wait cursor-pointer ${
        visible
          ? 'border-danger bg-danger text-white hover:bg-danger-strong focus-visible:ring-danger/15'
          : 'border-line-strong bg-white text-ink hover:border-brand hover:text-brand focus-visible:ring-brand/15'
      }`}
    >
      <span key={String(visible)} className="de-pop grid place-items-center">
        <CreditCard className="h-[18px] w-[18px]" />
      </span>
    </button>
  );
};
