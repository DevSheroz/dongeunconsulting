import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  LayoutDashboard,
  Users,
  Kanban,
  FileText,
  CreditCard,
  Settings,
  LogOut,
  GraduationCap,
  CalendarCheck,
  Activity,
  Layers,
  Award,
  BookOpen,
  Building2,
  DollarSign,
  Landmark,
  UserCheck,
  User as UserIcon,
  Bell,
  BrainCircuit
} from 'lucide-react';
import { Button } from '../common/Button';
import { getNavLinks } from './navLinks';

export const Sidebar: React.FC = () => {
  const { user, role, logout } = useAuth();

  const navLinks = getNavLinks(role);

  
  return (
    <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 z-40 border-r border-slate-800 bg-dongeun-navy text-slate-100 shadow-xl">
      {/* Sidebar Branding & PNG Emblem */}
      <div className="flex flex-col items-center justify-center p-4 border-b border-slate-800 bg-slate-900/50 select-none cursor-default">
        <div className="h-20 w-20 rounded-full shadow-2xl border-2 border-sky-300/90 bg-gradient-to-br from-sky-600 via-dongeun-royal to-blue-900 p-1.5 mb-2 flex items-center justify-center overflow-hidden animate-emblem-float cursor-default">
          <img
            src="/dong_eun_logo_transparent.png"
            alt="DONG-EUN CONSULTING Emblem"
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/IMG_2109.PNG';
            }}
            className="h-full w-full object-contain select-none"
          />
        </div>
        <h1 className="text-xl font-black tracking-widest text-white uppercase text-center select-none">
          DONG-EUN
        </h1>
        <p className="text-xs font-extrabold text-sky-400 uppercase tracking-[0.25em] text-center mt-0.5 select-none">
          CONSULTING
        </p>

        {/* Logout Button Location 2: Sidebar below the PNG logo */}
        <div className="w-full mt-3 pt-3 border-t border-slate-800/80">
          <Button
            variant="outline"
            size="sm"
            onClick={logout}
            icon={<LogOut className="w-3.5 h-3.5 text-red-400" />}
            className="w-full border-slate-700 bg-slate-800/60 hover:bg-red-950/40 text-red-300 hover:text-red-200 text-xs py-1.5 justify-center"
          >
            Tizimdan Chiqish
          </Button>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 space-y-1.5 px-3 py-4 overflow-y-auto">
        <div className="px-3 pb-2 text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">
          {user?.role} MENYUSI
        </div>
        {navLinks.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.to}
              to={link.to}
              end
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-dongeun-royal text-white font-bold shadow-md shadow-blue-900/30'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">{link.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Sidebar Footer — Clean Logo + DONG-EUN CRM */}
      <div className="p-3 border-t border-slate-800 bg-slate-950/90 flex items-center justify-center gap-2">
        <div className="h-7 w-7 rounded-full bg-gradient-to-br from-sky-500 via-dongeun-royal to-blue-900 p-0.5 border-2 border-sky-300/90 shadow-[0_0_12px_rgba(56,189,248,0.7)] flex items-center justify-center overflow-hidden flex-shrink-0">
          <img
            src="/dong_eun_logo_transparent.png"
            alt="DONG-EUN Emblem"
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/IMG_2109.PNG';
            }}
            className="h-full w-full object-contain"
          />
        </div>
        <span className="font-extrabold text-white text-xs tracking-wider uppercase">DONG-EUN CRM</span>
      </div>
    </aside>
  );
};
