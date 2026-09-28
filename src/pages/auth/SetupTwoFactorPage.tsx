import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { LogOut, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { TwoFactorSetup } from '../../components/auth/TwoFactorSetup';

/**
 * Where an ADMIN lands while 2FA is mandatory and their session has not passed
 * it. The database already refuses them (auth_role() is NULL on aal1), so this
 * page is the only useful thing they can do until they enrol.
 */
export const SetupTwoFactorPage: React.FC = () => {
  const { user, role, mfaSetupRequired, getRolePath, logout } = useAuth();
  const navigate = useNavigate();
  // Enrolling clears mfaSetupRequired at once; stay on the page so the backup
  // codes shown right after enrolment are not navigated away from unread.
  const [enrolled, setEnrolled] = useState(false);

  if (!user || !role) return <Navigate to="/login" replace />;
  if (!mfaSetupRequired && !enrolled) return <Navigate to={getRolePath(role)} replace />;

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4 font-sans">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-amber-500 shrink-0" />
          <div>
            <h1 className="text-sm font-black uppercase tracking-wider text-slate-900">2FA majburiy</h1>
            <p className="mt-1 text-xs text-slate-600">
              ADMIN hisoblari uchun ikki bosqichli tekshiruv yoqilishi shart. Uni yoqmaguningizcha tizim ma’lumotlari
              yopiq qoladi.
            </p>
          </div>
        </div>
        <TwoFactorSetup onEnrolled={() => setEnrolled(true)} />
        {enrolled && (
          <button
            type="button"
            onClick={() => navigate(getRolePath(role), { replace: true })}
            className="w-full rounded-xl bg-[#1B2A4A] py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-blue-900 cursor-pointer"
          >
            Zaxira kodlarni saqladim — davom etish
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/login', { replace: true });
          }}
          className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" /> Chiqish
        </button>
      </div>
    </div>
  );
};
