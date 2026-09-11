import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { UserRole } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { generateTempPassword } from '../../utils/formatters';
import { User, Phone, Mail, Lock, Shield, Award, CheckCircle2, Eye, EyeOff } from 'lucide-react';

export interface EmployeeRecord {
  id: string;
  full_name: string;
  phone: string;
  email: string;
  username: string;
  password?: string;
  role: UserRole;
  specialization: string;
  status: 'Active' | 'Inactive';
  created_at: string;
}

interface EditEmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  employee?: EmployeeRecord | null;
  onSave: (employeeData: Omit<EmployeeRecord, 'id' | 'created_at'> & { id?: string }) => void;
  /** Blocks a second submit while the account is being provisioned. */
  isSaving?: boolean;
}

export const EditEmployeeModal: React.FC<EditEmployeeModalProps> = ({
  isOpen,
  onClose,
  employee,
  onSave,
  isSaving = false,
}) => {
  const { role: viewerRole } = useAuth();
  // Only an ADMIN may change someone's password. The Edge Function enforces
  // this and returns 403 regardless; hiding the field keeps a DIRECTOR — who
  // can reach this page via /director/employees — from typing one and being
  // refused after the fact.
  // Gates both the password field and the role dropdown: each is enforced
  // server-side by its Edge Function, and both refuse a non-ADMIN caller.
  const canSetPassword = viewerRole === 'ADMIN';
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<UserRole>('CONSULTANT');
  const [specialization, setSpecialization] = useState('');
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');

  useEffect(() => {
    if (employee) {
      setFullName(employee.full_name || '');
      setPhone(employee.phone || '');
      setEmail(employee.email || '');
      setUsername(employee.username || '');
      setPassword('');
      setRole(employee.role || 'CONSULTANT');
      setSpecialization(employee.specialization || '');
      setStatus(employee.status || 'Active');
    } else {
      setFullName('');
      setPhone('+998 90 ');
      setEmail('');
      setUsername('');
      // Not a shared constant: every new account gets its own password.
      setPassword(generateTempPassword());
      setRole('CONSULTANT');
      setSpecialization('Koreya Ta’lim Bosh Konsultanti');
      setStatus('Active');
    }
  }, [employee]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!fullName.trim()) {
      alert('Iltimos, Ism-Familiyani kiriting!');
      return;
    }

    // A NEW employee becomes a real account, which requires a genuine email
    // address (it is the login) and a password of usable length. Editing an
    // existing record only touches profile fields, so neither is required.
    if (!employee) {
      if (!email.trim() || !email.includes('@')) {
        alert('Yangi xodim uchun haqiqiy email manzili kerak — u tizimga kirish logini bo‘ladi.');
        return;
      }
      if (password.trim().length < 8) {
        alert('Parol kamida 8 belgidan iborat bo‘lishi kerak.');
        return;
      }
    } else if (password.trim() && password.trim().length < 8) {
      alert('Yangi parol kamida 8 belgidan iborat bo‘lishi kerak.');
      return;
    }

    onSave({
      id: employee?.id,
      full_name: fullName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      username: username.trim() || email.trim().split('@')[0],
      password: password.trim(),
      role,
      specialization: specialization.trim() || 'Xodim',
      status,
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={employee ? `✏️ XODIM MA’LUMOTLARINI TAHRIRLASH` : `➕ YANGI XODIM QO‘SHISH`}
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs text-slate-800">
        {/* Form Inputs Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
          <Input
            label="Ism va Familiya (Full Name)"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Masalan: Sardor Rahimov"
            icon={<User className="w-4 h-4 text-dongeun-royal" />}
            required
            className="bg-white font-bold text-slate-900"
          />

          <Input
            label="Telefon Raqami"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+998 90 123-45-67"
            icon={<Phone className="w-4 h-4 text-dongeun-royal" />}
            required
            className="bg-white font-mono font-bold text-slate-900"
          />

          <Input
            label="Email Manzili"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="sardor@dongeun.uz"
            icon={<Mail className="w-4 h-4 text-dongeun-royal" />}
            required
            disabled={Boolean(employee)}
            className="bg-white font-medium text-slate-900 disabled:bg-slate-100"
          />

          <Input
            label="Tizimdagi Login (Username)"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Bo'sh qoldirilsa emaildan olinadi"
            icon={<Shield className="w-4 h-4 text-dongeun-royal" />}
            className="bg-white font-bold text-slate-900"
          />

          {/* On edit the password is optional: left blank it is untouched, filled
              in it is changed for real through admin-reset-password. The eye sits
              in Input's rightElement slot so it centres on the field itself
              rather than being offset by the label height. Hidden entirely for
              non-admins, who cannot reset a password. */}
          {(canSetPassword || !employee) && (
            <Input
              label={employee ? 'Yangi Parol (ixtiyoriy)' : 'Boshlang‘ich Parol'}
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={employee ? 'O‘zgartirmaslik uchun bo‘sh qoldiring' : '••••••••'}
              icon={<Lock className="w-4 h-4 text-dongeun-royal" />}
              required={!employee}
              className="bg-white font-mono font-bold text-slate-900"
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  title={showPassword ? 'Parolni yashirish' : 'Parolni ko‘rsatish'}
                  className="text-slate-400 hover:text-slate-700 transition-colors p-1 flex items-center justify-center cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
            />
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
              Tizimdagi Roli:
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              disabled={!canSetPassword}
              title={canSetPassword ? undefined : 'Rolni faqat ADMIN o‘zgartira oladi'}
              className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2.5 font-bold text-slate-900 focus:outline-none focus:border-dongeun-royal disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
            >
              <option value="CONSULTANT">👨‍💼 KONSULTANT</option>
              <option value="CALL_CENTER">📞 CALL CENTER OPERATORI</option>
              <option value="DIRECTOR">👔 RAHBAR (DIRECTOR)</option>
              <option value="ADMIN">⚡ ADMIN (ADMINISTRATOR)</option>
            </select>
          </div>

          <div className="col-span-1 sm:col-span-2">
            <Input
              label="Mutaxassislik / Lavozimi"
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
              placeholder="Masalan: Seul Universitetlari Bo‘yicha Bosh Konsultant"
              icon={<Award className="w-4 h-4 text-dongeun-royal" />}
              className="bg-white font-medium text-slate-900"
            />
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <span className="text-[10px] text-slate-400 font-semibold italic">
            {employee
              ? 'Tahrirlash faqat profil ma’lumotlarini o‘zgartiradi.'
              : 'Xodim EMAIL va parol bilan istalgan qurilmadan tizimga kiradi.'}
          </span>
          <div className="flex gap-2">
            <Button variant="outline" type="button" onClick={onClose} disabled={isSaving}>
              Bekor qilish
            </Button>
            <Button
              variant="primary"
              type="submit"
              isLoading={isSaving}
              disabled={isSaving}
              icon={<CheckCircle2 className="w-4 h-4" />}
            >
              {isSaving ? 'Yaratilmoqda...' : 'Saqlash'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
