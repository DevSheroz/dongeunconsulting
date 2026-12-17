export type UserRole = 'STUDENT' | 'CONSULTANT' | 'CALL_CENTER' | 'DIRECTOR' | 'BOSH_RAHBAR' | 'RAHBAR' | 'ADMIN' | 'ACCOUNTANT';

export interface User {
  id: string;
  username: string;
  email: string;
  full_name: string;
  role: UserRole;
  phone?: string;
  avatar_url?: string;
  /**
   * First sign-in state (supabase/student_onboarding.sql). `undefined` means
   * the column does not exist yet on the server, and the step is skipped.
   */
  privacy_version?: number | null;
  privacy_accepted_at?: string | null;
  password_changed_at?: string | null;
}

export type ExpenseCategory =
  | 'Ofis Ijarasi'
  | 'Reklama & Marketing'
  | 'Oylik Maoshlar'
  | 'Kommunal To‘lovlar'
  | 'Transport & Viza'
  | 'Kantselyariya'
  | 'Boshqalar';

export type ExpensePeriod = 'PERIOD_1_MAR_AUG' | 'PERIOD_2_SEP_FEB';

export interface Expense {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  date: string;
  period: ExpensePeriod;
  logged_by: string;
  notes?: string;
  created_at: string;
}

export type SalesScriptCategory =
  | 'E’TIROZLAR_BILAN_ISH'
  | 'TILLAR_VA_VIZA'
  | 'NARX_VA_DISCOUNT'
  | 'UNIVERSITETLAR'
  | 'BOG‘LANISH_SSENARIYSI';

export interface SalesScript {
  id: string;
  title: string;
  category: SalesScriptCategory;
  customer_objection: string;
  recommended_answer: string;
  tips: string;
  key_selling_points: string[];
}

export interface UniversityFlashcard {
  id: string;
  name: string;
  city: string;
  tuition_per_year: string;
  grants_info: string;
  top_majors: string[];
  visa_type: string;
  key_highlights: string;
}

export interface QuizQuestion {
  id: string;
  module_type: 'SCRIPT' | 'UNIVERSITY';
  related_id: string;
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
}

export interface QuizResult {
  id: string;
  user_id: string;
  user_name: string;
  score: number;
  total_questions: number;
  percentage: number;
  passed_question_ids: string[];
  completed_at: string;
}

export interface EmployeeLearningProgress {
  user_id: string;
  passed_quiz_ids: string[];
  total_available_quizzes: number;
  progress_percentage: number;
  rank_title: string;
  last_test_date?: string;
}

/**
 * The ten stages a fresh install starts with, in board order. Staff can add,
 * rename and delete columns since 2026-11-11: leads.status references
 * public.kanban_columns.name, so the live column set, not this list, decides
 * which statuses exist.
 */
export const LEAD_STATUSES = [
  'Yangi Murojaat',
  'Aloqaga Chiqildi',
  'Qayta Bog‘lanish',
  'Qiziqish Bildirdi',
  'Konsultatsiyaga Yozildi',
  'Konsultatsiyada',
  'Taklif Berildi',
  'Shartnoma Tuzildi',
  'Talabaga Aylantirildi',
  'Rad Etildi',
] as const;

/**
 * Columns the code depends on by name: new leads start in 'Yangi Murojaat',
 * and conversion runs 'Shartnoma Tuzildi' -> 'Talabaga Aylantirildi'. The
 * kanban_columns_guard_system trigger refuses renaming or deleting them.
 */
export const SYSTEM_LEAD_STATUSES: readonly string[] = [
  'Yangi Murojaat',
  'Shartnoma Tuzildi',
  'Talabaga Aylantirildi',
];

/** One of the default stages, or a column staff added. */
export type LeadStatus = (typeof LEAD_STATUSES)[number] | (string & {});

export type LeadSource =
  | 'Instagram'
  | 'Telegram'
  | 'Website'
  | 'Referral'
  | 'Friend'
  | 'Acquaintance'
  | 'Banner'
  | 'Call Center'
  | 'Other'
  | 'Unknown';

export interface CallAttempt {
  id?: string;
  attempt_number: number; // 1, 2, 3, 4, 5
  call_status: 'Javob Berdi' | 'Gushakni ko‘tarmadi' | 'O‘chirilgan' | 'Qayta bog‘lanishni so‘radi';
  notes: string;
  called_at: string;
  called_by: string;
}

export interface Lead {
  id: string;
  first_name: string;
  last_name: string;
  phone: string;
  telegram?: string;
  dob?: string;
  interested_program: string;
  topik_level: string;
  /**
   * Sejong Korean Language Assessment - the King Sejong Institute's Korean
   * test and an alternative to TOPIK. Six named levels (Beginner/Intermediate/
   * Advanced 1-2) rather than TOPIK's numbers, and it always includes speaking.
   * Independent of topik_level: an applicant may hold one, both or neither.
   */
  ska_level?: string;
  ielts_score: string;
  /**
   * The first choice. Kept alongside desired_universities because it is read
   * throughout the student side, which remains single-university.
   */
  desired_university?: string;
  /** Display names of every university this lead is applying to. */
  desired_universities?: string[];
  /**
   * The same choices as ids. Names cannot identify a university on their own -
   * three are listed twice, once per programme level - so ids are what the
   * selection is actually keyed on. Empty on leads recorded before this.
   */
  desired_university_ids?: string[];
  desired_major?: string;
  lead_source: LeadSource;
  status: LeadStatus;
  responsible_id?: string;
  responsible_name?: string;
  notes?: string;
  last_contact?: string;
  next_followup?: string;
  call_attempts?: CallAttempt[];
  created_at: string;
  updated_at: string;
}

export interface Student {
  id: string;
  student_code: string;
  lead_id?: string;
  user_id?: string;
  full_name: string;
  phone: string;
  telegram?: string;
  dob?: string;
  passport_info?: string;
  topik_level: string;
  /**
   * Sejong Korean Language Assessment - the King Sejong Institute's Korean
   * test and an alternative to TOPIK. Six named levels (Beginner/Intermediate/
   * Advanced 1-2) rather than TOPIK's numbers, and it always includes speaking.
   * Independent of topik_level: an applicant may hold one, both or neither.
   */
  ska_level?: string;
  ielts_score: string;
  education?: string;
  desired_university?: string;
  /**
   * Every chosen university as a catalogue id, copied from the lead at
   * conversion. Emptied when staff retype desired_university, so the two never
   * disagree; the student cabinet then falls back to matching the name.
   */
  desired_university_ids?: string[];
  desired_major?: string;
  program: string;
  consultant_id?: string;
  consultant_name?: string;
  contract_status: 'Draft' | 'Active' | 'Completed' | 'Cancelled';
  payment_status: 'To‘lanmagan' | 'Qisman to‘langan' | 'To‘liq to‘langan' | 'Qaytarilgan';
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface Consultant {
  id: string;
  user_id: string;
  full_name: string;
  phone?: string;
  specialization: string;
  active_students_count: number;
  rating: number;
}

export interface Contract {
  id: string;
  contract_code: string;
  student_id: string;
  student_name?: string;
  program: string;
  tariff_name: string;
  contract_amount: number;
  currency: string;
  paid_amount: number;
  remaining_amount: number;
  contract_date: string;
  payment_status: 'To‘lanmagan' | 'Qisman to‘langan' | 'To‘liq to‘langan' | 'Qaytarilgan';
  status: 'Draft' | 'Active' | 'Completed' | 'Cancelled';
  notes?: string;
  created_at: string;
}

export interface Payment {
  id: string;
  student_id: string;
  student_name?: string;
  contract_id?: string;
  amount: number;
  currency: string;
  payment_date: string;
  payment_method: 'Naqd' | 'Bank O‘tkazmasi' | 'Karta' | 'Boshqa';
  status: 'To‘lanmagan' | 'Qisman to‘langan' | 'To‘liq to‘langan' | 'Qaytarilgan';
  receipt_ref?: string;
  notes?: string;
}

export interface Tariff {
  id: string;
  category_code: string;
  category_name: string;
  tariff_name: string;
  price_usd: number;
  price_display: string;
  description: string;
  includes: string[];
  is_active: boolean;
}

export type DocumentStatus = 'Required' | 'Uploaded' | 'Verified' | 'Rejected' | 'Re-upload required';

export interface DocumentItem {
  id: string;
  student_id: string;
  doc_type: string;
  file_url?: string;
  file_name?: string;
  status: DocumentStatus;
  notes?: string;
  verification_date?: string;
  verified_by?: string;
  updated_at: string;
}

export type StageStatus = 'Boshlanmagan' | 'Jarayonda' | 'Tugallangan' | 'Muammo mavjud';

export interface RoadmapStage {
  id: string;
  student_id: string;
  stage_number: number;
  stage_name: string;
  status: StageStatus;
  notes?: string;
  percentage: number;
  updated_at: string;
}

export interface FollowUp {
  id: string;
  lead_id?: string;
  student_id?: string;
  /** uuid of the staff member responsible - references public.users. */
  assigned_to?: string;
  /** Their name, denormalised for display and search. */
  assigned_to_name?: string;
  title: string;
  follow_up_date: string;
  completed: boolean;
  notes?: string;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  user_id?: string;
  student_id?: string;
  target_role?: UserRole | 'ALL';
  title: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'error';
  read: boolean;
  created_at: string;
}


export interface ActivityLog {
  id: string;
  user_id?: string;
  user_name: string;
  action: string;
  entity: string;
  entity_id?: string;
  prev_value?: any;
  new_value?: any;
  created_at: string;
}

export interface University {
  id: string;
  name: string;
  korean_name?: string;
  location: string;
  kdb_requirement_usd?: number;
  topik_required?: string;
  website?: string;
  category?: 'KOLLEJ' | 'MAGISTRATURA' | 'BAKALAVRIAT';
  tuition_display?: string;
  application_fee_display?: string;
  age_limit_display?: string;
  dormitory_info?: string;
  majors?: string[];
  requirements?: string[];
  created_at?: string;
}

/**
 * A row of the university catalogue. Previously declared in
 * src/data/universitiesData.ts alongside 55 hardcoded records; the records now
 * live in public.universities and only the shape belongs in the bundle.
 */
export interface UniversityItem {
  id: string;
  number: number;
  category: 'KOLLEJ' | 'MAGISTRATURA' | 'BAKALAVRIAT';
  name: string;
  koreanName?: string;
  location: string;
  tuitionDisplay: string;
  applicationFeeDisplay: string;
  ageLimitDisplay: string;
  eVisaAvailable?: boolean;
  telexVisaAvailable?: boolean;
  dormitoryInfo: string;
  majors: string[];
  requirements: string[];
  discounts?: string[];
  perks?: string[];
}
