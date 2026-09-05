/**
 * Which training questions a person has already passed.
 *
 * This was dongeun_passed_quizzes_<userId> in localStorage, which meant
 * progress reset whenever someone cleared their browser or moved to another
 * machine, and a manager could never see who had actually completed the
 * training. It is now a row per (user, question) in public.quiz_progress,
 * scoped by RLS so each person reads and writes only their own.
 */

import { supabase, isSupabaseConfigured } from './supabase';

export const fetchPassedQuizIds = async (): Promise<string[]> => {
  if (!isSupabaseConfigured() || !supabase) return [];
  try {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth?.user) return [];

    const { data, error } = await supabase
      .from('quiz_progress')
      .select('question_id')
      .eq('user_id', auth.user.id);

    if (error) {
      console.error('[QuizProgress] O‘qishda xatolik:', error.message);
      return [];
    }
    return (data || []).map((r: any) => r.question_id);
  } catch (err) {
    console.error('[QuizProgress] Istisno:', err);
    return [];
  }
};

/**
 * Records passes. Upserts on the composite key so re-taking a quiz already
 * passed is a no-op rather than a duplicate-key error.
 */
export const recordPassedQuizzes = async (questionIds: string[]): Promise<boolean> => {
  if (!isSupabaseConfigured() || !supabase || questionIds.length === 0) return false;
  try {
    const { data: auth } = await supabase.auth.getUser();
    if (!auth?.user) return false;

    const rows = questionIds.map((question_id) => ({
      user_id: auth.user!.id,
      question_id,
      passed_at: new Date().toISOString(),
    }));

    const { error } = await supabase
      .from('quiz_progress')
      .upsert(rows, { onConflict: 'user_id,question_id' });

    if (error) {
      console.error('[QuizProgress] Saqlashda xatolik:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[QuizProgress] Saqlash istisnosi:', err);
    return false;
  }
};
