import React, { useEffect, useMemo, useState } from 'react';
import { Modal } from '../common/Modal';
import { Button } from '../common/Button';
import { useCentralDataContext } from '../../contexts/CentralDataContext';
import { fetchTariffs, TariffCategory } from '../../lib/tariffs';
import { AlertCircle, CheckCircle2, RefreshCw, Send } from 'lucide-react';

/**
 * TARIFF CHANGE REQUEST
 *
 * The package list is read from public.tariff_packages, the same catalogue the
 * consultants quote from and the tariff matrix edits. It used to be a 16-entry
 * array hardcoded in this file, which had drifted from the real catalogue: the
 * $3,000 "Standart+ Paket" exists in four categories but the array carried it
 * only under Electron Viza, so a student could not request it for Kasbiy
 * Ta'lim, Bakalavr or Magistratura. A price edited in the matrix never reached
 * this dropdown either.
 */

/** "$3,000" -> 3000. "Kelishiladi" carries no figure, so it settles at 0. */
const toNumeric = (price: string): number => {
  const digits = (price || '').replace(/[^0-9.]/g, '');
  const value = parseFloat(digits);
  return Number.isFinite(value) ? value : 0;
};

/** Category titles are stored numbered ("4. KASBIY TA'LIM …") for ordering. */
const stripNumber = (title: string): string => title.replace(/^\s*\d+\.\s*/, '');

interface TariffChangeRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentId: string;
  studentName: string;
  currentPackage: string;
}

export const TariffChangeRequestModal: React.FC<TariffChangeRequestModalProps> = ({
  isOpen,
  onClose,
  studentId,
  studentName,
  currentPackage,
}) => {
  const { submitTariffChangeRequest } = useCentralDataContext();

  const [categories, setCategories] = useState<TariffCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedKey, setSelectedKey] = useState('');
  const [reason, setReason] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoading(true);
    (async () => {
      const data = await fetchTariffs();
      if (cancelled) return;
      setCategories(data);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  /**
   * Package names repeat across categories - six categories each offer a
   * "Standard Paket" - so the option value is the position, not the name.
   * Selecting by name would always resolve to the first match.
   */
  const options = useMemo(
    () =>
      categories.flatMap((cat, catIdx) =>
        cat.items.map((item, itemIdx) => ({
          key: `${catIdx}:${itemIdx}`,
          category: stripNumber(cat.title),
          label: `${item.name} - ${item.price}`,
          fullName: `${stripNumber(cat.title)} - ${item.name}`,
          price: item.price,
          numeric: toNumeric(item.price),
        }))
      ),
    [categories]
  );

  useEffect(() => {
    if (!selectedKey && options.length > 0) setSelectedKey(options[0].key);
  }, [options, selectedKey]);

  const selected = options.find((o) => o.key === selectedKey) || null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    submitTariffChangeRequest(
      studentId,
      studentName,
      currentPackage,
      selected.fullName,
      selected.price,
      selected.numeric,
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
      title={<><RefreshCw className="w-4 h-4 text-dongeun-royal flex-shrink-0" /> TARIF PAKETINI O‘ZGARTIRISH SO‘ROVI</>}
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
                O‘tmoqchi Bo‘lgan Yangi Paketni Tanlang:
              </label>

              {loading ? (
                <div className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-slate-400 font-bold">
                  Paketlar yuklanmoqda…
                </div>
              ) : options.length === 0 ? (
                <div className="w-full rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-amber-800 font-bold">
                  Tarif paketlari topilmadi. Konsultantingizga murojaat qiling.
                </div>
              ) : (
                <select
                  value={selectedKey}
                  onChange={(e) => setSelectedKey(e.target.value)}
                  className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2.5 font-bold text-slate-900 focus:outline-none focus:border-dongeun-royal"
                >
                  {categories.map((cat, catIdx) => (
                    <optgroup key={catIdx} label={cat.title} className="font-bold text-slate-900 bg-slate-100">
                      {cat.items.map((item, itemIdx) => (
                        <option
                          key={itemIdx}
                          value={`${catIdx}:${itemIdx}`}
                          className="font-medium bg-white text-slate-800"
                        >
                          {item.name} - {item.price}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              )}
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
            <Button variant="primary" type="submit" disabled={!selected} icon={<Send className="w-4 h-4" />}>
              So‘rovni Yuborish
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
};
