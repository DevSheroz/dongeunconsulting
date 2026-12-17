import { LayoutDashboard, Users, Kanban, FileText, CreditCard, GraduationCap, Activity, Award, BookOpen, Building2, DollarSign, Landmark, UserCheck, User as UserIcon, Bell, BrainCircuit, ShieldCheck, LifeBuoy } from 'lucide-react';
import { UserRole } from '../../types';

/**
 * The single definition of the sidebar/menu for each role.
 *
 * Sidebar (desktop) and MainLayout (mobile drawer) each used to carry their own
 * copy, and they had drifted: the mobile ADMIN menu was missing Sotuv Skriptlari
 * and Eslatmalar, and several labels differed. Both now read from here.
 *
 * A link here is only a menu entry - access is decided by ProtectedRoute in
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
          { to: '/profile', label: 'Mening profilim', icon: UserIcon },
          { to: '/student/progress', label: 'Yo‘l xaritasi', icon: BookOpen },
          { to: '/student/documents', label: 'Hujjatlarim', icon: FileText },
          { to: '/student/payments', label: 'To‘lovlar va shartnoma', icon: CreditCard },
          { to: '/student/kdb-bank', label: 'KDB bank depoziti', icon: Landmark },
          { to: '/student/universities', label: 'Universitetlar', icon: Building2 },
        ];
      case 'CONSULTANT':
        return [
          { to: '/consultant', label: 'Bosh sahifa', icon: LayoutDashboard },
          { to: '/profile', label: 'Mening profilim', icon: UserIcon },
          { to: '/sales-scripts', label: 'Sotuv skriptlari va test', icon: BrainCircuit },
          { to: '/groups', label: 'Guruhlar', icon: UserCheck },
          { to: '/consultant/leads', label: 'Lidlar', icon: Kanban },
          { to: '/consultant/reminders', label: 'Eslatmalar', icon: Bell },
          { to: '/kdb-bank', label: 'KDB bank depoziti', icon: Landmark },
          { to: '/consultant/tariffs', label: 'Tariflar', icon: Award },
          { to: '/consultant/universities', label: 'Universitetlar', icon: Building2 },
        ];
      case 'CALL_CENTER':
        return [
          // /call-center/crm renders the same board as /call-center, so the
          // menu carries only the one entry.
          { to: '/call-center', label: 'Lidlar', icon: Kanban },
          { to: '/profile', label: 'Mening profilim', icon: UserIcon },
          { to: '/sales-scripts', label: 'Sotuv skriptlari va test', icon: BrainCircuit },
          { to: '/groups', label: 'Guruhlar', icon: UserCheck },
          { to: '/call-center/students', label: 'Talabalar', icon: GraduationCap },
          { to: '/call-center/followups', label: 'Eslatmalar', icon: Bell },
          { to: '/kdb-bank', label: 'KDB bank depoziti', icon: Landmark },
          { to: '/call-center/tariffs', label: 'Tariflar', icon: Award },
          { to: '/call-center/universities', label: 'Universitetlar', icon: Building2 },
        ];
      case 'DIRECTOR':
      case 'BOSH_RAHBAR':
      case 'RAHBAR':
        return [
          // /director/reports renders the same finance page as /director, so
          // the menu carries only the one entry.
          { to: '/director', label: 'Moliya va tushumlar', icon: DollarSign },
          { to: '/profile', label: 'Mening profilim', icon: UserIcon },
          { to: '/sales-scripts', label: 'Sotuv skriptlari va test', icon: BrainCircuit },
          { to: '/director/employees', label: 'Xodimlar', icon: Users },
          { to: '/groups', label: 'Guruhlar', icon: UserCheck },
          { to: '/director/reminders', label: 'Eslatmalar', icon: Bell },
          { to: '/call-center/crm', label: 'Lidlar', icon: Kanban },
          { to: '/consultant/students', label: 'Talabalar', icon: GraduationCap },
          { to: '/kdb-bank', label: 'KDB bank depoziti', icon: Landmark },
          { to: '/director/tariffs', label: 'Tariflar', icon: Award },
          { to: '/director/universities', label: 'Universitetlar', icon: Building2 },
          { to: '/admin/activity', label: 'Faoliyat jurnali', icon: Activity },
        ];
      // Read-only: ADMIN's menu without Xavfsizlik (2FA settings). The pages
      // hide their create/edit controls for this role (useCanEdit).
      case 'ACCOUNTANT':
        return [
          { to: '/admin', label: 'Bosh sahifa', icon: LayoutDashboard },
          { to: '/profile', label: 'Mening profilim', icon: UserIcon },
          { to: '/sales-scripts', label: 'Sotuv skriptlari va test', icon: BrainCircuit },
          { to: '/admin/employees', label: 'Xodimlar va rollar', icon: Users },
          { to: '/consultant/students', label: 'Talabalar', icon: GraduationCap },
          { to: '/groups', label: 'Guruhlar', icon: UserCheck },
          { to: '/admin/reminders', label: 'Eslatmalar', icon: Bell },
          { to: '/kdb-bank', label: 'KDB bank depoziti', icon: Landmark },
          { to: '/admin/universities', label: 'Universitetlar', icon: Building2 },
          { to: '/call-center/crm', label: 'Lidlar', icon: Kanban },
          { to: '/director/reports', label: 'Moliya va tushumlar', icon: DollarSign },
          { to: '/admin/tariffs', label: 'Tariflar', icon: Award },
          { to: '/admin/activity', label: 'Faoliyat jurnali', icon: Activity },
          { to: '/admin/requests', label: 'Murojaatlar', icon: LifeBuoy },
        ];
      case 'ADMIN':
        return [
          { to: '/admin', label: 'Bosh sahifa', icon: LayoutDashboard },
          { to: '/profile', label: 'Mening Profilim', icon: UserIcon },
          { to: '/sales-scripts', label: 'Sotuv Skriptlari & Test', icon: BrainCircuit },
          { to: '/admin/employees', label: 'Xodimlar va rollar', icon: Users },
          { to: '/consultant/students', label: 'Talabalar boshqaruvi', icon: GraduationCap },
          { to: '/groups', label: 'Guruhlar (Talaba Batches)', icon: UserCheck },
          { to: '/admin/reminders', label: 'Eslatmalar (Qo‘ng‘iroqlar)', icon: Bell },
          { to: '/kdb-bank', label: 'KDB Bank Sho‘t Ma’lumotlari', icon: Landmark },
          { to: '/admin/universities', label: 'Universitetlar Katalogi', icon: Building2 },
          { to: '/call-center/crm', label: 'Lidlar (CRM)', icon: Kanban },
          { to: '/director/reports', label: 'Moliya & Tushumlar', icon: DollarSign },
          { to: '/admin/tariffs', label: 'Tariflar', icon: Award },
          { to: '/admin/activity', label: 'Faoliyat jurnali', icon: Activity },
          { to: '/admin/requests', label: 'Murojaatlar', icon: LifeBuoy },
          { to: '/admin/settings', label: 'Xavfsizlik', icon: ShieldCheck },
        ];
      default:
        return [];
    }
};
