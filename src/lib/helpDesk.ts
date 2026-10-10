import type { LucideIcon } from 'lucide-react';
import {
  Award,
  BookOpen,
  CreditCard,
  FileText,
  GraduationCap,
  HelpCircle,
  Kanban,
  KeyRound,
  UserRound,
} from 'lucide-react';
import type { UserRole } from '../types';
import { supabase, isSupabaseConfigured } from './supabase';

/**
 * HELP DESK
 *
 * "Yordam" in the top bar: a user picks where the problem is and describes it,
 * and the admins are told. The areas reuse the sidebar's labels and icons, so
 * people choose from places they already recognise.
 */

export type HelpArea =
  | 'students'
  | 'roadmap'
  | 'documents'
  | 'payments'
  | 'leads'
  | 'tariffs'
  | 'profile'
  | 'login'
  | 'other';

export interface HelpAreaOption {
  id: HelpArea;
  label: string;
  Icon: LucideIcon;
}

const AREAS: Record<HelpArea, HelpAreaOption> = {
  students: { id: 'students', label: 'Talabalar', Icon: GraduationCap },
  roadmap: { id: 'roadmap', label: 'Yo‘l xaritasi', Icon: BookOpen },
  documents: { id: 'documents', label: 'Hujjatlar', Icon: FileText },
  payments: { id: 'payments', label: 'To‘lovlar', Icon: CreditCard },
  leads: { id: 'leads', label: 'Lidlar', Icon: Kanban },
  tariffs: { id: 'tariffs', label: 'Tariflar', Icon: Award },
  profile: { id: 'profile', label: 'Profil', Icon: UserRound },
  login: { id: 'login', label: 'Kirish va parol', Icon: KeyRound },
  other: { id: 'other', label: 'Boshqa', Icon: HelpCircle },
};

/** What each role can actually reach - a student has no leads or tariff matrix. */
export const helpAreasFor = (role?: UserRole | null): HelpAreaOption[] =>
  (role === 'STUDENT'
    ? (['roadmap', 'documents', 'payments', 'profile', 'login', 'other'] as HelpArea[])
    : (['students', 'roadmap', 'documents', 'payments', 'leads', 'tariffs', 'login', 'other'] as HelpArea[])
  ).map((id) => AREAS[id]);

export const helpAreaLabel = (id: HelpArea) => AREAS[id].label;

/** Lookup for stored rows; an unknown value falls back to "Boshqa". */
export const helpAreaOption = (id: string): HelpAreaOption => AREAS[id as HelpArea] ?? AREAS.other;

/** "Yandex Browser · Windows" from a user-agent string, for the admin list. */
export const describeUserAgent = (ua?: string | null): string => {
  if (!ua) return '';
  const browser =
    /YaBrowser/.test(ua) ? 'Yandex Browser'
    : /Edg\//.test(ua) ? 'Edge'
    : /OPR\//.test(ua) ? 'Opera'
    : /Firefox\//.test(ua) ? 'Firefox'
    : /Chrome\//.test(ua) ? 'Chrome'
    : /Safari\//.test(ua) ? 'Safari'
    : 'Brauzer';
  const os =
    /Android/.test(ua) ? 'Android'
    : /iPhone|iPad/.test(ua) ? 'iOS'
    : /Windows/.test(ua) ? 'Windows'
    : /Mac OS X/.test(ua) ? 'macOS'
    : /Linux/.test(ua) ? 'Linux'
    : '';
  return os ? `${browser} · ${os}` : browser;
};

/**
 * The area the user is probably reporting from, so the dialog opens with it
 * already chosen. Null when the page says nothing useful - better to make
 * them pick than to guess wrong.
 */
export const helpAreaFromPath = (path: string, role?: UserRole | null): HelpArea | null => {
  const p = path.toLowerCase();
  const guess: HelpArea | null =
    p.includes('/progress') ? 'roadmap'
    : p.includes('/documents') ? 'documents'
    : p.includes('/payments') || p.includes('/kdb-bank') ? 'payments'
    : p.includes('/tariffs') ? 'tariffs'
    : p.includes('/leads') || p.includes('/crm') || p === '/call-center' ? 'leads'
    : p.includes('/students') || p === '/consultant' ? 'students'
    : p === '/profile' ? 'profile'
    : null;
  return guess && helpAreasFor(role).some((a) => a.id === guess) ? guess : null;
};

export const HELP_MESSAGE_MAX = 500;

export interface HelpRequest {
  area: HelpArea;
  message: string;
  /** Sent with every request so the admin can reproduce it. */
  page: string;
  userAgent: string;
  /** Optional, already passed through prepareScreenshot(). */
  screenshot?: Blob | null;
}

const SCREENSHOT_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
/** The "support" bucket refuses anything larger. */
const SCREENSHOT_MAX_BYTES = 5 * 1024 * 1024;
/** Below this a picture is sent as it is; above it, re-encoded. */
const SCREENSHOT_KEEP_BYTES = 1.5 * 1024 * 1024;
const SCREENSHOT_MAX_SIDE = 2560;

/**
 * Checks a pasted or chosen picture and shrinks a large one in the browser, so
 * a phone photo of the screen does not cost megabytes of storage and upload.
 * Throws with a message for the dialog when the file cannot be used.
 */
export const prepareScreenshot = async (file: File | Blob): Promise<Blob> => {
  if (!SCREENSHOT_TYPES.includes(file.type)) throw new Error('Faqat rasm: PNG, JPG yoki WebP');

  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) throw new Error('Rasmni ochib bo‘lmadi');
  const scale = Math.min(1, SCREENSHOT_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size <= SCREENSHOT_KEEP_BYTES) {
    bitmap.close();
    return file;
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const encode = (type: string) => new Promise<Blob | null>((res) => canvas.toBlob(res, type, 0.85));
  // WebP keeps screen text sharper at the same size; Safari may not encode it.
  const out = (await encode('image/webp')) || (await encode('image/jpeg'));
  if (!out || !SCREENSHOT_TYPES.includes(out.type)) throw new Error('Rasmni tayyorlab bo‘lmadi');
  if (out.size > SCREENSHOT_MAX_BYTES) throw new Error('Rasm juda katta (5 MB dan oshmasin)');
  return out;
};

const EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };

/**
 * Files the report through the help-desk Edge Function, which saves it and
 * posts it to the admins' Telegram. Throws with the server's own message, so
 * the dialog can say what went wrong.
 */
export const submitHelpRequest = async (request: HelpRequest): Promise<void> => {
  if (!isSupabaseConfigured() || !supabase) throw new Error('server bilan aloqa yo‘q');

  // The picture goes to storage first, into this user's own folder (the
  // bucket's policy checks the first path segment); the function gets the path.
  let screenshotPath: string | undefined;
  if (request.screenshot) {
    const { data: auth } = await supabase.auth.getSession();
    const uid = auth?.session?.user?.id;
    if (!uid) throw new Error('sessiya topilmadi, qayta kiring');
    screenshotPath = `${uid}/${crypto.randomUUID()}.${EXT[request.screenshot.type] || 'png'}`;
    const { error: upErr } = await supabase.storage
      .from('support')
      .upload(screenshotPath, request.screenshot, { contentType: request.screenshot.type, upsert: false });
    if (upErr) throw new Error(`skrinshot yuklanmadi (${upErr.message})`);
  }

  const { data, error } = await supabase.functions.invoke('help-desk', {
    body: {
      area: request.area,
      message: request.message,
      page: request.page,
      user_agent: request.userAgent,
      screenshot_path: screenshotPath,
    },
  });
  if (error) {
    const detail = await error.context?.json?.().catch(() => null);
    throw new Error(detail?.error || error.message);
  }
  if (data?.error) throw new Error(data.error);
};
