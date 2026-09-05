/**
 * University flashcards used by the call-centre training widget.
 * Previously UNIVERSITY_FLASHCARDS_DATA hardcoded in the bundle, which meant
 * updating a tuition figure required a redeploy.
 */

import { supabase, isSupabaseConfigured } from './supabase';
import { UniversityFlashcard } from '../types';

export const fetchFlashcards = async (): Promise<UniversityFlashcard[]> => {
  if (!isSupabaseConfigured() || !supabase) return [];
  try {
    const { data, error } = await supabase.from('university_flashcards').select('*').order('id');
    if (error) {
      console.error('[Flashcards] O‘qishda xatolik:', error.message);
      return [];
    }
    return (data || []).map((row: any) => ({
      id: row.id,
      name: row.name,
      city: row.city || '',
      tuition_per_year: row.tuition_per_year || '',
      grants_info: row.grants_info || '',
      top_majors: Array.isArray(row.top_majors) ? row.top_majors : [],
      visa_type: row.visa_type || '',
      key_highlights: row.key_highlights || '',
    }));
  } catch (err) {
    console.error('[Flashcards] Istisno:', err);
    return [];
  }
};
