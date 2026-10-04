import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Camera, CheckCircle2, Key, Lock, Save, Shield, ShieldCheck, User as UserIcon, UserCircle } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { PageHeader } from '../../components/common/PageHeader';
import { ProfileAvatarModal } from '../../components/profile/ProfileAvatarModal';
import { useAvatarUrl } from '../../hooks/useAvatarUrl';
import { TwoFactorSetup } from '../../components/auth/TwoFactorSetup';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { initials, roleBadgeClass, ui, useInAdminShell } from '../../components/layout/admin/adminUi';

const Notice: React.FC<{ ok: boolean; children: React.ReactNode }> = ({ ok, children }) => (
  <div
    role={ok ? 'status' : 'alert'}
    className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-[14px] font-semibold ${
      ok ? 'border-emerald-600/20 bg-emerald-50 text-emerald-700' : 'border-[#B3263A]/25 bg-[#FCEEF0] text-[#9B1C2E]'
    }`}
  >
    {ok && <CheckCircle2 className="h-4 w-4 flex-shrink-0" />}
    {children}
  </div>
);

const Spinner = () => (
  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" aria-hidden="true" />
);

/**
 * In the admin shell this page is also the only place the profile photo is
 * changed - the shell's avatar and sidebar card link here instead of opening
 * the upload dialog themselves. Other roles still get the original layout.
 */
export const UserProfilePage: React.FC = () => {
  const inAdminShell = useInAdminShell();
  const { user, updateProfile } = useAuth();
  const avatarSrc = useAvatarUrl(user?.avatar_url);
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
      setPassErrorMsg('Server bilan aloqa yo‘q.');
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

  if (inAdminShell) {
    const fieldLabel = 'mb-1.5 block text-[13px] font-semibold text-[#0F1B3D]';
    const facts: [string, React.ReactNode][] = [
      ['Email (login)', email || '-'],
      ['Telefon', user?.phone || '-'],
      ['Foydalanuvchi nomi', <span className="font-mono">{user?.username || '-'}</span>],
    ];

    return (
      <div className="space-y-6">
        <PageHeader
          icon={<UserIcon className="h-4 w-4" />}
          eyebrow="Hisob"
          title="Mening profilim"
          description="Shaxsiy ma’lumotlar, profil rasmi, parol va ikki bosqichli tekshiruv."
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Identity - the avatar is the one place a photo is changed in the admin shell */}
          <section className={`${ui.card} h-fit p-6`}>
            <div className="flex flex-col items-center text-center">
              <button
                type="button"
                onClick={() => setIsAvatarModalOpen(true)}
                className="group relative rounded-full focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1A47B8]/30 cursor-pointer"
                aria-label="Profil rasmini o‘zgartirish"
                title="Profil rasmini o‘zgartirish"
              >
                {avatarSrc ? (
                  <img
                    src={avatarSrc}
                    alt=""
                    className="h-28 w-28 rounded-full object-cover ring-4 ring-[#EEF2FC]"
                  />
                ) : (
                  <span className="grid h-28 w-28 place-items-center rounded-full bg-[#0F1B3D] text-[2rem] font-extrabold text-white ring-4 ring-[#EEF2FC]">
                    {initials(fullName)}
                  </span>
                )}
                <span className="absolute inset-0 grid place-items-center rounded-full bg-[#0F1B3D]/0 text-white opacity-0 transition group-hover:bg-[#0F1B3D]/45 group-hover:opacity-100">
                  <Camera className="h-6 w-6" />
                </span>
                <span className="absolute bottom-1 right-1 grid h-8 w-8 place-items-center rounded-full border-2 border-white bg-[#1A47B8] text-white shadow">
                  <Camera className="h-4 w-4" />
                </span>
              </button>
              <p className="mt-2 text-[12px] text-slate-500">Rasmni o‘zgartirish uchun bosing</p>

              <h3 className="mt-4 text-[18px] font-extrabold text-[#0F1B3D]">{user?.full_name || '-'}</h3>
              <span className={`${roleBadgeClass(user?.role)} mt-2`}>{roleName}</span>
            </div>

            <dl className="mt-6 divide-y divide-[#F1F4FA] border-t border-[#EDF1F7]">
              {facts.map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-3 py-3">
                  <dt className="text-[13px] text-slate-500">{label}</dt>
                  <dd className="min-w-0 truncate text-right text-[13px] font-semibold text-[#0F1B3D]">{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <div className="space-y-6 lg:col-span-2">
            {/* Personal info */}
            <section className={ui.card}>
              <div className={ui.cardHeader}>
                <div>
                  <h3 className={ui.cardTitle}>Shaxsiy ma’lumotlar</h3>
                  <p className={ui.cardSubtitle}>Ism va telefon boshqa xodimlarga ko‘rinadi.</p>
                </div>
              </div>
              <form onSubmit={handleSaveProfile} className="space-y-4 px-5 py-5">
                {profileMsg && <Notice ok={profileMsg.ok}>{profileMsg.text}</Notice>}
                <div>
                  <label htmlFor="profile-name" className={fieldLabel}>Ism va familiya</label>
                  <input
                    id="profile-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                    autoComplete="name"
                    className={ui.input}
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="profile-phone" className={fieldLabel}>Telefon raqami</label>
                    <input
                      id="profile-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+998 90 123-45-67"
                      autoComplete="tel"
                      className={`${ui.input} tabular-nums`}
                    />
                  </div>
                  {/* The email is the login; changing it here alone would leave the
                      profile and the credential disagreeing. */}
                  <div>
                    <label htmlFor="profile-email" className={fieldLabel}>Email (login)</label>
                    <input
                      id="profile-email"
                      type="email"
                      value={email}
                      readOnly
                      disabled
                      className={`${ui.input} cursor-not-allowed bg-[#F5F7FB] text-slate-500`}
                    />
                    <p className="mt-1 text-[12px] text-slate-500">Login emailni o‘zgartirish uchun administratorga murojaat qiling.</p>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button type="submit" disabled={profileSaving} className={ui.primaryButton}>
                    {profileSaving ? <Spinner /> : <Save className="h-4 w-4" />}
                    Saqlash
                  </button>
                </div>
              </form>
            </section>

            {/* Password */}
            <section className={ui.card}>
              <div className={ui.cardHeader}>
                <div>
                  <h3 className={ui.cardTitle}>Parol</h3>
                  <p className={ui.cardSubtitle}>Kamida 8 belgi. Boshqa saytlarda ishlatilmagan parol tanlang.</p>
                </div>
              </div>
              <form onSubmit={handlePasswordChange} className="space-y-4 px-5 py-5">
                {passSuccessMsg && <Notice ok>{passSuccessMsg}</Notice>}
                {passErrorMsg && <Notice ok={false}>{passErrorMsg}</Notice>}
                <div className="sm:max-w-[calc(50%-0.5rem)]">
                  <label htmlFor="pass-current" className={fieldLabel}>Hozirgi parol</label>
                  <input
                    id="pass-current"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    autoComplete="current-password"
                    className={ui.input}
                  />
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="pass-new" className={fieldLabel}>Yangi parol</label>
                    <input
                      id="pass-new"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      autoComplete="new-password"
                      className={ui.input}
                    />
                  </div>
                  <div>
                    <label htmlFor="pass-confirm" className={fieldLabel}>Yangi parolni tasdiqlang</label>
                    <input
                      id="pass-confirm"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      autoComplete="new-password"
                      className={ui.input}
                    />
                  </div>
                </div>
                <div className="flex justify-end">
                  <button type="submit" disabled={passSaving} className={ui.primaryButton}>
                    {passSaving ? <Spinner /> : <Key className="h-4 w-4" />}
                    Parolni yangilash
                  </button>
                </div>
              </form>
            </section>

            {/* Two-factor authentication */}
            <section className={ui.card}>
              <div className={ui.cardHeader}>
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#EEF2FC] text-[#1A47B8]">
                    <ShieldCheck className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className={ui.cardTitle}>Ikki bosqichli tekshiruv (2FA)</h3>
                    <p className={ui.cardSubtitle}>Paroldan tashqari telefoningizdagi ilova kodi so‘raladi.</p>
                  </div>
                </div>
              </div>
              <div className="px-5 py-5">
                <TwoFactorSetup />
              </div>
            </section>
          </div>
        </div>

        <ProfileAvatarModal isOpen={isAvatarModalOpen} onClose={() => setIsAvatarModalOpen(false)} />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header Banner */}
      <PageHeader
        icon={<UserIcon className="w-4 h-4" />}
        eyebrow="SHAXSIY PROFIL BOSHGARUVI"
        title={
          <>
            <UserCircle className="w-5 h-5" /> Mening Profilim va Xavfsizlik Paneli
          </>
        }
        iconTitle
        description="Profil rasmingiz, shaxsiy ma’lumotlaringiz hamda parolingizni boshqarish bo‘limi"
        actions={
          <Button
            variant="primary"
            size="md"
            onClick={() => setIsAvatarModalOpen(true)}
            icon={<Camera className="w-4 h-4" />}
            className="bg-sky-500 hover:bg-sky-600 text-slate-950 font-bold text-xs py-2.5 shadow-lg shadow-sky-900/40"
          >
            Profil Rasmini O‘zgartirish
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Side: Avatar Card */}
        <div className="bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-xl flex flex-col items-center justify-between text-center">
          <div className="space-y-4 w-full flex flex-col items-center">
            <div className="relative group cursor-pointer" onClick={() => setIsAvatarModalOpen(true)}>
              {avatarSrc ? (
                <img
                  src={avatarSrc}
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
