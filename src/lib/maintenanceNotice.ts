import { supabase, isSupabaseConfigured } from './supabase';

/**
 * MAINTENANCE FEE NOTICE
 *
 * The fee is due by the 7th of each month, 24:00 Tashkent time. The notice is
 * fully manual: it shows while public.maintenance_notice.enabled is true
 * (supabase/maintenance_notice.sql) and nothing switches it by date. Only
 * dev.sheroz@gmail.com may switch it (on a 2FA session once enrolled) - the
 * check is in the database, which also logs every attempt to
 * auth_security_events. The date only decides the wording and the countdown.
 */

export const DUE_DAY = 7;
const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000; // UTC+5, no daylight saving

const MONTHS = [
  'yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun',
  'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr',
];

export interface NoticeState {
  enabled: boolean;
  isOwner: boolean;
  /** The database will accept a toggle (owner, and on 2FA once enrolled). */
  canToggle: boolean;
}

export interface NoticeView {
  visible: boolean;
  /** "7-oktabr" */
  dueLabel: string;
  /** Days to the upcoming deadline, rounded up (3, 2, 1). */
  daysLeft: number;
  /** "Oktabr" once this month's 7th has passed (the notice is on, so unpaid), else null. */
  missedMonth: string | null;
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

/**
 * The next 7th, 24:00 Tashkent at or after `nowMs` - this month's until it
 * passes, then next month's. Both bars always name and count down to this
 * one, so at the deadline they roll over to next month together.
 */
export const upcomingDeadline = (nowMs: number) => {
  const today = tashkentToday(new Date(nowMs));
  const target = today.day <= DUE_DAY ? today : shiftMonth(today, 1);
  return {
    deadline: Date.UTC(target.year, target.month, DUE_DAY + 1) - TASHKENT_OFFSET_MS,
    label: `${DUE_DAY}-${MONTHS[target.month]}`,
  };
};

export const noticeView = (state: NoticeState | null, now: Date): NoticeView => {
  const today = tashkentToday(now);
  const { deadline, label } = upcomingDeadline(now.getTime());
  const name = MONTHS[today.month];
  return {
    visible: !!state?.enabled,
    dueLabel: label,
    daysLeft: Math.ceil((deadline - now.getTime()) / 86400000),
    missedMonth: today.day > DUE_DAY ? name[0].toUpperCase() + name.slice(1) : null,
  };
};

export const fetchNoticeState = async (): Promise<NoticeState | null> => {
  if (!isSupabaseConfigured() || !supabase) return null;
  const { data, error } = await supabase.rpc('maintenance_notice_state');
  const row = Array.isArray(data) ? data[0] : data;
  if (error || !row) return null;
  return { enabled: row.enabled, isOwner: row.is_owner, canToggle: row.can_toggle };
};

/** Developer only: switch the notice on or off. */
export const setNoticeShown = async (show: boolean): Promise<void> => {
  if (!isSupabaseConfigured() || !supabase) return;
  const { data, error } = await supabase.rpc('set_maintenance_notice', { show });
  if (error) throw new Error(error.message);
  if (data !== true) throw new Error('Ruxsat yo‘q: faqat dasturchi akkaunti');
};
