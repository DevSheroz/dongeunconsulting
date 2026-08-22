import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/common/Button';
import { Eye, EyeOff, Lock, User, ShieldCheck, ArrowRight, Headphones, LogOut } from 'lucide-react';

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
        {/* Left Column (7 Cols): Ultra-Large Clean Branding Logo ONLY */}
        <div className="md:col-span-7 lg:col-span-7 flex flex-col items-center md:items-start text-center md:text-left space-y-4 px-1 my-auto">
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
        </div>

        {/* Right Column (5 Cols): Sleek Glassmorphic Login Card */}
        <div className="md:col-span-5 lg:col-span-5 relative z-30 w-full overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-900/95 p-5 sm:p-6 shadow-2xl backdrop-blur-xl animate-scale-up my-auto">
          {/* Header with Icon Emblem Logo */}
          <div className="flex flex-col items-center text-center">
            <div className="relative mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-slate-950 p-1 border-2 border-sky-400/50 shadow-lg overflow-hidden">
              <img
                src="/dong_eun_logo_transparent.png"
                alt="DONG-EUN Emblem Logo"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/IMG_2109.PNG';
                }}
                className="h-full w-full object-contain hover:scale-110 transition-transform duration-200"
              />
            </div>

            <h2 className="text-base font-black tracking-wider text-white uppercase">
              TIZIMGA KIRISH
            </h2>
            <p className="text-[10px] font-bold text-sky-400 uppercase tracking-widest mt-0.5">
              "ISHONCHLI XIZMAT VA KAFOLATLANGAN NATIJA"
            </p>
          </div>

          {/* Active Logged-In User Badge */}
          {user && (
            <div className="mt-3 bg-sky-950/80 border border-sky-500/40 p-2.5 rounded-xl text-sky-200 text-xs flex items-center justify-between">
              <div>
                <span className="font-extrabold text-white">🎓 {user.full_name}</span> ({user.role})
              </div>
              <button
                type="button"
                onClick={logout}
                className="text-red-400 hover:text-red-300 font-bold text-[11px] underline flex items-center gap-1"
              >
                <LogOut className="w-3 h-3" />
                <span>Chiqish</span>
              </button>
            </div>
          )}

          {/* Error Alert Box */}
          {errorMsg && (
            <div className="mt-2.5 rounded-lg border border-red-500/50 bg-red-950/60 p-2 text-center text-[11px] font-normal leading-relaxed text-red-200 animate-shake">
              {errorMsg}
            </div>
          )}

          {/* Credentials Form with Direct Native HTML Inputs */}
          <form onSubmit={handleFormSubmit} className="mt-4 space-y-3.5 relative z-30">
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
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-white p-1"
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
              className="w-full bg-gradient-to-r from-dongeun-royal to-blue-700 hover:from-blue-600 hover:to-blue-800 text-white font-bold py-3 shadow-lg shadow-blue-900/40 mt-1 text-xs uppercase tracking-wider"
            >
              Tizimga Kirish
            </Button>
          </form>

          {/* Development Demo Logins */}
          <div className="mt-4 border-t border-slate-800/80 pt-3 relative z-30">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 text-center mb-2">
              Yoki Test Rollari Bo‘yicha Tezkor 1-Click Kirish:
            </p>
            <div className="grid grid-cols-2 gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => handleQuickDemoLogin('talaba', 'talaba123')}
                className="px-2.5 py-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-emerald-400 border border-slate-700/80 font-semibold text-left truncate flex items-center justify-between cursor-pointer"
              >
                <span className="font-bold">🎓 TALABA</span>
                <span className="text-[9px] text-slate-400 font-normal">talaba</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemoLogin('konsultant', 'konsultant123')}
                className="px-2.5 py-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-blue-400 border border-slate-700/80 font-semibold text-left truncate flex items-center justify-between cursor-pointer"
              >
                <span className="font-bold">👨‍💼 KONSULTANT</span>
                <span className="text-[9px] text-slate-400 font-normal">konsultant</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemoLogin('callcenter', 'callcenter123')}
                className="px-2.5 py-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-sky-400 border border-slate-700/80 font-semibold text-left truncate flex items-center justify-between cursor-pointer"
              >
                <span className="font-bold">📞 CALL CENTER</span>
                <span className="text-[9px] text-slate-400 font-normal">callcenter</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemoLogin('rahbar', 'rahbar123')}
                className="px-2.5 py-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-purple-400 border border-slate-700/80 font-semibold text-left truncate flex items-center justify-between cursor-pointer"
              >
                <span className="font-bold">👔 RAHBAR</span>
                <span className="text-[9px] text-slate-400 font-normal">rahbar</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemoLogin('admin', 'admin123')}
                className="col-span-2 px-2.5 py-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-rose-400 border border-slate-700/80 font-bold text-center flex items-center justify-center gap-1.5 cursor-pointer text-xs"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>⚡ ADMIN (admin / admin123)</span>
              </button>
            </div>
          </div>

          {/* Integrated Compact Contact Phone Line INSIDE Login Panel */}
          <div className="mt-3.5 pt-2.5 border-t border-slate-800/90 flex flex-col sm:flex-row items-center justify-between gap-1 text-[11px] bg-slate-950/60 px-3 py-2 rounded-xl border border-slate-800">
            <div className="flex items-center gap-1.5 text-slate-300">
              <Headphones className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
              <span className="font-extrabold text-white text-[10px] uppercase tracking-wider">Murojaat uchun:</span>
            </div>
            <div className="flex items-center gap-2 font-mono font-bold text-sky-300 text-[11px]">
              <a href="tel:+998871051770" className="hover:underline hover:text-sky-200 transition-colors">+998 87 105-17-70</a>
              <span className="text-slate-600 font-normal">|</span>
              <a href="tel:+998953771770" className="hover:underline hover:text-sky-200 transition-colors">+998 95 377-17-70</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
