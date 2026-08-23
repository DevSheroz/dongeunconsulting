import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/common/Button';
import { Eye, EyeOff, Lock, User, ShieldCheck, ArrowRight, Headphones, Phone, LogOut, Sparkles, Send, Instagram } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [imgError, setImgError] = useState(false);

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
              className="w-full h-auto object-contain drop-shadow-[0_40px_80px_rgba(0,0,0,0.95)] hover:scale-[1.03] transition-transform duration-300 scale-105 sm:scale-110"
            />
          ) : (
            <div className="text-left space-y-2">
              <h1 className="text-4xl sm:text-6xl font-black text-white uppercase tracking-wider">DONG-EUN CONSULTING</h1>
              <p className="text-base sm:text-lg font-extrabold text-sky-300 uppercase tracking-widest">
                "ISHONCHLI XIZMAT VA KAFOLATLANGAN NATIJA"
              </p>
            </div>
          )}

          {/* Left Column Contact Quick Strip */}
          <div className="hidden sm:flex flex-wrap items-center gap-3 bg-slate-900/80 p-3 rounded-2xl border border-slate-800 text-xs shadow-lg backdrop-blur-md">
            <div className="flex items-center gap-1.5 text-amber-400 font-black uppercase text-[11px]">
              <Headphones className="w-4 h-4 text-amber-400" />
              <span>Murojaat uchun:</span>
            </div>
            <a href="tel:+998871851770" className="flex items-center gap-1.5 text-white font-mono font-extrabold hover:text-sky-300 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
              <Phone className="w-3.5 h-3.5 text-sky-400" />
              <span>+998 87 185-17-70</span>
            </a>
            <a href="tel:+998953771770" className="flex items-center gap-1.5 text-white font-mono font-extrabold hover:text-sky-300 bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
              <Phone className="w-3.5 h-3.5 text-sky-400" />
              <span>+998 95 377-17-70</span>
            </a>
          </div>
        </div>

        {/* Right Column (5 Cols): Sleek Glassmorphic Login Card */}
        <div className="md:col-span-5 lg:col-span-5 relative z-30 w-full rounded-2xl border border-slate-700/60 bg-slate-900/95 p-5 sm:p-6 shadow-2xl backdrop-blur-xl animate-card-neon my-auto space-y-4">
          {/* Header with Icon Emblem Logo */}
          <div className="flex flex-col items-center text-center">
            <div className="relative mb-2 flex h-16 w-16 items-center justify-center rounded-full bg-slate-950 p-1 border-2 border-sky-400/70 shadow-xl overflow-hidden animate-emblem-float cursor-pointer">
              <img
                src="/dong_eun_logo_transparent.png"
                alt="DONG-EUN Emblem Logo"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/IMG_2109.PNG';
                }}
                className="h-full w-full object-contain hover:scale-110 transition-transform duration-200"
              />
            </div>

            <h2 className="text-base sm:text-lg font-black tracking-wider text-white uppercase flex items-center gap-1.5 justify-center">
              <Sparkles className="w-4 h-4 text-sky-400 animate-pulse" />
              <span>TIZIMGA KIRISH</span>
            </h2>
            <p className="text-[10px] font-bold text-sky-400 uppercase tracking-widest mt-0.5">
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

          {/* Quick Demo Test Accounts Box */}
          <div className="border-t border-slate-800/80 pt-3">
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-extrabold mb-1.5 uppercase tracking-wider">
              <span className="flex items-center gap-1 text-sky-400">
                <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
                Tezkor Demo Hisoblar:
              </span>
              <span className="text-[10px] text-slate-500 font-normal">Tekshirish uchun tanlang</span>
            </div>
            <div className="grid grid-cols-5 gap-1 text-[10px]">
              <button
                type="button"
                onClick={() => handleQuickDemoLogin('talaba', 'student123')}
                className="bg-slate-950/80 hover:bg-dongeun-royal text-slate-300 hover:text-white p-1.5 rounded-lg border border-slate-800 transition-all font-bold text-center truncate cursor-pointer"
                title="Talaba sifatida kirish"
              >
                🎓 Talaba
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemoLogin('konsultant', 'consultant123')}
                className="bg-slate-950/80 hover:bg-dongeun-royal text-slate-300 hover:text-white p-1.5 rounded-lg border border-slate-800 transition-all font-bold text-center truncate cursor-pointer"
                title="Konsultant sifatida kirish"
              >
                📋 Konsultant
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemoLogin('callcenter', 'call123')}
                className="bg-slate-950/80 hover:bg-dongeun-royal text-slate-300 hover:text-white p-1.5 rounded-lg border border-slate-800 transition-all font-bold text-center truncate cursor-pointer"
                title="Call Center sifatida kirish"
              >
                📞 CallCenter
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemoLogin('rahbar', 'director123')}
                className="bg-slate-950/80 hover:bg-dongeun-royal text-slate-300 hover:text-white p-1.5 rounded-lg border border-slate-800 transition-all font-bold text-center truncate cursor-pointer"
                title="Rahbar sifatida kirish"
              >
                💼 Rahbar
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemoLogin('admin', 'admin123')}
                className="bg-slate-950/80 hover:bg-dongeun-royal text-slate-300 hover:text-white p-1.5 rounded-lg border border-slate-800 transition-all font-bold text-center truncate cursor-pointer"
                title="Admin sifatida kirish"
              >
                🛡️ Admin
              </button>
            </div>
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

            <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-800/80">
              <span className="truncate">✈️ @DongEunConsulting_Fergana</span>
              <span className="truncate">📸 @dongeunconsulting</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
