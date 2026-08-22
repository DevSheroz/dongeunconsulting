import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, allowedRoles }) => {
  const { user, role, loading, getRolePath } = useAuth();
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

  if (allowedRoles && !allowedRoles.includes(role)) {
    // Block unauthorized access and redirect to the user's correct authorized role page!
    const correctPath = getRolePath(role);
    return <Navigate to={correctPath} replace />;
  }

  return <>{children}</>;
};
