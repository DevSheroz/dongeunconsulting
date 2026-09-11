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
import { UserRole } from '../../types';

/**
 * The single definition of the sidebar/menu for each role.
 *
 * Sidebar (desktop) and MainLayout (mobile drawer) each used to carry their own
 * copy, and they had drifted: the mobile ADMIN menu was missing Sotuv Skriptlari
 * and Eslatmalar, and several labels differed. Both now read from here.
 *
 * A link here is only a menu entry — access is decided by ProtectedRoute in
 * App.tsx. Adding one does not grant permission, and omitting one does not
 * remove it.
 */
export interface NavLink {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const getNavLinks = (role: UserRole | null): NavLink[] => {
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
          { to: '/sales-scripts', label: 'Sotuv Skriptlari & Test', icon: BrainCircuit },
          { to: '/consultant/students', label: 'Biriktirilgan Talabalar', icon: Users },
          { to: '/groups', label: 'Guruhlar (Talaba Batches)', icon: UserCheck },
          { to: '/consultant/leads', label: 'Lidlar Boshqaruvi (CRM)', icon: Kanban },
          { to: '/consultant/reminders', label: 'Eslatmalar (Qo‘ng‘iroqlar)', icon: Bell },
          { to: '/consultant/progress', label: '16-Bosqich Yo‘l Xaritasi', icon: Layers },
          { to: '/kdb-bank', label: 'KDB Bank Sho‘t Ma’lumotlari', icon: Landmark },
          { to: '/consultant/tariffs', label: 'Tariflar Jadvali', icon: Award },
          { to: '/consultant/universities', label: 'Universitetlar Katalogi', icon: Building2 },
        ];
      case 'CALL_CENTER':
        return [
          { to: '/call-center', label: 'Call Center Paneli', icon: LayoutDashboard },
          { to: '/profile', label: 'Mening Profilim', icon: UserIcon },
          { to: '/sales-scripts', label: 'Sotuv Skriptlari & Test', icon: BrainCircuit },
          { to: '/call-center/crm', label: 'Lidlar Boshqaruvi (CRM)', icon: Kanban },
          { to: '/groups', label: 'Guruhlar (Talaba Batches)', icon: UserCheck },
          { to: '/call-center/students', label: 'Talabalar', icon: GraduationCap },
          { to: '/call-center/followups', label: 'Eslatmalar (Qo‘ng‘iroqlar)', icon: Bell },
          { to: '/kdb-bank', label: 'KDB Bank Sho‘t Ma’lumotlari', icon: Landmark },
          { to: '/call-center/tariffs', label: 'Tariflar Jadvali', icon: Award },
          { to: '/call-center/universities', label: 'Universitetlar Katalogi', icon: Building2 },
        ];
      case 'DIRECTOR':
      case 'BOSH_RAHBAR':
      case 'RAHBAR':
        return [
          { to: '/director', label: 'Rahbar Paneli', icon: LayoutDashboard },
          { to: '/profile', label: 'Mening Profilim', icon: UserIcon },
          { to: '/sales-scripts', label: 'Sotuv Skriptlari & Test', icon: BrainCircuit },
          { to: '/director/employees', label: 'Xodimlar Boshqaruvi', icon: Users },
          { to: '/groups', label: 'Guruhlar (Talaba Batches)', icon: UserCheck },
          { to: '/director/reminders', label: 'Eslatmalar (Qo‘ng‘iroqlar)', icon: Bell },
          { to: '/director/reports', label: 'Moliya & Jamlovchi Tushum', icon: DollarSign },
          { to: '/call-center/crm', label: 'Lidlar Boshqaruvi (CRM)', icon: Kanban },
          { to: '/consultant/students', label: 'Barcha Talabalar', icon: Users },
          { to: '/kdb-bank', label: 'KDB Bank Sho‘t Ma’lumotlari', icon: Landmark },
          { to: '/director/tariffs', label: 'Tariflar Jadvali', icon: Award },
          { to: '/director/universities', label: 'Universitetlar Katalogi', icon: Building2 },
        ];
      case 'ADMIN':
        return [
          { to: '/admin', label: 'Admin Paneli', icon: LayoutDashboard },
          { to: '/profile', label: 'Mening Profilim', icon: UserIcon },
          { to: '/sales-scripts', label: 'Sotuv Skriptlari & Test', icon: BrainCircuit },
          { to: '/admin/employees', label: 'Xodimlar Boshqaruvi', icon: Users },
          { to: '/groups', label: 'Guruhlar (Talaba Batches)', icon: UserCheck },
          { to: '/admin/reminders', label: 'Eslatmalar (Qo‘ng‘iroqlar)', icon: Bell },
          { to: '/admin/users', label: 'Foydalanuvchilar & Rollar', icon: Users },
          { to: '/kdb-bank', label: 'KDB Bank Sho‘t Ma’lumotlari', icon: Landmark },
          { to: '/admin/universities', label: 'Universitetlar Katalogi', icon: Building2 },
          { to: '/call-center/crm', label: 'Lidlar (CRM)', icon: Kanban },
          { to: '/director/reports', label: 'Moliya & Tushumlar', icon: DollarSign },
          { to: '/admin/tariffs', label: 'Tariflar Jadvali', icon: Award },
          { to: '/admin/activity', label: 'Tizim Loglari', icon: Activity },
          { to: '/admin/settings', label: 'Baza & Dynamic Ustunlar', icon: Settings },
        ];
      default:
        return [];
    }
};
