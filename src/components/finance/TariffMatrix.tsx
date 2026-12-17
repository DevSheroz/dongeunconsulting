import React, { useState, useEffect } from 'react';
import { Award, Pencil, Plus } from 'lucide-react';
import { TariffDetailModal, TariffItemDetail, TariffLine } from './TariffDetailModal';
import { EditTariffModal, EditableTariff } from './EditTariffModal';
import { useAuth } from '../../contexts/AuthContext';
import { useCanEdit } from '../../hooks/useCanEdit';
import { PageHeader } from '../common/PageHeader';
import { ui } from '../layout/admin/adminUi';

import {
  TariffCategory,
  TariffPackage,
  createTariffPackage,
  deleteTariffPackage,
  fetchTariffs,
  saveTariffPackage,
} from '../../lib/tariffs';

// How many service lines a card shows before "Yana N ta".
const PREVIEW_LINES = 5;

/** "1. TIL KURSI - TOPIKSIZ" -> { num: "1", title: "TIL KURSI - TOPIKSIZ" } */
const splitTitle = (title: string) => {
  const m = title.match(/^(\d+)\.\s*(.*)$/);
  return m ? { num: m[1], title: m[2] } : { num: '', title };
};

interface TariffMatrixProps {
  /** Content shown between the header and the price list (e.g. pending requests). */
  aside?: React.ReactNode;
}

export const TariffMatrix: React.FC<TariffMatrixProps> = ({ aside }) => {
  const { role } = useAuth();
  const isEmployee = role !== 'STUDENT';
  // Staff edit prices; ACCOUNTANT is staff-side but read-only.
  const canEdit = useCanEdit();
  const canEditTariffs = isEmployee && canEdit;

  const [tariffs, setTariffs] = useState<TariffCategory[]>([]);

  // Prices are shared reference data - one source, not one per browser.
  // Distinguishes "nothing loaded yet" from "the table is genuinely empty".
  // The matrix used to be hardcoded so it could never be empty; now it can.
  const [isLoadingTariffs, setIsLoadingTariffs] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchTariffs().then((rows) => {
      if (cancelled) return;
      setTariffs(rows);
      setIsLoadingTariffs(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const [selectedTariff, setSelectedTariff] = useState<TariffItemDetail | null>(null);
  const [editingTariff, setEditingTariff] = useState<EditableTariff | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  const safeTariffs = Array.isArray(tariffs) ? tariffs : [];

  const handleCardClick = (catIndex: number, itemIndex: number, catTitle: string, catSubtitle: string, item: TariffCategory['items'][0]) => {
    setSelectedTariff({
      categoryIndex: catIndex,
      itemIndex: itemIndex,
      categoryTitle: catTitle,
      categorySubtitle: catSubtitle,
      name: item.name,
      price: item.price,
      badge: item.badge,
      includes: item.includes,
    });
  };

  const handleOpenEditModal = (catIndex: number, itemIndex: number, catTitle: string, item: TariffCategory['items'][0]) => {
    setEditingTariff({
      categoryIndex: catIndex,
      itemIndex: itemIndex,
      categoryTitle: catTitle,
      name: item.name,
      price: item.price,
      badge: item.badge,
      includes: item.includes,
    });
  };

  const handleSaveTariff = async (
    catIdx: number,
    itemIdx: number,
    updated: { name: string; price: string; badge?: string; includes: string[] }
  ) => {
    const category = tariffs[catIdx];
    const original = category?.items?.[itemIdx];
    if (!category || !original) return;

    // Optimistic: show the edit immediately, then persist that one package.
    setTariffs((prev) =>
      prev.map((cat, cIdx) =>
        cIdx === catIdx
          ? { ...cat, items: cat.items.map((it, iIdx) => (iIdx === itemIdx ? { ...it, ...updated } : it)) }
          : cat
      )
    );

    const ok = await saveTariffPackage(category.title, original.name, updated);
    if (!ok) {
      alert('Tarif saqlanmadi. O‘zgarishlar faqat ekranda qoldi - sahifani yangilang.');
    }
  };

  const handleDeleteTariff = async (catIdx: number, itemIdx: number) => {
    const category = tariffs[catIdx];
    const target = category?.items?.[itemIdx];
    if (!category || !target) return false;

    const ok = await deleteTariffPackage(category.title, target.name);
    if (!ok) {
      alert('Paket o‘chirilmadi. Sahifani yangilab, qaytadan urinib ko‘ring.');
      return false;
    }
    // A category left with no packages disappears with its last one.
    setTariffs((prev) =>
      prev
        .map((cat, cIdx) => (cIdx === catIdx ? { ...cat, items: cat.items.filter((_, iIdx) => iIdx !== itemIdx) } : cat))
        .filter((cat) => cat.items.length > 0)
    );
    return true;
  };

  const handleCreateTariff = async (category: { title: string; subtitle: string }, pkg: TariffPackage) => {
    const error = await createTariffPackage(category, pkg);
    // Refetch rather than splice in locally: the table decides the order.
    if (!error) setTariffs(await fetchTariffs());
    return error;
  };

  // Jumps to a programme section, scrolling the page only (never sideways).
  const jumpTo = (catIdx: number) => {
    const el = document.getElementById(`tariff-cat-${catIdx}`);
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 88, behavior: 'smooth' });
  };

  const packageCount = safeTariffs.reduce((n, c) => n + (Array.isArray(c.items) ? c.items.length : 0), 0);

  return (
    <div className={`${ui.page} space-y-6`}>
      <PageHeader
        shellLook
        icon={<Award className="h-4 w-4" />}
        eyebrow="Sotuv"
        title="Tariflar"
        actionsBesideTitle
        actions={
          canEditTariffs ? (
            <button type="button" onClick={() => setIsCreating(true)} className={ui.bannerButton}>
              <Plus className="h-4 w-4" />
              Yangi tarif
            </button>
          ) : undefined
        }
        description={
          isEmployee
            ? 'Rasmiy narxlar. Mijozga aytishdan oldin shu yerdan tekshiring, paketni ochib ma’lumotni nusxalang yoki yuboring.'
            : 'Rasmiy narxlar va har bir paketga nimalar kirishi.'
        }
        footer={
          packageCount > 0 ? (
            <div className="flex flex-col gap-3 border-t border-white/15 pt-4 lg:flex-row lg:items-center lg:justify-between">
              {safeTariffs.length > 1 && (
                <nav aria-label="Dasturlar" className="flex flex-wrap gap-1.5">
                  {safeTariffs.map((cat, catIdx) => {
                    const { num, title } = splitTitle(cat.title);
                    return (
                      <button
                        key={cat.title}
                        type="button"
                        onClick={() => jumpTo(catIdx)}
                        className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl px-3 text-[13px] font-semibold text-white/90 ring-1 ring-inset ring-white/25 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
                      >
                        {num && <span className="text-white/55 tabular-nums">{num}</span>}
                        {title}
                      </button>
                    );
                  })}
                </nav>
              )}
              <p className="flex-shrink-0 text-[13px] text-white/70 tabular-nums">
                {safeTariffs.length} ta dastur, {packageCount} ta paket
              </p>
            </div>
          ) : undefined
        }
      />

      {aside}

      {isLoadingTariffs && (
        <div className={`${ui.card} px-6 py-12 text-center text-[14px] text-slate-500`}>Tariflar yuklanmoqda…</div>
      )}

      {!isLoadingTariffs && safeTariffs.length === 0 && (
        <div className={`${ui.card} px-6 py-12 text-center`}>
          <p className="text-[15px] font-bold">Tariflar topilmadi</p>
          <p className="mt-1 text-[14px] text-slate-500">Ma’lumotlar bazasida faol tarif yo‘q. Administratorga murojaat qiling.</p>
        </div>
      )}

      {safeTariffs.map((cat, catIdx) => {
        const { num, title } = splitTitle(cat.title);
        const items = Array.isArray(cat.items) ? cat.items : [];
        return (
          <section key={cat.title} id={`tariff-cat-${catIdx}`} aria-labelledby={`tariff-cat-title-${catIdx}`}>
            <div className="mb-3 flex items-baseline gap-3 px-1">
              {num && <span className="text-[22px] font-extrabold leading-none text-brand/35 tabular-nums">{num}</span>}
              <div className="min-w-0">
                <h3 id={`tariff-cat-title-${catIdx}`} className="text-[17px] font-bold leading-snug">
                  {title}
                </h3>
                {cat.subtitle && <p className="text-[13px] text-slate-500">{cat.subtitle}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {items.map((item, itemIdx) => {
                const lines = Array.isArray(item.includes) ? item.includes : [];
                const hidden = lines.length - PREVIEW_LINES;
                const open = () => handleCardClick(catIdx, itemIdx, cat.title, cat.subtitle, item);
                return (
                  <article key={`${item.name}-${itemIdx}`} className={`${ui.card} flex flex-col p-5`}>
                    <div className="flex items-start justify-between gap-3">
                      <h4 className="text-[15px] font-bold leading-snug">{item.name}</h4>
                      {item.badge && (
                        <span className="flex-shrink-0 rounded-full bg-brand px-2.5 py-0.5 text-[12px] font-semibold text-white">
                          {item.badge}
                        </span>
                      )}
                    </div>

                    <p className="mt-3 text-[1.75rem] font-extrabold leading-none tracking-[-0.02em] text-brand tabular-nums">
                      {item.price}
                    </p>

                    {lines.length > 0 && (
                      <ul className="mt-4 flex-1 space-y-2 border-t border-line-soft pt-4">
                        {lines.slice(0, PREVIEW_LINES).map((inc, incIdx) => (
                          <TariffLine key={incIdx} line={inc} compact />
                        ))}
                      </ul>
                    )}
                    {hidden > 0 && (
                      <button
                        type="button"
                        onClick={open}
                        className="mt-2 self-start cursor-pointer text-[13px] font-semibold text-brand hover:underline"
                      >
                        Yana {hidden} ta xizmat
                      </button>
                    )}

                    <div className="mt-5 flex items-center gap-2 border-t border-line-soft pt-4">
                      <button type="button" onClick={open} className={`${ui.secondaryButton} h-10 flex-1`}>
                        Batafsil
                      </button>
                      {canEditTariffs && (
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(catIdx, itemIdx, cat.title, item)}
                          className={`${ui.iconButton} h-10 w-10`}
                          aria-label={`${item.name} paketini tahrirlash`}
                          title="Tahrirlash"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}

      {/* Tariff Details Modal */}
      {selectedTariff && (
        <TariffDetailModal
          isOpen={!!selectedTariff}
          onClose={() => setSelectedTariff(null)}
          tariff={selectedTariff}
          onOpenEditModal={(t) =>
            handleOpenEditModal(
              t.categoryIndex,
              t.itemIndex,
              t.categoryTitle,
              safeTariffs[t.categoryIndex]?.items[t.itemIndex]
            )
          }
        />
      )}

      {/* Edit Tariff Modal (Employees ONLY) */}
      {editingTariff && (
        <EditTariffModal
          isOpen={!!editingTariff}
          onClose={() => setEditingTariff(null)}
          tariff={editingTariff}
          onSave={handleSaveTariff}
          onDelete={handleDeleteTariff}
        />
      )}

      {/* New Tariff Modal (Employees ONLY) */}
      {canEditTariffs && (
        <EditTariffModal
          isOpen={isCreating}
          onClose={() => setIsCreating(false)}
          categories={safeTariffs}
          onCreate={handleCreateTariff}
        />
      )}
    </div>
  );
};
