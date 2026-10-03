import React, { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, ShieldAlert } from 'lucide-react';
import { ui } from '../layout/admin/adminUi';
import {
  StaffMfaStatus,
  fetchStaffMfaStatus,
  getAssuranceLevel,
  isAdminMfaEnforced,
  setAdminMfaEnforced,
} from '../../lib/mfa';

/**
 * Staff 2FA overview and the "2FA mandatory for ADMIN" switch.
 *
 * The switch is enforced in the database, not here: set_admin_mfa_enforced()
 * refuses unless the caller's own session has passed 2FA, and refuses to turn
 * enforcement on while any ADMIN lacks a verified factor.
 */
export const AdminMfaPolicy: React.FC = () => {
  const [rows, setRows] = useState<StaffMfaStatus[] | null>(null);
  const [enforced, setEnforced] = useState(false);
  const [myLevel, setMyLevel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const [list, on, aal] = await Promise.all([fetchStaffMfaStatus(), isAdminMfaEnforced(), getAssuranceLevel()]);
    setRows(list);
    setEnforced(on);
    setMyLevel(aal.current);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggle = async () => {
    setError('');
    setBusy(true);
    const { error: err } = await setAdminMfaEnforced(!enforced);
    setBusy(false);
    if (err) return setError(err);
    await load();
  };

  const adminsWithout = (rows || []).filter((r) => r.role === 'ADMIN' && !r.has_totp).length;

  const canToggle = !(myLevel !== 'aal2' || (!enforced && adminsWithout > 0));

  return (
    <section className={`${ui.card} font-display text-[#0F1B3D]`}>
      <div className={ui.cardHeader}>
        <div className="flex items-center gap-3">
          <span
            className={`grid h-10 w-10 place-items-center rounded-xl ${
              enforced ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
            }`}
          >
            {enforced ? <ShieldCheck className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
          </span>
          <div>
            <h3 className={ui.cardTitle}>Ikki bosqichli tekshiruv (2FA)</h3>
            <p className={ui.cardSubtitle}>Xodimlar hisoblari himoyasi</p>
          </div>
        </div>
      </div>

      <div className="space-y-4 px-5 py-4">
        {error && (
          <div role="alert" className="rounded-xl border border-[#B3263A]/25 bg-[#FCEEF0] px-4 py-3 text-[14px] font-semibold text-[#9B1C2E]">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#F5F7FB] p-4 ring-1 ring-inset ring-[#E3E8F2]">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[15px] font-bold">ADMIN uchun 2FA majburiy</span>
              <span
                className={`inline-flex rounded-full px-2.5 py-0.5 text-[12px] font-semibold ring-1 ring-inset ${
                  enforced ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' : 'bg-white text-slate-600 ring-slate-300'
                }`}
              >
                {enforced ? 'YOQILGAN' : 'O‘CHIQ'}
              </span>
            </div>
            <p className="mt-1 text-[13px] leading-relaxed text-slate-600">
              {enforced
                ? 'Parol bilangina kirgan ADMIN sessiyasi ma’lumotlarni ko‘ra olmaydi.'
                : adminsWithout > 0
                ? `Yoqishdan oldin ${adminsWithout} ta ADMIN 2FA ni yoqishi kerak (Profil sahifasida).`
                : 'Barcha ADMINlarda 2FA bor - majburiy qilish mumkin.'}
            </p>
            {myLevel !== 'aal2' && (
              <p className="mt-1 text-[13px] font-medium text-amber-700">
                Bu sozlamani o‘zgartirish uchun o‘zingiz 2FA bilan kirgan bo‘lishingiz kerak.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={toggle}
            disabled={busy || !canToggle}
            className={enforced ? ui.dangerButton : ui.primaryButton}
          >
            {busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" aria-hidden="true" />}
            {enforced ? 'O‘chirish' : 'Majburiy qilish'}
          </button>
        </div>
      </div>

      <div className="overflow-x-auto border-t border-[#EDF1F7]">
        <table className="w-full text-left">
          <thead className="bg-[#F8FAFD]">
            <tr className="border-b border-[#EDF1F7]">
              <th className={ui.th}>Xodim</th>
              <th className={ui.th}>Rol</th>
              <th className={ui.th}>2FA</th>
              <th className={ui.th}>Zaxira kodlar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F4FA]">
            {rows === null && (
              <tr>
                <td className={`${ui.td} text-slate-500`} colSpan={4}>Yuklanmoqda…</td>
              </tr>
            )}
            {(rows || []).map((r) => (
              <tr key={r.user_id} className="hover:bg-[#F8FAFD]">
                <td className={ui.td}>
                  <div className="font-semibold">{r.full_name}</div>
                  <div className="text-[12px] text-slate-500">{r.email}</div>
                </td>
                <td className={`${ui.td} text-slate-600`}>{r.role}</td>
                <td className={ui.td}>
                  {r.has_totp ? (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                      Yoqilgan
                    </span>
                  ) : (
                    <span className={`inline-flex items-center gap-1.5 font-semibold ${r.role === 'ADMIN' ? 'text-[#B3263A]' : 'text-slate-400'}`}>
                      <span className={`h-2 w-2 rounded-full ${r.role === 'ADMIN' ? 'bg-[#B3263A]' : 'bg-slate-300'}`} aria-hidden="true" />
                      Yo‘q
                    </span>
                  )}
                </td>
                <td className={`${ui.td} tabular-nums text-slate-600`}>{r.has_totp ? r.backup_codes_left : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
