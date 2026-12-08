import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowDown, Check, Eye, EyeOff, KeyRound, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { onboardingStep } from '../../lib/onboarding';
import { PRIVACY_POLICY_TITLE, PrivacyPolicyText, ReadProgress, useReadToEnd } from '../../components/public/PrivacyPolicy';
import logoShield from '../../assets/logo-shield.webp';

const STEPS = [
  { key: 'privacy', label: 'Foydalanish shartlari' },
  { key: 'password', label: 'Yangi parol' },
] as const;

const inputClass =
  'w-full h-12 rounded-xl border border-line-strong bg-white px-4 text-[15px] font-medium text-ink placeholder:text-slate-400 transition-colors focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/10 sm:h-11 sm:text-sm';
const primaryButton =
  'inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand px-6 text-[15px] font-bold text-white transition-colors hover:bg-brand-hover active:bg-brand-press disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-brand cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/30 sm:h-11 sm:w-auto sm:text-sm';

/**
 * A student's first sign-in: accept the privacy policy, then replace the
 * password staff gave them. ProtectedRoute sends every student here until both
 * are done (lib/onboarding.ts); the record of each lives on public.users
 * (supabase/student_onboarding.sql).
 */
export const StudentOnboardingPage: React.FC = () => {
  const { user, role, getRolePath, logout } = useAuth();
  const navigate = useNavigate();
  const step = onboardingStep(user);

  useEffect(() => {
    const previous = document.title;
    document.title = 'Xush kelibsiz - DONG-EUN CONSULTING';
    return () => {
      document.title = previous;
    };
  }, []);

  if (!user || !role) return <Navigate to="/login" replace />;
  // Nothing left to do (or not a student): straight to the cabinet.
  if (!step) return <Navigate to={getRolePath(role)} replace />;

  // Same choice of name as the dashboard's "Salom, …".
  const firstName = (user.full_name || '').trim().split(/\s+/)[0] || '';
  const stepIndex = STEPS.findIndex((s) => s.key === step);

  const signOut = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="font-display min-h-[100dvh] w-full bg-canvas text-ink">
      <header className="bg-brand">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <img src={logoShield} alt="" width={171} height={240} className="h-10 w-auto" />
            <span className="h-8 w-px bg-white/40" aria-hidden="true" />
            <div className="leading-none">
              <p className="text-base font-extrabold leading-none tracking-[0.02em] text-white">DONG-EUN</p>
              <p className="mt-1 text-xs font-medium leading-none tracking-[0.08em] text-white">CONSULTING</p>
            </div>
          </div>
          <button
            type="button"
            onClick={signOut}
            className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-white/85 transition-colors hover:bg-white/10 hover:text-white cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
          >
            <LogOut className="h-4 w-4" />
            Chiqish
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
        <h1 className="text-[1.6rem] font-extrabold leading-tight tracking-[-0.02em] text-ink sm:text-[2rem]">
          {firstName ? `Xush kelibsiz, ${firstName}!` : 'Xush kelibsiz!'}
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
          Talaba kabinetingizni ochishdan oldin ikki qisqa qadam qoldi. Bu faqat bir marta so‘raladi.
        </p>

        <ol className="mt-6 grid grid-cols-2 gap-2" aria-label="Qadamlar">
          {STEPS.map((s, i) => {
            const state = i < stepIndex ? 'done' : i === stepIndex ? 'current' : 'todo';
            return (
              <li key={s.key} aria-current={state === 'current' ? 'step' : undefined}>
                <span className={`block h-1.5 rounded-full ${state === 'todo' ? 'bg-line' : 'bg-brand'}`} />
                <span
                  className={`mt-2 flex items-center gap-1.5 text-[13px] font-semibold ${
                    state === 'current' ? 'text-brand' : state === 'done' ? 'text-ink' : 'text-slate-400'
                  }`}
                >
                  {state === 'done' && <Check className="h-3.5 w-3.5" />}
                  {i + 1}. {s.label}
                </span>
              </li>
            );
          })}
        </ol>

        <div key={step} className="de-rise mt-6">
          {step === 'privacy' ? <PrivacyStep /> : <PasswordStep />}
        </div>
      </main>
    </div>
  );
};

/** Step 1: read the policy to the end, tick the box, continue. */
const PrivacyStep: React.FC = () => {
  const { acceptPrivacyPolicy } = useAuth();
  const { bodyRef, measure, reachedEnd, progress } = useReadToEnd();
  const [agreed, setAgreed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // The text may fit without scrolling on a very tall screen.
  useEffect(() => {
    requestAnimationFrame(measure);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const accept = async () => {
    if (!agreed || saving) return;
    setSaving(true);
    setError('');
    const result = await acceptPrivacyPolicy();
    setSaving(false);
    if (result.error) setError(`Saqlanmadi: ${result.error}. Qayta urinib ko‘ring.`);
    // On success the page moves on to the next step by itself.
  };

  return (
    <section className="overflow-hidden rounded-3xl border border-line bg-white shadow-[0_1px_2px_rgba(15,27,61,0.04)]">
      <div className="flex items-start gap-3 border-b border-line px-5 py-4 sm:px-7">
        <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-tint text-brand">
          <ShieldCheck className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-[17px] font-extrabold leading-snug text-ink">{PRIVACY_POLICY_TITLE}</h2>
          <p className="mt-0.5 text-[13px] leading-relaxed text-slate-500">
            Ma’lumotlaringiz qanday ishlatilishi va himoya qilinishi haqida. Matnni oxirigacha o‘qing.
          </p>
        </div>
      </div>

      <ReadProgress progress={progress} />

      <div
        ref={bodyRef}
        onScroll={measure}
        tabIndex={0}
        aria-label="Foydalanish shartlari matni"
        className="max-h-[min(55dvh,30rem)] overflow-y-auto overscroll-contain px-5 py-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40 sm:px-7"
      >
        <PrivacyPolicyText />
      </div>

      <div className="space-y-4 border-t border-line px-5 py-5 sm:px-7">
        <label
          className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 transition-colors ${
            !reachedEnd
              ? 'cursor-not-allowed border-line bg-slate-50'
              : agreed
              ? 'cursor-pointer border-brand bg-brand/[0.04]'
              : 'cursor-pointer border-line-strong'
          }`}
        >
          <input
            type="checkbox"
            checked={agreed}
            disabled={!reachedEnd}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-0.5 h-[18px] w-[18px] shrink-0 cursor-pointer rounded accent-brand disabled:cursor-not-allowed"
          />
          <span className={`text-[14px] leading-relaxed ${reachedEnd ? 'text-ink' : 'text-slate-400'}`}>
            Foydalanish shartlari bilan tanishdim va shaxsga doir ma’lumotlarimga ishlov berilishiga roziman.
          </span>
        </label>

        {error && (
          <p role="alert" className="rounded-xl border border-danger/25 bg-danger-tint px-4 py-3 text-sm font-semibold text-danger-strong">
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          {!reachedEnd ? (
            <p className="flex items-center justify-center gap-1.5 text-[13px] font-medium text-slate-500">
              <ArrowDown className="h-4 w-4 animate-bounce" aria-hidden="true" />
              Davom etish uchun matnni oxirigacha o‘qing
            </p>
          ) : (
            <span />
          )}
          <button type="button" onClick={accept} disabled={!agreed || saving} className={primaryButton}>
            {saving && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" aria-hidden="true" />}
            Davom etish
          </button>
        </div>
      </div>
    </section>
  );
};

/**
 * The old password is not asked for: the student signed in with it moments
 * ago, often through Chrome's autofill, and may not know it. A session whose
 * sign-in is older than this is sent back to the login page first, so the
 * person setting the password has always just proven they know the old one.
 */
const RECENT_SIGN_IN_MS = 30 * 60 * 1000;

/** Step 2: replace the password staff issued with one only the student knows. */
const PasswordStep: React.FC = () => {
  const { user, changeOwnPassword, signedInRecently, logout } = useAuth();
  const navigate = useNavigate();
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [stale, setStale] = useState(false);

  useEffect(() => {
    let cancelled = false;
    signedInRecently(RECENT_SIGN_IN_MS).then((recent) => {
      if (!cancelled && !recent) setStale(true);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const longEnough = next.length >= 8;
  const matches = confirm.length > 0 && next === confirm;
  const ready = longEnough && matches;

  const signInAgain = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready || saving) return;
    setSaving(true);
    setError('');
    // Checked again here: the page may have stayed open past the window.
    if (!(await signedInRecently(RECENT_SIGN_IN_MS))) {
      setSaving(false);
      setStale(true);
      return;
    }
    const result = await changeOwnPassword(next);
    setSaving(false);
    if (result.error) setError(result.error);
    // On success the page sends the student to their cabinet by itself.
  };

  const rule = (ok: boolean, text: string) => (
    <li className={`flex items-center gap-2 ${ok ? 'text-emerald-700' : 'text-slate-500'}`}>
      <span
        className={`grid h-4 w-4 shrink-0 place-items-center rounded-full ${ok ? 'bg-emerald-600 text-white' : 'border border-line-muted'}`}
        aria-hidden="true"
      >
        {ok && <Check className="h-3 w-3" strokeWidth={3} />}
      </span>
      {text}
    </li>
  );

  const field = (id: string, label: string, value: string, set: (v: string) => void, autoComplete: string, placeholder: string) => (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[14px] font-semibold text-ink sm:text-[13px]">
        {label}
      </label>
      <input
        id={id}
        type={show ? 'text' : 'password'}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value}
        onChange={(e) => {
          set(e.target.value);
          setError('');
        }}
        className={inputClass}
      />
    </div>
  );

  return (
    <section className="overflow-hidden rounded-3xl border border-line bg-white shadow-[0_1px_2px_rgba(15,27,61,0.04)]">
      <div className="flex items-start gap-3 border-b border-line px-5 py-4 sm:px-7">
        <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-tint text-brand">
          <KeyRound className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-[17px] font-extrabold leading-snug text-ink">O‘zingizning parolingizni o‘rnating</h2>
          <p className="mt-0.5 text-[13px] leading-relaxed text-slate-500">
            Sizga berilgan parolni xodimlarimiz ham ko‘rgan. Uni faqat siz biladigan yangi parolga almashtiring.
          </p>
        </div>
      </div>

      {stale ? (
        <div className="space-y-4 px-5 py-6 sm:px-7">
          <p className="text-[15px] leading-relaxed text-slate-700">
            Xavfsizlik uchun parolni faqat yaqinda tizimga kirgan holda almashtirish mumkin. Iltimos, qaytadan kiring -
            shundan so‘ng shu sahifaga qaytasiz.
          </p>
          <div className="flex justify-end border-t border-line pt-5">
            <button type="button" onClick={signInAgain} className={primaryButton}>
              Qaytadan kirish
            </button>
          </div>
        </div>
      ) : (
      <form onSubmit={submit} noValidate className="space-y-5 px-5 py-6 sm:px-7">
        {/* Lets password managers file the new password under the right login. */}
        <input type="email" name="username" autoComplete="username" value={user?.email || ''} readOnly hidden />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4">
          {field('ob-new', 'Yangi parol', next, setNext, 'new-password', 'Kamida 8 belgi')}
          {field('ob-confirm', 'Yangi parolni takrorlang', confirm, setConfirm, 'new-password', 'Yana bir marta')}
        </div>

        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg text-[13px] font-semibold text-slate-600 hover:text-brand cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          {show ? 'Parollarni yashirish' : 'Parollarni ko‘rsatish'}
        </button>

        <ul className="space-y-1.5 text-[13px] font-medium">
          {rule(longEnough, 'Kamida 8 belgi')}
          {rule(matches, 'Ikkala parol bir xil')}
        </ul>
        <p className="text-[13px] leading-relaxed text-slate-500">Yangi parol sizga berilgan paroldan farq qilishi kerak.</p>

        {error && (
          <p role="alert" className="rounded-xl border border-danger/25 bg-danger-tint px-4 py-3 text-sm font-semibold text-danger-strong">
            {error}
          </p>
        )}

        <div className="flex justify-end border-t border-line pt-5">
          <button type="submit" disabled={!ready || saving} className={primaryButton}>
            {saving && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" aria-hidden="true" />}
            Saqlash va kabinetga o‘tish
          </button>
        </div>
      </form>
      )}
    </section>
  );
};
