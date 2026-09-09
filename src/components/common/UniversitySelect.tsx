import React, { useState, useEffect } from 'react';
import { UniversityItem } from '../../types';
import { fetchUniversities } from '../../lib/universities';
import { Search, Building2, Check, Sparkles, MapPin } from 'lucide-react';

interface UniversitySelectProps {
  value: string;
  onChange: (universityName: string) => void;
  label?: string;
  categoryFilter?: 'KOLLEJ' | 'MAGISTRATURA' | 'ALL';
}

export const UniversitySelect: React.FC<UniversitySelectProps> = ({
  value,
  onChange,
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

  return (
    <div className="relative w-full">
      {label && (
        <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
          {label}
        </label>
      )}

      {/* Trigger Box */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2.5 text-slate-900 focus:outline-none cursor-pointer flex items-center justify-between shadow-xs hover:border-dongeun-royal"
      >
        <div className="flex items-center gap-2 truncate">
          <Building2 className="w-4 h-4 text-dongeun-royal flex-shrink-0" />
          {selectedItem ? (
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
                  onClick={() => {
                    onChange(u.name);
                    setIsOpen(false);
                  }}
                  className={`p-2 rounded-lg text-xs cursor-pointer transition-all flex items-center justify-between border ${
                    value === u.name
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
