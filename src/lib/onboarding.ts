import { User } from '../types';

/**
 * Version of the privacy policy text in components/public/PrivacyPolicy.tsx.
 * Raise it when the text changes: every student accepted an older version is
 * asked to accept again on their next visit.
 */
export const PRIVACY_POLICY_VERSION = 1;

export const ONBOARDING_PATH = '/welcome';

export type OnboardingStep = 'privacy' | 'password';

/**
 * What a student still has to do before the cabinet opens, or null.
 *
 * Only students are gated. A column that is `undefined` has not been deployed
 * yet (supabase/student_onboarding.sql); its step is skipped rather than
 * locking every student out of a database that cannot record it.
 */
export const onboardingStep = (user: User | null): OnboardingStep | null => {
  if (!user || user.role !== 'STUDENT') return null;
  if (user.privacy_version !== undefined && (user.privacy_version ?? 0) < PRIVACY_POLICY_VERSION) return 'privacy';
  if (user.password_changed_at !== undefined && !user.password_changed_at) return 'password';
  return null;
};
