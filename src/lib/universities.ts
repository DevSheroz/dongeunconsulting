/**
 * The university catalogue, read from and written to public.universities.
 *
 * The records used to be a hardcoded array in the bundle, which meant every
 * edit an admin made lived in one browser and no two people saw the same
 * catalogue. public.universities is now the only copy.
 *
 * The table is snake_case, the UI type is camelCase, so both directions are
 * mapped here rather than leaking column names into components.
 */

import { supabase, isSupabaseConfigured } from './supabase';
import { UniversityItem } from '../types';

const toItem = (row: any): UniversityItem => ({
  id: row.id,
  number: row.number ?? 0,
  category: row.category,
  name: row.name,
  koreanName: row.korean_name || undefined,
  location: row.location || '',
  tuitionDisplay: row.tuition_display || '',
  applicationFeeDisplay: row.application_fee_display || '',
  ageLimitDisplay: row.age_limit_display || '',
  eVisaAvailable: !!row.e_visa_available,
  telexVisaAvailable: !!row.telex_visa_available,
  dormitoryInfo: row.dormitory_info || '',
  majors: Array.isArray(row.majors) ? row.majors : [],
  requirements: Array.isArray(row.requirements) ? row.requirements : [],
  discounts: Array.isArray(row.discounts) ? row.discounts : [],
  perks: Array.isArray(row.perks) ? row.perks : [],
});

const toRow = (u: UniversityItem) => ({
  id: u.id,
  number: u.number ?? 0,
  category: u.category,
  name: u.name,
  korean_name: u.koreanName ?? null,
  location: u.location ?? null,
  tuition_display: u.tuitionDisplay ?? null,
  application_fee_display: u.applicationFeeDisplay ?? null,
  age_limit_display: u.ageLimitDisplay ?? null,
  e_visa_available: !!u.eVisaAvailable,
  telex_visa_available: !!u.telexVisaAvailable,
  dormitory_info: u.dormitoryInfo ?? null,
  majors: u.majors ?? [],
  requirements: u.requirements ?? [],
  discounts: u.discounts ?? [],
  perks: u.perks ?? [],
});

export const fetchUniversities = async (): Promise<UniversityItem[]> => {
  if (!isSupabaseConfigured() || !supabase) return [];
  try {
    const { data, error } = await supabase
      .from('universities')
      .select('*')
      .order('number', { ascending: true });
    if (error) {
      console.error('[Universities] O‘qishda xatolik:', error.message);
      return [];
    }
    return (data || []).map(toItem);
  } catch (err) {
    console.error('[Universities] Istisno:', err);
    return [];
  }
};

export const saveUniversity = async (u: UniversityItem): Promise<boolean> => {
  if (!isSupabaseConfigured() || !supabase) return false;
  try {
    const { error } = await supabase.from('universities').upsert(toRow(u), { onConflict: 'id' });
    if (error) {
      console.error('[Universities] Saqlashda xatolik:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[Universities] Saqlash istisnosi:', err);
    return false;
  }
};
