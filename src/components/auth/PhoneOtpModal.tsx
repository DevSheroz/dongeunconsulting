import React, { useState, useEffect, useRef } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { ShieldCheck, Phone, RefreshCw, AlertCircle, CheckCircle2, Lock } from 'lucide-react';

interface PhoneOtpModalProps {
  isOpen: boolean;
  onClose: () => void;
  phone: string;
  onVerify: (otpCode: string) => Promise<{ success: boolean; error?: string }>;
  onResendOtp: () => Promise<{ success: boolean; message?: string }>;
}

export const PhoneOtpModal: React.FC<PhoneOtpModalProps> = ({
  isOpen,
  onClose,
  phone,
  onVerify,
  onResendOtp,
}) => {
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(60);
  const [expireCountdown, setExpireCountdown] = useState(300); // 5 minutes
  const [attemptsLeft, setAttemptsLeft] = useState(3);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (isOpen) {
      setDigits(['', '', '', '', '', '']);
      setErrorMsg(null);
      setSuccessMsg(null);
      setResendCooldown(60);
      setExpireCountdown(300);
      setAttemptsLeft(3);

      setTimeout(() => {
        if (inputRefs.current[0]) inputRefs.current[0].focus();
      }, 100);
    }
  }, [isOpen]);

  useEffect(() => {
    let timer: any = null;
    if (isOpen && resendCooldown > 0) {
      timer = setInterval(() => {
        setResendCooldown((prev) => Math.max(0, prev - 1));
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isOpen, resendCooldown]);

  useEffect(() => {
    let expTimer: any = null;
    if (isOpen && expireCountdown > 0) {
      expTimer = setInterval(() => {
        setExpireCountdown((prev) => Math.max(0, prev - 1));
      }, 1000);
    }
    return () => {
      if (expTimer) clearInterval(expTimer);
    };
  }, [isOpen, expireCountdown]);

  const handleDigitChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, '').slice(-1);
    const newDigits = [...digits];
    newDigits[index] = clean;
    setDigits(newDigits);
    setErrorMsg(null);

    if (clean && index < 5 && inputRefs.current[index + 1]) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length > 0) {
      const newDigits = ['', '', '', '', '', ''];
      for (let i = 0; i < pasted.length; i++) {
        newDigits[i] = pasted[i];
      }
      setDigits(newDigits);
      const focusIndex = Math.min(pasted.length, 5);
      inputRefs.current[focusIndex]?.focus();
    }
  };

  const handleVerifySubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (expireCountdown <= 0) {
      setErrorMsg('SMS kodingiz amal qilish muddati tugagan (5 daqiqa). Qayta yuborish tugmasini bosing!');
      return;
    }

    if (attemptsLeft <= 0) {
      setErrorMsg('Maksimal 3 ta noto‘g‘ri urinishdan so‘ng bloklandingiz. SMS kodni qayta yuboring!');
      return;
    }

    const code = digits.join('');
    if (code.length < 6) {
      setErrorMsg('Iltimos, 6 xonali SMS kodni to‘liq kiriting!');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await onVerify(code);
      if (res.success) {
        setSuccessMsg('Telefon raqamingiz muvaffaqiyatli tasdiqlandi! CRMga kirish ruxsat berildi.');
        setTimeout(() => {
          onClose();
        }, 1200);
      } else {
        const nextAttempts = attemptsLeft - 1;
        setAttemptsLeft(nextAttempts);
        setErrorMsg(res.error || `Kiritilgan SMS kod noto‘g‘ri! (Qolgan urinishlar: ${nextAttempts} ta)`);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Verification xatoligi yuz berdi');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendCooldown > 0) return;

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const res = await onResendOtp();
      if (res.success) {
        setSuccessMsg('Yangi 6 xonali SMS OTP kod telefoningizga qayta yuborildi!');
        setResendCooldown(60);
        setExpireCountdown(300);
        setAttemptsLeft(3);
        setDigits(['', '', '', '', '', '']);
        if (inputRefs.current[0]) inputRefs.current[0].focus();
      } else {
        setErrorMsg(res.message || 'SMS kod yuborishda xatolik yuz berdi');
      }
    } catch (err: any) {
      setErrorMsg('SMS kod yuborishda kutilmagan xatolik');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!loading) onClose();
      }}
      title="📱 TELEFON RAQAMINI SMS OTP BILAN TASDIQLASH"
      maxWidth="md"
    >
      <div className="space-y-5 text-xs text-slate-800 p-1">
        {/* Top Info Banner */}
        <div className="bg-slate-900 text-white p-4 rounded-xl border border-slate-800 flex items-start gap-3 shadow-md">
          <div className="p-2.5 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-400/30 flex-shrink-0">
            <Phone className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Tasdiqlanayotgan Telefon Raqam</div>
            <div className="text-base font-black text-amber-300 mt-0.5 tracking-wide">{phone || '+998 (90) 123-45-67'}</div>
            <p className="text-[11px] text-slate-300 mt-1">
              Administrator tomonidan ushbu raqamga 6 xonali maxsus SMS tasdiqlash kodi yuborildi. CRMga kirish uchun kodingizni kiriting.
            </p>
          </div>
        </div>

        {/* Error Alert Banner */}
        {errorMsg && (
          <div className="bg-rose-50 border-l-4 border-rose-500 p-3 rounded-r-xl flex items-center gap-2.5 text-rose-800 font-semibold shadow-xs">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Success Alert Banner */}
        {successMsg && (
          <div className="bg-emerald-50 border-l-4 border-emerald-500 p-3 rounded-r-xl flex items-center gap-2.5 text-emerald-800 font-semibold shadow-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* 6-Digit OTP Inputs */}
        <form onSubmit={handleVerifySubmit} className="space-y-4">
          <div className="flex items-center justify-center gap-2 sm:gap-3 py-2">
            {digits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => (inputRefs.current[idx] = el)}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleDigitChange(idx, e.target.value)}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                onPaste={handlePaste}
                className="w-10 h-12 sm:w-12 sm:h-14 text-center font-black text-lg sm:text-xl rounded-xl border-2 border-slate-300 bg-white text-slate-900 shadow-sm focus:border-dongeun-royal focus:ring-2 focus:ring-dongeun-royal/20 focus:outline-none transition-all"
              />
            ))}
          </div>

          {/* Timers & Attempts Counter */}
          <div className="flex items-center justify-between bg-slate-50 p-3 rounded-xl border border-slate-200 text-[11px] font-bold text-slate-600">
            <div className="flex items-center gap-1.5 text-slate-700">
              <Lock className="w-3.5 h-3.5 text-amber-500" />
              <span>Amal qilish muddati: <b className="text-amber-600">{formatTime(expireCountdown)}</b></span>
            </div>
            <div className="text-slate-500">
              Qolgan urinishlar: <b className={attemptsLeft <= 1 ? 'text-rose-600 font-black' : 'text-slate-800'}>{attemptsLeft} / 3</b>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-2">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={loading || digits.join('').length < 6 || expireCountdown <= 0}
              icon={<ShieldCheck className="w-4 h-4" />}
              className="w-full bg-dongeun-royal hover:bg-dongeun-navy text-white font-black text-xs uppercase tracking-wider py-3 rounded-xl shadow-md"
            >
              {loading ? 'Tekshirilmoqda...' : 'Kod va Raqamni Tasdiqlash 🚀'}
            </Button>

            <button
              type="button"
              disabled={resendCooldown > 0 || loading}
              onClick={handleResend}
              className={`w-full sm:w-auto flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl border font-bold text-xs whitespace-nowrap transition-all ${
                resendCooldown > 0
                  ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                  : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50 hover:border-slate-400 cursor-pointer shadow-xs'
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${resendCooldown > 0 ? '' : 'text-dongeun-royal'}`} />
              <span>{resendCooldown > 0 ? `Qayta yuborish (${resendCooldown}s)` : 'SMS Kodni Qayta Yuborish'}</span>
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
};
