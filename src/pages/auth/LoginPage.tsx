import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/common/Button';
import { Eye, EyeOff, ArrowRight, Headphones, Phone, Sun, Moon, ShieldCheck } from 'lucide-react';
import { ConsultationFormModal } from '../../components/public/ConsultationFormModal';
import { Turnstile, TurnstileHandle, TURNSTILE_SITE_KEY } from '../../components/auth/Turnstile';

/* ─── Official Logo Component (Light / Dark Mode aware) ─── */
const DongEunLogo = ({ badge = false, isDark = false }: { badge?: boolean; isDark?: boolean }) => {
  if (badge) {
    return (
      <div className="h-16 flex items-center justify-center select-none mb-1">
        <div className="p-1.5 flex items-center justify-center bg-transparent border-none">
          <img
            src={
              isDark
                ? '/dong_eun_logo_transparent.png'
                : '/main logo 2026년 8월 26일 오후 08_39_18.png'
            }
            alt="Dong-Eun Shield Logo"
            className="h-14 w-auto object-contain transition-all duration-300"
            style={
              isDark
                ? { filter: 'drop-shadow(0 0 16px rgba(29, 78, 216, 0.95)) drop-shadow(0 0 30px rgba(29, 78, 216, 0.75))' }
                : { filter: 'drop-shadow(0 1px 3px rgba(0, 0, 0, 0.1))' }
            }
          />
        </div>
      </div>
    );
  }

  // Chap tomondagi katta logotip: Tungi rejimda (dong_eun_consulting_transparent.png), Kunduzgi rejimda (dong_eun_consulting_logo_darkerblue_red (1).png)
  return (
    <div className="relative w-full flex justify-center md:justify-start select-none">
      {isDark && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4/5 h-4/5 bg-blue-600/25 rounded-full filter blur-3xl pointer-events-none animate-pulse" />
      )}
      <img
        src={
          isDark
            ? '/dong_eun_consulting_transparent.png'
            : '/dong_eun_consulting_logo_darkerblue_red (1).png'
        }
        alt="Dong-Eun Consulting Logo"
        className="relative w-full max-w-xl h-auto object-contain transition-all duration-500"
        style={
          isDark
            ? {
                filter:
                  'drop-shadow(0 0 16px rgba(29, 78, 216, 0.95)) drop-shadow(0 0 35px rgba(29, 78, 216, 0.75)) drop-shadow(0 0 60px rgba(29, 78, 216, 0.45))',
              }
            : { filter: 'drop-shadow(0 1px 3px rgba(0,0,0,0.08))' }
        }
      />
    </div>
  );
};

export const LoginPage: React.FC = () => {
  /**
   * Remembered email.
   *
   * A convenience, in the same class as the theme choice — never the password,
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
  const [errorMsg, setErrorMsg] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // ─── Day / Night Theme Mode State (Kunduzgi va Kechqurungi rejim) ───
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('dongeun_theme') as 'light' | 'dark') || 'light';
  });

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    localStorage.setItem('dongeun_theme', nextTheme);
  };

  const { login, verifyMfa, loginWithBackupCode, cancelMfa, mfaPending, getRolePath, loading } = useAuth();
  const navigate = useNavigate();

  /**
   * CAPTCHA and back-off.
   *
   * Neither is the security boundary: Supabase Auth rate-limits sign-ins per
   * IP and, once CAPTCHA is enabled in the dashboard, rejects any attempt
   * without a valid Turnstile token. These only make the page behave well
   * against those limits — a delay that doubles after the third failure
   * (2s, 4s, 8s … capped at 60s) so a mistyped password doesn't burn through
   * the server-side allowance.
   */
  const captchaRef = useRef<TurnstileHandle>(null);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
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
      setErrorMsg('Iltimos, foydalanuvchi nomi va parolni kiriting!');
      return;
    }
    if (waitSeconds > 0) return;
    if (TURNSTILE_SITE_KEY && !captchaToken) {
      setErrorMsg('Iltimos, xavfsizlik tekshiruvini (CAPTCHA) yakunlang.');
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

  const isDark = theme === 'dark';

  return (
    <div
      className={`relative flex min-h-screen w-full items-center justify-center p-4 sm:p-6 lg:p-8 font-sans overflow-y-auto transition-colors duration-500 ${
        isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* Top-Right Theme Toggle Button (Icon Only) */}
      <div className="absolute top-4 right-4 sm:top-6 sm:right-6 z-50">
        <button
          type="button"
          onClick={toggleTheme}
          title={isDark ? "Kunduzgi rejim" : "Kechqurungi rejim"}
          className={`p-2.5 rounded-2xl border shadow-md transition-all cursor-pointer flex items-center justify-center ${
            isDark
              ? 'bg-slate-900/90 border-slate-700 text-amber-400 hover:bg-slate-800 hover:border-amber-400/50'
              : 'bg-white/90 border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          {isDark ? (
            <Sun className="w-5 h-5 text-amber-400" />
          ) : (
            <Moon className="w-5 h-5 text-slate-600" />
          )}
        </button>
      </div>

      {/* Fondagi yumshoq ambient nurlar */}
      <div
        className={`absolute top-0 left-0 w-[45rem] h-[45rem] rounded-full filter blur-3xl pointer-events-none transition-opacity duration-500 ${
          isDark ? 'bg-blue-900/20 opacity-80' : 'bg-blue-100/50 opacity-100'
        }`}
      />
      <div
        className={`absolute bottom-0 right-0 w-[45rem] h-[45rem] rounded-full filter blur-3xl pointer-events-none transition-opacity duration-500 ${
          isDark ? 'bg-indigo-900/20 opacity-80' : 'bg-sky-100/50 opacity-100'
        }`}
      />

      <div className="relative z-10 w-full max-w-6xl grid grid-cols-1 md:grid-cols-12 gap-8 items-center">

        {/* ═══ CHAP USTUN — Asosiy Brend Logotipi ═══ */}
        <div className="md:col-span-7 flex items-center justify-center md:justify-start px-4">
          <DongEunLogo isDark={isDark} />
        </div>

        {/* ═══ O'NG USTUN — Kirish Kartasi ═══ */}
        <div
          className={`md:col-span-5 w-full rounded-3xl border p-6 sm:p-8 shadow-2xl transition-all duration-300 ${
            isDark
              ? 'bg-slate-900/90 border-slate-800 backdrop-blur-xl'
              : 'bg-white border-slate-200'
          }`}
        >

          {/* Kartadagi logotip va sarlavha */}
          <div className="flex flex-col items-center mb-6">
            <DongEunLogo badge={true} isDark={isDark} />
            <h2
              className={`mt-2 text-xl sm:text-2xl font-black tracking-widest uppercase text-center ${
                isDark ? 'text-white' : 'text-[#1B2A4A]'
              }`}
            >
              TIZIMGA KIRISH
            </h2>
          </div>

          {/* Xato xabari */}
          {errorMsg && (
            <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-center text-xs font-bold text-red-500">
              {errorMsg}
            </div>
          )}

          {/* Ikki bosqichli tekshiruv (2FA) */}
          {mfaPending && (
            <form onSubmit={handleMfaSubmit} className="space-y-4">
              <div className={`flex items-start gap-2 text-xs font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-emerald-500" />
                <span>
                  {useBackup
                    ? 'Zaxira kodlaringizdan birini kiriting (masalan: abcde-12345). Kod bir marta ishlaydi va authenticator qurilmangiz o‘chiriladi — keyin 2FA ni qayta yoqing.'
                    : 'Authenticator ilovangizdagi 6 xonali kodni kiriting.'}
                </span>
              </div>
              <input
                type="text"
                inputMode={useBackup ? 'text' : 'numeric'}
                autoComplete="one-time-code"
                autoFocus
                maxLength={useBackup ? 11 : 6}
                placeholder={useBackup ? 'xxxxx-xxxxx' : '123456'}
                value={mfaCode}
                onChange={(e) => { setMfaCode(e.target.value); if (errorMsg) setErrorMsg(''); }}
                className={`w-full text-center tracking-[0.4em] text-base rounded-xl border px-3.5 py-3 font-bold font-mono focus:outline-none transition-all ${
                  isDark
                    ? 'border-slate-700 bg-slate-800/80 text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30'
                    : 'border-slate-300 bg-slate-50 text-slate-900 focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-500/20'
                }`}
              />
              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={loading}
                disabled={waitSeconds > 0}
                icon={<ArrowRight className="w-4 h-4" />}
                className="w-full bg-[#1B2A4A] hover:bg-blue-900 text-white font-bold py-3.5 shadow-md text-xs uppercase tracking-wider cursor-pointer rounded-xl transition-all"
              >
                {waitSeconds > 0 ? `${waitSeconds} soniya kuting` : 'TASDIQLASH'}
              </Button>
              <div className="flex justify-between text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => { setUseBackup(!useBackup); setMfaCode(''); setErrorMsg(''); }}
                  className="text-blue-600 hover:underline cursor-pointer"
                >
                  {useBackup ? 'Authenticator kodini ishlatish' : 'Zaxira kodni ishlatish'}
                </button>
                <button
                  type="button"
                  onClick={handleMfaCancel}
                  className={`${isDark ? 'text-slate-400' : 'text-slate-500'} hover:underline cursor-pointer`}
                >
                  Bekor qilish
                </button>
              </div>
            </form>
          )}

          {/* Forma */}
          {!mfaPending && (
          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div>
              <label
                className={`block text-[11px] font-extrabold uppercase tracking-wider mb-1.5 ${
                  isDark ? 'text-slate-300' : 'text-slate-700'
                }`}
              >
                Email:
              </label>
              <input
                type="email"
                name="email"
                placeholder="ism@dongeun.uz"
                autoComplete="email"
                value={username}
                onChange={(e) => { setUsername(e.target.value); if (errorMsg) setErrorMsg(''); }}
                className={`w-full text-xs rounded-xl border px-3.5 py-3 font-semibold focus:outline-none transition-all ${
                  isDark
                    ? 'border-slate-700 bg-slate-800/80 text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30'
                    : 'border-slate-300 bg-slate-50 text-slate-900 focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-500/20'
                }`}
              />
            </div>

            <div>
              <label
                className={`block text-[11px] font-extrabold uppercase tracking-wider mb-1.5 ${
                  isDark ? 'text-slate-300' : 'text-slate-700'
                }`}
              >
                Parol:
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); if (errorMsg) setErrorMsg(''); }}
                  className={`w-full text-xs rounded-xl border pl-3.5 pr-10 py-3 font-semibold focus:outline-none transition-all ${
                    isDark
                      ? 'border-slate-700 bg-slate-800/80 text-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30'
                      : 'border-slate-300 bg-slate-50 text-slate-900 focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-500/20'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className={`absolute right-3.5 top-3 p-0.5 cursor-pointer ${
                    isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-400 hover:text-slate-700'
                  }`}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <label
              className={`flex items-center gap-2 cursor-pointer select-none text-[11px] font-bold ${
                isDark ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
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
                className="w-3.5 h-3.5 rounded border-slate-400 text-dongeun-royal focus:ring-2 focus:ring-blue-500/30 cursor-pointer"
              />
              Emailni eslab qolish
            </label>

            <Turnstile ref={captchaRef} onToken={setCaptchaToken} theme={isDark ? 'dark' : 'light'} />

            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={loading}
              disabled={waitSeconds > 0}
              icon={<ArrowRight className="w-4 h-4" />}
              className="w-full bg-[#1B2A4A] hover:bg-blue-900 text-white font-bold py-3.5 shadow-md mt-1 text-xs uppercase tracking-wider cursor-pointer rounded-xl transition-all"
            >
              {waitSeconds > 0 ? `${waitSeconds} soniya kuting` : 'TIZIMGA KIRISH'}
            </Button>
          </form>
          )}

          {/* Bepul Maslahat So'rovnomasi */}
          <div className="mt-3">
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="w-full py-3.5 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-sm transition-all text-center border border-amber-400 cursor-pointer"
            >
              BEPUL MASLAHAT SO'ROVNOMASI (3 DAQIQA)
            </button>
          </div>

          {/* Murojaat uchun telefonlar bloki */}
          <div
            className={`mt-4 p-4 rounded-2xl border space-y-3 transition-colors ${
              isDark
                ? 'bg-slate-800/60 border-slate-700/80'
                : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div
              className={`flex items-center text-[11px] font-extrabold uppercase tracking-wider ${
                isDark ? 'text-slate-200' : 'text-slate-800'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Headphones className={`w-3.5 h-3.5 ${isDark ? 'text-sky-400' : 'text-[#1B2A4A]'}`} />
                <span>Murojaat Uchun Telefonlar:</span>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <a
                href="tel:+998871851770"
                className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl border font-extrabold font-mono transition-all text-center ${
                  isDark
                    ? 'bg-slate-800 border-slate-700 text-sky-400 hover:bg-slate-700'
                    : 'bg-white border-slate-200 text-[#1B2A4A] hover:bg-slate-100'
                }`}
              >
                <Phone className="w-3.5 h-3.5" />
                <span>+998 87 185-17-70</span>
              </a>
              <a
                href="tel:+998953771770"
                className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl border font-extrabold font-mono transition-all text-center ${
                  isDark
                    ? 'bg-slate-800 border-slate-700 text-sky-400 hover:bg-slate-700'
                    : 'bg-white border-slate-200 text-[#1B2A4A] hover:bg-slate-100'
                }`}
              >
                <Phone className="w-3.5 h-3.5" />
                <span>+998 95 377-17-70</span>
              </a>
            </div>

            {/* Telegram va Instagram havola tugmalari */}
            <div
              className={`grid grid-cols-2 gap-2 pt-1 border-t ${
                isDark ? 'border-slate-700' : 'border-slate-200'
              }`}
            >
              <a
                href="https://t.me/DongEunConsulting_Fergana"
                target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 bg-sky-500 hover:bg-sky-600 text-white font-extrabold text-[11px] p-2.5 rounded-xl transition-all shadow-xs"
              >
                Telegram Kanal
              </a>
              <a
                href="https://instagram.com/dongeunconsulting"
                target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 bg-gradient-to-r from-pink-500 to-purple-600 hover:opacity-90 text-white font-extrabold text-[11px] p-2.5 rounded-xl transition-all shadow-xs"
              >
                Instagram
              </a>
            </div>
          </div>
        </div>
      </div>

      <ConsultationFormModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
};

