import React, { useEffect, useRef, useState } from 'react';
import { Modal } from '../common/Modal';
import { Columns3, Pencil } from 'lucide-react';
import { ui } from '../layout/admin/adminUi';

interface DynamicColumnModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Saves the name; resolves to an error message, or null on success. */
  onSubmit: (columnName: string) => Promise<string | null>;
  /** When set, the dialog renames this column instead of adding one. */
  renaming?: string | null;
}

const MAX_LENGTH = 40;

/**
 * Adds or renames a CRM column. Any name of 1-40 characters is allowed: since
 * 2026-11-11 leads.status references kanban_columns.name, so a new column can
 * receive leads straight away. The board does the validation and the save;
 * this dialog stays open on an error and shows it.
 */
export const DynamicColumnModal: React.FC<DynamicColumnModalProps> = ({ isOpen, onClose, onSubmit, renaming = null }) => {
  const [columnName, setColumnName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setColumnName(renaming || '');
    setError(null);
    setSaving(false);
    // Focus after the modal has mounted, with the old name selected.
    const t = setTimeout(() => inputRef.current?.select(), 50);
    return () => clearTimeout(t);
  }, [isOpen, renaming]);

  const trimmed = columnName.trim();
  const unchanged = !!renaming && trimmed === renaming;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmed || unchanged || saving) return;
    setSaving(true);
    const err = await onSubmit(trimmed);
    setSaving(false);
    if (err) {
      setError(err);
      return;
    }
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
              <span className="font-semibold text-ink">{renaming}</span> ustunidagi barcha lidlar yangi nom bilan
              qoladi.
            </>
          ) : (
            'Ustun darhol barcha xodimlarning doskasida paydo bo‘ladi.'
          )}
        </p>

        <label className="block">
          <span className="mb-1.5 flex items-baseline justify-between text-[13px] font-semibold text-slate-600">
            Ustun nomi
            <span className="font-normal tabular-nums text-slate-400">
              {columnName.length}/{MAX_LENGTH}
            </span>
          </span>
          <input
            ref={inputRef}
            type="text"
            value={columnName}
            maxLength={MAX_LENGTH}
            onChange={(e) => {
              setColumnName(e.target.value);
              setError(null);
            }}
            placeholder="Masalan: Hujjat yig‘ilmoqda"
            aria-invalid={!!error}
            aria-describedby={error ? 'column-name-error' : undefined}
            className={ui.input}
          />
        </label>

        {error && (
          <p id="column-name-error" role="alert" className="de-swap rounded-xl bg-danger-tint px-4 py-3 text-[13px] font-medium text-danger">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-2 border-t border-line-soft pt-4">
          <button type="button" onClick={onClose} className={`${ui.secondaryButton} h-10`}>
            Bekor qilish
          </button>
          <button type="submit" disabled={!trimmed || unchanged || saving} className={ui.primaryButton}>
            {saving ? 'Saqlanmoqda…' : renaming ? 'Nomini saqlash' : 'Ustunni qo‘shish'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
