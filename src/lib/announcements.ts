import type { UserRole } from '../types';
import { supabase, isSupabaseConfigured } from './supabase';

/**
 * ONE-TIME ANNOUNCEMENT CARDS
 *
 * A card in the bottom-right corner telling users about something new. Each
 * user sees each card until they close it or press its button, and then never
 * again on any device - the "closed" mark is a row in announcement_dismissals.
 *
 * To announce something new, add an entry with a new `id`. Never reuse or
 * rename an id: everyone who closed the old card would see it again.
 */

/** Fired on window; HelpDeskButton opens the Yordam dialog when it hears it. */
export const OPEN_HELP_DESK_EVENT = 'dongeun_open_help_desk';

export interface Announcement {
  /** Stable key stored per user. Never change it once shipped. */
  id: string;
  title: string;
  text: string;
  /** The green button. Pressing it also closes the card for good. */
  actionLabel: string;
  action: () => void;
  /** Who sees it. */
  roles: UserRole[];
}

const STAFF: UserRole[] = ['ADMIN', 'DIRECTOR', 'CONSULTANT', 'CALL_CENTER'];

/** Newest last; a user is shown the first one they have not closed. */
export const ANNOUNCEMENTS: Announcement[] = [
  {
    id: 'help-desk-2026-10',
    title: 'Yangi: «Yordam» tugmasi',
    text: 'Tizimda muammo chiqsa, yuqoridagi «Yordam» tugmasi orqali adminga yozing. Skrinshot ham qo‘shishingiz mumkin - xabar adminga darhol yetib boradi.',
    actionLabel: 'Sinab ko‘rish',
    action: () => window.dispatchEvent(new Event(OPEN_HELP_DESK_EVENT)),
    roles: STAFF,
  },
  {
    id: 'lead-student-sync-2026-10',
    title: 'Yangi: talaba universitetlari',
    text: 'Endi talaba kabinetida o‘zi tanlagan universitetlar ham ko‘rinadi.',
    actionLabel: 'Tushunarli',
    action: () => {},
    roles: STAFF,
  },
  {
    id: 'lead-card-dates-2026-11',
    title: 'Yangi: lid kartalarida sana',
    text: 'Endi har bir lid kartasida qo‘shilgan va oxirgi yangilangan vaqti ko‘rinadi.',
    actionLabel: 'Tushunarli',
    action: () => {},
    roles: STAFF,
  },
  {
    id: 'student-onboarding-2026-12',
    title: 'Yangi:\nFoydalanish Shartlari va Talaba Paroli',
    text: 'Endi talaba birinchi kirishda foydalanish shartlariga rozilik berishi kerak bo\'ladi va o\'z parolini o\'rnata oladi.',
    actionLabel: 'Tushunarli',
    action: () => {},
    roles: STAFF,
  },
];

/** Ids this user has closed, or null when they could not be read. */
export const fetchDismissedAnnouncements = async (): Promise<Set<string> | null> => {
  if (!isSupabaseConfigured() || !supabase) return null;
  const { data, error } = await supabase.from('announcement_dismissals').select('announcement_id');
  if (error) {
    console.error('[announcements] Yopilgan e’lonlarni o‘qib bo‘lmadi:', error.message);
    return null;
  }
  return new Set((data || []).map((r: { announcement_id: string }) => r.announcement_id));
};

/** Records that this user closed the card. user_id defaults to auth.uid(). */
export const dismissAnnouncement = async (id: string): Promise<void> => {
  if (!isSupabaseConfigured() || !supabase) return;
  const { error } = await supabase.from('announcement_dismissals').insert({ announcement_id: id });
  // 23505: already closed (another tab or device got there first) - fine.
  if (error && error.code !== '23505') {
    console.error('[announcements] E’lonni yopib bo‘lmadi:', error.message);
  }
};
