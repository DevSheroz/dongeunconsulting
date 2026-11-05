import { LeadStatus, StageStatus, DocumentStatus } from '../types';

export const formatCurrency = (amount: number, currency: string = 'USD'): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
    maximumFractionDigits: 0,
  }).format(amount);
};

export const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentyabr', 'oktabr', 'noyabr', 'dekabr'];

/**
 * "4-noyabr 2026, 21:58", or "4-noyabr 2026" for a date with no time, such as a
 * birthday. Built by hand because browsers have no Uzbek month names and
 * Intl's 'uz-UZ' printed "2026 M11 4". A bare date is read as a local one:
 * new Date('2000-01-01') means midnight UTC, which adds a time that was never
 * entered and can land on the wrong day.
 */
export const formatDate = (dateString?: string): string => {
  if (!dateString) return 'Kiritilmagan';
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);
  const date = dateOnly
    ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]))
    : new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  const day = `${date.getDate()}-${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
  if (dateOnly) return day;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${day}, ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const getLeadStatusBadgeColor = (status: LeadStatus): string => {
  switch (status) {
    case 'Yangi Murojaat':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'Aloqaga Chiqildi':
      return 'bg-indigo-100 text-indigo-800 border-indigo-200';
    case 'Qiziqish Bildirdi':
      return 'bg-sky-100 text-sky-800 border-sky-200';
    case 'Konsultatsiyada':
      return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'Taklif Berildi':
      return 'bg-purple-100 text-purple-800 border-purple-200';
    case 'Shartnoma Tuzildi':
      return 'bg-teal-100 text-teal-800 border-teal-200';
    case 'Konsultatsiyaga Yozildi':
      return 'bg-cyan-100 text-cyan-800 border-cyan-200';
    case 'Talabaga Aylantirildi':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    case 'Rad Etildi':
      return 'bg-red-100 text-red-800 border-red-200';
    case 'Qayta Bog‘lanish':
      return 'bg-orange-100 text-orange-800 border-orange-200';
    default:
      return 'bg-slate-100 text-slate-800 border-slate-200';
  }
};

export const getStageStatusColor = (status: StageStatus): string => {
  switch (status) {
    case 'Boshlanmagan':
      return 'bg-slate-100 text-slate-600 border-slate-200';
    case 'Jarayonda':
      return 'bg-blue-100 text-blue-700 border-blue-300';
    case 'Tugallangan':
      return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    case 'Muammo mavjud':
      return 'bg-red-100 text-red-800 border-red-300';
  }
};

export const getDocStatusColor = (status: DocumentStatus): string => {
  switch (status) {
    case 'Required':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'Uploaded':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'Verified':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Rejected':
      return 'bg-red-50 text-red-700 border-red-200';
    case 'Re-upload required':
      return 'bg-purple-50 text-purple-700 border-purple-200';
  }
};

// Official 16 Consulting Stages (Requirement 30)
export const OFFICIAL_ROADMAP_STAGES: string[] = [
  'Boshlang‘ich konsultatsiya',
  'Ta’lim yo‘nalishini tanlash',
  'Universitet tanlash',
  'Mutaxassislik tanlash',
  'Hujjatlar ro‘yxatini shakllantirish',
  'Hujjatlarni yig‘ish',
  'Hujjatlarni tekshirish',
  'Universitetga ariza topshirish',
  'Admission natijasini olish',
  'Kontrakt va to‘lov jarayoni',
  'Viza hujjatlarini tayyorlash',
  'Viza arizasini topshirish',
  'Viza natijasini tekshirish (visa.go.kr)',
  'Koreyaga ketishga tayyorgarlik',
  'Koreyaga yetib borish va moslashuv',
  'O‘qishni boshlash'
];

// Official 14 Required Documents
export const OFFICIAL_DOCUMENT_TYPES: string[] = [
  'Oq fonda 3,5x4,5 rasm (JPEG formatda 1ta ) 8 ta',
  'Chet elga chiqish pasporti (elektron shaklda, PDF)',
  'Biometrik pasport yoki ID karta (elektron shaklda, PDF)',
  'Xalqaro til bilish sertifikati: TOPIK, SKA, IELTS (elektron shaklda, PDF)',
  'Ota-ona pasporti nusxasi (elektron shaklda, PDF)',
  'Tug\'ilganlik haqida guvohnoma (elektron shaklda, PDF)',
  'Ota-ona nikoh guvohnomasi (elektron shaklda, PDF). Ajrashgan bo\'lsa - Ajrim haqida ma\'lumotnoma (elektron shaklda, PDF)',
  'Shahodatnoma yoki Kollej va Litsey diplomi. Magistratura uchun - Bakalavr diplomi. (Asl nusxa va elektron shaklda, PDF)',
  'www.my.gov.uz saytidan yillik daromadi 120 000 000 so\'mdan oshgan ota-ona ish joyidan daromad ma\'lumotnomasi. (Asl nusxa va elektron shaklda, PDF)',
  'Yo\'q bo\'lsa - uy-joy kadastri, avtomobil xujjatlari baholash agentligi tomonidan davlat narxida baholangan xujjat. (Asl nusxa va elektron shaklda, PDF)',
  'O\'qishga ketmoqchi bo\'lgan talabgorning turmushga chiqmaganlik yoki uylanmaganlik haqidagi ma\'lumotnoma',
  'STUDY PLAN - Koreys yoki Ingliz tilida. (Asl nusxa va elektron shaklda, PDF)',
  'www.my.gov.uz saytidan oila a\'zolari haqidagi ma\'lumotnoma. (Asl nusxa va elektron shaklda, PDF)',
  'KDB bank ma\'lumotnomasi (elektron shaklda, PDF)'
];

export const generateTempPassword = (): string => {
  // Omits look-alike characters (0/O, 1/l/I) so the password survives being
  // read aloud or copied by hand from a Telegram message.
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  const bytes = new Uint32Array(12);
  crypto.getRandomValues(bytes);
  return 'DE-' + Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
};

/**
 * Receipt reference for a payment: PAY-260919-K3F9QX.
 *
 * The date makes it readable and sortable; the six random characters make a
 * collision vanishingly unlikely. The previous form was
 * `PAY-${Math.floor(100000 + Math.random() * 900000)}` evaluated in a
 * useState initializer, and because PaymentModal is rendered unconditionally
 * it never remounts - so one reference was generated per page load and every
 * payment taken in that session reused it, across different students. A
 * receipt number that repeats cannot identify the payment it belongs to.
 */
export const generateReceiptRef = (): string => {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint32Array(6);
  crypto.getRandomValues(bytes);
  const suffix = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');

  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${String(now.getFullYear()).slice(-2)}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;

  return `PAY-${stamp}-${suffix}`;
};
