import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { Contacts } from '../../components/public/Contacts';
import { Turnstile, TurnstileHandle, TURNSTILE_SITE_KEY } from '../../components/auth/Turnstile';
import logoShield from '../../assets/logo-shield.webp';

/* ─── Toshkent → Seul yo‘nalishi (sahifa ochilganda bir marta chiziladi) ─── */
const ROUTE = 'M36 132 Q 210 -18 384 70';

const RouteArc = () => (
  <svg viewBox="0 0 420 170" className="w-full max-w-md" aria-hidden="true">
    <path d={ROUTE} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1.5" strokeDasharray="3 7" strokeLinecap="round" />
    <path d={ROUTE} pathLength={1} fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" className="de-route-draw" />

    <circle cx="36" cy="132" r="5" fill="#fff" />
    <text x="36" y="160" fill="rgba(255,255,255,0.8)" fontSize="13" fontWeight="600" textAnchor="middle">Toshkent</text>

    {/* Samolyot: chiziq bilan bir vaqtda uchadi, Seulga yetgach yo‘qoladi */}
    <g className="de-plane" opacity="0">
      {/* Yo‘lovchi samolyoti (yuqoridan ko‘rinish): fyuzelyaj, qanotlar, dvigatellar, dum */}
      <g fill="#fff" transform="scale(1.15)">
        <path d="M11.5 0 C11.5 -1.1 10.4 -1.5 8.8 -1.5 L-10 -1.5 C-11.6 -1.5 -12.2 -0.8 -12.2 0 C-12.2 0.8 -11.6 1.5 -10 1.5 L8.8 1.5 C10.4 1.5 11.5 1.1 11.5 0 Z" />
        <path d="M3.2 -1.2 L-3.6 -11.5 L-5.6 -11.5 L-2.4 -1.2 Z M3.2 1.2 L-3.6 11.5 L-5.6 11.5 L-2.4 1.2 Z" />
        <path d="M-7.6 -1.2 L-10.4 -5 L-11.8 -5 L-10.8 -1.2 Z M-7.6 1.2 L-10.4 5 L-11.8 5 L-10.8 1.2 Z" />
        <ellipse cx="1" cy="-5.4" rx="2" ry="0.95" />
        <ellipse cx="1" cy="5.4" rx="2" ry="0.95" />
      </g>
      <animateMotion path={ROUTE} begin="0.45s" dur="1.6s" fill="freeze" rotate="auto" calcMode="spline" keyTimes="0;1" keySplines="0.65 0 0.35 1" />
      <set attributeName="opacity" to="1" begin="0.45s" />
      <animate attributeName="opacity" from="1" to="0" begin="2.05s" dur="0.35s" fill="freeze" />
    </g>

    <g className="de-arrive">
      <circle cx="384" cy="70" r="13" fill="#B3263A" opacity="0.35" />
      <circle cx="384" cy="70" r="6" fill="#B3263A" stroke="#fff" strokeWidth="2" />
      <text x="384" y="102" fill="#fff" fontSize="13" fontWeight="700" textAnchor="middle">Seul</text>
    </g>

    <text x="210" y="86"fill="rgba(255,255,255,0.55)" fontSize="11" fontWeight="500" textAnchor="middle">≈ 4 700 km</text>
  </svg>
);

const inputClass =
  'w-full h-12 rounded-xl border border-line-strong bg-white px-4 text-[15px] font-medium text-ink placeholder:text-slate-400 transition-colors focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/10';

const labelClass = 'block mb-1.5 text-[13px] font-semibold text-ink';

const primaryButtonClass =
  'w-full h-12 inline-flex items-center justify-center gap-2 rounded-xl bg-brand text-[15px] font-bold text-white shadow-[0_1px_0_rgba(15,27,61,0.2)] transition-colors hover:bg-brand-hover active:bg-brand-press focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/30 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer';

const Spinner = () => (
  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" aria-hidden="true" />
);

export const LoginPage: React.FC = () => {
  /**
   * Remembered email.
   *
   * A convenience - never the password,
   * which is not stored anywhere on the device. It is written only after a
   * successful sign-in, so a typo is never remembered, and clearing the
   * checkbox erases it immediately.
   */
  const SAVED_EMAIL_KEY = 'dongeun_saved_email';
  const readSavedEmail = () => {
    try {
      return localStorage.getItem(SAVED_EMAIL_KEY) || '';
    } catch {
      return '';
    }
  };

  const [username, setUsername] = useState(readSavedEmail);
  const [rememberEmail, setRememberEmail] = useState(() => !!readSavedEmail());
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const { login, verifyMfa, loginWithBackupCode, cancelMfa, mfaPending, getRolePath, loading } = useAuth();
  const navigate = useNavigate();

  /**
   * CAPTCHA and back-off.
   *
   * Neither is the security boundary: Supabase Auth rate-limits sign-ins per
   * IP and, once CAPTCHA is enabled in the dashboard, rejects any attempt
   * without a valid Turnstile token. These only make the page behave well
   * against those limits - a delay that doubles after the third failure
   * (2s, 4s, 8s … capped at 60s) so a mistyped password doesn't burn through
   * the server-side allowance.
   */
  const captchaRef = useRef<TurnstileHandle>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaError, setCaptchaError] = useState('');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const waitSeconds = Math.max(0, Math.ceil((lockedUntil - now) / 1000));

  useEffect(() => {
    if (lockedUntil <= Date.now()) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [lockedUntil]);

  const registerFailure = () => {
    const n = failedAttempts + 1;
    setFailedAttempts(n);
    if (n >= 3) {
      const delay = Math.min(60, 2 ** (n - 2)) * 1000;
      setLockedUntil(Date.now() + delay);
      setNow(Date.now());
    }
  };

  // Second step (TOTP or backup code).
  const [mfaCode, setMfaCode] = useState('');
  const [useBackup, setUseBackup] = useState(false);

  const goToDashboard = (role: Parameters<typeof getRolePath>[0]) => {
    try {
      if (rememberEmail) localStorage.setItem(SAVED_EMAIL_KEY, username.trim());
      else localStorage.removeItem(SAVED_EMAIL_KEY);
    } catch {
      // A browser refusing storage must not block signing in.
    }
    navigate(getRolePath(role), { replace: true });
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!username || !password) {
      setErrorMsg('Email va parolni kiriting.');
      return;
    }
    if (waitSeconds > 0) return;
    if (TURNSTILE_SITE_KEY && !captchaToken) {
      setErrorMsg(captchaError || 'Xavfsizlik tekshiruvi hali tugamadi. Bir soniyadan so‘ng qayta bosing.');
      return;
    }
    const res = await login(username, password, captchaToken || undefined);
    // Turnstile tokens are single-use.
    captchaRef.current?.reset();
    if (res.mfaRequired) {
      setPassword('');
      setFailedAttempts(0);
      return;
    }
    if (res.success && res.role) {
      goToDashboard(res.role);
    } else {
      registerFailure();
      setErrorMsg(res.error || 'Kirishda xatolik yuz berdi!');
    }
  };

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (waitSeconds > 0) return;
    const res = useBackup ? await loginWithBackupCode(mfaCode) : await verifyMfa(mfaCode);
    if (res.success && res.role) {
      setMfaCode('');
      goToDashboard(res.role);
    } else {
      registerFailure();
      setErrorMsg(res.error || 'Kod noto‘g‘ri');
    }
  };

  const handleMfaCancel = () => {
    cancelMfa();
    setMfaCode('');
    setUseBackup(false);
    setErrorMsg('');
  };

  return (
    <div className="font-display min-h-[100dvh] w-full bg-canvas text-ink lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">

      {/* ═══ BREND PANELI ═══ */}
      <aside className="relative isolate overflow-hidden bg-brand text-white lg:sticky lg:top-0 lg:h-[100dvh]">
        {/* 동은 - agentlik nomi hangulda */}
        <span
          aria-hidden="true"
          className="font-hangul pointer-events-none absolute -z-10 select-none whitespace-nowrap leading-none text-white/[0.06] -right-4 -bottom-6 text-[8rem] sm:text-[11rem] lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2 lg:right-4 lg:[writing-mode:vertical-rl] lg:text-[12rem] xl:right-8 xl:text-[14rem]"
        >
          동은
        </span>

        <div className="flex h-full flex-col px-6 pt-6 pb-8 sm:px-10 lg:px-14 lg:py-12">
          {/* Logotip: oq qalqon + matnli belgi (kichik shior rasmda o‘qilmaydi) */}
          <div className="flex items-center gap-4 lg:gap-5">
            <img src={logoShield} alt="" width={171} height={240} className="h-16 w-auto sm:h-20 lg:h-28" />
            <span className="h-14 w-px bg-white/40 sm:h-16 lg:h-20" aria-hidden="true" />
            <div className="leading-none">
              <p className="leading-none text-xl font-extrabold tracking-[0.02em] text-white sm:text-2xl lg:text-[1.75rem] sm:leading-none lg:leading-none">DONG-EUN</p>
              <p className="mt-1 leading-none text-base font-medium tracking-[0.08em] text-white sm:text-lg lg:text-xl sm:leading-none lg:leading-none">CONSULTING</p>
              <p className="mt-2 text-xs font-medium leading-snug text-white/75 sm:text-[13px] lg:text-sm">
                Ishonchli xizmat va kafolatlangan natija
              </p>
            </div>
          </div>

          <div className="mt-6 lg:mt-auto lg:mb-auto max-w-lg de-rise">
            <h1 className="text-[1.75rem] leading-[1.18] font-extrabold tracking-[-0.02em] text-white sm:text-[2.25rem] lg:text-[3.25rem] lg:leading-[1.12]">
              Koreyadagi o‘qishingiz shu yerdan boshlanadi.
            </h1>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/75 lg:text-base">
              Hujjatlar, universitet tanlovi va viza jarayoni bir joyda kuzatiladi.
            </p>

            <div className="mt-10 hidden lg:block">
              <RouteArc />
            </div>
          </div>

          <div className="hidden lg:block">
            <Contacts onBrand />
          </div>
        </div>
      </aside>

      {/* ═══ KIRISH ═══ */}
      <main className="flex flex-col px-6 py-10 sm:px-10 lg:h-[100dvh] lg:overflow-y-auto lg:px-16">
        <div className="w-full max-w-[400px] mx-auto my-auto de-rise de-rise-late">

          {mfaPending ? (
            <>
              <div className="flex items-center gap-2 text-brand">
                <ShieldCheck className="w-5 h-5" />
                <span className="text-sm font-semibold">Ikki bosqichli tekshiruv</span>
              </div>
              <h2 className="mt-3 text-[1.75rem] font-extrabold tracking-[-0.02em] text-ink">
                {useBackup ? 'Zaxira kodni kiriting' : 'Tasdiqlash kodini kiriting'}
              </h2>
              <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
                {useBackup
                  ? 'Zaxira kodlaringizdan birini kiriting (masalan: abcde-12345). Kod bir marta ishlaydi va authenticator qurilmangiz o‘chiriladi - keyin 2FA ni qayta yoqing.'
                  : 'Authenticator ilovangizdagi 6 xonali kod.'}
              </p>
            </>
          ) : (
            <>
              <h2 className="text-[1.75rem] font-extrabold tracking-[-0.02em] text-ink">Tizimga kirish</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-slate-600">Xodimlar va talabalar kabineti.</p>
            </>
          )}

          {errorMsg && (
            <div role="alert" className="mt-6 rounded-xl border border-danger/25 bg-danger-tint px-4 py-3 text-sm font-semibold text-danger-strong">
              {errorMsg}
            </div>
          )}

          {/* Ikki bosqichli tekshiruv (2FA) */}
          {mfaPending && (
            <form onSubmit={handleMfaSubmit} className="mt-6 space-y-4">
              <input
                type="text"
                inputMode={useBackup ? 'text' : 'numeric'}
                autoComplete="one-time-code"
                autoFocus
                aria-label={useBackup ? 'Zaxira kod' : 'Tasdiqlash kodi'}
                maxLength={useBackup ? 11 : 6}
                placeholder={useBackup ? 'xxxxx-xxxxx' : '123456'}
                value={mfaCode}
                onChange={(e) => { setMfaCode(e.target.value); if (errorMsg) setErrorMsg(''); }}
                className={`${inputClass} h-14 text-center text-lg font-bold tracking-[0.4em] tabular-nums`}
              />
              <button type="submit" disabled={loading || waitSeconds > 0} className={primaryButtonClass}>
                {loading && <Spinner />}
                {waitSeconds > 0 ? `${waitSeconds} soniya kuting` : 'Tasdiqlash'}
              </button>
              <div className="flex justify-between gap-4 text-sm font-semibold">
                <button
                  type="button"
                  onClick={() => { setUseBackup(!useBackup); setMfaCode(''); setErrorMsg(''); }}
                  className="rounded text-brand hover:underline cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                >
                  {useBackup ? 'Authenticator kodini ishlatish' : 'Zaxira kodni ishlatish'}
                </button>
                <button
                  type="button"
                  onClick={handleMfaCancel}
                  className="rounded text-slate-500 hover:text-slate-800 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                >
                  Bekor qilish
                </button>
              </div>
            </form>
          )}

          {/* Forma */}
          {!mfaPending && (
            <form onSubmit={handleFormSubmit} className="mt-8 space-y-5">
              <div>
                <label htmlFor="login-email" className={labelClass}>Email</label>
                <input
                  id="login-email"
                  type="email"
                  name="email"
                  placeholder="ism@dongeun.uz"
                  autoComplete="email"
                  value={username}
                  onChange={(e) => { setUsername(e.target.value); if (errorMsg) setErrorMsg(''); }}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="login-password" className={labelClass}>Parol</label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); if (errorMsg) setErrorMsg(''); }}
                    className={`${inputClass} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:text-ink cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                  >
                    {showPassword ? <EyeOff className="w-[18px] h-[18px]" /> : <Eye className="w-[18px] h-[18px]" />}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <label className="flex w-fit items-center gap-2.5 cursor-pointer select-none text-sm font-medium text-slate-600">
                  <input
                    type="checkbox"
                    checked={rememberEmail}
                    onChange={(e) => {
                      setRememberEmail(e.target.checked);
                      // Unticking forgets it now, not at the next sign-in.
                      if (!e.target.checked) {
                        try {
                          localStorage.removeItem(SAVED_EMAIL_KEY);
                        } catch {
                          /* storage unavailable */
                        }
                      }
                    }}
                    className="h-4 w-4 rounded border-line-muted text-brand accent-brand cursor-pointer focus:ring-2 focus:ring-brand/30"
                  />
                  Emailni eslab qolish
                </label>

                <button
                  type="button"
                  onClick={() => setShowForgot(!showForgot)}
                  aria-expanded={showForgot}
                  aria-controls="login-forgot"
                  className="rounded text-sm font-semibold text-brand hover:underline cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                >
                  Parolni unutdingizmi?
                </button>
              </div>

              {/*
                There is no self-service reset: student emails are typed by staff
                and never verified, so a reset link could go nowhere or to a
                stranger. Staff reset it ("Parolni tiklash"), and the student
                then sets their own again on /welcome.
              */}
              {showForgot && (
                <div id="login-forgot" className="-mt-1 rounded-xl border border-line bg-brand-tint px-4 py-3.5">
                  <p className="text-sm font-semibold text-ink">Parolni tiklash</p>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">
                    Konsultantingizga yoki markazimizga murojaat qiling - sizga yangi vaqtinchalik parol beriladi. Kirganingizdan so‘ng uni o‘zingizning parolingizga almashtirasiz.
                  </p>
                  <div className="mt-3">
                    <Contacts onBrand={false} />
                  </div>
                </div>
              )}

              <Turnstile
                ref={captchaRef}
                onToken={(token) => { setCaptchaToken(token); if (token) setCaptchaError(''); }}
                onError={(code) =>
                  setCaptchaError(
                    code === '110200'
                      ? 'Xavfsizlik tekshiruvi bu domenda ishlamaydi: Cloudflare Turnstile sozlamalariga ushbu domen qo‘shilmagan.'
                      : `Xavfsizlik tekshiruvi yuklanmadi (xato: ${code}). Sahifani yangilang; muammo davom etsa, administratorga xabar bering.`
                  )
                }
                theme="light"
              />
              {captchaError && (
                <p role="alert" className="-mt-2 text-[13px] font-medium leading-snug text-danger-strong">{captchaError}</p>
              )}

              <button type="submit" disabled={loading || waitSeconds > 0} className={primaryButtonClass}>
                {loading && <Spinner />}
                {waitSeconds > 0 ? `${waitSeconds} soniya kuting` : 'Kirish'}
              </button>
            </form>
          )}

          {/* Bepul maslahat - yangi mijozlar uchun */}
          <div className="mt-10 border-t border-line-strong pt-8">
            <p className="text-[15px] font-semibold text-ink">Hali talabamiz emasmisiz?</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              3 daqiqalik so‘rovnomani to‘ldiring - mutaxassisimiz siz bilan bog‘lanadi.
            </p>
            <Link
              to="/apply"
              className="mt-4 inline-flex w-full h-12 items-center justify-center rounded-xl border-2 border-brand bg-transparent text-[15px] font-bold text-brand transition-colors hover:bg-brand hover:text-white cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/25"
            >
              Bepul maslahat olish
            </Link>
          </div>

          <div className="mt-10 lg:hidden">
            <Contacts onBrand={false} />
          </div>
        </div>
      </main>
    </div>
  );
};
