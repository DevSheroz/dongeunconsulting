import React, { useState, useEffect } from 'react';
import { ArrowRight, Dot } from 'lucide-react';
import { Button } from '../common/Button';
import { TariffDetailModal, TariffItemDetail } from './TariffDetailModal';
import { EditTariffModal, EditableTariff } from './EditTariffModal';
import { useAuth } from '../../contexts/AuthContext';

import { TariffCategory, fetchTariffs, saveTariffPackage } from '../../lib/tariffs';




export const TariffMatrix: React.FC = () => {
  const { role } = useAuth();
  const isEmployee = role !== 'STUDENT';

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

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
        <div>
          <h3 className="text-base font-extrabold text-slate-900">
            <span>RASMIY TARIFLAR JADVALI (DONG-EUN CONSULTING)</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {isEmployee
              ? 'Paket ustiga bosib ma’lumotlarni ko‘rishingiz yoki "Tahrirlash" tugmasi orqali narxlarni o‘zgartirishingiz mumkin.'
              : 'Paket ustiga bosib batafsil ma’lumotlarni ko‘rishingiz mumkin.'}
          </p>
        </div>
      </div>

      <div className="space-y-6">
        {isLoadingTariffs && (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
            Tariflar yuklanmoqda...
          </div>
        )}

        {!isLoadingTariffs && safeTariffs.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-1">
            <p className="text-sm font-bold text-slate-800">Tariflar topilmadi</p>
            <p className="text-xs text-slate-500">
              Ma’lumotlar bazasida tariflar topilmadi. Administratorga murojaat qiling.
            </p>
          </div>
        )}

        {safeTariffs.map((cat, catIdx) => (
          <div key={catIdx} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
            <div className="border-b border-slate-100 pb-3 mb-4 flex items-center justify-between">
              <div>
                <h4 className="text-sm font-extrabold text-dongeun-navy uppercase tracking-wider">
                  {cat.title}
                </h4>
                <p className="text-xs text-slate-500">{cat.subtitle}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {(Array.isArray(cat.items) ? cat.items : []).map((item, itemIdx) => (
                <div
                  key={itemIdx}
                  className="group relative rounded-xl bg-slate-50 p-4 border border-slate-200 flex flex-col justify-between hover:border-dongeun-royal hover:shadow-md transition-all cursor-pointer"
                >
                  {item.badge && (
                    <span className="absolute -top-2.5 right-3 bg-dongeun-royal text-white text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shadow-xs">
                      {item.badge}
                    </span>
                  )}

                  <div onClick={() => handleCardClick(catIdx, itemIdx, cat.title, cat.subtitle, item)}>
                    <h5 className="text-xs font-bold text-slate-900 group-hover:text-dongeun-royal transition-colors">
                      {item.name}
                    </h5>
                    <div className="text-xl font-black text-dongeun-royal my-1.5">{item.price}</div>
                    <ul className="space-y-1.5 mt-3 text-[11px] text-slate-600">
                      {(Array.isArray(item.includes) ? item.includes : []).map((inc, incIdx) => (
                        <li key={incIdx} className="leading-snug flex items-start gap-1.5">
                          <Dot className="w-3.5 h-3.5 flex-shrink-0 mt-0.5 text-slate-400" />
                          <span>{inc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-4 pt-2.5 border-t border-slate-200/80 flex items-center justify-between text-[11px] font-bold">
                    <button
                      onClick={() => handleCardClick(catIdx, itemIdx, cat.title, cat.subtitle, item)}
                      className="text-dongeun-royal hover:underline flex items-center gap-1"
                    >
                      <span className="inline-flex items-center gap-1">Batafsil <ArrowRight className="w-3.5 h-3.5" /></span>
                    </button>

                    {/* Edit Button for Employees ONLY */}
                    {isEmployee && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEditModal(catIdx, itemIdx, cat.title, item);
                        }}
                        className="text-slate-500 hover:text-dongeun-royal font-bold bg-white px-2 py-0.5 rounded border border-slate-200 shadow-2xs hover:border-dongeun-royal"
                      >
                        <span>Tahrirlash</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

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
        />
      )}
    </div>
  );
};
