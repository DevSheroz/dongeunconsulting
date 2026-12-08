import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types';
import { ONBOARDING_PATH, onboardingStep } from '../lib/onboarding';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { user, role, loading, getRolePath, mfaSetupRequired } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-900 text-white">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-dongeun-gold border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-semibold text-slate-300">DONG-EUN CONSULTING Tizimiga ulanmoqda...</p>
        </div>
      </div>
    );
  }

  if (!user || !role) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // ADMIN without a 2FA session while enforcement is on. The server already
  // shows them nothing; this just takes them to the one page that helps.
  if (mfaSetupRequired) {
    return <Navigate to="/setup-2fa" replace />;
  }

  // A student who has not yet accepted the privacy policy or replaced the
  // staff-issued password does those first (lib/onboarding.ts).
  if (onboardingStep(user)) {
    return <Navigate to={ONBOARDING_PATH} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    // Block unauthorized access and redirect to the user's correct authorized role page!
    const correctPath = getRolePath(role);
    return <Navigate to={correctPath} replace />;
  }

  return <>{children}</>;
};
