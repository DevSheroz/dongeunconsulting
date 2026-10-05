import React, { useState } from 'react';
import { EditEmployeeModal, EmployeeRecord } from '../../components/admin/EditEmployeeModal';
import { Plus, Users } from 'lucide-react';
import { BusyOverlay } from '../../components/common/BusyOverlay';
import { PageHeader } from '../../components/common/PageHeader';
import { StaffTable } from '../../components/admin/StaffTable';
import { ui } from '../../components/layout/admin/adminUi';
import { useAuth } from '../../contexts/AuthContext';
import { useCentralData } from '../../hooks/useCentralData';
import { PROVISIONABLE_ROLES, ProvisionableRole } from '../../lib/supabase';

/**
 * Staff accounts. This is the one place ADMIN manages them (the old
 * "Foydalanuvchilar & Rollar" tab was a second copy and /admin/users now
 * redirects here). DIRECTOR sees the same list read-only at
 * /director/employees.
 */
export const EmployeesPage: React.FC = () => {
  // Every account change is an ADMIN-only Edge Function; a DIRECTOR, who
  // also reaches this page, gets the list without the buttons that would
  // always be refused.
  const { role } = useAuth();
  const canManage = role === 'ADMIN';
  const centralData = useCentralData();
  const employees = centralData?.employees || [];
  const saveEmployee = centralData?.saveEmployee;
  const deleteEmployee = centralData?.deleteEmployee;
  const createUser = centralData?.createUser;
  const resetPassword = centralData?.resetPassword;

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

  // `employees` is every public.users row, students included; their accounts
  // belong to the student pages, not to the staff list.
  const safeEmployees = (Array.isArray(employees) ? employees : []).filter((e) => e.role !== 'STUDENT');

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
      <PageHeader
        icon={<Users className="w-4 h-4" />}
        eyebrow="Boshqaruv"
        title={canManage ? 'Xodimlar va rollar' : 'Xodimlar'}
        description={
          canManage
            ? 'Hisob yaratish, rol va lavozimni o‘zgartirish, parolni tiklash va hisobni o‘chirish.'
            : 'Jamoa ro‘yxati. Hisob yaratish va o‘zgartirish admin orqali.'
        }
        actions={
          canManage && (
            <button type="button" onClick={() => handleOpenModal()} className={`${ui.bannerButton} self-start md:self-auto`}>
              <Plus className="h-4 w-4" />
              Yangi Xodim Qo‘shish
            </button>
          )
        }
      />

      <StaffTable
        employees={safeEmployees}
        onEdit={canManage ? handleOpenModal : undefined}
        onDelete={canManage ? handleDeleteEmployee : undefined}
      />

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
