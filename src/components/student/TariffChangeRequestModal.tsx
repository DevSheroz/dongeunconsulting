import React, { useEffect, useMemo, useState } from 'react';
import { Modal } from '../common/Modal';
import { ui } from '../layout/admin/adminUi';
import { useCentralDataContext } from '../../contexts/CentralDataContext';
import { fetchTariffs, TariffCategory } from '../../lib/tariffs';
import { AlertCircle, CheckCircle2, Loader2, RefreshCw, Send } from 'lucide-react';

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

  const label = 'mb-1.5 block text-[13px] font-semibold text-[#0F1B3D]';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <span className="font-display inline-flex min-w-0 items-center gap-2.5 text-[15px] font-bold text-[#0F1B3D]">
          <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg bg-[#EEF2FC] text-[#1A47B8]">
            <RefreshCw className="h-4 w-4" />
          </span>
          <span className="truncate">Tarifni o‘zgartirish</span>
        </span>
      }
      maxWidth="md"
    >
      {submitted ? (
        <div className="de-swap font-display space-y-3 py-8 text-center text-[#0F1B3D]">
          <span className="de-pop mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-7 w-7" />
          </span>
          <h3 className="text-[17px] font-extrabold">So‘rov yuborildi</h3>
          <p className="mx-auto max-w-sm text-[13px] text-slate-500">
            Xodimlar ko‘rib chiqib tasdiqlagach, shartnoma summangiz avtomatik yangilanadi.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="font-display space-y-5 text-[#0F1B3D]">
          <div className="rounded-2xl bg-[#F5F7FB] px-4 py-3.5">
            <p className="text-[13px] text-slate-500">Hozirgi tarifingiz</p>
            <p className="mt-0.5 text-[15px] font-bold">{currentPackage || '-'}</p>
          </div>

          <div>
            <label htmlFor="tariff-new" className={label}>Yangi paket</label>
            {loading ? (
              <div className={`${ui.input} flex items-center gap-2 text-slate-400`}>
                <Loader2 className="h-4 w-4 animate-spin" />
                Paketlar yuklanmoqda…
              </div>
            ) : options.length === 0 ? (
              <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-[13px] font-medium text-amber-800 ring-1 ring-inset ring-amber-600/20">
                Tarif paketlari topilmadi. Konsultantingizga murojaat qiling.
              </p>
            ) : (
              <select
                id="tariff-new"
                value={selectedKey}
                onChange={(e) => setSelectedKey(e.target.value)}
                className={`${ui.input} cursor-pointer font-semibold`}
              >
                {categories.map((cat, catIdx) => (
                  <optgroup key={catIdx} label={stripNumber(cat.title)}>
                    {cat.items.map((item, itemIdx) => (
                      <option key={itemIdx} value={`${catIdx}:${itemIdx}`}>
                        {item.name} - {item.price}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            )}
          </div>

          <div>
            <label htmlFor="tariff-reason" className={label}>
              Izoh <span className="font-normal text-slate-400">(ixtiyoriy)</span>
            </label>
            <textarea
              id="tariff-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Masalan: viza ko‘magi bilan Premium paketga o‘tmoqchiman"
              className={`${ui.input} h-auto resize-none py-2.5`}
            />
          </div>

          <p className="flex items-start gap-2 text-[13px] text-slate-500">
            <AlertCircle className="mt-0.5 h-4 w-4 flex-shrink-0 text-slate-400" />
            Tasdiqlangandan so‘ng shartnoma summasi yangi paket narxiga o‘zgaradi.
          </p>

          <div className="flex justify-end gap-2 border-t border-[#EDF1F7] pt-4">
            <button type="button" onClick={onClose} className={`${ui.secondaryButton} h-10`}>
              Bekor qilish
            </button>
            <button type="submit" disabled={!selected} className={ui.primaryButton}>
              <Send className="h-4 w-4" />
              So‘rov yuborish
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};
