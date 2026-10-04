import type { ComponentType } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeftRight,
  BadgeCheck,
  CheckCircle2,
  GraduationCap,
  Info,
  Route,
  UserCheck,
  UserPlus,
  Wallet,
  XCircle,
} from 'lucide-react';
import { NotificationItem } from '../types';

type IconType = ComponentType<{ className?: string }>;
export interface NotificationLook {
  Icon: IconType;
  /** Tile colours: background + icon. */
  tone: string;
}

const TONE = {
  blue: 'bg-[#EEF2FC] text-[#1A47B8]',
  green: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  red: 'bg-[#FCEEF0] text-[#B3263A]',
};

/**
 * Older rows carry emoji in their titles and some are written in capitals.
 * Both are cleaned for display, so the stored rows need no rewrite.
 */
export const cleanNotificationTitle = (title: string): string => {
  const plain = (title || '').replace(/[\p{Extended_Pictographic}️‍]/gu, '').replace(/\s+/g, ' ').trim();
  const hasLetters = /\p{L}/u.test(plain);
  if (hasLetters && plain === plain.toUpperCase()) {
    const lower = plain.toLowerCase();
    return lower.charAt(0).toUpperCase() + lower.slice(1);
  }
  return plain;
};

/**
 * An icon for what the notification is about. Matched on the title, since
 * that is all a stored row says about its subject; anything unrecognised
 * falls back to its type.
 */
export const notificationLook = (n: Pick<NotificationItem, 'title' | 'type'>): NotificationLook => {
  const t = cleanNotificationTitle(n.title).toLowerCase();

  if (n.type === 'error') return { Icon: AlertCircle, tone: TONE.red };
  if (t.includes('lead') || t.includes('lid')) return { Icon: UserPlus, tone: TONE.blue };
  if (t.includes('xarajat')) return { Icon: Wallet, tone: TONE.amber };
  if (t.includes('tarif')) {
    if (t.includes('rad')) return { Icon: XCircle, tone: TONE.red };
    if (t.includes('so‘rov')) return { Icon: ArrowLeftRight, tone: TONE.amber };
    return { Icon: BadgeCheck, tone: TONE.green };
  }
  if (t.includes('foydalanuvchi') || t.includes('xodim')) return { Icon: UserCheck, tone: TONE.green };
  if (t.includes('yo‘l xarita')) return { Icon: Route, tone: TONE.blue };
  if (t.includes('talaba')) return { Icon: GraduationCap, tone: TONE.blue };

  if (n.type === 'success') return { Icon: CheckCircle2, tone: TONE.green };
  if (n.type === 'warning') return { Icon: AlertTriangle, tone: TONE.amber };
  return { Icon: Info, tone: TONE.blue };
};

/** "hozirgina", "5 daqiqa oldin", "3 soat oldin", "2 kun oldin", then the date. */
export const timeAgo = (iso?: string): string => {
  if (!iso) return '';
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const mins = Math.floor((Date.now() - then) / 60000);
  if (mins < 1) return 'hozirgina';
  if (mins < 60) return `${mins} daqiqa oldin`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} soat oldin`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} kun oldin`;
  const d = new Date(then);
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`;
};
