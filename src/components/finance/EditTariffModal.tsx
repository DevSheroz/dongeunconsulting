import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { ArrowDown, ArrowUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { ui } from '../layout/admin/adminUi';

export interface EditableTariff {
  categoryIndex: number;
  itemIndex: number;
  categoryTitle: string;
  name: string;
  price: string;
  badge?: string;
  includes: string[];
}

interface EditTariffModalProps {
  isOpen: boolean;
  onClose: () => void;
  tariff?: EditableTariff | null;
  onSave: (categoryIndex: number, itemIndex: number, updated: { name: string; price: string; badge?: string; includes: string[] }) => void;
}

const label = 'mb-1.5 block text-[13px] font-semibold text-[#0F1B3D]';

export const EditTariffModal: React.FC<EditTariffModalProps> = ({
  isOpen,
  onClose,
  tariff,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [badge, setBadge] = useState('');
  const [includes, setIncludes] = useState<string[]>([]);
  const [newIncludeText, setNewIncludeText] = useState('');

  useEffect(() => {
    if (tariff) {
      setName(tariff.name || '');
      setPrice(tariff.price || '');
      setBadge(tariff.badge || '');
      setIncludes(Array.isArray(tariff.includes) ? [...tariff.includes] : []);
      setNewIncludeText('');
    }
  }, [tariff]);

  if (!tariff) return null;

  const handleAddInclude = () => {
    if (newIncludeText.trim()) {
      setIncludes((prev) => [...prev, newIncludeText.trim()]);
      setNewIncludeText('');
    }
  };

  const handleRemoveInclude = (idx: number) => {
    setIncludes((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleEditInclude = (idx: number, text: string) => {
    setIncludes((prev) => prev.map((inc, i) => (i === idx ? text : inc)));
  };

  const handleMoveInclude = (idx: number, dir: -1 | 1) => {
    setIncludes((prev) => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !price.trim()) {
      alert('Iltimos, Paket Nomi va Narxini kiriting!');
      return;
    }

    onSave(tariff.categoryIndex, tariff.itemIndex, {
      name: name.trim(),
      price: price.trim(),
      // An empty string, not undefined: saveTariffPackage skips undefined, so
      // clearing a badge used to leave the old one in the database.
      badge: badge.trim(),
      includes: includes.map((inc) => inc.trim()).filter(Boolean),
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <span className="font-display inline-flex min-w-0 items-center gap-2.5 text-[15px] font-bold text-[#0F1B3D]">
          <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg bg-[#EEF2FC] text-[#1A47B8]">
            <Pencil className="h-4 w-4" />
          </span>
          <span className="truncate">Paketni tahrirlash</span>
        </span>
      }
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="font-display space-y-5 text-[#0F1B3D]">
        <p className="text-[14px] text-slate-600">
          <span className="font-semibold text-[#1A47B8]">{tariff.categoryTitle}</span>. O‘zgarish faqat shu bo‘limdagi paketga
          ta’sir qiladi va barcha xodimlarda darhol ko‘rinadi.
        </p>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="tar-name" className={label}>Paket nomi</label>
            <input id="tar-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Premium paket" className={ui.input} />
          </div>
          <div>
            <label htmlFor="tar-price" className={label}>Narxi</label>
            <input
              id="tar-price"
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="$1,800 yoki Kelishiladi"
              className={`${ui.input} font-semibold tabular-nums`}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="tar-badge" className={label}>
              Belgi <span className="font-normal text-slate-400">(ixtiyoriy, masalan: Top paket, VIP, Aksiya)</span>
            </label>
            <input id="tar-badge" value={badge} onChange={(e) => setBadge(e.target.value)} placeholder="Bo‘sh qoldirsangiz, belgi olib tashlanadi" className={ui.input} />
          </div>
        </div>

        <section className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-[15px] font-bold">Paketga nimalar kiradi</h3>
            <p className="text-[12px] text-slate-500">⚠️ ogohlantirish, 🔒 kafolat, 💳 to‘lov shartlari belgisi bilan boshlansa, alohida ajratib ko‘rsatiladi</p>
          </div>

          {includes.length === 0 ? (
            <p className="rounded-xl bg-[#F5F7FB] px-4 py-3 text-[14px] text-slate-500">Hali xizmat qo‘shilmagan.</p>
          ) : (
            <ul className="space-y-2">
              {includes.map((inc, idx) => (
                <li key={idx} className="flex items-center gap-1.5">
                  <input
                    aria-label={`${idx + 1}-xizmat`}
                    value={inc}
                    onChange={(e) => handleEditInclude(idx, e.target.value)}
                    className={`${ui.input} h-9 min-w-0 flex-1 text-[13px]`}
                  />
                  <button
                    type="button"
                    onClick={() => handleMoveInclude(idx, -1)}
                    disabled={idx === 0}
                    className={`${ui.iconButton} h-9 w-9 disabled:opacity-30`}
                    aria-label="Yuqoriga"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveInclude(idx, 1)}
                    disabled={idx === includes.length - 1}
                    className={`${ui.iconButton} h-9 w-9 disabled:opacity-30`}
                    aria-label="Pastga"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveInclude(idx)}
                    className={`${ui.iconButton} h-9 w-9 hover:bg-[#FCEEF0] hover:text-[#B3263A]`}
                    aria-label="Xizmatni o‘chirish"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Yangi xizmat qo‘shish"
              value={newIncludeText}
              onChange={(e) => setNewIncludeText(e.target.value)}
              className={`${ui.input} min-w-0 flex-1`}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddInclude();
                }
              }}
            />
            <button type="button" onClick={handleAddInclude} className={`${ui.secondaryButton} h-10`}>
              <Plus className="h-4 w-4" />
              Qo‘shish
            </button>
          </div>
        </section>

        <div className="flex justify-end gap-2 border-t border-[#EDF1F7] pt-4">
          <button type="button" onClick={onClose} className={`${ui.secondaryButton} h-10`}>
            Bekor qilish
          </button>
          <button type="submit" className={ui.primaryButton}>
            O‘zgarishlarni saqlash
          </button>
        </div>
      </form>
    </Modal>
  );
};
