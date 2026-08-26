import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/common/Button';
import { Eye, EyeOff, Lock, User, ArrowRight, Headphones, Phone, Sparkles, FileText } from 'lucide-react';
import { ConsultationFormModal } from '../../components/public/ConsultationFormModal';

/* ─── Official Logo Component with Royal Blue Neon Glow ─── */
const DongEunLogo = ({ badge = false }: { badge?: boolean }) => {
  if (badge) {
    // Tizimga kirish kartasi tepasidagi Qirollik Ko'k (Royal Blue) neon porlovchi belgi
    return (
      <div className="relative h-18 flex items-center justify-center select-none mb-1 group">
        {/* Qirollik Ko'k Neon Fon Nuri */}
        <div className="absolute inset-0 bg-blue-600/20 rounded-full filter blur-xl animate-pulse" />
        <img
          src="/main logo 2026년 8월 26일 오후 08_39_18.png"
          alt="Dong-Eun Shield Logo"
          className="relative h-full w-auto object-contain transition-all duration-300"
          style={{
            filter: 'drop-shadow(0 0 12px rgba(29, 78, 216, 0.8)) drop-shadow(0 0 24px rgba(29, 78, 216, 0.45))',
          }}
        />
      </div>
    );
  }

  // Chap tomondagi Qirollik Ko'k neon nur taratuvchi asosiy logotip
  return (
    <div className="relative w-full flex justify-center md:justify-start select-none group">
      {/* Qirollik Ko'k Neon Ambient Glow Halo */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4/5 h-4/5 bg-blue-600/20 rounded-full filter blur-3xl pointer-events-none animate-pulse" />
      <img
        src="/dong_eun_consulting_logo_darkerblue_red (1).png"
        alt="Dong-Eun Consulting Main Logo"
        className="relative w-full max-w-xl h-auto object-contain transition-all duration-500 hover:scale-[1.01]"
        style={{
          filter:
            'drop-shadow(0 0 15px rgba(29, 78, 216, 0.8)) drop-shadow(0 0 35px rgba(29, 78, 216, 0.45)) drop-shadow(0 0 55px rgba(29, 78, 216, 0.25))',
        }}
      />
    </div>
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
    <div className="relative flex min-h-screen w-full items-center justify-center bg-slate-50 p-4 sm:p-6 lg:p-8 font-sans text-slate-900 overflow-y-auto">
      {/* Yumshoq, professional fondagi ambient nurlar */}
      <div className="absolute top-0 left-0 w-[42rem] h-[42rem] bg-blue-100/50 rounded-full filter blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-[42rem] h-[42rem] bg-sky-100/50 rounded-full filter blur-3xl pointer-events-none" />

      <div className="relative z-10 w-full max-w-6xl grid grid-cols-1 md:grid-cols-12 gap-8 items-center">

        {/* ═══ CHAP USTUN — Asosiy Brend Logotipi ═══ */}
        <div className="md:col-span-7 flex items-center justify-center md:justify-start px-4">
          <DongEunLogo />
        </div>

        {/* ═══ O'NG USTUN — Premium Kirish Kartasi ═══ */}
        <div className="md:col-span-5 w-full rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xl">

          {/* Kartadagi logotip va sarlavha */}
          <div className="flex flex-col items-center mb-6">
            <DongEunLogo badge={true} />
            <h2 className="mt-2 text-xl sm:text-2xl font-black tracking-widest text-[#1B2A4A] uppercase text-center">
              TIZIMGA KIRISH
            </h2>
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
              <input
                type="text"
                name="username"
                autoComplete="username"
                value={username}
                onChange={(e) => { setUsername(e.target.value); if (errorMsg) setErrorMsg(''); }}
                className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 text-slate-900 px-3.5 py-3 font-semibold focus:outline-none focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-500/20 transition-all shadow-2xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">
                Parol:
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); if (errorMsg) setErrorMsg(''); }}
                  className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 text-slate-900 pl-3.5 pr-10 py-3 font-semibold focus:outline-none focus:border-blue-600 focus:bg-white focus:ring-2 focus:ring-blue-500/20 transition-all shadow-2xs"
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
              className="w-full bg-[#1B2A4A] hover:bg-slate-900 text-white font-bold py-3.5 shadow-md mt-1 text-xs uppercase tracking-wider cursor-pointer rounded-xl transition-all"
            >
              TIZIMGA KIRISH
            </Button>
          </form>

          {/* Bepul Maslahat So'rovnomasi (Professional sariq tugma — no icons) */}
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
          <div className="mt-4 bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
            <div className="flex items-center text-[11px] font-extrabold text-slate-800 uppercase tracking-wider">
              <span className="flex items-center gap-1.5">
                <Headphones className="w-3.5 h-3.5 text-[#1B2A4A]" />
                <span>Murojaat Uchun Telefonlar:</span>
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <a href="tel:+998871851770" className="flex items-center justify-center gap-1.5 bg-white hover:bg-slate-100 p-2.5 rounded-xl border border-slate-200 text-[#1B2A4A] font-extrabold font-mono transition-all text-center">
                <Phone className="w-3.5 h-3.5 text-[#1B2A4A]" />
                <span>+998 87 185-17-70</span>
              </a>
              <a href="tel:+998953771770" className="flex items-center justify-center gap-1.5 bg-white hover:bg-slate-100 p-2.5 rounded-xl border border-slate-200 text-[#1B2A4A] font-extrabold font-mono transition-all text-center">
                <Phone className="w-3.5 h-3.5 text-[#1B2A4A]" />
                <span>+998 95 377-17-70</span>
              </a>
            </div>

            {/* Telegram va Instagram havola tugmalari */}
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200">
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

