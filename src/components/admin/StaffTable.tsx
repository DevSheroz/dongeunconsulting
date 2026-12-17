import React, { useState } from 'react';
import { Pencil, Search, Trash2, Users } from 'lucide-react';
import { EmployeeRecord } from '../../contexts/CentralDataContext';
import { initials, roleBadgeClass, ui } from '../layout/admin/adminUi';

/**
 * Staff accounts as the admin shell shows them: search and role filter, a
 * table on desktop, stacked cards on phones. Creating, editing and deleting
 * stay with the page (EmployeesPage), which owns the Edge Function calls.
 */

const ROLE_FILTERS: { value: string; label: string }[] = [
  { value: 'ALL', label: 'Barcha rollar' },
  { value: 'CONSULTANT', label: 'Konsultantlar' },
  { value: 'CALL_CENTER', label: 'Call Center' },
  { value: 'DIRECTOR', label: 'Rahbarlar' },
  { value: 'ADMIN', label: 'Adminlar' },
  { value: 'ACCOUNTANT', label: 'Buxgalterlar' },
];

interface StaffTableProps {
  employees: EmployeeRecord[];
  /** Leave both out for a read-only list (DIRECTOR: the server refuses them every change). */
  onEdit?: (emp: EmployeeRecord) => void;
  onDelete?: (id: string) => void;
}

export const StaffTable: React.FC<StaffTableProps> = ({ employees, onEdit, onDelete }) => {
  const canManage = Boolean(onEdit && onDelete);
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('ALL');

  const query = search.trim().toLowerCase();
  const filtered = employees.filter((e) => {
    if (role !== 'ALL' && e.role !== role) return false;
    if (!query) return true;
    return `${e.full_name} ${e.phone} ${e.username} ${e.email} ${e.specialization}`.toLowerCase().includes(query);
  });

  // '-' is what the sync writes for "no position".
  const position = (e: EmployeeRecord) => (e.specialization && e.specialization !== '-' ? e.specialization : '');

  return (
    <section className={ui.card}>
      <div className={ui.cardHeader}>
        <div>
          <h3 className={ui.cardTitle}>Tizim xodimlari</h3>
          <p className={ui.cardSubtitle}>
            {filtered.length === employees.length ? `${employees.length} ta hisob` : `${filtered.length} / ${employees.length} ta hisob`}
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
          <label className="relative sm:w-72">
            <span className="sr-only">Qidirish</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Ism, telefon, login yoki lavozim"
              className={`${ui.input} pl-9`}
            />
          </label>
          <label className="sm:w-44">
            <span className="sr-only">Rol bo‘yicha saralash</span>
            <select value={role} onChange={(e) => setRole(e.target.value)} className={`${ui.input} cursor-pointer font-semibold`}>
              {ROLE_FILTERS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="px-5 py-14 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brand-tint text-brand">
            <Users className="h-6 w-6" />
          </span>
          <p className="mt-3 text-[15px] font-semibold text-ink">
            {employees.length === 0 ? 'Hozircha xodimlar yo‘q' : 'Hech narsa topilmadi'}
          </p>
          <p className="mt-1 text-[13px] text-slate-500">
            {employees.length === 0
              ? canManage
                ? 'Birinchi hisobni “Yangi Xodim Qo‘shish” orqali qo‘shing.'
                : 'Hisoblarni admin yaratadi.'
              : 'Qidiruv so‘zini yoki rol filtrini o‘zgartiring.'}
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left">
              <thead className="bg-panel">
                <tr className="border-b border-line-soft">
                  <th className={ui.th}>Xodim</th>
                  <th className={ui.th}>Login</th>
                  <th className={ui.th}>Tizim roli</th>
                  <th className={ui.th}>Telefon</th>
                  {canManage && <th className={`${ui.th} text-right`}>Amallar</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-mist">
                {filtered.map((u) => (
                  <tr key={u.id} className="transition-colors hover:bg-panel">
                    <td className={ui.td}>
                      <div className="flex items-center gap-3">
                        <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-brand-tint text-[12px] font-bold text-brand">
                          {initials(u.full_name)}
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate font-semibold text-ink">{u.full_name}</span>
                          <span className="block truncate text-[12px] text-slate-500">
                            {[position(u), u.email].filter(Boolean).join(' · ')}
                          </span>
                        </span>
                      </div>
                    </td>
                    <td className={`${ui.td} font-mono text-[13px] text-slate-600`}>{u.username}</td>
                    <td className={ui.td}>
                      <span className={roleBadgeClass(u.role)}>{u.role}</span>
                    </td>
                    <td className={`${ui.td} tabular-nums text-slate-600`}>{u.phone || '-'}</td>
                    {canManage && (
                      <td className={`${ui.td} text-right`}>
                        <div className="flex items-center justify-end gap-1.5">
                          <button type="button" onClick={() => onEdit?.(u)} className={ui.secondaryButton}>
                            <Pencil className="h-3.5 w-3.5" />
                            Tahrirlash
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete?.(u.id)}
                            className={`${ui.iconButton} hover:!bg-danger-tint hover:!text-danger`}
                            title="Xodimni o‘chirish"
                            aria-label={`${u.full_name} - o‘chirish`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Same data as the table above, stacked for narrow screens. */}
          <ul className="divide-y divide-mist md:hidden">
            {filtered.map((u) => (
              <li key={u.id} className="space-y-3 px-4 py-4">
                <div className="flex items-start gap-3">
                  <span className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-full bg-brand-tint text-[13px] font-bold text-brand">
                    {initials(u.full_name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold text-ink">{u.full_name}</p>
                    {position(u) && <p className="truncate text-[13px] text-slate-600">{position(u)}</p>}
                    <p className="truncate font-mono text-[12px] text-slate-500">{u.username}</p>
                    {u.phone && <p className="mt-0.5 text-[13px] tabular-nums text-slate-600">{u.phone}</p>}
                  </div>
                  <span className={`${roleBadgeClass(u.role)} flex-shrink-0`}>{u.role}</span>
                </div>
                {canManage && (
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => onEdit?.(u)} className={`${ui.secondaryButton} h-10 flex-1`}>
                      <Pencil className="h-4 w-4" />
                      Tahrirlash
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete?.(u.id)}
                      className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-xl border border-line-strong text-slate-500 transition-colors hover:border-danger hover:bg-danger-tint hover:text-danger cursor-pointer"
                      title="Xodimni o‘chirish"
                      aria-label={`${u.full_name} - o‘chirish`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
};
