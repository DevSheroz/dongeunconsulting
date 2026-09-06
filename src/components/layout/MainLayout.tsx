import React, { useState } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { Footer } from './Footer';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { ProfileAvatarModal } from '../profile/ProfileAvatarModal';
import {
  Menu,
  X,
  LogOut,
  Bell,
  Check,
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
  const { notifications, unreadCount, markAsRead } = useNotifications();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);

  const fullName = user?.full_name || 'Foydalanuvchi';
  const avatarLetter = fullName ? fullName.charAt(0) : 'U';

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
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Sidebar for Desktop */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="lg:pl-64 flex flex-col flex-1 min-h-screen min-w-0">
        {/* Mobile Unified Top Header Bar (Single Ultra-Compact Row) */}
        <div className="lg:hidden sticky top-0 z-40 flex items-center justify-between bg-dongeun-navy text-white px-3 py-2 border-b border-slate-800 shadow-md">
          {/* Logo Emblem & Brand */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-sky-500 via-dongeun-royal to-blue-900 p-1 border-2 border-sky-300/90 shadow-[0_0_12px_rgba(56,189,248,0.7)] flex items-center justify-center overflow-hidden flex-shrink-0">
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
              <p className="text-[8px] text-sky-400 font-bold uppercase tracking-widest">CONSULTING</p>
            </div>
          </div>

          {/* Unified Action Controls: Notifications, Avatar, Logout, Menu */}
          <div className="flex items-center gap-2">
            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-1.5 rounded-lg bg-slate-800/80 text-slate-200 hover:text-white border border-slate-700 cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-[9px] font-extrabold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl bg-white p-3 shadow-2xl border border-slate-200 z-50 text-slate-900 animate-scale-up">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">Bildirishnomalar</h4>
                    <span className="text-xs text-slate-400">{notifications.length} ta</span>
                  </div>
                  <div className="max-h-56 overflow-y-auto space-y-2">
                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-3">Bildirishnomalar yo‘q</p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => markAsRead(n.id)}
                          className={`p-2 rounded-lg text-xs cursor-pointer transition-colors ${
                            n.read ? 'bg-slate-50 text-slate-600' : 'bg-blue-50 text-blue-900 font-medium border-l-2 border-dongeun-royal'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1 font-bold">
                            <span>{n.title}</span>
                            {!n.read && <Check className="w-3 h-3 text-dongeun-royal" />}
                          </div>
                          <p className="text-[10px] text-slate-500">{n.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Avatar Button */}
            <div
              onClick={() => setIsAvatarModalOpen(true)}
              className="h-8 w-8 rounded-full bg-dongeun-royal text-white font-black text-xs flex items-center justify-center border-2 border-sky-400 cursor-pointer shadow-xs"
              title="Profil"
            >
              {avatarLetter}
            </div>

            {/* Logout Icon Button */}
            <button
              onClick={logout}
              className="p-1.5 rounded-lg bg-red-950/80 border border-red-700/60 text-red-300 hover:text-white cursor-pointer"
              title="Tizimdan Chiqish"
            >
              <LogOut className="w-4 h-4" />
            </button>

            {/* Hamburger Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-1.5 rounded-lg bg-slate-800 text-slate-200 hover:text-white border border-slate-700 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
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

              {/* Logout Button inside Mobile Menu */}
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

        {/* Top Header for Desktop */}
        <Header />

        {/* Page Content */}
        <main className="flex-1 p-4 lg:p-6 min-w-0 overflow-x-hidden">
          <Outlet />
        </main>

        {/* Footer */}
        <Footer />
      </div>

      {/* Profile Avatar Upload Modal */}
      <ProfileAvatarModal
        isOpen={isAvatarModalOpen}
        onClose={() => setIsAvatarModalOpen(false)}
      />
    </div>
  );
};
