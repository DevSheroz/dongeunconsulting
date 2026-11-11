/**
 * CLOUD SYNC for the six stores that used to live only in browser localStorage:
 * tariff_requests, groups, expenses, sales_scripts, quiz_questions and
 * kanban_columns.
 *
 * Why this exists
 * ---------------
 * Those records were minted client-side and never had a table, so each browser
 * held its own private copy. Adding the tables is not enough on its own: the
 * data already sitting in people's browsers has to be lifted into Postgres
 * before localStorage can stop being the source of truth, and only the browser
 * holding it can do that lifting.
 *
 * So each store goes through two phases:
 *   1. `migrateLocalStores()` runs once per browser and uploads whatever it
 *      finds locally. It upserts by id, so two people running it against
 *      overlapping data converge instead of duplicating.
 *   2. From then on `fetchCollection` / `upsertRow` / `deleteRow` treat the
 *      table as authoritative, and localStorage is only a cache.
 *
 * localStorage is deliberately still written during this phase. Removing it is
 * the follow-up change, once the tables are confirmed populated - a browser
 * that never ran phase 1 would otherwise lose its data silently.
 */

import { supabase, isSupabaseConfigured } from './supabase';

/** Bumped if a future migration needs to re-run against already-migrated browsers. */
const MIGRATION_FLAG = 'dongeun_cloud_migration_v1';

export type SyncTable =
  | 'tariff_requests'
  | 'groups'
  | 'expenses'
  | 'sales_scripts'
  | 'quiz_questions'
  | 'kanban_columns';

/** localStorage key -> table, for the one-time upload. */
const STORE_MAP: { key: string; table: SyncTable }[] = [
  { key: 'dongeun_tariff_requests', table: 'tariff_requests' },
  { key: 'dongeun_groups', table: 'groups' },
  { key: 'dongeun_expenses', table: 'expenses' },
  { key: 'dongeun_sales_scripts', table: 'sales_scripts' },
  { key: 'dongeun_quiz_questions', table: 'quiz_questions' },
];

const readLocalArray = (key: string): any[] => {
  try {
    const raw = localStorage.getItem(key);
    if (!raw || raw === 'undefined') return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

/**
 * Columns that are JSONB server-side but plain arrays in the client types.
 * Passing an array straight through works, but a stray non-array (older records
 * sometimes held a comma string) would be rejected by Postgres, so coerce.
 */
const JSON_ARRAY_FIELDS: Record<string, string[]> = {
  groups: ['student_ids'],
  sales_scripts: ['key_selling_points'],
  quiz_questions: ['options'],
};

const normalizeRow = (table: SyncTable, row: any): any => {
  const out = { ...row };
  for (const field of JSON_ARRAY_FIELDS[table] || []) {
    if (!Array.isArray(out[field])) {
      out[field] = typeof out[field] === 'string' && out[field] ? [out[field]] : [];
    }
  }
  // The client uses `id` strings like 'grp-1' / 'tr_1787...'. The columns are
  // TEXT precisely so these survive; only drop an id that is missing entirely.
  if (!out.id) delete out.id;
  return out;
};

export const fetchCollection = async <T = any>(table: SyncTable): Promise<T[] | null> => {
  if (!isSupabaseConfigured() || !supabase) return null;
  try {
    const { data, error } = await supabase.from(table).select('*');
    if (error) {
      console.error(`[CloudSync] ${table} o‘qishda xatolik:`, error.message);
      return null;
    }
    return Array.isArray(data) ? (data as T[]) : [];
  } catch (err) {
    console.error(`[CloudSync] ${table} istisnosi:`, err);
    return null;
  }
};

export const upsertRow = async (table: SyncTable, row: any): Promise<boolean> => {
  if (!isSupabaseConfigured() || !supabase) return false;
  try {
    const { error } = await supabase.from(table).upsert(normalizeRow(table, row), {
      onConflict: 'id',
    });
    if (error) {
      console.error(`[CloudSync] ${table} yozishda xatolik:`, error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error(`[CloudSync] ${table} yozish istisnosi:`, err);
    return false;
  }
};

export const deleteRow = async (table: SyncTable, id: string): Promise<boolean> => {
  if (!isSupabaseConfigured() || !supabase) return false;
  try {
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) {
      console.error(`[CloudSync] ${table} o‘chirishda xatolik:`, error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error(`[CloudSync] ${table} o‘chirish istisnosi:`, err);
    return false;
  }
};

/**
 * Kanban columns are an ordered string[] client-side; the table stores one row
 * per column with an explicit position so the order survives the round trip.
 */
export const fetchKanbanColumns = async (): Promise<string[] | null> => {
  if (!isSupabaseConfigured() || !supabase) return null;
  try {
    const { data, error } = await supabase
      .from('kanban_columns')
      .select('name, position')
      .order('position', { ascending: true });
    if (error || !Array.isArray(data)) return null;
    return data.map((c: any) => c.name);
  } catch {
    return null;
  }
};

/**
 * Column changes are separate operations rather than "write the whole set".
 * leads.status references kanban_columns.name, so a whole-set write from a
 * browser holding a stale copy would re-create old names and try to delete
 * live ones. Each call returns null on success or an Uzbek error message.
 */
type ColumnResult = string | null;

const columnError = (err: { code?: string; message?: string } | null): ColumnResult => {
  if (!err) return null;
  if (err.code === '23505') return 'Bu nomdagi ustun allaqachon mavjud.';
  if (err.code === '23503') return 'Ustunda hali lidlar bor. Avval ularni boshqa ustunga ko‘chiring.';
  if (err.code === '23514') return err.message?.includes('tizim bosqichi') ? err.message : 'Ustun nomi 1-40 belgidan iborat bo‘lishi kerak.';
  return err.message || 'Noma’lum xatolik.';
};

export const addKanbanColumn = async (name: string, position: number): Promise<ColumnResult> => {
  if (!isSupabaseConfigured() || !supabase) return 'Supabase ulanmagan.';
  const { error } = await supabase.from('kanban_columns').insert({ name, position });
  if (error) console.error('[CloudSync] ustun qo‘shishda xatolik:', error.message);
  return columnError(error);
};

/** The database moves the column's leads with it (ON UPDATE CASCADE). */
export const renameKanbanColumn = async (oldName: string, newName: string): Promise<ColumnResult> => {
  if (!isSupabaseConfigured() || !supabase) return 'Supabase ulanmagan.';
  const { data, error } = await supabase
    .from('kanban_columns')
    .update({ name: newName })
    .eq('name', oldName)
    .select('name');
  if (error) {
    console.error('[CloudSync] ustun nomini o‘zgartirishda xatolik:', error.message);
    return columnError(error);
  }
  return data && data.length > 0 ? null : 'Ustun topilmadi - sahifani yangilang.';
};

/** Refused by the database while the column still holds leads. */
export const deleteKanbanColumn = async (name: string): Promise<ColumnResult> => {
  if (!isSupabaseConfigured() || !supabase) return 'Supabase ulanmagan.';
  const { error } = await supabase.from('kanban_columns').delete().eq('name', name);
  if (error) console.error('[CloudSync] ustunni o‘chirishda xatolik:', error.message);
  return columnError(error);
};

/** Only positions change; a name missing from the table is skipped, never re-created. */
export const saveKanbanColumnOrder = async (columns: string[]): Promise<ColumnResult> => {
  if (!isSupabaseConfigured() || !supabase) return 'Supabase ulanmagan.';
  const results = await Promise.all(
    columns.map((name, position) => supabase!.from('kanban_columns').update({ position }).eq('name', name))
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) console.error('[CloudSync] ustunlar tartibini saqlashda xatolik:', failed.error.message);
  return columnError(failed?.error ?? null);
};

/**
 * Keys that used to hold application data and are now owned by Postgres.
 * Deliberately excludes the session keys - dongeun_auth_user, dongeun_theme,
 * dongeun_cache_version and supabase-js's own dongeun_supabase_auth_token -
 * which stay in the browser where they belong.
 */
const RETIRED_KEYS = [
  'dongeun_leads',
  'dongeun_students',
  'dongeun_contracts',
  'dongeun_payments',
  'dongeun_documents',
  'dongeun_roadmaps',
  'dongeun_followups',
  'dongeun_follow_ups_backup',
  'dongeun_logs',
  'dongeun_notifications',
  'dongeun_employees',
  'dongeun_universities',
  'dongeun_tariffs_v40',
  'dongeun_tariffs_v7',
  'dongeun_tariff_requests',
  'dongeun_groups',
  'dongeun_expenses',
  'dongeun_sales_scripts',
  'dongeun_quiz_questions',
  'dongeun_kanban_columns',
];

/**
 * Clears the retired keys - but only once the upload above has succeeded,
 * because until then this browser may hold the only copy of some of them.
 * Avatar and quiz-progress keys are prefixed per user, so they are matched
 * by prefix rather than listed.
 */
export const purgeRetiredKeys = (): void => {
  if (!localStorage.getItem(MIGRATION_FLAG)) return;
  try {
    for (const key of RETIRED_KEYS) localStorage.removeItem(key);
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('dongeun_avatar_') || key.startsWith('dongeun_passed_quizzes_')) {
        localStorage.removeItem(key);
      }
    }
  } catch (err) {
    console.error('[CloudSync] Eski kalitlarni tozalashda xatolik:', err);
  }
};

/**
 * One-time upload of this browser's local data. Safe to call on every load -
 * it returns immediately once the flag is set. Upserts rather than inserts, so
 * running it in several browsers merges instead of duplicating.
 */
export const migrateLocalStores = async (): Promise<void> => {
  if (!isSupabaseConfigured() || !supabase) return;
  if (localStorage.getItem(MIGRATION_FLAG)) return;

  try {
    for (const { key, table } of STORE_MAP) {
      const rows = readLocalArray(key);
      if (rows.length === 0) continue;
      const payload = rows.map((r) => normalizeRow(table, r)).filter((r) => r.id);
      if (payload.length === 0) continue;
      const { error } = await supabase.from(table).upsert(payload, { onConflict: 'id' });
      if (error) {
        // Leave the flag unset so the next load retries rather than silently
        // abandoning data that only exists in this browser.
        console.error(`[CloudSync] ${table} ko‘chirishda xatolik:`, error.message);
        return;
      }
      console.info(`[CloudSync] ${table}: ${payload.length} ta yozuv ko‘chirildi.`);
    }

    // A browser's old column list is not uploaded any more: the shared set has
    // lived in kanban_columns since the first migration, and replaying a stale
    // copy would re-create retired columns. The key is still cleared below.

    localStorage.setItem(MIGRATION_FLAG, new Date().toISOString());
    console.info('[CloudSync] Lokal ma’lumotlar Supabase’ga ko‘chirildi.');
  } catch (err) {
    console.error('[CloudSync] Ko‘chirish istisnosi:', err);
  }
};
