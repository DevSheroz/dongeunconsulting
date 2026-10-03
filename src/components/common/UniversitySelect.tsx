import React, { useState, useEffect } from 'react';
import { UniversityItem } from '../../types';
import { fetchUniversities } from '../../lib/universities';
import { Building2, Check, MapPin, Search, X } from 'lucide-react';

interface UniversitySelectProps {
  /** Single-select value. Ignored when `multiple` is set. */
  value: string;
  onChange: (universityName: string) => void;
  /**
   * Opt-in multi-select. Existing single-select callers are unaffected - a lead
   * may name several target universities, a student has one.
   */
  multiple?: boolean;
  /**
   * Selected university ids. Names are ambiguous - three universities appear
   * twice, once per programme level - so selection is tracked by id.
   */
  selectedIds?: string[];
  /** Emits the full records, so a caller can store ids and display names. */
  onChangeMultiple?: (selected: UniversityItem[]) => void;
  label?: string;
  categoryFilter?: 'KOLLEJ' | 'MAGISTRATURA' | 'ALL';
}

export const UniversitySelect: React.FC<UniversitySelectProps> = ({
  value,
  onChange,
  multiple = false,
  selectedIds = [],
  onChangeMultiple,
  label = 'Tavsiya Etilgan Koreya Universitetini Tanlang',
  categoryFilter = 'ALL',
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [options, setOptions] = useState<UniversityItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetchUniversities().then((rows) => {
      if (!cancelled) setOptions(rows);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = options.filter((u) => {
    const matchesCategory = categoryFilter === 'ALL' || u.category === categoryFilter;
    const matchesSearch = `${u.name} ${u.koreanName || ''} ${u.location}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const selectedItem = options.find((u) => u.name === value);
  const selectedItems = selectedIds
    .map((id) => options.find((u) => u.id === id))
    .filter((u): u is UniversityItem => Boolean(u));

  const isPicked = (u: UniversityItem) =>
    multiple ? selectedIds.includes(u.id) : value === u.name;

  const toggle = (u: UniversityItem) => {
    if (!multiple) {
      onChange(u.name);
      setIsOpen(false);
      return;
    }
    // Stays open while picking, so several can be chosen in one pass.
    const next = selectedIds.includes(u.id)
      ? selectedItems.filter((s) => s.id !== u.id)
      : [...selectedItems, u];
    onChangeMultiple?.(next);
  };

  return (
    <div className="relative w-full">
      {label && (
        <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
          {label}
        </label>
      )}

      {multiple && selectedItems.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-1.5">
          {selectedItems.map((u) => (
            <span
              key={u.id}
              className="inline-flex items-center gap-1 text-[10px] font-bold bg-blue-50 text-dongeun-royal border border-dongeun-royal/30 rounded-full pl-2 pr-1 py-0.5"
            >
              {u.name}
              <span className="text-[8px] opacity-70">{u.category}</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChangeMultiple?.(selectedItems.filter((s) => s.id !== u.id));
                }}
                title="Olib tashlash"
                className="text-dongeun-royal/60 hover:text-red-600 px-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Trigger Box */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2.5 text-slate-900 focus:outline-none cursor-pointer flex items-center justify-between shadow-xs hover:border-dongeun-royal"
      >
        <div className="flex items-center gap-2 truncate">
          <Building2 className="w-4 h-4 text-dongeun-royal flex-shrink-0" />
          {multiple ? (
            selectedItems.length > 0 ? (
              <span className="font-semibold text-slate-900 truncate">
                {selectedItems.length} ta tanlandi - {selectedItems.map((u) => u.name).join(', ')}
              </span>
            ) : (
              <span className="text-slate-400">Universitetlarni tanlang (bir nechta)</span>
            )
          ) : selectedItem ? (
            <div className="truncate">
              <span className="font-bold text-slate-900">#{selectedItem.number} {selectedItem.name}</span>
              <span className="text-[10px] text-slate-500 ml-1.5 font-mono">({selectedItem.location})</span>
            </div>
          ) : value ? (
            <span className="font-semibold text-slate-900">{value}</span>
          ) : (
            <span className="text-slate-400">Universitetni tanlang...</span>
          )}
        </div>

        <span className="text-[10px] font-bold text-dongeun-gold bg-amber-50 px-2 py-0.5 rounded border border-amber-200 ml-2">
          {filtered.length} ta mavjud
        </span>
      </div>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full mt-1.5 z-50 rounded-xl bg-white p-3 shadow-2xl border border-slate-200 max-h-72 overflow-y-auto animate-scale-up">
          <div className="relative mb-2">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Universitet yoki shahar bo‘yicha qidirish..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-200 pl-8 pr-3 py-1.5 focus:outline-none focus:border-dongeun-royal"
            />
          </div>

          <div className="space-y-1.5">
            {filtered.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-3">Universitet topilmadi</p>
            ) : (
              filtered.map((u) => (
                <div
                  key={u.id}
                  onClick={() => toggle(u)}
                  className={`p-2 rounded-lg text-xs cursor-pointer transition-all flex items-center justify-between border ${
                    isPicked(u)
                      ? 'bg-blue-50 border-dongeun-royal font-bold text-dongeun-royal'
                      : 'border-slate-100 hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-1.5 font-bold">
                      <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-mono">
                        #{u.number}
                      </span>
                      <span>{u.name}</span>
                      <span
                        className={`text-[9px] font-extrabold px-1 rounded ${
                          u.category === 'MAGISTRATURA'
                            ? 'bg-purple-100 text-purple-800'
                            : u.category === 'BAKALAVRIAT'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {u.category}
                      </span>
                      {u.eVisaAvailable && (
                        <span className="text-[9px] bg-emerald-100 text-emerald-800 font-extrabold px-1 rounded">
                          E-VISA
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      <span>{u.location}</span>
                      <span className="font-mono text-emerald-600 font-bold ml-2">{u.tuitionDisplay}</span>
                    </div>
                  </div>
                  {value === u.name && <Check className="w-4 h-4 text-dongeun-royal flex-shrink-0" />}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
