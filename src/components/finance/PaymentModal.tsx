import React, { useEffect, useState } from 'react';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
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

  const resolvedId = student?.id || studentId || 's-201';
  const resolvedName = student?.full_name || studentName || 'Talaba';
  const resolvedCode = student?.student_code || 'DE-2026';
  const resolvedProgram = student?.program || 'BAKALAVR';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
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

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={<><CreditCard className="w-4 h-4 text-dongeun-royal flex-shrink-0" /> To‘lov Qabul Qilish - {resolvedName}</>}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs text-slate-800">
        {/* Student Code & Program Card */}
        <div className="bg-slate-900 text-white p-4 rounded-xl border border-slate-800 flex items-center justify-between">
          <div>
            <div className="text-[10px] text-sky-400 font-bold uppercase tracking-wider">
              Talaba kodi: {resolvedCode}
            </div>
            <h4 className="text-sm font-black text-white mt-0.5">{resolvedName}</h4>
            <p className="text-[11px] text-slate-300 mt-0.5">{resolvedProgram}</p>
          </div>
          <div className="bg-emerald-500/20 text-emerald-300 font-extrabold px-3 py-1 rounded-full border border-emerald-500/40 text-xs">
            Konsultant Kassasi
          </div>
        </div>

        {/* Amount Input */}
        <Input
          label="Qabul Qilingan Summa ($ USD)"
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value ? Number(e.target.value) : '')}
          placeholder="600"
          icon={<DollarSign className="w-4 h-4 text-emerald-600" />}
          required
          className="font-black text-sm text-emerald-700 bg-white"
        />

        {/* Payment Method Select */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
            To‘lov Usuli
          </label>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value as any)}
            className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2.5 text-slate-900 font-semibold focus:border-dongeun-royal focus:outline-none"
          >
            <option value="Naqd">Naqd Pul (Kassa)</option>
            <option value="Bank O‘tkazmasi">Bank O‘tkazmasi (Rasmiy)</option>
            <option value="Karta">Terminal / Bank Kartasi</option>
            <option value="Boshqa">Boshqa To‘lov Usuli</option>
          </select>
        </div>

        {/* Receipt Ref */}
        <Input
          label="Kvitansiya / Chek Raqami"
          value={receiptRef}
          onChange={(e) => setReceiptRef(e.target.value)}
          icon={<Receipt className="w-4 h-4 text-slate-400" />}
          className="font-mono"
          required
        />

        {/* Notes */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
            Qo‘shimcha Izoh (Kassa Izohi)
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="1-qism 50% to‘lov topshirildi..."
            className="w-full text-xs rounded-lg border border-slate-300 p-2 text-slate-900 focus:border-dongeun-royal focus:outline-none"
          />
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <span className="text-[10px] text-slate-400 font-semibold italic">
            To‘lov markaziy Supabase bazasiga avtomatik sinxronlanadi.
          </span>
          <div className="flex gap-2">
            <Button variant="outline" type="button" onClick={onClose}>
              Bekor qilish
            </Button>
            <Button variant="success" type="submit" icon={<CheckCircle2 className="w-4 h-4" />}>
              To‘lovni Saqlash
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
