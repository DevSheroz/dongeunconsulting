import React, { useState, useEffect, useRef } from 'react';
import { AdminMfaPolicy } from '../../components/admin/AdminMfaPolicy';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useCentralData } from '../../hooks/useCentralData';
import { TariffMatrix } from '../../components/finance/TariffMatrix';
import { EditEmployeeModal, EmployeeRecord } from '../../components/admin/EditEmployeeModal';
import { PROVISIONABLE_ROLES, ProvisionableRole } from '../../lib/supabase';
import { Activity, Award, ChevronLeft, ChevronRight, Database, Pencil, Plus, ShieldCheck, Trash2, Users } from 'lucide-react';
import { formatDate } from '../../utils/formatters';
import { initials, roleBadgeClass, ui } from '../../components/layout/admin/adminUi';

type AdminTab = 'users' | 'tariffs' | 'logs' | 'settings';

const LOGS_PER_PAGE = 100;

/** Page numbers to show: first, last, and a window around the current one, with gaps as null. */
const pageWindow = (current: number, total: number): (number | null)[] => {
  const pages = new Set([1, total, current - 1, current, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out: (number | null)[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push(null);
    out.push(p);
  });
  return out;
};

export const AdminDashboard: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const centralData = useCentralData();

  const logs = centralData?.logs || [];
  const employees = centralData?.employees || [];
  const saveEmployee = centralData?.saveEmployee;
  const deleteEmployee = centralData?.deleteEmployee;
  const createUser = centralData?.createUser;
  const resetPassword = centralData?.resetPassword;

  const safeLogs = Array.isArray(logs) ? logs : [];
  const safeEmployees = Array.isArray(employees) ? employees : [];

  const getInitialTab = (): 'users' | 'tariffs' | 'logs' | 'settings' => {
    if (location.pathname.includes('/activity') || location.pathname.includes('/logs')) return 'logs';
    if (location.pathname.includes('/settings')) return 'settings';
    if (location.pathname.includes('/tariffs')) return 'tariffs';
    return 'users';
  };

  const [activeTab, setActiveTab] = useState<'users' | 'tariffs' | 'logs' | 'settings'>(getInitialTab);
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeRecord | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setActiveTab(getInitialTab());
  }, [location.pathname]);

  const handleOpenModal = (emp?: EmployeeRecord) => {
    setSelectedEmployee(emp || null);
    setIsModalOpen(true);
  };

  /**
   * This page carries a second "Yangi Xodim Yaratish" button alongside the one
   * on the Xodimlar page. Both must provision through the Edge Function —
   * whichever one skips it produces a record that exists in a single browser
   * and cannot log in.
   */
  const handleSaveEmployee = async (
    data: Omit<EmployeeRecord, 'id' | 'created_at'> & { id?: string }
  ) => {
    // Editing changes profile fields locally; a password, if one was typed,
    // has to go through the Edge Function because only service_role may write
    // to auth.users.
    if (data.id) {
      const saved = await saveEmployee?.(data);
      if (saved && !saved.success) {
        alert(`Xodim ma’lumotlari saqlanmadi:\n\n${saved.error}`);
        return;
      }

      const newPassword = (data.password || '').trim();
      if (newPassword) {
        setIsSaving(true);
        const result = await resetPassword?.(data.id, newPassword);
        setIsSaving(false);
        if (result && !result.success) {
          alert(`Parol almashtirilmadi:\n\n${result.error}`);
          return;
        }
        alert(
          `${data.full_name} uchun yangi parol o‘rnatildi.\n\n` +
            'Parolni xodimga xavfsiz yetkazing — u boshqa hech qayerda saqlanmaydi.'
        );
      }
      return;
    }

    if (!createUser) {
      alert('Foydalanuvchi yaratish moduli mavjud emas.');
      return;
    }

    if (!PROVISIONABLE_ROLES.includes(data.role as ProvisionableRole)) {
      alert(
        `"${data.role}" roli bilan hisob yaratib bo‘lmaydi.\n\n` +
          `Ruxsat etilgan rollar: ${PROVISIONABLE_ROLES.join(', ')}`
      );
      return;
    }

    setIsSaving(true);
    const result = await createUser({
      email: data.email,
      full_name: data.full_name,
      role: data.role as ProvisionableRole,
      username: data.username,
      phone: data.phone,
      password: data.password,
    });
    setIsSaving(false);

    if (!result.success) {
      alert(`Xodim yaratilmadi:\n\n${result.error}`);
      return;
    }
    alert(
      `${data.full_name} muvaffaqiyatli yaratildi.\n\n` +
        `Kirish uchun EMAIL: ${data.email}\n` +
        `Parolni xodimga xavfsiz yetkazing — u boshqa hech qayerda saqlanmaydi.`
    );
  };

  const handleDeleteEmployee = async (id: string) => {
    const emp = safeEmployees.find((e) => e.id === id);
    const label = emp ? `${emp.full_name} (${emp.email || emp.username})` : 'ushbu xodim';
    if (
      !confirm(
        `${label} butunlay o‘chiriladi.\n\n` +
          'Uning tizimga kirish hisobi ham o‘chadi va u boshqa kira olmaydi. Davom etasizmi?'
      )
    ) {
      return;
    }
    const result = await deleteEmployee?.(id);
    if (result && !result.success) {
      alert(`O‘chirilmadi:\n\n${result.error}`);
    }
  };

  // Logs arrive newest first; page through them 100 at a time.
  const [logPage, setLogPage] = useState(1);
  const logListRef = useRef<HTMLElement>(null);
  const logPageCount = Math.max(1, Math.ceil(safeLogs.length / LOGS_PER_PAGE));
  const currentLogPage = Math.min(logPage, logPageCount);
  const logStart = (currentLogPage - 1) * LOGS_PER_PAGE;
  const pagedLogs = safeLogs.slice(logStart, logStart + LOGS_PER_PAGE);

  const goToLogPage = (page: number) => {
    setLogPage(Math.min(Math.max(1, page), logPageCount));
    logListRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const adminCount = safeEmployees.filter((e) => e.role === 'ADMIN').length;
  const roleCount = new Set(safeEmployees.map((e) => e.role)).size;

  const tabs: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }>; count?: number }[] = [
    { id: 'users', label: 'Foydalanuvchilar & Rollar', icon: Users, count: safeEmployees.length },
    { id: 'tariffs', label: 'Tariflar Matritsasi', icon: Award },
    { id: 'logs', label: 'Activity Loglari', icon: Activity, count: safeLogs.length },
    { id: 'settings', label: 'Xavfsizlik & Baza', icon: Database },
  ];

  const stats = [
    { label: 'Xodimlar', value: safeEmployees.length, icon: Users },
    { label: 'Adminlar', value: adminCount, icon: ShieldCheck },
    { label: 'Rollar', value: roleCount, icon: Award },
    { label: 'Loglar', value: safeLogs.length, icon: Activity },
  ];

  return (
    <div className={`${ui.page} space-y-6`}>
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className={ui.eyebrow}>
            <ShieldCheck className="h-4 w-4" />
            Tizim Super Admin Paneli
          </p>
          <h2 className={`${ui.h1} mt-2`}>Boshqaruv va sozlamalar</h2>
          <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-slate-600">
            Foydalanuvchilar rollari, tariflar matritsasi va Supabase xavfsizlik sozlamalari.
          </p>
        </div>
        <span className="inline-flex items-center gap-2 self-start rounded-full bg-white px-3.5 py-1.5 text-[13px] font-semibold text-[#0F1B3D] ring-1 ring-[#E3E8F2] sm:self-auto">
          <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
          To‘liq Admin Ruxsati Faol
        </span>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className={`${ui.card} flex items-center gap-4 p-4 sm:p-5`}>
            <span className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-xl bg-[#EEF2FC] text-[#1A47B8]">
              <Icon className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block text-[13px] font-medium text-slate-500">{label}</span>
              <span className="block text-[1.5rem] font-extrabold leading-tight tabular-nums text-[#0F1B3D]">{value}</span>
            </span>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="inline-flex gap-1 rounded-2xl bg-white p-1.5 ring-1 ring-[#E3E8F2]" role="tablist">
          {tabs.map(({ id, label, icon: Icon, count }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(id)}
                className={`inline-flex flex-shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-[14px] transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1A47B8]/20 cursor-pointer ${
                  active ? 'bg-[#1A47B8] font-bold text-white shadow-[0_1px_0_rgba(15,27,61,0.2)]' : 'font-semibold text-slate-600 hover:bg-[#F5F7FB] hover:text-[#0F1B3D]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
                {count !== undefined && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[12px] font-bold tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-[#F1F4FA] text-slate-500'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Users */}
      {activeTab === 'users' && (
        <section className={ui.card}>
          <div className={ui.cardHeader}>
            <div>
              <h3 className={ui.cardTitle}>Mavjud tizim xodimlari</h3>
              <p className={ui.cardSubtitle}>{safeEmployees.length} ta hisob</p>
            </div>
            <button type="button" onClick={() => handleOpenModal()} className={ui.primaryButton}>
              <Plus className="h-4 w-4" />
              Yangi Xodim Yaratish
            </button>
          </div>

          {safeEmployees.length === 0 ? (
            <div className="px-5 py-14 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#EEF2FC] text-[#1A47B8]">
                <Users className="h-6 w-6" />
              </span>
              <p className="mt-3 text-[15px] font-semibold text-[#0F1B3D]">Hozircha xodimlar yo‘q</p>
              <p className="mt-1 text-[13px] text-slate-500">Birinchi hisobni “Yangi Xodim Yaratish” orqali qo‘shing.</p>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left">
                  <thead className="bg-[#F8FAFD]">
                    <tr className="border-b border-[#EDF1F7]">
                      <th className={ui.th}>Xodim</th>
                      <th className={ui.th}>Username</th>
                      <th className={ui.th}>Tizim roli</th>
                      <th className={ui.th}>Telefon</th>
                      <th className={`${ui.th} text-right`}>Amallar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F4FA]">
                    {safeEmployees.map((u) => (
                      <tr key={u.id} className="transition-colors hover:bg-[#F8FAFD]">
                        <td className={ui.td}>
                          <div className="flex items-center gap-3">
                            <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-[#EEF2FC] text-[12px] font-bold text-[#1A47B8]">
                              {initials(u.full_name)}
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate font-semibold text-[#0F1B3D]">{u.full_name}</span>
                              {u.email && <span className="block truncate text-[12px] text-slate-500">{u.email}</span>}
                            </span>
                          </div>
                        </td>
                        <td className={`${ui.td} font-mono text-[13px] text-slate-600`}>{u.username}</td>
                        <td className={ui.td}>
                          <span className={roleBadgeClass(u.role)}>{u.role}</span>
                        </td>
                        <td className={`${ui.td} tabular-nums text-slate-600`}>{u.phone || '—'}</td>
                        <td className={`${ui.td} text-right`}>
                          <div className="flex items-center justify-end gap-1.5">
                            <button type="button" onClick={() => handleOpenModal(u as any)} className={ui.secondaryButton}>
                              <Pencil className="h-3.5 w-3.5" />
                              Tahrirlash
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteEmployee(u.id)}
                              className={`${ui.iconButton} hover:!bg-[#FCEEF0] hover:!text-[#B3263A]`}
                              title="Xodimni o‘chirish"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Same data as the table above, stacked for narrow screens. */}
              <ul className="divide-y divide-[#F1F4FA] md:hidden">
                {safeEmployees.map((u) => (
                  <li key={u.id} className="space-y-3 px-4 py-4">
                    <div className="flex items-start gap-3">
                      <span className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-full bg-[#EEF2FC] text-[13px] font-bold text-[#1A47B8]">
                        {initials(u.full_name)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[15px] font-semibold text-[#0F1B3D]">{u.full_name}</p>
                        <p className="truncate font-mono text-[12px] text-slate-500">{u.username}</p>
                        {u.phone && <p className="mt-0.5 text-[13px] tabular-nums text-slate-600">{u.phone}</p>}
                      </div>
                      <span className={`${roleBadgeClass(u.role)} flex-shrink-0`}>{u.role}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => handleOpenModal(u as any)} className={`${ui.secondaryButton} h-10 flex-1`}>
                        <Pencil className="h-4 w-4" />
                        Tahrirlash
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteEmployee(u.id)}
                        className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-xl border border-[#D8E0EF] text-slate-500 transition-colors hover:border-[#B3263A] hover:bg-[#FCEEF0] hover:text-[#B3263A] cursor-pointer"
                        title="Xodimni o‘chirish"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      {/* Tariffs — the shared matrix, unchanged inside */}
      {activeTab === 'tariffs' && <TariffMatrix />}

      {/* Logs */}
      {activeTab === 'logs' && (
        <section ref={logListRef} className={`${ui.card} scroll-mt-24`}>
          <div className={ui.cardHeader}>
            <div>
              <h3 className={ui.cardTitle}>Tizimning barcha loglari</h3>
              <p className={ui.cardSubtitle}>{safeLogs.length} ta yozuv · faqat ko‘rish uchun</p>
            </div>
            {logPageCount > 1 && (
              <span className="text-[13px] font-medium tabular-nums text-slate-500">
                {currentLogPage}-sahifa / {logPageCount}
              </span>
            )}
          </div>
          {safeLogs.length === 0 ? (
            <p className="px-5 py-14 text-center text-[14px] text-slate-500">Hozircha loglar yo‘q.</p>
          ) : (
            <ul className="divide-y divide-[#F1F4FA]">
              {pagedLogs.map((log) => (
                <li key={log.id} className="flex items-start gap-3 px-5 py-3.5">
                  <span className="mt-0.5 grid h-8 w-8 flex-shrink-0 place-items-center rounded-full bg-[#F1F4FA] text-[11px] font-bold text-slate-600">
                    {initials(log.user_name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] leading-snug text-slate-700">
                      <span className="font-semibold text-[#0F1B3D]">{log.user_name}</span>{' '}
                      <span>{log.action}</span>
                    </p>
                    {log.entity && (
                      <span className="mt-1 inline-flex rounded-md bg-[#F1F4FA] px-2 py-0.5 text-[12px] font-medium text-slate-500">
                        {log.entity}
                      </span>
                    )}
                  </div>
                  <span className="flex-shrink-0 whitespace-nowrap pt-0.5 text-[12px] tabular-nums text-slate-400">
                    {formatDate(log.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {logPageCount > 1 && (
            <nav
              aria-label="Loglar sahifalari"
              className="flex flex-col items-center justify-between gap-3 border-t border-[#EDF1F7] px-5 py-4 sm:flex-row"
            >
              <p className="text-[13px] tabular-nums text-slate-500">
                <span className="font-semibold text-[#0F1B3D]">
                  {logStart + 1}–{logStart + pagedLogs.length}
                </span>{' '}
                / {safeLogs.length} ta yozuv
              </p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => goToLogPage(currentLogPage - 1)}
                  disabled={currentLogPage === 1}
                  className={`${ui.secondaryButton} disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[#D8E0EF] disabled:hover:text-[#0F1B3D]`}
                  aria-label="Oldingi sahifa"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span className="hidden sm:inline">Oldingi</span>
                </button>
                {pageWindow(currentLogPage, logPageCount).map((p, i) =>
                  p === null ? (
                    <span key={`gap-${i}`} className="px-1 text-[13px] text-slate-400" aria-hidden="true">
                      …
                    </span>
                  ) : (
                    <button
                      key={p}
                      type="button"
                      onClick={() => goToLogPage(p)}
                      aria-current={p === currentLogPage ? 'page' : undefined}
                      className={`grid h-9 min-w-9 place-items-center rounded-xl px-2 text-[13px] font-semibold tabular-nums transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1A47B8]/20 cursor-pointer ${
                        p === currentLogPage
                          ? 'bg-[#1A47B8] text-white shadow-[0_1px_0_rgba(15,27,61,0.2)]'
                          : 'text-slate-600 hover:bg-[#F1F4FA] hover:text-[#0F1B3D]'
                      }`}
                    >
                      {p}
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() => goToLogPage(currentLogPage + 1)}
                  disabled={currentLogPage === logPageCount}
                  className={`${ui.secondaryButton} disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[#D8E0EF] disabled:hover:text-[#0F1B3D]`}
                  aria-label="Keyingi sahifa"
                >
                  <span className="hidden sm:inline">Keyingi</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </nav>
          )}
        </section>
      )}

      {/* Settings */}
      {activeTab === 'settings' && <AdminMfaPolicy />}

      {activeTab === 'settings' && (
        <section className={ui.card}>
          <div className={ui.cardHeader}>
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                <Database className="h-5 w-5" />
              </span>
              <div>
                <h3 className={ui.cardTitle}>Markaziy PostgreSQL baza</h3>
                <p className={ui.cardSubtitle}>Supabase — yagona ma’lumot manbai va Realtime sinxronizatsiya.</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-[12px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
              <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
              ONLINE & SYNCHRONIZED
            </span>
          </div>
          <div className="px-5 py-4">
            <p className="text-[12px] font-semibold text-slate-500">Loyiha URL manzili</p>
            <p className="mt-1 break-all rounded-xl bg-[#F5F7FB] px-3.5 py-2.5 font-mono text-[13px] text-[#0F1B3D] ring-1 ring-inset ring-[#E3E8F2]">
              {import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co'}
            </p>
          </div>
        </section>
      )}

      {/* Edit & Create Employee Modal */}
      <EditEmployeeModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        employee={selectedEmployee}
        onSave={handleSaveEmployee}
        isSaving={isSaving}
      />
    </div>
  );
};
