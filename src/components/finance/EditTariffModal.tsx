import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { ArrowDown, ArrowUp, Check, ChevronDown, Pencil, Plus, Trash2 } from 'lucide-react';
import { ui } from '../layout/admin/adminUi';
import { TariffCategory } from '../../lib/tariffs';
import { LINE_KINDS } from './TariffDetailModal';

export interface EditableTariff {
  categoryIndex: number;
  itemIndex: number;
  categoryTitle: string;
  name: string;
  price: string;
  badge?: string;
  includes: string[];
}

type PackageFields = { name: string; price: string; badge?: string; includes: string[] };

interface EditTariffModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** The package being edited. Leave it out, and pass onCreate, to add a new one. */
  tariff?: EditableTariff | null;
  onSave?: (categoryIndex: number, itemIndex: number, updated: PackageFields) => void;
  /** Existing categories, offered as the new package's bo‘lim. */
  categories?: TariffCategory[];
  /** Resolves to null once saved, or to a message to show while the form stays open. */
  onCreate?: (category: { title: string; subtitle: string }, pkg: PackageFields) => Promise<string | null>;
  /** Removes the package being edited; resolves to false if it did not go. */
  onDelete?: (categoryIndex: number, itemIndex: number) => Promise<boolean>;
}

const label = 'mb-1.5 block text-[13px] font-semibold text-ink';

// The category select's value for "start a new bo‘lim".
const NEW_CATEGORY = '__new__';

/**
 * A line's kind is stored as an emoji at the start of its text (see
 * LINE_KINDS). The editor shows the kind as a control and the text without the
 * emoji, so nobody has to type the marker by hand.
 */
const OPTIONS = [
  { marker: '', label: 'Oddiy', Icon: Check, tone: 'bg-white text-ink ring-line-strong', icon: 'text-brand' },
  ...LINE_KINDS,
];

const splitLine = (line: string) => {
  const kind = LINE_KINDS.find((k) => line.startsWith(k.marker));
  // Only leading space goes: trailing space is mid-typing, not padding.
  return { marker: kind?.marker ?? '', text: kind ? line.slice(kind.marker.length).replace(/^\s+/, '') : line };
};

const joinLine = (marker: string, text: string) => (marker ? `${marker} ${text}` : text);

const optionFor = (marker: string) => OPTIONS.find((o) => o.marker === marker) ?? OPTIONS[0];

export const EditTariffModal: React.FC<EditTariffModalProps> = ({
  isOpen,
  onClose,
  tariff,
  onSave,
  categories = [],
  onCreate,
  onDelete,
}) => {
  const isCreate = !tariff;
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [badge, setBadge] = useState('');
  const [includes, setIncludes] = useState<string[]>([]);
  const [newIncludeText, setNewIncludeText] = useState('');
  const [newIncludeMarker, setNewIncludeMarker] = useState('');
  const [categoryChoice, setCategoryChoice] = useState('');
  const [newCategoryTitle, setNewCategoryTitle] = useState('');
  const [newCategorySubtitle, setNewCategorySubtitle] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (tariff) {
      setName(tariff.name || '');
      setPrice(tariff.price || '');
      setBadge(tariff.badge || '');
      setIncludes(Array.isArray(tariff.includes) ? [...tariff.includes] : []);
      setNewIncludeText('');
    } else if (isOpen) {
      setName('');
      setPrice('');
      setBadge('');
      setIncludes([]);
      setNewIncludeText('');
      setCategoryChoice(categories[0]?.title ?? NEW_CATEGORY);
      setNewCategoryTitle('');
      setNewCategorySubtitle('');
    }
    // categories is read once per opening; a refetch must not wipe the form.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tariff, isOpen]);

  if (!tariff && !onCreate) return null;

  const handleAddInclude = () => {
    if (newIncludeText.trim()) {
      setIncludes((prev) => [...prev, joinLine(newIncludeMarker, newIncludeText.trim())]);
      setNewIncludeText('');
    }
  };

  const handleRemoveInclude = (idx: number) => {
    setIncludes((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleEditInclude = (idx: number, text: string) => {
    setIncludes((prev) => prev.map((inc, i) => (i === idx ? joinLine(splitLine(inc).marker, text) : inc)));
  };

  const handleKindChange = (idx: number, marker: string) => {
    setIncludes((prev) => prev.map((inc, i) => (i === idx ? joinLine(marker, splitLine(inc).text) : inc)));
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

  const handleDelete = async () => {
    if (!tariff || !onDelete) return;
    if (!confirm(`"${tariff.name}" paketini o‘chirishni tasdiqlaysizmi?\n\nPaket butunlay o‘chiriladi, buni qaytarib bo‘lmaydi. Shu paket bo‘yicha tuzilgan shartnomalar o‘zgarmaydi.`)) {
      return;
    }
    setIsSaving(true);
    const ok = await onDelete(tariff.categoryIndex, tariff.itemIndex);
    setIsSaving(false);
    if (ok) onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !price.trim()) {
      alert('Iltimos, Paket Nomi va Narxini kiriting!');
      return;
    }

    const fields: PackageFields = {
      name: name.trim(),
      price: price.trim(),
      // An empty string, not undefined: saveTariffPackage skips undefined, so
      // clearing a badge used to leave the old one in the database.
      badge: badge.trim(),
      includes: includes.map((inc) => inc.trim()).filter(Boolean),
    };

    if (tariff) {
      onSave?.(tariff.categoryIndex, tariff.itemIndex, fields);
      onClose();
      return;
    }

    const isNewCategory = categoryChoice === NEW_CATEGORY;
    const category = isNewCategory
      ? { title: newCategoryTitle.trim(), subtitle: newCategorySubtitle.trim() }
      : { title: categoryChoice, subtitle: '' };
    if (!category.title) {
      alert('Iltimos, yangi bo‘lim nomini kiriting!');
      return;
    }
    if (isNewCategory && categories.some((c) => c.title.trim().toLowerCase() === category.title.toLowerCase())) {
      alert(`"${category.title}" bo‘limi allaqachon bor - uni ro‘yxatdan tanlang.`);
      return;
    }

    setIsSaving(true);
    const error = await onCreate!(category, fields);
    setIsSaving(false);
    if (error) {
      alert(`Tarif yaratilmadi:\n\n${error}`);
      return;
    }
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <span className="font-display inline-flex min-w-0 items-center gap-2.5 text-[15px] font-bold text-ink">
          <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg bg-brand-tint text-brand">
            {isCreate ? <Plus className="h-4 w-4" /> : <Pencil className="h-4 w-4" />}
          </span>
          <span className="truncate">{isCreate ? 'Yangi tarif' : 'Paketni tahrirlash'}</span>
        </span>
      }
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="font-display space-y-5 text-ink">
        {tariff ? (
          <p className="text-[14px] text-slate-600">
            <span className="font-semibold text-brand">{tariff.categoryTitle}</span>. O‘zgarish faqat shu bo‘limdagi paketga
            ta’sir qiladi va barcha xodimlarda darhol ko‘rinadi.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="tar-category" className={label}>Bo‘lim (dastur)</label>
              <select
                id="tar-category"
                value={categoryChoice}
                onChange={(e) => setCategoryChoice(e.target.value)}
                className={ui.input}
              >
                {categories.map((c) => (
                  <option key={c.title} value={c.title}>
                    {c.title}
                  </option>
                ))}
                <option value={NEW_CATEGORY}>+ Yangi bo‘lim</option>
              </select>
            </div>
            {categoryChoice === NEW_CATEGORY && (
              <>
                <div>
                  <label htmlFor="tar-cat-title" className={label}>Yangi bo‘lim nomi</label>
                  <input
                    id="tar-cat-title"
                    required
                    value={newCategoryTitle}
                    onChange={(e) => setNewCategoryTitle(e.target.value)}
                    placeholder={`${categories.length + 1}. YANGI DASTUR`}
                    className={ui.input}
                  />
                </div>
                <div>
                  <label htmlFor="tar-cat-subtitle" className={label}>
                    Izoh <span className="font-normal text-slate-400">(ixtiyoriy)</span>
                  </label>
                  <input
                    id="tar-cat-subtitle"
                    value={newCategorySubtitle}
                    onChange={(e) => setNewCategorySubtitle(e.target.value)}
                    className={ui.input}
                  />
                </div>
              </>
            )}
            <p className="text-[13px] text-slate-500 sm:col-span-2">Yangi paket barcha xodimlarda darhol ko‘rinadi.</p>
          </div>
        )}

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
          <div>
            <h3 className="text-[15px] font-bold">Paketga nimalar kiradi</h3>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Ogohlantirish, kafolat va to‘lov sharti qatorlari paketda rangli bo‘lib ajralib turadi.
            </p>
          </div>

          {includes.length === 0 ? (
            <p className="rounded-xl bg-canvas px-4 py-3 text-[14px] text-slate-500">Hali xizmat qo‘shilmagan.</p>
          ) : (
            <ul className="space-y-2">
              {includes.map((inc, idx) => {
                const { marker, text } = splitLine(inc);
                const opt = optionFor(marker);
                const KindIcon = opt.Icon;
                return (
                  <li key={idx} className="flex items-center gap-1.5">
                    {/* The icon is the kind control; a native select laid over it keeps it keyboard- and screen-reader-friendly. */}
                    <div
                      title={`Turi: ${opt.label}`}
                      className={`relative flex h-9 w-12 flex-shrink-0 items-center justify-center gap-0.5 rounded-lg ring-1 ring-inset focus-within:ring-2 focus-within:ring-brand ${opt.tone}`}
                    >
                      <KindIcon className={`h-4 w-4 ${opt.icon}`} />
                      <ChevronDown className="h-3 w-3 opacity-50" />
                      <select
                        aria-label={`${idx + 1}-xizmat turi`}
                        value={marker}
                        onChange={(e) => handleKindChange(idx, e.target.value)}
                        className="absolute inset-0 cursor-pointer opacity-0"
                      >
                        {OPTIONS.map((o) => (
                          <option key={o.label} value={o.marker}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <input
                      aria-label={`${idx + 1}-xizmat`}
                      value={text}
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
                      className={`${ui.iconButton} h-9 w-9 hover:bg-danger-tint hover:text-danger`}
                      aria-label="Xizmatni o‘chirish"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          <div className="space-y-2 rounded-xl bg-canvas p-3">
            <div role="radiogroup" aria-label="Yangi qator turi" className="flex flex-wrap gap-1.5">
              {OPTIONS.map((o) => {
                const active = o.marker === newIncludeMarker;
                const OptIcon = o.Icon;
                return (
                  <button
                    key={o.label}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setNewIncludeMarker(o.marker)}
                    className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold ring-1 ring-inset transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                      active ? o.tone : 'bg-transparent text-slate-500 ring-transparent hover:bg-white hover:text-ink'
                    }`}
                  >
                    <OptIcon className={`h-3.5 w-3.5 ${active ? o.icon : ''}`} />
                    {o.label}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                aria-label="Yangi qator matni"
                placeholder={newIncludeMarker ? `${optionFor(newIncludeMarker).label} matni` : 'Yangi xizmat qo‘shish'}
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
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-2 border-t border-line-soft pt-4">
          {tariff && onDelete && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={isSaving}
              className={`${ui.secondaryButton} h-10 text-danger hover:bg-danger-tint hover:text-danger disabled:opacity-60`}
            >
              <Trash2 className="h-4 w-4" />
              Paketni o‘chirish
            </button>
          )}
          <button type="button" onClick={onClose} className={`${ui.secondaryButton} ml-auto h-10`}>
            Bekor qilish
          </button>
          <button type="submit" disabled={isSaving} className={`${ui.primaryButton} disabled:opacity-60`}>
            {isCreate ? (isSaving ? 'Saqlanmoqda…' : 'Tarifni yaratish') : 'O‘zgarishlarni saqlash'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
