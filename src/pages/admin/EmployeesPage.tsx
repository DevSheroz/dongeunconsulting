import React, { useState } from 'react';
import { EditEmployeeModal, EmployeeRecord } from '../../components/admin/EditEmployeeModal';
import { Search, Plus, UserCheck, Shield, Phone, Mail, Award, Edit3, Trash2, Users } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { useCentralData } from '../../hooks/useCentralData';

export const EmployeesPage: React.FC = () => {
  const centralData = useCentralData();
  const employees = centralData?.employees || [];
  const saveEmployee = centralData?.saveEmployee;
  const deleteEmployee = centralData?.deleteEmployee;

  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeRecord | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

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

  const handleSaveEmployee = (data: Omit<EmployeeRecord, 'id' | 'created_at'> & { id?: string }) => {
    if (saveEmployee) {
      saveEmployee(data);
    }
  };

  const handleDeleteEmployee = (id: string) => {
    if (confirm('Ushbu xodimni ro‘yxatdan o‘chirishga ishonchingiz komilmi?')) {
      if (deleteEmployee) {
        deleteEmployee(id);
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-dongeun-navy via-slate-900 to-dongeun-royal text-white p-6 rounded-2xl shadow-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sky-400 font-bold text-xs uppercase tracking-widest">
            <Users className="w-4 h-4 text-sky-400" />
            <span>MARKAZLASHGAN XODIMLAR BOSHGARUVI</span>
          </div>
          <h2 className="text-xl font-black mt-1 text-white">Xodimlar Ro‘yxati va Tahrirlash Bo‘limi</h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Barcha konsultantlar, call center operatsiyalari va rahbarlar ma’lumotlarini tahrirlash hamda yangi xodimlarni ro‘yxatdan o‘tkazish
          </p>
        </div>

        <Button
          variant="success"
          size="md"
          onClick={() => handleOpenModal()}
          icon={<Plus className="w-4 h-4" />}
          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-lg shadow-emerald-950/40 text-xs py-2.5"
        >
          + Yangi Xodim Qo‘shish
        </Button>
      </div>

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
                  {emp.avatar_url ? (
                    <img
                      src={emp.avatar_url}
                      alt={emp.full_name}
                      className="h-10 w-10 rounded-full object-cover border-2 border-sky-400 shadow-xs"
                    />
                  ) : (
                    <div className="h-10 w-10 rounded-full bg-dongeun-navy text-white font-extrabold text-sm flex items-center justify-center shadow-xs">
                      {emp.full_name ? emp.full_name.charAt(0) : 'X'}
                    </div>
                  )}
                  <div>
                    <h3 className="text-sm font-black text-slate-900">{emp.full_name}</h3>
                    <p className="text-xs text-dongeun-royal font-semibold mt-0.5">{emp.specialization}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <span
                    className={`text-[9px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
                      emp.status === 'Inactive'
                        ? 'bg-rose-100 text-rose-800 border-rose-300'
                        : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    }`}
                  >
                    {emp.status === 'Inactive' ? '🚫 INACTIVE' : '✅ ACTIVE'}
                  </span>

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
              </div>

              <div className="space-y-2 text-xs text-slate-600">
                <div className="flex items-center justify-between py-1 border-b border-slate-100">
                  <span className="text-slate-400 font-medium">Telefon:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold font-mono text-slate-900">{emp.phone}</span>
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                        emp.phone_verified !== false
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-amber-100 text-amber-800 border border-amber-300'
                      }`}
                    >
                      {emp.phone_verified !== false ? '📱 Tasdiqlangan' : '⚠️ OTP Kutilmoqda'}
                    </span>
                  </div>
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
                    {emp.password || '••••••••'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleOpenModal(emp)}
                icon={<Edit3 className="w-3.5 h-3.5 text-dongeun-royal" />}
                className="text-xs font-bold text-dongeun-royal border-dongeun-royal/30 hover:bg-blue-50"
              >
                ✏️ Tahrirlash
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

      {/* Edit & Create Employee Modal */}
      <EditEmployeeModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        employee={selectedEmployee}
        onSave={handleSaveEmployee}
      />
    </div>
  );
};
