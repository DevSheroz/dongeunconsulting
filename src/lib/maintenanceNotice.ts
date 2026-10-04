import { supabase, isSupabaseConfigured } from './supabase';

/**
 * MAINTENANCE FEE NOTICE
 *
 * The fee is due by the 7th of each month, 24:00 Tashkent time. From the 5th
 * the banner shows and stays - past the deadline and into the next month -
 * until the developer marks that month paid; nothing switches it off by date.
 * The developer can also force it on at any time. Those two overrides
 * live in public.maintenance_notice (supabase/maintenance_notice.sql), which
 * only dev.sheroz@gmail.com may change (on a 2FA session once enrolled) - the check
 * is in the database, which also logs every attempt to auth_security_events.
 */

export const DUE_DAY = 7;
/** The banner starts on the 5th. Mirrored in set_maintenance_notice(). */
const START_DAY = 5;
const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000; // UTC+5, no daylight saving

const MONTHS = [
  'yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun',
  'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr',
];

export interface NoticeState {
  paidPeriod: string | null;
  forceShow: boolean;
  isOwner: boolean;
  /** The database will accept a toggle (owner, and on 2FA once enrolled). */
  canToggle: boolean;
}

export interface NoticeView {
  visible: boolean;
  /** "7-oktabr" */
  dueLabel: string;
  /** Days left, rounded up (3, 2, 1), or 0 once the deadline has passed. */
  daysLeft: number;
  /** The deadline (the 7th, 24:00 Tashkent) as epoch milliseconds. */
  deadline: number;
}

interface Month { year: number; month: number }

const tashkentToday = (now: Date) => {
  const t = new Date(now.getTime() + TASHKENT_OFFSET_MS);
  return { year: t.getUTCFullYear(), month: t.getUTCMonth(), day: t.getUTCDate() };
};

const shiftMonth = ({ year, month }: Month, delta: number): Month => {
  const d = new Date(Date.UTC(year, month + delta, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() };
};

const periodKey = ({ year, month }: Month) => `${year}-${String(month + 1).padStart(2, '0')}`;

export const noticeView = (state: NoticeState | null, now: Date): NoticeView => {
  const today = tashkentToday(now);
  // The latest month whose banner has started: this one from the 5th, else the last.
  const due = today.day >= START_DAY ? today : shiftMonth(today, -1);
  // 'YYYY-MM' compares correctly as a string.
  const paidUp = !!state?.paidPeriod && state.paidPeriod >= periodKey(due);
  const visible = !!state && (state.forceShow || !paidUp);
  // Unpaid: count down to that month's deadline (overdue once past). Forced on
  // while paid up: count down to the next one.
  const target = paidUp ? shiftMonth(due, 1) : due;
  const deadline = Date.UTC(target.year, target.month, DUE_DAY + 1) - TASHKENT_OFFSET_MS;
  const msLeft = deadline - now.getTime();
  return {
    visible,
    dueLabel: `${DUE_DAY}-${MONTHS[target.month]}`,
    daysLeft: msLeft > 0 ? Math.ceil(msLeft / 86400000) : 0,
    deadline,
  };
};
/**
 * The next 7th, 24:00 Tashkent at or after `nowMs` - this month's until it
 * passes, then next month's. The bottom bar counts down to this, so the timer
 * rolls over to the next month at the deadline instead of counting overdue.
 */
export const upcomingDeadline = (nowMs: number) => {
  const today = tashkentToday(new Date(nowMs));
  const target = today.day <= DUE_DAY ? today : shiftMonth(today, 1);
  return {
    deadline: Date.UTC(target.year, target.month, DUE_DAY + 1) - TASHKENT_OFFSET_MS,
    label: `${DUE_DAY}-${MONTHS[target.month]}`,
  };
};

export const fetchNoticeState = async (): Promise<NoticeState | null> => {
  if (!isSupabaseConfigured() || !supabase) return null;
  const { data, error } = await supabase.rpc('maintenance_notice_state');
  const row = Array.isArray(data) ? data[0] : data;
  if (error || !row) return null;
  return { paidPeriod: row.paid_period, forceShow: row.force_show, isOwner: row.is_owner, canToggle: row.can_toggle };
};

/** Developer only: false marks the due month paid and hides the banner, true brings it back. */
export const setNoticeShown = async (show: boolean): Promise<void> => {
  if (!isSupabaseConfigured() || !supabase) return;
  const { data, error } = await supabase.rpc('set_maintenance_notice', { show });
  if (error) throw new Error(error.message);
  if (data !== true) throw new Error('Ruxsat yo‘q: faqat dasturchi akkaunti');
};
