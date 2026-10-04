import React, { useEffect, useState } from 'react';
import { Modal } from '../common/Modal';
import { Columns3, Pencil } from 'lucide-react';
import { LEAD_STATUSES } from '../../types';
import { ui } from '../layout/admin/adminUi';

interface DynamicColumnModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddColumn: (columnName: string) => void;
  /** Columns already on the board; they are not offered again. */
  existingColumns?: string[];
  /** When set, the dialog renames this column instead of adding one. */
  renaming?: string | null;
}

/**
 * A column is a lead status, and leads.status only accepts LEAD_STATUSES, so
 * the dialog offers exactly the statuses that have no column yet rather than
 * a free-text name that would be refused.
 */
export const DynamicColumnModal: React.FC<DynamicColumnModalProps> = ({
  isOpen,
  onClose,
  onAddColumn,
  existingColumns = [],
  renaming = null,
}) => {
  const [columnName, setColumnName] = useState('');

  useEffect(() => {
    if (isOpen) setColumnName('');
  }, [isOpen]);

  const available = LEAD_STATUSES.filter((s) => !existingColumns.includes(s));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!columnName.trim()) {
      alert('Iltimos, ustun nomini tanlang!');
      return;
    }
    onAddColumn(columnName.trim());
    setColumnName('');
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <span className="font-display inline-flex items-center gap-2.5 text-[15px] font-bold text-ink">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-tint text-brand">
            {renaming ? <Pencil className="h-4 w-4" /> : <Columns3 className="h-4 w-4" />}
          </span>
          {renaming ? 'Ustun nomini o‘zgartirish' : 'Yangi ustun'}
        </span>
      }
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="font-display space-y-4 text-ink">
        <p className="text-[14px] leading-relaxed text-slate-600">
          {renaming ? (
            <>
              <span className="font-semibold text-ink">{renaming}</span> ustunidagi barcha lidlar yangi bosqichga
              o‘tkaziladi.
            </>
          ) : (
            'Ustun darhol barcha xodimlarning doskasida paydo bo‘ladi.'
          )}
        </p>

        {available.length === 0 ? (
          <p className="rounded-xl bg-canvas px-4 py-3 text-[14px] text-slate-600">
            Barcha bosqichlar uchun ustun allaqachon bor.
          </p>
        ) : (
          <div role="radiogroup" aria-label="Bosqich" className="flex flex-wrap gap-1.5">
            {available.map((s) => {
              const picked = columnName === s;
              return (
                <button
                  key={s}
                  type="button"
                  role="radio"
                  aria-checked={picked}
                  onClick={() => setColumnName(s)}
                  className={`inline-flex h-9 cursor-pointer items-center rounded-xl px-3 text-[13px] font-semibold transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 ${
                    picked
                      ? 'bg-brand text-white'
                      : 'bg-white text-slate-600 ring-1 ring-inset ring-line-strong hover:text-ink hover:ring-brand'
                  }`}
                >
                  {s}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-line-soft pt-4">
          <button type="button" onClick={onClose} className={`${ui.secondaryButton} h-10`}>
            Bekor qilish
          </button>
          <button type="submit" disabled={!columnName} className={ui.primaryButton}>
            {renaming ? 'Nomini saqlash' : 'Ustunni qo‘shish'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
