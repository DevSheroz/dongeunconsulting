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
    <div
      className="relative flex min-h-screen w-full items-center justify-center bg-slate-950 p-4 sm:p-6 lg:p-8 font-sans text-slate-100 bg-cover bg-center overflow-y-auto"
      style={{
        backgroundImage: `linear-gradient(to bottom, rgba(10, 25, 47, 0.94), rgba(15, 23, 42, 0.97)), url('/photo.jpg')`,
      }}
    >
      {/* Background Accent Gradients */}
      <div className="absolute top-10 left-10 w-[36rem] h-[36rem] bg-blue-600/20 rounded-full filter blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-[36rem] h-[36rem] bg-sky-500/15 rounded-full filter blur-3xl pointer-events-none" />

      {/* 12-Column Responsive Container */}
      <div className="relative z-20 w-full max-w-7xl grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-10 items-center justify-center my-auto py-6">
        {/* Left Column (7 Cols): Ultra-Large Branding Logo & Hotline Contacts */}
        <div className="md:col-span-7 lg:col-span-7 flex flex-col items-center md:items-start text-center md:text-left space-y-4 px-1 my-auto animate-drop-1">
          {!imgError ? (
            <img
              src="/dong_eun_consulting_transparent.png"
              alt="DONG-EUN CONSULTING Full Logo"
              onError={() => setImgError(true)}
              className="w-full h-auto object-contain animate-logo-neon-glow scale-105 sm:scale-110 cursor-pointer"
            />
          ) : (
            <div className="text-left space-y-2">
              <h1 className="text-4xl sm:text-6xl font-black text-white uppercase tracking-wider">DONG-EUN CONSULTING</h1>
              <p className="text-base sm:text-lg font-extrabold text-sky-300 uppercase tracking-widest">
                "ISHONCHLI XIZMAT VA KAFOLATLANGAN NATIJA"
              </p>
            </div>
          )}

        </div>

        {/* Right Column (5 Cols): Sleek Glassmorphic Login Card */}
        <div className="md:col-span-5 lg:col-span-5 relative z-30 w-full rounded-2xl border border-slate-700/60 bg-slate-900/95 p-5 sm:p-6 shadow-2xl backdrop-blur-xl animate-card-neon my-auto space-y-4">
          {/* Header with Icon Emblem Logo */}
          <div className="flex flex-col items-center text-center select-none cursor-default">
            <div className="relative mb-2 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-sky-600 via-dongeun-royal to-blue-900 p-1.5 border-2 border-sky-300/90 shadow-2xl overflow-hidden animate-emblem-float cursor-default">
              <img
                src="/dong_eun_logo_transparent.png"
                alt="DONG-EUN Emblem Logo"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/IMG_2109.PNG';
                }}
                className="h-full w-full object-contain select-none cursor-default"
              />
            </div>

            <h2 className="text-xl sm:text-2xl font-black tracking-widest text-white uppercase flex items-center gap-2 justify-center select-none cursor-default">
              <Sparkles className="w-5 h-5 text-sky-400 animate-pulse" />
              <span>TIZIMGA KIRISH</span>
            </h2>
            <p className="text-[10px] sm:text-xs font-bold text-sky-400 uppercase tracking-widest mt-1 select-none cursor-default">
              "ISHONCHLI XIZMAT VA KAFOLATLANGAN NATIJA"
            </p>
          </div>

          {/* Error Alert Box */}
          {errorMsg && (
            <div className="rounded-lg border border-red-500/50 bg-red-950/60 p-2 text-center text-[11px] font-normal leading-relaxed text-red-200 animate-shake">
              {errorMsg}
            </div>
          )}

          {/* Credentials Form with Direct Native HTML Inputs */}
          <form onSubmit={handleFormSubmit} className="space-y-3.5 relative z-30">
            <div>
              <label className="block text-[11px] font-extrabold text-slate-300 uppercase tracking-wider mb-1">
                Foydalanuvchi Nomi / Email:
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-3.5 pointer-events-none" />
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
                  className="w-full text-xs rounded-xl border border-slate-700 bg-slate-950 text-white pl-9 pr-3 py-3 font-semibold focus:outline-none focus:border-sky-400 focus:ring-1 focus:ring-sky-400 shadow-inner"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-extrabold text-slate-300 uppercase tracking-wider mb-1">
                Parol:
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3.5 pointer-events-none" />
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
                  className="w-full text-xs rounded-xl border border-slate-700 bg-slate-950 text-white pl-9 pr-10 py-3 font-semibold focus:outline-none focus:border-sky-400 focus:ring-1 focus:ring-sky-400 shadow-inner"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-white p-1 cursor-pointer"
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
              className="w-full bg-gradient-to-r from-dongeun-royal to-blue-700 hover:from-blue-600 hover:to-blue-800 text-white font-bold py-3 shadow-lg shadow-blue-900/40 mt-1 text-xs uppercase tracking-wider cursor-pointer"
            >
              TIZIMGA KIRISH
            </Button>
          </form>



          {/* Bepul Maslahat So'rovnomasi Trigger Button */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="w-full py-2.5 px-4 bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-slate-950 font-black text-xs uppercase tracking-wider rounded-xl shadow-lg hover:shadow-amber-500/25 transition-all flex items-center justify-center gap-2 border border-amber-300/60 cursor-pointer"
            >
              <FileText className="w-4 h-4 text-slate-950" />
              <span>📝 Bepul Maslahat So'rovnomasi (3 daqiqa)</span>
            </button>
          </div>

          {/* Official Hotline Contact Numbers Block inside Login Card */}
          <div className="bg-slate-950/90 p-3 rounded-xl border border-slate-800 space-y-2 mt-3">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-amber-400 uppercase tracking-wider">
              <span className="flex items-center gap-1.5">
                <Headphones className="w-3.5 h-3.5 text-amber-400" />
                <span>Murojaat Uchun Telefonlar:</span>
              </span>
              <span className="text-[9px] text-emerald-400 bg-emerald-950/80 px-1.5 py-0.5 rounded border border-emerald-700/50 font-mono">
                ● 24/7 Aloqa
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <a
                href="tel:+998871851770"
                className="flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 p-2 rounded-lg border border-slate-800 text-sky-300 font-extrabold font-mono transition-all text-center"
              >
                <Phone className="w-3.5 h-3.5 text-sky-400" />
                <span>+998 87 185-17-70</span>
              </a>
              <a
                href="tel:+998953771770"
                className="flex items-center justify-center gap-1.5 bg-slate-900 hover:bg-slate-800 p-2 rounded-lg border border-slate-800 text-sky-300 font-extrabold font-mono transition-all text-center"
              >
                <Phone className="w-3.5 h-3.5 text-sky-400" />
                <span>+998 95 377-17-70</span>
              </a>
            </div>

            {/* Clickable Social Media Links: Telegram & Instagram */}
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-800/80">
              <a
                href="https://t.me/DongEunConsulting_Fergana"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-extrabold text-[11px] p-2 rounded-lg transition-all shadow-md hover:scale-[1.02]"
              >
                <span>Telegram Kanal</span>
              </a>

              <a
                href="https://instagram.com/dongeunconsulting"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600 hover:from-pink-400 hover:to-purple-500 text-white font-extrabold text-[11px] p-2 rounded-lg transition-all shadow-md hover:scale-[1.02]"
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
