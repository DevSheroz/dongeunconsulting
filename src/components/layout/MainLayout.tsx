import React, { useState } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { Footer } from './Footer';
import { useAuth } from '../../contexts/AuthContext';
import {
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  Users,
  Kanban,
  Layers,
  CalendarCheck,
  Activity,
  Award,
  GraduationCap,
  BookOpen,
  FileText,
  CreditCard,
  Building2,
  DollarSign,
  Landmark,
  UserCheck,
  User as UserIcon,
  Settings
} from 'lucide-react';
import { Button } from '../common/Button';

export const MainLayout: React.FC = () => {
  const { role, logout, user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const getNavLinks = () => {
    switch (role) {
      case 'STUDENT':
        return [
          { to: '/student', label: 'Bosh sahifa', icon: LayoutDashboard },
          { to: '/profile', label: 'Mening Profilim', icon: UserIcon },
          { to: '/student/progress', label: 'Konsultatsiya Jarayoni', icon: BookOpen },
          { to: '/student/documents', label: 'Hujjatlarim', icon: FileText },
          { to: '/student/payments', label: 'To‘lovlar & Shartnoma', icon: CreditCard },
          { to: '/student/kdb-bank', label: 'KDB Bank Sho‘t Ma’lumotlari', icon: Landmark },
          { to: '/student/universities', label: 'Universitetlar Katalogi', icon: Building2 },
        ];
      case 'CONSULTANT':
        return [
          { to: '/consultant', label: 'Konsultant Paneli', icon: LayoutDashboard },
          { to: '/profile', label: 'Mening Profilim', icon: UserIcon },
          { to: '/consultant/students', label: 'Biriktirilgan Talabalar', icon: Users },
          { to: '/groups', label: 'Guruhlar (Talaba Batches)', icon: UserCheck },
          { to: '/consultant/leads', label: 'Lidlar Ro‘yxati', icon: Kanban },
          { to: '/consultant/progress', label: '16-Bosqich Yo‘l Xaritasi', icon: Layers },
          { to: '/kdb-bank', label: 'KDB Bank Sho‘t Ma’lumotlari', icon: Landmark },
          { to: '/consultant/tariffs', label: 'Tariflar Matritsasi', icon: Award },
          { to: '/consultant/universities', label: 'Universitetlar Katalogi', icon: Building2 },
        ];
      case 'CALL_CENTER':
        return [
          { to: '/call-center', label: 'Call Center Paneli', icon: LayoutDashboard },
          { to: '/profile', label: 'Mening Profilim', icon: UserIcon },
          { to: '/call-center/crm', label: 'CRM Kanban (10 Ustun)', icon: Kanban },
          { to: '/groups', label: 'Guruhlar (Talaba Batches)', icon: UserCheck },
          { to: '/call-center/followups', label: 'Qayta Bog‘lanishlar', icon: CalendarCheck },
          { to: '/kdb-bank', label: 'KDB Bank Sho‘t Ma’lumotlari', icon: Landmark },
          { to: '/call-center/tariffs', label: 'Tariflar Matritsasi', icon: Award },
          { to: '/call-center/universities', label: 'Universitetlar Katalogi', icon: Building2 },
        ];
      case 'DIRECTOR':
        return [
          { to: '/director', label: 'Rahbar Paneli', icon: LayoutDashboard },
          { to: '/profile', label: 'Mening Profilim', icon: UserIcon },
          { to: '/director/employees', label: 'Xodimlar Boshqaruvi', icon: Users },
          { to: '/groups', label: 'Guruhlar (Talaba Batches)', icon: UserCheck },
          { to: '/director/reports', label: 'Moliya & Jamlovchi Tushum', icon: DollarSign },
          { to: '/call-center/crm', label: 'Barcha Lidlar (CRM)', icon: Kanban },
          { to: '/consultant/students', label: 'Barcha Talabalar', icon: Users },
          { to: '/kdb-bank', label: 'KDB Bank Sho‘t Ma’lumotlari', icon: Landmark },
          { to: '/director/tariffs', label: 'Tariflar Matritsasi', icon: Award },
          { to: '/director/universities', label: 'Universitetlar Katalogi', icon: Building2 },
        ];
      case 'ADMIN':
        return [
          { to: '/admin', label: 'Admin Paneli', icon: LayoutDashboard },
          { to: '/profile', label: 'Mening Profilim', icon: UserIcon },
          { to: '/admin/employees', label: 'Xodimlar Boshqaruvi', icon: Users },
          { to: '/groups', label: 'Guruhlar (Talaba Batches)', icon: UserCheck },
          { to: '/admin/users', label: 'Foydalanuvchilar & Rollar', icon: Users },
          { to: '/kdb-bank', label: 'KDB Bank Sho‘t Ma’lumotlari', icon: Landmark },
          { to: '/admin/universities', label: 'Universitetlar Katalogi', icon: Building2 },
          { to: '/call-center/crm', label: 'CRM Boshqaruvi', icon: Kanban },
          { to: '/admin/tariffs', label: 'Tariflar Boshqaruvi', icon: Award },
          { to: '/admin/activity', label: 'Tizim Loglari', icon: Activity },
          { to: '/admin/settings', label: 'Baza & Dynamic Ustunlar', icon: Settings },
        ];
      default:
        return [];
    }
  };

  const navLinks = getNavLinks();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Sidebar for Desktop */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="lg:pl-64 flex flex-col flex-1 min-h-screen">
        {/* Mobile Header Bar */}
        <div className="lg:hidden flex items-center justify-between bg-dongeun-navy text-white px-4 py-3 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-slate-950 p-1 border border-sky-400/60 shadow-md flex items-center justify-center overflow-hidden">
              <img
                src="/dong_eun_logo_transparent.png"
                alt="DONG-EUN emblem"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/IMG_2109.png';
                }}
                className="w-full h-full object-contain"
              />
            </div>
            <div>
              <h2 className="text-xs font-black uppercase tracking-wider text-white">DONG-EUN</h2>
              <p className="text-[9px] text-sky-400 font-bold uppercase tracking-widest">CONSULTING</p>
            </div>
          </div>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg bg-slate-800 text-slate-200 hover:text-white"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Drawer Sheet */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-xs flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-dongeun-navy">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-slate-950 p-1 border border-sky-400/60 shadow-md flex items-center justify-center overflow-hidden">
                  <img
                    src="/dong_eun_logo_transparent.png"
                    alt="DONG-EUN logo"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/IMG_2109.png';
                    }}
                    className="w-full h-full object-contain"
                  />
                </div>
                <span className="text-sm font-black text-white uppercase tracking-wider">DONG-EUN MENU</span>
              </div>
              <button onClick={() => setMobileMenuOpen(false)} className="text-slate-400 p-2">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2 bg-slate-950">
              <div className="pb-2 text-xs font-semibold text-slate-400">Salom, {user?.full_name} ({role})</div>
              {navLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    onClick={() => setMobileMenuOpen(false)}
                    end
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium ${
                        isActive ? 'bg-dongeun-royal text-white font-bold' : 'text-slate-300 bg-slate-900'
                      }`
                    }
                  >
                    <Icon className="w-5 h-5" />
                    <span>{link.label}</span>
                  </NavLink>
                );
              })}

              {/* Logout Button Location 3: Mobile Menu */}
              <div className="pt-4 border-t border-slate-800">
                <Button
                  variant="danger"
                  size="md"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    logout();
                  }}
                  icon={<LogOut className="w-5 h-5" />}
                  className="w-full justify-center"
                >
                  Tizimdan Chiqish (Logout)
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Top Header */}
        <Header />

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-6">
          <Outlet />
        </main>

        {/* Footer */}
        <Footer />
      </div>
    </div>
  );
};
