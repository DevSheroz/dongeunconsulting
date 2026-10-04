import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Copy, Download, KeyRound, ShieldCheck, ShieldOff } from 'lucide-react';
import { Button } from '../common/Button';
import { useAuth } from '../../contexts/AuthContext';
import {
  TotpEnrollment,
  TotpFactor,
  backupCodesRemaining,
  generateBackupCodes,
  isAdminMfaEnforced,
  listTotpFactors,
  removeTotpFactor,
  startTotpEnrollment,
  verifyTotp,
} from '../../lib/mfa';

/**
 * Enrol / manage TOTP two-factor authentication and backup codes.
 *
 * Used on the profile page and on /setup-2fa, where an ADMIN is sent while
 * enforcement is on and their session has not passed 2FA.
 */
export const TwoFactorSetup: React.FC<{ onEnrolled?: () => void }> = ({ onEnrolled }) => {
  const { user, refreshMfaState } = useAuth();
  const [factors, setFactors] = useState<TotpFactor[] | null>(null);
  const [enrollment, setEnrollment] = useState<TotpEnrollment | null>(null);
  const [code, setCode] = useState('');
  const [codes, setCodes] = useState<string[] | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [locked, setLocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const verified = (factors || []).find((f) => f.status === 'verified');

  const reload = useCallback(async () => {
    const list = await listTotpFactors();
    setFactors(list);
    if (list.some((f) => f.status === 'verified')) setRemaining(await backupCodesRemaining());
    setLocked(user?.role === 'ADMIN' && (await isAdminMfaEnforced()));
  }, [user?.role]);

  useEffect(() => {
    reload();
  }, [reload]);

  const begin = async () => {
    setError('');
    setBusy(true);
    const { data, error: err } = await startTotpEnrollment();
    setBusy(false);
    if (err || !data) return setError(err || 'Xatolik');
    setEnrollment(data);
    setCode('');
  };

  const confirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollment) return;
    setError('');
    setBusy(true);
    const { error: err } = await verifyTotp(enrollment.factorId, code);
    if (err) {
      setBusy(false);
      return setError(err);
    }
    // The session is aal2 now, which generating backup codes requires.
    const gen = await generateBackupCodes();
    setBusy(false);
    setEnrollment(null);
    if (gen.codes) setCodes(gen.codes);
    else setError(`2FA yoqildi, lekin zaxira kodlar yaratilmadi: ${gen.error}`);
    // Before refreshMfaState(): /setup-2fa must learn it should stay put before
    // mfaSetupRequired flips and would otherwise redirect it.
    onEnrolled?.();
    await reload();
    await refreshMfaState();
  };

  const regenerate = async () => {
    setError('');
    setBusy(true);
    const gen = await generateBackupCodes();
    setBusy(false);
    if (gen.codes) {
      setCodes(gen.codes);
      setRemaining(gen.codes.length);
    } else setError(gen.error || 'Xatolik');
  };

  const disable = async () => {
    if (!verified) return;
    if (!window.confirm('2FA ni o‘chirasizmi? Hisobingiz faqat parol bilan himoyalanadi.')) return;
    setError('');
    setBusy(true);
    const { error: err } = await removeTotpFactor(verified.id);
    setBusy(false);
    if (err) return setError(err);
    setCodes(null);
    await reload();
    await refreshMfaState();
  };

  const codesText = (codes || []).join('\n');
  const copyCodes = () => navigator.clipboard?.writeText(codesText);
  const downloadCodes = () => {
    const blob = new Blob(
      [`DONG-EUN CONSULTING - 2FA zaxira kodlari\n${user?.email || ''}\n\n${codesText}\n\nHar bir kod bir marta ishlaydi.\n`],
      { type: 'text/plain' }
    );
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'dongeun-2fa-zaxira-kodlar.txt';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-3 text-xs text-slate-800">
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 font-bold text-red-600">{error}</div>
      )}

      {codes && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-3">
          <p className="font-bold text-amber-900">
            Zaxira kodlaringiz. Ularni hozir saqlang - qayta ko‘rsatilmaydi. Telefoningizni yo‘qotsangiz, har bir kod
            bilan bir marta kirish mumkin.
          </p>
          <div className="grid grid-cols-2 gap-2 font-mono text-sm font-bold text-slate-900">
            {codes.map((c) => (
              <div key={c} className="rounded-lg bg-white border border-amber-200 px-3 py-1.5 text-center">
                {c}
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" onClick={copyCodes} icon={<Copy className="w-3.5 h-3.5" />}>
              Nusxa olish
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={downloadCodes} icon={<Download className="w-3.5 h-3.5" />}>
              Yuklab olish
            </Button>
            <Button type="button" size="sm" variant="primary" onClick={() => setCodes(null)} icon={<CheckCircle2 className="w-3.5 h-3.5" />}>
              Saqladim
            </Button>
          </div>
        </div>
      )}

      {factors === null && <p className="text-slate-500">Yuklanmoqda…</p>}

      {factors !== null && verified && !enrollment && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 font-bold text-emerald-700">
            <ShieldCheck className="w-4 h-4" />
            <span>2FA yoqilgan (authenticator ilova)</span>
          </div>
          {remaining !== null && (
            <p className="text-slate-600">
              Ishlatilmagan zaxira kodlar: <b>{remaining}</b>
              {remaining <= 3 && ' - yangilarini yarating.'}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" isLoading={busy} onClick={regenerate} icon={<KeyRound className="w-3.5 h-3.5" />}>
              Yangi zaxira kodlar
            </Button>
            {!locked && (
              <Button type="button" size="sm" variant="danger" isLoading={busy} onClick={disable} icon={<ShieldOff className="w-3.5 h-3.5" />}>
                2FA ni o‘chirish
              </Button>
            )}
          </div>
          {locked && <p className="text-[11px] text-slate-500">ADMIN uchun 2FA majburiy - o‘chirib bo‘lmaydi.</p>}
        </div>
      )}

      {factors !== null && !verified && !enrollment && (
        <div className="space-y-3">
          <p className="text-slate-600">
            Parolga qo‘shimcha ravishda Google Authenticator, Microsoft Authenticator yoki shunga o‘xshash ilovadagi
            6 xonali kod so‘raladi.
          </p>
          <Button type="button" size="sm" variant="primary" isLoading={busy} onClick={begin} icon={<ShieldCheck className="w-3.5 h-3.5" />}>
            2FA ni yoqish
          </Button>
        </div>
      )}

      {enrollment && (
        <form onSubmit={confirm} className="space-y-3">
          <p className="font-semibold">1. Authenticator ilovada QR kodni skanerlang:</p>
          <div className="flex justify-center">
            <img src={enrollment.qrCode} alt="2FA QR kod" className="w-44 h-44 bg-[#fff] rounded-xl border border-slate-200 p-2" />
          </div>
          <p className="text-slate-500">
            Skanerlab bo‘lmasa, kalitni qo‘lda kiriting:{' '}
            <code className="font-mono font-bold text-slate-800 break-all select-all">{enrollment.secret}</code>
          </p>
          <p className="font-semibold">2. Ilova ko‘rsatgan 6 xonali kodni kiriting:</p>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="123456"
            className="w-full text-center tracking-[0.4em] text-base rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-bold font-mono focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-500/20"
          />
          <div className="flex gap-2">
            <Button type="submit" size="sm" variant="primary" isLoading={busy}>
              Tasdiqlash
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setEnrollment(null)}>
              Bekor qilish
            </Button>
          </div>
        </form>
      )}
    </div>
  );
};
