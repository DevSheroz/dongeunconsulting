import React, { useEffect, useState } from 'react';
import { Modal } from '../common/Modal';
import { initials, ui } from '../layout/admin/adminUi';
import { Student } from '../../types';
import { generateReceiptRef } from '../../utils/formatters';
import { CheckCircle2, CreditCard, DollarSign, Receipt } from 'lucide-react';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSavePayment: (paymentData: {
    student_id: string;
    student_name: string;
    amount: number;
    currency: string;
    payment_method: 'Naqd' | 'Bank O‘tkazmasi' | 'Karta' | 'Boshqa';
    status: 'To‘liq to‘langan' | 'Qisman to‘langan';
    receipt_ref: string;
    notes: string;
    payment_date: string;
  }) => void;
  studentId?: string;
  studentName?: string;
  student?: Student | null;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  onClose,
  onSavePayment,
  studentId,
  studentName,
  student,
}) => {
  const [amount, setAmount] = useState<number | ''>(600);
  const [paymentMethod, setPaymentMethod] = useState<'Naqd' | 'Bank O‘tkazmasi' | 'Karta' | 'Boshqa'>('Naqd');
  const [receiptRef, setReceiptRef] = useState(generateReceiptRef);
  const [notes, setNotes] = useState('To‘lov qabul qilindi');

  /**
   * Nothing here remounts between payments - the parents render PaymentModal
   * unconditionally and only toggle isOpen - so the form has to be cleared on
   * each open. Left alone, the second payment of a session reused the first
   * one's receipt reference and its amount.
   */
  useEffect(() => {
    if (!isOpen) return;
    setReceiptRef(generateReceiptRef());
    setAmount('');
    setPaymentMethod('Naqd');
    setNotes('To‘lov qabul qilindi');
  }, [isOpen]);

  // No made-up fallbacks: a payment must belong to a real student.
  const resolvedId = student?.id || studentId || '';
  const resolvedName = student?.full_name || studentName || 'Talaba';
  const resolvedCode = student?.student_code || '';
  const resolvedProgram = student?.program || '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvedId) {
      alert('Avval talabani tanlang.');
      return;
    }
    if (!amount || Number(amount) <= 0) {
      alert('Iltimos, to‘g‘ri to‘lov summasini kiriting!');
      return;
    }

    onSavePayment({
      student_id: resolvedId,
      student_name: resolvedName,
      amount: Number(amount),
      currency: 'USD',
      payment_method: paymentMethod,
      status: 'To‘liq to‘langan',
      receipt_ref: receiptRef,
      notes,
      payment_date: new Date().toISOString(),
    });

    onClose();
  };

  const METHODS: { value: typeof paymentMethod; label: string }[] = [
    { value: 'Naqd', label: 'Naqd' },
    { value: 'Karta', label: 'Karta / terminal' },
    { value: 'Bank O‘tkazmasi', label: 'Bank o‘tkazmasi' },
    { value: 'Boshqa', label: 'Boshqa' },
  ];
  const label = 'mb-1.5 block text-[13px] font-semibold text-[#0F1B3D]';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <span className="font-display inline-flex min-w-0 items-center gap-2.5 text-[15px] font-bold text-[#0F1B3D]">
          <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
            <CreditCard className="h-4 w-4" />
          </span>
          <span className="truncate">To‘lov qabul qilish</span>
        </span>
      }
      maxWidth="lg"
    >
      <form onSubmit={handleSubmit} className="font-display space-y-4 text-[#0F1B3D]">
        <div className="flex items-center gap-3 rounded-2xl bg-[#F5F7FB] px-4 py-3">
          <span className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-full bg-[#1A47B8] text-[13px] font-bold text-white">
            {initials(resolvedName)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-bold">{resolvedName}</p>
            <p className="truncate text-[13px] text-slate-500">{[resolvedCode, resolvedProgram].filter(Boolean).join(', ')}</p>
          </div>
        </div>

        <div>
          <label htmlFor="pay-amount" className={label}>Summa (USD)</label>
          <div className="relative">
            <DollarSign className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-emerald-600" />
            <input
              id="pay-amount"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              required
              autoFocus
              value={amount}
              onChange={(e) => setAmount(e.target.value ? Number(e.target.value) : '')}
              placeholder="600"
              className={`${ui.input} h-12 pl-10 text-[18px] font-bold tabular-nums`}
            />
          </div>
        </div>

        <div>
          <span className={label}>To‘lov usuli</span>
          <div role="radiogroup" aria-label="To‘lov usuli" className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {METHODS.map((m) => {
              const active = paymentMethod === m.value;
              return (
                <button
                  key={m.value}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setPaymentMethod(m.value)}
                  className={`inline-flex h-10 cursor-pointer items-center justify-center whitespace-nowrap rounded-xl px-2 text-[13px] font-semibold transition-colors active:scale-[0.97] ${
                    active ? 'bg-[#0F1B3D] text-white' : 'bg-white text-slate-600 ring-1 ring-inset ring-[#D8E0EF] hover:ring-[#1A47B8]'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="pay-ref" className={label}>Kvitansiya raqami</label>
          <div className="relative">
            <Receipt className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input id="pay-ref" required value={receiptRef} onChange={(e) => setReceiptRef(e.target.value)} className={`${ui.input} pl-9 font-mono`} />
          </div>
        </div>

        <div>
          <label htmlFor="pay-notes" className={label}>
            Izoh <span className="font-normal text-slate-400">(ixtiyoriy)</span>
          </label>
          <textarea
            id="pay-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Masalan: 1-qism, 50% to‘lov"
            className={`${ui.input} h-auto py-2.5`}
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-[#EDF1F7] pt-4">
          <button type="button" onClick={onClose} className={`${ui.secondaryButton} h-10`}>
            Bekor qilish
          </button>
          <button
            type="submit"
            className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-emerald-600 px-4 text-[14px] font-bold text-white transition-[background-color,transform] duration-150 hover:bg-emerald-700 active:scale-[0.97] focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-600/30"
          >
            <CheckCircle2 className="h-4 w-4" />
            To‘lovni saqlash
          </button>
        </div>
      </form>
    </Modal>
  );
};
