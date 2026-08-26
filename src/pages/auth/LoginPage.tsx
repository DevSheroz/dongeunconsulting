import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/common/Button';
import { Eye, EyeOff, Lock, User, ShieldCheck, ArrowRight, Headphones, Phone, LogOut, Sparkles, Send, Instagram, FileText } from 'lucide-react';
import { ConsultationFormModal } from '../../components/public/ConsultationFormModal';

export const LoginPage: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [imgError, setImgError] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const { user, logout, login, getRolePath, loading } = useAuth();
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
      const targetPath = getRolePath(res.role);
      navigate(targetPath, { replace: true });
    } else {
      setErrorMsg(res.error || 'Kirishda xatolik yuz berdi!');
    }
  };

  const handleQuickDemoLogin = async (demoUser: string, demoPass: string) => {
    setUsername(demoUser);
    setPassword(demoPass);
    setErrorMsg('');
    const res = await login(demoUser, demoPass);
    if (res.success && res.role) {
      navigate(getRolePath(res.role), { replace: true });
    }
  };

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center bg-white p-4 sm:p-6 lg:p-8 font-sans text-slate-900 overflow-y-auto">
      {/* Background Accent Soft Gradients for Pure White Theme */}
      <div className="absolute top-10 left-10 w-[36rem] h-[36rem] bg-blue-100/60 rounded-full filter blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-[36rem] h-[36rem] bg-sky-100/60 rounded-full filter blur-3xl pointer-events-none" />

      {/* 12-Column Responsive Container */}
      <div className="relative z-20 w-full max-w-7xl grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-10 items-center justify-center my-auto py-6">
        {/* Left Column (7 Cols): Official Colorized Logo (Matching monochrome source image 100%) */}
        <div className="md:col-span-7 lg:col-span-7 flex flex-col items-center md:items-start text-center md:text-left my-auto animate-drop-1 px-2">
          {/* Main Logo Card Layout */}
          <div className="flex flex-col sm:flex-row items-center gap-6 sm:gap-8 select-none py-4">
            {/* Left Side: Castle / Shield Emblem with DE */}
            <div className="relative flex flex-col items-center justify-center shrink-0">
              <div className="relative w-32 h-40 sm:w-40 sm:h-48 flex items-center justify-center">
                {/* SVG Castle Shield Fill & Cutout in To'q Navy Ko'k (#1B2A4A) */}
                <svg viewBox="0 0 200 250" className="w-full h-full drop-shadow-lg">
                  {/* Outer Castle Shield Body */}
                  <path
                    d="M 25 55 L 45 55 L 45 75 L 65 75 L 65 55 L 85 55 L 85 75 L 115 75 L 115 45 L 135 45 L 135 70 L 155 70 L 155 45 L 175 45 L 175 75 L 185 75 C 185 150 145 210 100 240 C 55 210 15 150 15 75 Z"
                    fill="#1B2A4A"
                  />
                  {/* Inner White Cutout Center */}
                  <path
                    d="M 38 78 C 38 138 68 188 100 216 C 132 188 162 138 162 78 Z"
                    fill="#FFFFFF"
                  />
                  {/* Korean Text inside Shield */}
                  <text x="100" y="196" textAnchor="middle" fill="#1B2A4A" fontSize="17" fontWeight="bold" fontFamily="sans-serif">
                    동 은
                  </text>
                </svg>

                {/* Inner Content: Blue 'D' & Red 'E' */}
                <div className="absolute inset-0 flex items-center justify-center pb-6">
                  <div className="flex items-center text-4xl sm:text-5xl font-serif font-black tracking-tighter drop-shadow-xs">
                    <span className="text-[#1D4ED8]">D</span>
                    <span className="text-[#DC2626]">E</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Middle Golden Vertical Line */}
            <div className="hidden sm:block h-36 sm:h-44 w-[3px] bg-gradient-to-b from-amber-400 via-amber-500 to-yellow-600 rounded-full shrink-0 shadow-xs" />

            {/* Right Side: Typography */}
            <div className="flex flex-col items-center sm:items-start text-center sm:text-left space-y-1">
              <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-[#1B2A4A] uppercase font-sans leading-none">
                DONG - EUN
              </h1>
              <h2 className="text-3xl sm:text-5xl font-normal tracking-widest text-[#1B2A4A] uppercase font-sans leading-tight">
                CONSULTING
              </h2>
              <p className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-widest pt-2">
                ISHONCHLI XIZMAT VA KAFOLATLANGAN NATIJA
              </p>
            </div>
          </div>
        </div>

        {/* Right Column (5 Cols): Sleek Pure White High-Contrast Login Card */}
        <div className="md:col-span-5 lg:col-span-5 relative z-30 w-full rounded-3xl border border-slate-200 bg-white/95 p-6 sm:p-8 shadow-2xl backdrop-blur-xl my-auto space-y-5">
          {/* Header with Icon Emblem Logo */}
          <div className="flex flex-col items-center text-center select-none cursor-default">
            {/* Castle Shield Badge Header */}
            <div className="relative mb-3 flex h-20 w-20 items-center justify-center rounded-2xl bg-white p-1 border border-[#1B2A4A]/20 shadow-md overflow-hidden cursor-default">
              <svg viewBox="0 0 200 250" className="w-full h-full">
                <path
                  d="M 25 55 L 45 55 L 45 75 L 65 75 L 65 55 L 85 55 L 85 75 L 115 75 L 115 45 L 135 45 L 135 70 L 155 70 L 155 45 L 175 45 L 175 75 L 185 75 C 185 150 145 210 100 240 C 55 210 15 150 15 75 Z"
                  fill="#1B2A4A"
                />
                <path
                  d="M 38 78 C 38 138 68 188 100 216 C 132 188 162 138 162 78 Z"
                  fill="#FFFFFF"
                />
                <text x="100" y="196" textAnchor="middle" fill="#1B2A4A" fontSize="17" fontWeight="bold" fontFamily="sans-serif">
                  동 은
                </text>
              </svg>
              <div className="absolute inset-0 flex items-center justify-center pb-3">
                <div className="flex items-center text-2xl font-serif font-black tracking-tighter">
                  <span className="text-[#1D4ED8]">D</span>
                  <span className="text-[#DC2626]">E</span>
                </div>
              </div>
            </div>

            <h2 className="text-xl sm:text-2xl font-black tracking-widest text-[#1B2A4A] uppercase flex items-center gap-2 justify-center select-none cursor-default">
              <Sparkles className="w-5 h-5 text-amber-500 animate-pulse" />
              <span>TIZIMGA KIRISH</span>
            </h2>
            <p className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-widest mt-1 select-none cursor-default">
              "ISHONCHLI XIZMAT VA KAFOLATLANGAN NATIJA"
            </p>
          </div>

          {/* Error Alert Box */}
          {errorMsg && (
            <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-center text-xs font-bold leading-relaxed text-red-700 animate-shake shadow-xs">
              {errorMsg}
            </div>
          )}

          {/* Credentials Form */}
          <form onSubmit={handleFormSubmit} className="space-y-4 relative z-30">
            <div>
              <label className="block text-[11px] font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">
                Foydalanuvchi Nomi / Email:
              </label>
              <div className="relative">
                <User className="w-4.5 h-4.5 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
                <input
                  type="text"
                  name="username"
                  autoComplete="username"
                  placeholder="Masalan: talaba, konsultant, callcenter, rahbar, admin..."
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 text-slate-900 pl-10 pr-3 py-3 font-semibold focus:outline-none focus:border-dongeun-royal focus:bg-white focus:ring-2 focus:ring-dongeun-royal/20 shadow-xs transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-extrabold text-slate-700 uppercase tracking-wider mb-1.5">
                Parol:
              </label>
              <div className="relative">
                <Lock className="w-4.5 h-4.5 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 text-slate-900 pl-10 pr-10 py-3 font-semibold focus:outline-none focus:border-dongeun-royal focus:bg-white focus:ring-2 focus:ring-dongeun-royal/20 shadow-xs transition-all"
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
              className="w-full bg-dongeun-royal hover:bg-blue-700 text-white font-bold py-3.5 shadow-lg shadow-blue-600/20 mt-1 text-xs uppercase tracking-wider cursor-pointer rounded-xl"
            >
              TIZIMGA KIRISH
            </Button>
          </form>

          {/* Bepul Maslahat So'rovnomasi Trigger Button */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="w-full py-3 px-4 bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-md hover:shadow-amber-500/20 transition-all flex items-center justify-center gap-2 border border-amber-300 cursor-pointer"
            >
              <FileText className="w-4 h-4 text-slate-950" />
              <span>📝 Bepul Maslahat So'rovnomasi (3 daqiqa)</span>
            </button>
          </div>

          {/* Official Hotline Contact Numbers Block inside Login Card */}
          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200 space-y-2 mt-3">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-slate-900 uppercase tracking-wider">
              <span className="flex items-center gap-1.5">
                <Headphones className="w-3.5 h-3.5 text-dongeun-royal" />
                <span>Murojaat Uchun Telefonlar:</span>
              </span>
              <span className="text-[9px] text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded border border-emerald-300 font-bold">
                ● 24/7 Aloqa
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <a
                href="tel:+998871851770"
                className="flex items-center justify-center gap-1.5 bg-white hover:bg-slate-100 p-2 rounded-xl border border-slate-200 text-dongeun-royal font-extrabold font-mono transition-all text-center shadow-2xs"
              >
                <Phone className="w-3.5 h-3.5 text-dongeun-royal" />
                <span>+998 87 185-17-70</span>
              </a>
              <a
                href="tel:+998953771770"
                className="flex items-center justify-center gap-1.5 bg-white hover:bg-slate-100 p-2 rounded-xl border border-slate-200 text-dongeun-royal font-extrabold font-mono transition-all text-center shadow-2xs"
              >
                <Phone className="w-3.5 h-3.5 text-dongeun-royal" />
                <span>+998 95 377-17-70</span>
              </a>
            </div>

            {/* Clickable Social Media Links: Telegram & Instagram */}
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-200">
              <a
                href="https://t.me/DongEunConsulting_Fergana"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-extrabold text-[11px] p-2 rounded-xl transition-all shadow-xs"
              >
                <span>Telegram Kanal</span>
              </a>

              <a
                href="https://instagram.com/dongeunconsulting"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 text-white font-extrabold text-[11px] p-2 rounded-xl transition-all shadow-xs"
              >
                <span>Instagram</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Official 5-Section Consultation Form Modal */}
      <ConsultationFormModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </div>
  );
};
