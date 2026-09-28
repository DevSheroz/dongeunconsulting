import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Camera, CheckCircle2, Key, Lock, Save, Shield, ShieldCheck, User as UserIcon, UserCircle } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { ProfileAvatarModal } from '../../components/profile/ProfileAvatarModal';
import { TwoFactorSetup } from '../../components/auth/TwoFactorSetup';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';

export const UserProfilePage: React.FC = () => {
  const { user, updateUserAvatar, updateProfile } = useAuth();
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);

  // Form State
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const email = user?.email || '';
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passSuccessMsg, setPassSuccessMsg] = useState('');
  const [passErrorMsg, setPassErrorMsg] = useState('');
  const [passSaving, setPassSaving] = useState(false);

  const initialLetter = fullName ? fullName.charAt(0) : 'U';
  const roleName = user?.role || 'XODIM';

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setProfileSaving(true);
    const { error } = await updateProfile({ full_name: fullName, phone });
    setProfileSaving(false);
    setProfileMsg(
      error
        ? { ok: false, text: `Saqlanmadi: ${error}` }
        : { ok: true, text: 'Profil ma’lumotlaringiz saqlandi.' }
    );
  };

  /**
   * Changes the real credential in auth.users. This form used to only show a
   * success message, so people believed they had changed a password that was
   * still the old one.
   *
   * current_password is checked by Supabase when "Require current password
   * when updating" is enabled in the dashboard (Authentication → Providers →
   * Email); without that setting it is ignored.
   */
  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassErrorMsg('');
    if (!currentPassword) {
      setPassErrorMsg('Hozirgi parolingizni kiriting.');
      return;
    }
    if (newPassword.length < 8) {
      setPassErrorMsg('Yangi parol kamida 8 belgidan iborat bo‘lishi kerak.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassErrorMsg('Yangi parollar mos kelmadi.');
      return;
    }
    if (!isSupabaseConfigured() || !supabase) {
      setPassErrorMsg('Supabase ulanmagan.');
      return;
    }
    setPassSaving(true);
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
      current_password: currentPassword,
    });
    setPassSaving(false);
    if (error) {
      setPassErrorMsg(
        /reauth|nonce/i.test(error.message)
          ? 'Xavfsizlik uchun tizimdan chiqib, qayta kiring va parolni yana o‘zgartiring.'
          : /current|incorrect|invalid/i.test(error.message)
          ? 'Hozirgi parol noto‘g‘ri.'
          : error.message
      );
      return;
    }
    setPassSuccessMsg('Parolingiz muvaffaqiyatli yangilandi!');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setTimeout(() => setPassSuccessMsg(''), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 font-sans">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-dongeun-navy via-slate-900 to-dongeun-royal text-white p-6 rounded-2xl shadow-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sky-400 font-bold text-xs uppercase tracking-widest">
            <UserIcon className="w-4 h-4 text-sky-400" />
            <span>SHAXSIY PROFIL BOSHGARUVI</span>
          </div>
          <h2 className="text-xl font-black mt-1 text-white flex items-center gap-2"><UserCircle className="w-5 h-5" /> Mening Profilim va Xavfsizlik Paneli</h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Profil rasmingiz, shaxsiy ma’lumotlaringiz hamda parolingizni boshqarish bo‘limi
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() => setIsAvatarModalOpen(true)}
          icon={<Camera className="w-4 h-4" />}
          className="bg-sky-500 hover:bg-sky-600 text-slate-950 font-bold text-xs py-2.5 shadow-lg shadow-sky-900/40"
        >
          Profil Rasmini O‘zgartirish
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Side: Avatar Card */}
        <div className="bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-xl flex flex-col items-center justify-between text-center">
          <div className="space-y-4 w-full flex flex-col items-center">
            <div className="relative group cursor-pointer" onClick={() => setIsAvatarModalOpen(true)}>
              {user?.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={fullName}
                  className="w-32 h-32 rounded-full object-cover border-4 border-sky-400 shadow-2xl group-hover:scale-105 transition-transform"
                />
              ) : (
                <div className="w-32 h-32 rounded-full bg-gradient-to-tr from-dongeun-navy via-slate-800 to-dongeun-royal text-white text-5xl font-black flex items-center justify-center border-4 border-sky-400/60 shadow-2xl group-hover:scale-105 transition-transform">
                  {initialLetter}
                </div>
              )}
              <div className="absolute bottom-1 right-1 bg-sky-400 text-slate-950 p-2 rounded-full shadow-lg border-2 border-slate-900">
                <Camera className="w-4 h-4" />
              </div>
            </div>

            <div>
              <h3 className="text-lg font-black text-white">{fullName}</h3>
              <div className="mt-1 inline-flex items-center gap-1.5 bg-sky-400/20 text-sky-300 text-[10px] font-extrabold uppercase px-3 py-1 rounded-full border border-sky-400/40">
                <Shield className="w-3 h-3 text-sky-400" />
                <span>{roleName} ROʻLI</span>
              </div>
            </div>

            <div className="w-full space-y-2 text-xs text-slate-300 pt-4 border-t border-slate-800/80">
              <div className="flex items-center justify-between bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                <span className="text-slate-400">Tizim Logini:</span>
                <span className="font-mono font-bold text-sky-300">{user?.username || 'user'}</span>
              </div>

              <div className="flex items-center justify-between bg-slate-950 p-2.5 rounded-xl border border-slate-800">
                <span className="text-slate-400">Huquq Darajasi:</span>
                <span className="font-bold text-emerald-400">To‘liq Ruxsat Berilgan</span>
              </div>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsAvatarModalOpen(true)}
            className="w-full mt-6 border-slate-700 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs py-2 justify-center"
          >
            <Camera className="w-3.5 h-3.5" /> Rasm Yuklash / O‘chirish
          </Button>
        </div>

        {/* Right Side: Profile Info Form & Password Change */}
        <div className="md:col-span-2 space-y-6">
          {/* Personal Info Form */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider border-b pb-3 flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-dongeun-royal" />
              <span>Shaxsiy Ma’lumotlarni Tahrirlash</span>
            </h3>

            {profileMsg && (
              <div
                className={`p-3 rounded-xl border font-bold text-xs ${
                  profileMsg.ok
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-red-50 text-red-700 border-red-200'
                }`}
              >
                {profileMsg.text}
              </div>
            )}

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs text-slate-800">
              <Input
                label="Foydalanuvchi F.I.SH. (Ism va Familiya):"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="font-bold text-slate-900"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Telefon Raqami:"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+998 90 123-45-67"
                  className="font-mono font-bold"
                />

                {/* The email is the login; changing it here alone would leave the
                    profile and the credential disagreeing. */}
                <div>
                  <Input
                    label="Elektron Pochta (Login):"
                    type="email"
                    value={email}
                    readOnly
                    disabled
                  />
                  <p className="mt-1 text-[10px] text-slate-500">Login emailni o‘zgartirish uchun administratorga murojaat qiling.</p>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button variant="primary" type="submit" isLoading={profileSaving} icon={<Save className="w-4 h-4" />}>
                  Profil Ma’lumotlarini Saqlash
                </Button>
              </div>
            </form>
          </div>

          {/* Password Change Form */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider border-b pb-3 flex items-center gap-2">
              <Lock className="w-4 h-4 text-dongeun-royal" />
              <span>Xavfsizlik va Parolni Yangilash</span>
            </h3>

            {passSuccessMsg && (
              <div className="bg-emerald-50 text-emerald-700 p-3 rounded-xl border border-emerald-200 font-bold text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{passSuccessMsg}</span>
              </div>
            )}

            {passErrorMsg && (
              <div className="bg-red-50 text-red-700 p-3 rounded-xl border border-red-200 font-bold text-xs">
                {passErrorMsg}
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-3 text-xs text-slate-800">
              <Input
                label="Hozirgi Parolingiz:"
                type="password"
                placeholder="••••••••"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Yangi Parol:"
                  type="password"
                  placeholder="Yangi maxfiy parol..."
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />

                <Input
                  label="Yangi Parolni Tasdiqlang:"
                  type="password"
                  placeholder="Qayta kiriting..."
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>

              <div className="flex justify-end pt-2">
                <Button variant="outline" type="submit" isLoading={passSaving} icon={<Key className="w-4 h-4 text-dongeun-royal" />}>
                  Parolni Yangilash
                </Button>
              </div>
            </form>
          </div>

          {/* Two-factor authentication */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider border-b pb-3 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-dongeun-royal" />
              <span>Ikki Bosqichli Tekshiruv (2FA)</span>
            </h3>
            <TwoFactorSetup />
          </div>
        </div>
      </div>

      {/* Profile Avatar Upload Modal */}
      <ProfileAvatarModal
        isOpen={isAvatarModalOpen}
        onClose={() => setIsAvatarModalOpen(false)}
      />
    </div>
  );
};
