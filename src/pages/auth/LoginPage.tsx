import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/common/Button';
import { Eye, EyeOff, Lock, User, ArrowRight, Headphones, Phone, Sparkles, FileText } from 'lucide-react';
import { ConsultationFormModal } from '../../components/public/ConsultationFormModal';

/**
 * DongEunLogo — Bitta yaxlit SVG logotip
 * D: Ko'k (#1D4ED8) | E: Qizil (#DC2626)
 * Tik chiziq: Oltin (#D97706)
 * Qalqon + yozuv: To'q vay ko'k (#1B2A4A)
 */
const DongEunLogo = ({ size = 420, badge = false }: { size?: number; badge?: boolean }) => {
  if (badge) {
    // Faqat qalqon — login kartasi tepasi uchun
    return (
      <svg width={size} height={size * 1.15} viewBox="0 0 100 115" xmlns="http://www.w3.org/2000/svg">
        {/* Minoralar */}
        <rect x="15" y="0"  width="20" height="26" rx="3" fill="#1B2A4A"/>
        <rect x="40" y="0"  width="20" height="26" rx="3" fill="#1B2A4A"/>
        <rect x="65" y="0"  width="20" height="26" rx="3" fill="#1B2A4A"/>
        {/* Qalqon tanasi */}
        <path d="M 8 24 L 92 24 L 92 68 Q 92 105 50 114 Q 8 105 8 68 Z" fill="#1B2A4A"/>
        {/* Ichki oq maydon */}
        <ellipse cx="50" cy="70" rx="33" ry="36" fill="#FFFFFF"/>
        {/* D — Ko'k */}
        <text x="34" y="89" textAnchor="middle" fill="#1D4ED8" fontSize="36" fontWeight="bold" fontFamily="Georgia,serif">D</text>
        {/* E — Qizil */}
        <text x="66" y="89" textAnchor="middle" fill="#DC2626" fontSize="36" fontWeight="bold" fontFamily="Georgia,serif">E</text>
        {/* 동은 */}
        <text x="50" y="106" textAnchor="middle" fill="#1B2A4A" fontSize="9" fontWeight="500" fontFamily="sans-serif" letterSpacing="3">동은</text>
      </svg>
    );
  }

  // To'liq logotip: qalqon + oltin chiziq + matn
  return (
    <svg width={size} height={size * 0.38} viewBox="0 0 520 198" xmlns="http://www.w3.org/2000/svg">
      {/* ── QALQON ── */}
      {/* Minoralar */}
      <rect x="10" y="4"  width="34" height="42" rx="4" fill="#1B2A4A"/>
      <rect x="52" y="4"  width="34" height="42" rx="4" fill="#1B2A4A"/>
      <rect x="94" y="4"  width="34" height="42" rx="4" fill="#1B2A4A"/>
      {/* Qalqon tanasi */}
      <path d="M 4 44 L 142 44 L 142 118 Q 142 178 73 194 Q 4 178 4 118 Z" fill="#1B2A4A"/>
      {/* Ichki oq oval */}
      <ellipse cx="73" cy="122" rx="52" ry="58" fill="#FFFFFF"/>
      {/* D — Ko'k #1D4ED8 */}
      <text x="47" y="152" textAnchor="middle" fill="#1D4ED8" fontSize="58" fontWeight="bold" fontFamily="Georgia,serif">D</text>
      {/* E — Qizil #DC2626 */}
      <text x="99" y="152" textAnchor="middle" fill="#DC2626" fontSize="58" fontWeight="bold" fontFamily="Georgia,serif">E</text>
      {/* 동은 */}
      <text x="73" y="176" textAnchor="middle" fill="#1B2A4A" fontSize="13" fontWeight="500" fontFamily="sans-serif" letterSpacing="5">동은</text>

      {/* ── OLTIN TIK CHIZIQ ── */}
      <defs>
        <linearGradient id="goldLine" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="#FCD34D"/>
          <stop offset="100%" stopColor="#D97706"/>
        </linearGradient>
      </defs>
      <rect x="162" y="30" width="3" height="138" rx="2" fill="url(#goldLine)"/>

      {/* ── MATN ── */}
      {/* DONG - EUN — To'q vay ko'k #1B2A4A, qalin */}
      <text x="184" y="108" fill="#1B2A4A" fontSize="72" fontWeight="900" fontFamily="'Segoe UI',Arial,sans-serif" letterSpacing="-1">DONG - EUN</text>
      {/* CONSULTING — yengil */}
      <text x="186" y="158" fill="#1B2A4A" fontSize="52" fontWeight="300" fontFamily="'Segoe UI',Arial,sans-serif" letterSpacing="10">CONSULTING</text>
      {/* Shior */}
      <text x="186" y="185" fill="#9CA3AF" fontSize="14" fontWeight="400" fontFamily="'Segoe UI',Arial,sans-serif" letterSpacing="3">ISHONCHLI XIZMAT VA KAFOLATLANGAN NATIJA</text>
    </svg>
  );
};

export const LoginPage: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { login, getRolePath, loading } = useAuth();
  const navigate = useNavigate();

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!username || !password) {
      setErrorMsg('Iltimos, foydalanuvchi nomi va parolni kiriting!');
      return;
    }
    const res = await login(username, password);
    if (res.success && res.role) {
      navigate(getRolePath(res.role), { replace: true });
    } else {
      setErrorMsg(res.error || 'Kirishda xatolik yuz berdi!');
    }
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center bg-white p-4 sm:p-6 lg:p-8 overflow-y-auto">
      {/* Yumshoq fon aksenlari */}
      <div className="absolute top-0 left-0 w-[40rem] h-[40rem] bg-blue-50 rounded-full filter blur-3xl pointer-events-none opacity-60" />
      <div className="absolute bottom-0 right-0 w-[40rem] h-[40rem] bg-sky-50 rounded-full filter blur-3xl pointer-events-none opacity-60" />

      <div className="relative z-10 w-full max-w-6xl grid grid-cols-1 md:grid-cols-12 gap-8 items-center">

        {/* ═══ CHAP USTUN — Logotip ═══ */}
        <div className="md:col-span-7 flex items-center justify-center md:justify-start px-4">

          {/* ─── Logotip: qalqon + chiziq + yozuv ─── */}
          <DongEunLogo size={520} />

        </div>

        {/* ═══ O'NG USTUN — Login Kartasi ═══ */}
        <div className="md:col-span-5 w-full rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xl">

          {/* Kartadagi logotip tepasida */}
          <div className="flex flex-col items-center mb-5">
            <DongEunLogo size={80} badge={true} />
            <h2 className="mt-3 text-xl font-black tracking-widest text-[#1B2A4A] uppercase flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500 animate-pulse" />
              TIZIMGA KIRISH
            </h2>
            <p className="text-[10px] text-slate-400 uppercase tracking-widest font-medium mt-1">
              ISHONCHLI XIZMAT VA KAFOLATLANGAN NATIJA
            </p>
          </div>

          {/* Xato xabari */}
          {errorMsg && (
            <div className="mb-4 rounded-xl border border-red-300 bg-red-50 p-3 text-center text-xs font-bold text-red-700">
              {errorMsg}
            </div>
          )}

          {/* Forma */}
          <form onSubmit={handleFormSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">
                Foydalanuvchi Nomi / Email:
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
                <input
                  type="text"
                  name="username"
                  autoComplete="username"
                  placeholder="Masalan: talaba, konsultant, admin..."
                  value={username}
                  onChange={(e) => { setUsername(e.target.value); if (errorMsg) setErrorMsg(''); }}
                  className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 text-slate-900 pl-10 pr-3 py-3 font-semibold focus:outline-none focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-500/20 transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">
                Parol:
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); if (errorMsg) setErrorMsg(''); }}
                  className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 text-slate-900 pl-10 pr-10 py-3 font-semibold focus:outline-none focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-500/20 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={loading}
              icon={<ArrowRight className="w-4 h-4" />}
              className="w-full bg-blue-700 hover:bg-blue-800 text-white font-bold py-3.5 shadow-lg shadow-blue-600/20 mt-1 text-xs uppercase tracking-wider cursor-pointer rounded-xl"
            >
              TIZIMGA KIRISH
            </Button>
          </form>

          {/* Bepul maslahat */}
          <div className="mt-3">
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="w-full py-3 px-4 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-md transition-all flex items-center justify-center gap-2 border border-amber-300 cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>📝 Bepul Maslahat So'rovnomasi (3 daqiqa)</span>
            </button>
          </div>

          {/* Telefon raqamlari */}
          <div className="mt-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-slate-900 uppercase tracking-wider">
              <span className="flex items-center gap-1.5">
                <Headphones className="w-3.5 h-3.5 text-blue-700" />
                <span>Murojaat Uchun Telefonlar:</span>
              </span>
              <span className="text-[9px] text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300 font-bold">
                ● 24/7 Aloqa
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <a href="tel:+998871851770" className="flex items-center justify-center gap-1.5 bg-white hover:bg-slate-100 p-2 rounded-xl border border-slate-200 text-blue-700 font-extrabold font-mono transition-all text-center">
                <Phone className="w-3.5 h-3.5" />
                <span>+998 87 185-17-70</span>
              </a>
              <a href="tel:+998953771770" className="flex items-center justify-center gap-1.5 bg-white hover:bg-slate-100 p-2 rounded-xl border border-slate-200 text-blue-700 font-extrabold font-mono transition-all text-center">
                <Phone className="w-3.5 h-3.5" />
                <span>+998 95 377-17-70</span>
              </a>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200">
              <a
                href="https://t.me/DongEunConsulting_Fergana"
                target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 bg-gradient-to-r from-sky-500 to-blue-600 hover:opacity-90 text-white font-extrabold text-[11px] p-2 rounded-xl transition-all"
              >
                Telegram Kanal
              </a>
              <a
                href="https://instagram.com/dongeunconsulting"
                target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 bg-gradient-to-r from-pink-500 to-purple-600 hover:opacity-90 text-white font-extrabold text-[11px] p-2 rounded-xl transition-all"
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
