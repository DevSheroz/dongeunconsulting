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
        {/* Left Column: Official Logo matching reference image exactly */}
        <div className="md:col-span-7 lg:col-span-7 flex items-center justify-center md:justify-start my-auto animate-drop-1 px-4 py-4">
          <div className="flex flex-row items-center gap-0 select-none w-full max-w-xl">

            {/* SHIELD EMBLEM */}
            <div className="shrink-0" style={{ width: '110px', height: '130px' }}>
              <svg viewBox="0 0 110 135" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%' }}>
                {/* Two castle turrets at top */}
                <rect x="8"  y="0"  width="20" height="28" rx="2" fill="#1B2A4A"/>
                <rect x="36" y="0"  width="20" height="28" rx="2" fill="#1B2A4A"/>
                <rect x="64" y="0"  width="20" height="28" rx="2" fill="#1B2A4A"/>
                <rect x="92" y="0"  width="10" height="22" rx="2" fill="#1B2A4A"/>
                {/* Shield body - fills between/below turrets */}
                <path d="M 5 22 L 105 22 L 105 75 Q 105 120 55 133 Q 5 120 5 75 Z" fill="#1B2A4A"/>
                {/* Inner white oval */}
                <ellipse cx="55" cy="82" rx="40" ry="44" fill="#FFFFFF"/>
                {/* D in blue */}
                <text x="33" y="100" textAnchor="middle" fill="#1D4ED8" fontSize="42" fontWeight="900" fontFamily="Georgia, serif">D</text>
                {/* E in red */}
                <text x="77" y="100" textAnchor="middle" fill="#DC2626" fontSize="42" fontWeight="900" fontFamily="Georgia, serif">E</text>
                {/* 동은 below */}
                <text x="55" y="122" textAnchor="middle" fill="#1B2A4A" fontSize="10" fontWeight="500" fontFamily="sans-serif" letterSpacing="3">동은</text>
              </svg>
            </div>

            {/* Golden vertical divider */}
            <div style={{ width: '2px', height: '100px', background: 'linear-gradient(to bottom, #F59E0B, #D97706, #B45309)', borderRadius: '2px', margin: '0 20px', flexShrink: 0 }} />

            {/* Typography */}
            <div className="flex flex-col items-start" style={{ lineHeight: 1.1 }}>
              <span style={{ fontSize: 'clamp(1.8rem, 3.5vw, 3rem)', fontWeight: 900, color: '#1B2A4A', fontFamily: 'sans-serif', letterSpacing: '-0.01em', textTransform: 'uppercase' }}>
                DONG – EUN
              </span>
              <span style={{ fontSize: 'clamp(1.4rem, 2.8vw, 2.4rem)', fontWeight: 300, color: '#1B2A4A', fontFamily: 'sans-serif', letterSpacing: '0.12em', textTransform: 'uppercase', marginTop: '2px' }}>
                CONSULTING
              </span>
              <span style={{ fontSize: 'clamp(0.5rem, 0.85vw, 0.72rem)', color: '#9CA3AF', fontFamily: 'sans-serif', letterSpacing: '0.15em', textTransform: 'uppercase', marginTop: '10px', fontWeight: 500 }}>
                ISHONCHLI XIZMAT VA KAFOLATLANGAN NATIJA
              </span>
            </div>
          </div>
        </div>

        {/* Right Column (5 Cols): Login Card */}
        <div className="md:col-span-5 lg:col-span-5 relative z-30 w-full rounded-3xl border border-slate-200 bg-white/95 p-6 sm:p-8 shadow-2xl backdrop-blur-xl my-auto space-y-5">
          {/* Header with Shield Badge */}
          <div className="flex flex-col items-center text-center select-none cursor-default">
            <div className="mb-3 w-20 h-24 cursor-default">
              <svg viewBox="0 0 200 255" className="w-full h-full drop-shadow-md" xmlns="http://www.w3.org/2000/svg">
                <rect x="20"  y="30" width="28" height="35" rx="2" fill="#1B2A4A"/>
                <rect x="58"  y="20" width="28" height="45" rx="2" fill="#1B2A4A"/>
                <rect x="96"  y="20" width="28" height="45" rx="2" fill="#1B2A4A"/>
                <rect x="134" y="30" width="28" height="35" rx="2" fill="#1B2A4A"/>
                <path d="M 18 60 L 182 60 L 182 135 C 182 185 100 230 100 230 C 100 230 18 185 18 135 Z" fill="#1B2A4A"/>
                <ellipse cx="100" cy="145" rx="62" ry="72" fill="#FFFFFF"/>
                <text x="72"  y="168" textAnchor="middle" fill="#1D4ED8" fontSize="64" fontWeight="900" fontFamily="Georgia,Times New Roman,serif">D</text>
                <text x="130" y="168" textAnchor="middle" fill="#DC2626" fontSize="64" fontWeight="900" fontFamily="Georgia,Times New Roman,serif">E</text>
                <text x="100" y="208" textAnchor="middle" fill="#1B2A4A" fontSize="14" fontWeight="600" fontFamily="sans-serif" letterSpacing="5">동 은</text>
              </svg>
            </div>

            <h2 className="text-xl sm:text-2xl font-black tracking-widest text-[#1B2A4A] uppercase flex items-center gap-2 justify-center select-none cursor-default">
              <Sparkles className="w-5 h-5 text-amber-500 animate-pulse" />
              <span>TIZIMGA KIRISH</span>
            </h2>
            <p className="text-[10px] sm:text-xs font-semibold text-slate-400 uppercase tracking-widest mt-1 select-none cursor-default">
              ISHONCHLI XIZMAT VA KAFOLATLANGAN NATIJA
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
