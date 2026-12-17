import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, ClipboardList, ShieldAlert, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useCentralData } from '../../hooks/useCentralData';
import { fetchStaffMfaStatus } from '../../lib/mfa';
import { PageHeader } from '../../components/common/PageHeader';
import { ActivityLogList } from '../../components/admin/ActivityLogList';
import { PendingTariffRequestsWidget } from '../../components/crm/PendingTariffRequestsWidget';
import { ui } from '../../components/layout/admin/adminUi';

const RECENT_LOGS = 8;

/**
 * /admin - the ADMIN home: what needs attention, with links into the pages
 * that handle it. It owns no workflows of its own; staff live on
 * /admin/employees, tariffs on /admin/tariffs, logs on /admin/activity and
 * 2FA on /admin/settings, each reached from the sidebar.
 */
export const AdminDashboard: React.FC = () => {
  const { user, role } = useAuth();
  // ACCOUNTANT lands here too, read-only. It has no Xavfsizlik page and
  // admin_mfa_status() returns it nothing, so the 2FA card is ADMIN's alone.
  const isAdmin = role === 'ADMIN';
  const centralData = useCentralData();

  const logs = Array.isArray(centralData?.logs) ? centralData.logs : [];
  // Staff only: `employees` also carries every student's account.
  const employees = (Array.isArray(centralData?.employees) ? centralData.employees : []).filter(
    (e) => e.role !== 'STUDENT'
  );
  const tariffRequests = Array.isArray(centralData?.tariffRequests) ? centralData.tariffRequests : [];
  const pendingRequests = tariffRequests.filter((r) => r && r.status === 'PENDING').length;

  // null until loaded, so the 2FA card does not flash "0" first.
  const [adminsWithout2fa, setAdminsWithout2fa] = useState<number | null>(null);
  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    fetchStaffMfaStatus().then((rows) => {
      if (!cancelled) setAdminsWithout2fa(rows.filter((r) => r.role === 'ADMIN' && !r.has_totp).length);
    });
    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  const firstName = (user?.full_name || '').trim().split(/\s+/)[0];
  const mfaAlert = isAdmin && (adminsWithout2fa ?? 0) > 0;

  const stats: {
    label: string;
    value: React.ReactNode;
    hint: string;
    to: string;
    icon: React.ComponentType<{ className?: string }>;
    alert?: boolean;
  }[] = [
    { label: 'Xodimlar', value: employees.length, hint: 'Xodimlar va rollar', to: '/admin/employees', icon: Users },
    ...(isAdmin
      ? [
          {
            label: '2FA yoqilmagan adminlar',
            value: adminsWithout2fa ?? '-',
            hint: 'Xavfsizlik',
            to: '/admin/settings',
            icon: mfaAlert ? ShieldAlert : ShieldCheck,
            alert: mfaAlert,
          },
        ]
      : []),
    { label: 'Tarif so‘rovlari', value: pendingRequests, hint: 'Tasdiq kutmoqda', to: '/admin/tariffs', icon: ClipboardList },
    { label: 'Jurnal yozuvlari', value: centralData?.logsTotal ?? logs.length, hint: 'Faoliyat jurnali', to: '/admin/activity', icon: Activity },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={<ShieldCheck className="h-4 w-4" />}
        eyebrow={isAdmin ? 'Tizim Super Admin Paneli' : 'Buxgalter paneli · faqat ko‘rish'}
        title={firstName ? `Xush kelibsiz, ${firstName}` : 'Xush kelibsiz'}
        description={
          isAdmin
            ? 'E’tibor talab qiladigan narsalar shu yerda. Har bir bo‘limga chap menyudan o‘ting.'
            : 'Barcha bo‘limlarni ko‘rishingiz mumkin, lekin o‘zgartirish kiritib bo‘lmaydi.'
        }
      />

      {/* Stats - each one opens the page that deals with it */}
      <div className={`grid grid-cols-2 gap-3 ${isAdmin ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
        {stats.map(({ label, value, hint, to, icon: Icon, alert }) => (
          <Link
            key={label}
            to={to}
            className={`${ui.card} group flex flex-col gap-3 p-4 transition-colors hover:border-brand/40 focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 sm:p-5`}
          >
            <span className="flex items-center justify-between">
              <span
                className={`grid h-10 w-10 place-items-center rounded-xl ${
                  alert ? 'bg-danger-tint text-danger' : 'bg-brand-tint text-brand'
                }`}
              >
                <Icon className="h-5 w-5" />
              </span>
              <ArrowRight className="h-4 w-4 text-slate-300 transition-colors group-hover:text-brand" />
            </span>
            <span>
              <span
                className={`block text-[1.625rem] font-extrabold leading-none tabular-nums ${
                  alert ? 'text-danger' : 'text-ink'
                }`}
              >
                {value}
              </span>
              <span className="mt-1.5 block text-[13px] font-semibold text-ink">{label}</span>
              <span className="block text-[12px] text-slate-500">{hint}</span>
            </span>
          </Link>
        ))}
      </div>

      {mfaAlert && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-danger/25 bg-danger-tint p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 flex-shrink-0 text-danger" />
            <div>
              <p className="text-[14px] font-bold text-danger-strong">
                {adminsWithout2fa} ta ADMIN hisobida ikki bosqichli tekshiruv yo‘q
              </p>
              <p className="mt-0.5 text-[13px] text-danger-strong/80">
                Parolni bilgan har kim bu hisoblar bilan kira oladi. Ular Profil sahifasida 2FA ni yoqishi kerak.
              </p>
            </div>
          </div>
          <Link to="/admin/settings" className={`${ui.secondaryButton} flex-shrink-0 self-start sm:self-auto`}>
            Xavfsizlikni ochish
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}

      {/* Renders nothing when there are no pending requests */}
      <PendingTariffRequestsWidget />

      <section className={ui.card}>
        <div className={ui.cardHeader}>
          <div>
            <h3 className={ui.cardTitle}>So‘nggi faoliyat</h3>
            <p className={ui.cardSubtitle}>Oxirgi {Math.min(RECENT_LOGS, logs.length)} ta yozuv</p>
          </div>
          <Link to="/admin/activity" className={ui.secondaryButton}>
            Barchasi
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {logs.length === 0 ? (
          <p className="px-5 py-14 text-center text-[14px] text-slate-500">Hozircha yozuvlar yo‘q.</p>
        ) : (
          <ActivityLogList logs={logs.slice(0, RECENT_LOGS)} />
        )}
      </section>
    </div>
  );
};
