import React, { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, ShieldAlert } from 'lucide-react';
import { Button } from '../common/Button';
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

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4 text-xs text-slate-800">
      <div className="flex items-center gap-2 font-extrabold uppercase text-slate-800">
        {enforced ? <ShieldCheck className="w-4 h-4 text-emerald-600" /> : <ShieldAlert className="w-4 h-4 text-amber-500" />}
        <span>Ikki bosqichli tekshiruv (2FA)</span>
      </div>

      {error && <div className="rounded-xl border border-red-300 bg-red-50 p-3 font-bold text-red-700">{error}</div>}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
        <div>
          <div className="font-bold">ADMIN uchun 2FA majburiy: {enforced ? 'YOQILGAN' : 'O‘CHIQ'}</div>
          <div className="text-slate-500 mt-0.5">
            {enforced
              ? 'Parol bilangina kirgan ADMIN sessiyasi ma’lumotlarni ko‘ra olmaydi.'
              : adminsWithout > 0
              ? `Yoqishdan oldin ${adminsWithout} ta ADMIN 2FA ni yoqishi kerak (Profil sahifasida).`
              : 'Barcha ADMINlarda 2FA bor — majburiy qilish mumkin.'}
          </div>
          {myLevel !== 'aal2' && (
            <div className="text-amber-700 mt-0.5">
              Bu sozlamani o‘zgartirish uchun o‘zingiz 2FA bilan kirgan bo‘lishingiz kerak.
            </div>
          )}
        </div>
        <Button
          size="sm"
          variant={enforced ? 'danger' : 'primary'}
          isLoading={busy}
          disabled={myLevel !== 'aal2' || (!enforced && adminsWithout > 0)}
          onClick={toggle}
        >
          {enforced ? 'O‘chirish' : 'Majburiy qilish'}
        </Button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase text-slate-500">
            <tr>
              <th className="p-2">Xodim</th>
              <th className="p-2">Rol</th>
              <th className="p-2">2FA</th>
              <th className="p-2">Zaxira kodlar</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows === null && (
              <tr>
                <td className="p-2 text-slate-500" colSpan={4}>Yuklanmoqda…</td>
              </tr>
            )}
            {(rows || []).map((r) => (
              <tr key={r.user_id}>
                <td className="p-2">
                  <div className="font-bold">{r.full_name}</div>
                  <div className="text-slate-500">{r.email}</div>
                </td>
                <td className="p-2">{r.role}</td>
                <td className="p-2">
                  {r.has_totp ? (
                    <span className="font-bold text-emerald-700">Yoqilgan</span>
                  ) : (
                    <span className={`font-bold ${r.role === 'ADMIN' ? 'text-red-600' : 'text-slate-400'}`}>Yo‘q</span>
                  )}
                </td>
                <td className="p-2">{r.has_totp ? r.backup_codes_left : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
