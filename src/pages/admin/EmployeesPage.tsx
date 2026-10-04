import React, { useState } from 'react';
import { EditEmployeeModal, EmployeeRecord } from '../../components/admin/EditEmployeeModal';
import { Edit3, Plus, Search, Trash2, Users } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { BusyOverlay } from '../../components/common/BusyOverlay';
import { PageHeader } from '../../components/common/PageHeader';
import { StaffTable } from '../../components/admin/StaffTable';
import { ui, useInAdminShell } from '../../components/layout/admin/adminUi';
import { useCentralData } from '../../hooks/useCentralData';
import { useAvatarUrl } from '../../hooks/useAvatarUrl';
import { PROVISIONABLE_ROLES, ProvisionableRole } from '../../lib/supabase';

/** avatar_url is an avatars-bucket path; it needs a signed URL to display. */
const EmployeeAvatar: React.FC<{ path?: string; name: string }> = ({ path, name }) => {
  const url = useAvatarUrl(path);
  return url ? (
    <img src={url} alt={name} className="h-10 w-10 rounded-full object-cover border-2 border-sky-400 shadow-xs" />
  ) : (
    <div className="h-10 w-10 rounded-full bg-dongeun-navy text-white font-extrabold text-sm flex items-center justify-center shadow-xs">
      {name ? name.charAt(0) : 'X'}
    </div>
  );
};

/**
 * Staff accounts. This is the one place ADMIN manages them (the old
 * "Foydalanuvchilar & Rollar" tab was a second copy and /admin/users now
 * redirects here). In the admin shell the list is StaffTable; DIRECTOR, at
 * /director/employees, still gets the original cards.
 */
export const EmployeesPage: React.FC = () => {
  const inAdminShell = useInAdminShell();
  const centralData = useCentralData();
  const employees = centralData?.employees || [];
  const saveEmployee = centralData?.saveEmployee;
  const deleteEmployee = centralData?.deleteEmployee;
  const createUser = centralData?.createUser;
  const resetPassword = centralData?.resetPassword;

  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeRecord | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  // What the page is waiting on, shown over it; null when idle.
  const [busy, setBusy] = useState<string | null>(null);

  const whileBusy = async <T,>(message: string, work: () => Promise<T>): Promise<T> => {
    setBusy(message);
    try {
      return await work();
    } finally {
      setBusy(null);
    }
  };

  const safeEmployees = Array.isArray(employees) ? employees : [];

  const filtered = safeEmployees.filter((emp) => {
    if (!emp) return false;
    const matchesRole = roleFilter === 'ALL' || emp.role === roleFilter;
    const matchesSearch = `${emp.full_name || ''} ${emp.phone || ''} ${emp.username || ''} ${emp.email || ''} ${emp.specialization || ''}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    return matchesRole && matchesSearch;
  });

  const handleOpenModal = (emp?: EmployeeRecord) => {
    setSelectedEmployee(emp || null);
    setIsModalOpen(true);
  };

  const handleSaveEmployee = async (
    data: Omit<EmployeeRecord, 'id' | 'created_at'> & { id?: string }
  ) => {
    // Editing writes the position to public.users; a password, if one was
    // typed, has to go through the Edge Function because only service_role
    // may write to auth.users.
    if (data.id) {
      const saved = await whileBusy('Ma’lumotlar saqlanmoqda…', async () => saveEmployee?.(data));
      if (saved && !saved.success) {
        alert(`Xodim ma’lumotlari saqlanmadi:\n\n${saved.error}`);
        return;
      }

      const newPassword = (data.password || '').trim();
      if (newPassword) {
        const id = data.id;
        const result = await whileBusy('Parol almashtirilmoqda…', async () => resetPassword?.(id, newPassword));
        if (result && !result.success) {
          alert(`Parol almashtirilmadi:\n\n${result.error}`);
          return;
        }
        alert(
          `${data.full_name} uchun yangi parol o‘rnatildi.\n\n` +
            'Parolni xodimga xavfsiz yetkazing - u boshqa hech qayerda saqlanmaydi.'
        );
      }
      return;
    }

    // Creating goes through the Edge Function so the person gets a real
    // auth.users credential and can log in from any device. saveEmployee alone
    // would only write this browser's localStorage.
    if (!createUser) {
      alert('Foydalanuvchi yaratish moduli mavjud emas.');
      return;
    }

    // UserRole also carries BOSH_RAHBAR/RAHBAR, which the create-staff-user
    // Edge Function does not accept. The role dropdown never offers them, so
    // this only guards against a caller reaching here with one - better a
    // clear message than a 400 from the server.
    if (!PROVISIONABLE_ROLES.includes(data.role as ProvisionableRole)) {
      alert(
        `"${data.role}" roli bilan hisob yaratib bo‘lmaydi.\n\n` +
          `Ruxsat etilgan rollar: ${PROVISIONABLE_ROLES.join(', ')}`
      );
      return;
    }

    const result = await whileBusy('Xodim yaratilmoqda…', () => createUser({
      email: data.email,
      full_name: data.full_name,
      role: data.role as ProvisionableRole,
      username: data.username,
      phone: data.phone,
      specialization: data.specialization,
      password: data.password,
    }));

    if (!result.success) {
      alert(`Xodim yaratilmadi:\n\n${result.error}`);
      return;
    }
    alert(
      `${data.full_name} muvaffaqiyatli yaratildi.\n\n` +
        `Kirish uchun EMAIL: ${data.email}\n` +
        `Parolni xodimga xavfsiz yetkazing - u boshqa hech qayerda saqlanmaydi.`
    );
  };

  const handleDeleteEmployee = async (id: string) => {
    const emp = safeEmployees.find((e) => e.id === id);
    const label = emp ? `${emp.full_name} (${emp.email || emp.username})` : 'ushbu xodim';
    if (
      !confirm(
        `${label} butunlay o‘chiriladi.

` +
          'Uning tizimga kirish hisobi ham o‘chadi va u boshqa kira olmaydi. Davom etasizmi?'
      )
    ) {
      return;
    }
    const result = await whileBusy('Xodim o‘chirilmoqda…', async () => deleteEmployee?.(id));
    if (result && !result.success) {
      alert(`O‘chirilmadi:

${result.error}`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <PageHeader
        icon={<Users className="w-4 h-4" />}
        eyebrow={inAdminShell ? 'Boshqaruv' : 'MARKAZLASHGAN XODIMLAR BOSHGARUVI'}
        title={inAdminShell ? 'Xodimlar va rollar' : 'Xodimlar Ro‘yxati va Tahrirlash Bo‘limi'}
        description={
          inAdminShell
            ? 'Hisob yaratish, rol va lavozimni o‘zgartirish, parolni tiklash va hisobni o‘chirish.'
            : 'Barcha konsultantlar, call center operatsiyalari va rahbarlar ma’lumotlarini tahrirlash hamda yangi xodimlarni ro‘yxatdan o‘tkazish'
        }
        actions={
          inAdminShell ? (
            <button type="button" onClick={() => handleOpenModal()} className={`${ui.bannerButton} self-start md:self-auto`}>
              <Plus className="h-4 w-4" />
              Yangi Xodim Qo‘shish
            </button>
          ) : (
            <Button
              variant="success"
              size="md"
              onClick={() => handleOpenModal()}
              icon={<Plus className="w-4 h-4" />}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-lg shadow-emerald-950/40 text-xs py-2.5"
            >
              Yangi Xodim Qo‘shish
            </Button>
          )
        }
      />

      {inAdminShell ? (
        <StaffTable employees={safeEmployees} onEdit={handleOpenModal} onDelete={handleDeleteEmployee} />
      ) : (
        <>
          {/* Filter & Search Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex flex-wrap items-center gap-3 w-full">
              {/* Search Box */}
              <div className="relative flex-1 min-w-[240px]">
                <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Xodim ismi, tel, login yoki lavozimi bo‘yicha qidirish..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full text-xs rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-slate-900 focus:outline-none focus:border-dongeun-royal"
                />
              </div>

              {/* Role Filter */}
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="text-xs rounded-lg border border-slate-300 bg-white p-2 font-bold text-slate-700 focus:outline-none"
              >
                <option value="ALL">Barcha Rollar ({safeEmployees.length})</option>
                <option value="CONSULTANT">Konsultantlar</option>
                <option value="CALL_CENTER">Call Center</option>
                <option value="DIRECTOR">Rahbarlar</option>
                <option value="ADMIN">Adminlar</option>
              </select>
            </div>
          </div>

          {/* Employees Grid Matrix */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
            {filtered.map((emp) => (
              <div
                key={emp.id}
                className="rounded-2xl bg-white p-5 shadow-xs border border-slate-200 hover:border-dongeun-royal hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3 mb-3">
                    <div className="flex items-center gap-3">
                      <EmployeeAvatar path={emp.avatar_url} name={emp.full_name} />
                      <div>
                        <h3 className="text-sm font-black text-slate-900">{emp.full_name}</h3>
                        <p className="text-xs text-dongeun-royal font-semibold mt-0.5">{emp.specialization}</p>
                      </div>
                    </div>

                    <span
                      className={`text-[9px] font-extrabold uppercase px-2.5 py-0.5 rounded-full border ${
                        emp.role === 'ADMIN'
                          ? 'bg-rose-100 text-rose-800 border-rose-200'
                          : emp.role === 'DIRECTOR'
                          ? 'bg-purple-100 text-purple-800 border-purple-200'
                          : emp.role === 'CONSULTANT'
                          ? 'bg-blue-100 text-blue-800 border-blue-200'
                          : 'bg-amber-100 text-amber-800 border-amber-200'
                      }`}
                    >
                      {emp.role}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs text-slate-600">
                    <div className="flex items-center justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-400 font-medium">Telefon:</span>
                      <span className="font-bold font-mono text-slate-900">{emp.phone}</span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-400 font-medium">Email:</span>
                      <span className="font-medium text-slate-800">{emp.email}</span>
                    </div>
                    <div className="flex items-center justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-400 font-medium">Tizim Logini:</span>
                      <span className="font-bold text-dongeun-royal font-mono">{emp.username}</span>
                    </div>
                    <div className="flex items-center justify-between py-1">
                      <span className="text-slate-400 font-medium">Parol:</span>
                      <span className="font-mono text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                        ••••••••
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenModal(emp)}
                    icon={<Edit3 className="w-3.5 h-3.5 text-dongeun-royal" />}
                    className="text-xs font-bold text-dongeun-royal border-dongeun-royal/30 hover:bg-blue-50"
                  >
                    Xodimni Tahrirlash
                  </Button>

                  <button
                    onClick={() => handleDeleteEmployee(emp.id)}
                    className="text-slate-400 hover:text-red-600 p-1 transition-colors"
                    title="Xodimni o‘chirish"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Edit & Create Employee Modal */}
      <EditEmployeeModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        employee={selectedEmployee}
        onSave={handleSaveEmployee}
        isSaving={busy !== null}
      />

      <BusyOverlay message={busy} />
    </div>
  );
};
