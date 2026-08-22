import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { useCentralDataContext } from '../../contexts/CentralDataContext';
import { Award, Sparkles, Send, CheckCircle2, AlertCircle } from 'lucide-react';

interface TariffChangeRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentId: string;
  studentName: string;
  currentPackage: string;
}

const ALL_OFFICIAL_PACKAGES = [
  // 1. TIL KURSI — TOPIKSIZ
  { category: '1. TIL KURSI — TOPIKSIZ', name: 'Til Kursi (TOPIKSIZ) — Premium Paket', price: '$10,500', numeric: 10500 },
  { category: '1. TIL KURSI — TOPIKSIZ', name: 'Til Kursi (TOPIKSIZ) — Standard Paket', price: '$1,800', numeric: 1800 },
  
  // 2. TIL KURSI — TOPIK 1
  { category: '2. TIL KURSI — TOPIK 1', name: 'Til Kursi (TOPIK 1) — Premium Paket', price: '$10,500', numeric: 10500 },
  { category: '2. TIL KURSI — TOPIK 1', name: 'Til Kursi (TOPIK 1) — Standard Paket', price: '$1,800', numeric: 1800 },
  
  // 3. KASBIY TA’LIM — TOPIK 2 / IELTS 5.5
  { category: '3. KASBIY TA’LIM — TOPIK 2 / IELTS 5.5', name: 'Kasbiy Ta’lim — Premium Paket', price: '$5,000', numeric: 5000 },
  { category: '3. KASBIY TA’LIM — TOPIK 2 / IELTS 5.5', name: 'Kasbiy Ta’lim — Standard Paket', price: '$1,200', numeric: 1200 },
  { category: '3. KASBIY TA’LIM — TOPIK 2 / IELTS 5.5', name: 'Kasbiy Ta’lim — Econom Paket', price: '$400', numeric: 400 },
  
  // 4. KASBIY TA’LIM ELECTRON VIZA — TOPIK 3 / IELTS 5.5
  { category: '4. KASBIY TA’LIM ELECTRON VIZA', name: 'Electron Viza — Premium Paket', price: '$5,500', numeric: 5500 },
  { category: '4. KASBIY TA’LIM ELECTRON VIZA', name: 'Electron Viza — Standart+ Paket', price: '$3,000', numeric: 3000 },
  { category: '4. KASBIY TA’LIM ELECTRON VIZA', name: 'Electron Viza — Standard Paket', price: '$1,500', numeric: 1500 },
  
  // 5. BAKALAVR — TOPIK 3 / IELTS 5.5
  { category: '5. BAKALAVR — TOPIK 3 / IELTS 5.5', name: 'Bakalavr — Premium Paket', price: 'Kelishiladi', numeric: 0 },
  { category: '5. BAKALAVR — TOPIK 3 / IELTS 5.5', name: 'Bakalavr — Standard Paket', price: '$1,200', numeric: 1200 },
  { category: '5. BAKALAVR — TOPIK 3 / IELTS 5.5', name: 'Bakalavr — Econom Paket', price: '$400', numeric: 400 },
  
  // 6. MAGISTRATURA — TOPIK 3 / IELTS 5.5
  { category: '6. MAGISTRATURA — TOPIK 3 / IELTS 5.5', name: 'Magistratura — Premium Paket', price: 'Kelishiladi', numeric: 0 },
  { category: '6. MAGISTRATURA — TOPIK 3 / IELTS 5.5', name: 'Magistratura — Standard Paket', price: '$1,200', numeric: 1200 },
  { category: '6. MAGISTRATURA — TOPIK 3 / IELTS 5.5', name: 'Magistratura — Econom Paket', price: '$400', numeric: 400 },
];

export const TariffChangeRequestModal: React.FC<TariffChangeRequestModalProps> = ({
  isOpen,
  onClose,
  studentId,
  studentName,
  currentPackage,
}) => {
  const { submitTariffChangeRequest } = useCentralDataContext();

  const [selectedPackage, setSelectedPackage] = useState(ALL_OFFICIAL_PACKAGES[0]);
  const [reason, setReason] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const categories = Array.from(new Set(ALL_OFFICIAL_PACKAGES.map((p) => p.category)));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitTariffChangeRequest(
      studentId,
      studentName,
      currentPackage,
      selectedPackage.name,
      selectedPackage.price,
      selectedPackage.numeric,
      reason
    );
    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      onClose();
    }, 2000);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="🔄 TARIF PAKETINI O‘ZGARTIRISH SO‘ROVI"
      maxWidth="md"
    >
      {submitted ? (
        <div className="py-8 text-center space-y-3">
          <div className="mx-auto w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h3 className="text-base font-black text-slate-900">So‘rovingiz Muvaffaqiyatli Yuborildi!</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Barcha xodimlar va konsultantlarga xabar yuborildi. Ular ko‘rib chiqib tasdiqlagach, shartnoma balansingiz avtomatik yangilanadi.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 text-xs text-slate-800">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
            <div>
              <span className="text-[10px] text-slate-400 font-bold uppercase">Hozirgi Tarifingiz:</span>
              <div className="font-extrabold text-dongeun-royal text-sm mt-0.5">{currentPackage}</div>
            </div>

            <div className="border-t border-slate-200 pt-3">
              <label className="block text-[11px] font-extrabold text-slate-900 uppercase mb-1.5">
                O‘tmoqchi Bo‘lgan Yangi Paketni Tanlang (Barcha 6 Ta Toifa):
              </label>
              <select
                value={selectedPackage.name}
                onChange={(e) => {
                  const found = ALL_OFFICIAL_PACKAGES.find((p) => p.name === e.target.value);
                  if (found) setSelectedPackage(found);
                }}
                className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2.5 font-bold text-slate-900 focus:outline-none focus:border-dongeun-royal"
              >
                {categories.map((cat, catIdx) => (
                  <optgroup key={catIdx} label={cat} className="font-bold text-slate-900 bg-slate-100">
                    {ALL_OFFICIAL_PACKAGES.filter((p) => p.category === cat).map((pkg, pkgIdx) => (
                      <option key={pkgIdx} value={pkg.name} className="font-medium bg-white text-slate-800">
                        {pkg.name} — {pkg.price}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Izoh / Sababi (Ixtiyoriy):
              </label>
              <textarea
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Masalan: Viza ko‘magi bilan birga Premium paketga o‘tmoqchiman..."
                className="w-full text-xs rounded-lg border border-slate-300 p-2 text-slate-900 focus:outline-none focus:border-dongeun-royal"
              />
            </div>
          </div>

          <div className="bg-amber-50 p-3 rounded-xl border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
            <span>
              So‘rov yuborilgach, xodimlar va konsultantlar ko‘rib chiqib tasdiqlaydi. Tasdiqlangandan so‘ng shartnoma summasi avtomatik o‘zgaradi.
            </span>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button variant="outline" type="button" onClick={onClose}>
              Bekor qilish
            </Button>
            <Button variant="primary" type="submit" icon={<Send className="w-4 h-4" />}>
              So‘rovni Yuborish
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
};
