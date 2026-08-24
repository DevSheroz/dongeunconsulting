import React, { useState, useEffect } from 'react';
import { DONG_EUN_UNIVERSITIES, UniversityItem } from '../../data/universitiesData';
import { Search, Building2, MapPin, Sparkles, Filter, CheckCircle2, GraduationCap, DollarSign, Award, Edit3, Plus } from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { EditUniversityModal } from '../../components/admin/EditUniversityModal';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/common/Button';

export const UniversitiesPage: React.FC = () => {
  const { role } = useAuth();
  const canEdit = role === 'DIRECTOR' || role === 'ADMIN' || role === 'CONSULTANT';

  const [universities, setUniversities] = useState<UniversityItem[]>(() => {
    try {
      const saved = localStorage.getItem('dongeun_universities');
      if (saved && saved !== 'undefined') {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= DONG_EUN_UNIVERSITIES.length) {
          return parsed;
        }
      }
      localStorage.setItem('dongeun_universities', JSON.stringify(DONG_EUN_UNIVERSITIES));
      return DONG_EUN_UNIVERSITIES;
    } catch {
      return DONG_EUN_UNIVERSITIES;
    }
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'BAKALAVRIAT' | 'KOLLEJ' | 'MAGISTRATURA'>('ALL');
  const [eVisaOnly, setEVisaOnly] = useState(false);
  const [selectedUni, setSelectedUni] = useState<UniversityItem | null>(null);
  const [editingUni, setEditingUni] = useState<UniversityItem | null>(null);
  const [isAddingUni, setIsAddingUni] = useState(false);

  // Sync state to localStorage
  useEffect(() => {
    localStorage.setItem('dongeun_universities', JSON.stringify(universities));
  }, [universities]);

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'dongeun_universities' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed)) setUniversities(parsed);
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  const safeUnis = Array.isArray(universities) ? universities : DONG_EUN_UNIVERSITIES;

  const filtered = safeUnis.filter((uni) => {
    if (!uni) return false;
    const matchesCategory = categoryFilter === 'ALL' || uni.category === categoryFilter;
    const matchesEVisa = !eVisaOnly || uni.eVisaAvailable;
    const majorsList = Array.isArray(uni.majors) ? uni.majors.join(' ') : '';
    const matchesSearch = `${uni.name || ''} ${uni.koreanName || ''} ${uni.location || ''} ${majorsList}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    return matchesCategory && matchesEVisa && matchesSearch;
  });

  const handleSaveUniversity = (updated: UniversityItem) => {
    setUniversities((prev) => {
      const safe = Array.isArray(prev) ? prev : DONG_EUN_UNIVERSITIES;
      const exists = safe.some((u) => u.id === updated.id);
      if (exists) {
        return safe.map((u) => (u.id === updated.id ? updated : u));
      }
      return [updated, ...safe];
    });
  };

  const bakCount = safeUnis.filter((u) => u && u.category === 'BAKALAVRIAT').length;
  const colCount = safeUnis.filter((u) => u && u.category === 'KOLLEJ').length;
  const magCount = safeUnis.filter((u) => u && u.category === 'MAGISTRATURA').length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-dongeun-navy via-slate-900 to-dongeun-royal text-white p-6 rounded-2xl shadow-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sky-400 font-bold text-xs uppercase tracking-widest">
            <GraduationCap className="w-4 h-4 text-sky-400" />
            <span>DONG-EUN CONSULTING TAVSIYA ETADIGAN KOREYA UNIVERSITETLARI KATALOGI</span>
          </div>
          <h2 className="text-xl font-black mt-1 text-white">
            {safeUnis.length} Ta Rasmiy Bakalavriat, Kollej va Magistratura Universitetlari
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            {canEdit
              ? 'Kontrakt narxlari, E-Visa va shartlarini tahrirlashingiz hamda yangi universitet qo‘shishingiz mumkin'
              : 'Kontrakt narxlari, chegirmalar, E-VISA imkoniyatlari va qabul shartlari'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {canEdit && (
            <button
              onClick={() => setIsAddingUni(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-black text-xs sm:text-sm rounded-xl shadow-lg transition-all cursor-pointer border border-emerald-300/30"
            >
              <Plus className="w-4.5 h-4.5" />
              <span>Yangi Universitet Qo'shish</span>
            </button>
          )}

          <div className="flex items-center gap-2 bg-sky-400/20 text-sky-300 px-3.5 py-2.5 rounded-xl border border-sky-400/30 font-extrabold text-xs">
            <span>{safeUnis.length} Ta Universitet Baza Bilan Bog‘langan</span>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-3 w-full">
          {/* Search Box */}
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Universitet, shahar yoki mutaxassislik bo‘yicha qidirish..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-slate-900 focus:outline-none focus:border-dongeun-royal"
            />
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
            <button
              onClick={() => setCategoryFilter('ALL')}
              className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
                categoryFilter === 'ALL' ? 'bg-dongeun-royal text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Barchasi ({safeUnis.length})
            </button>
            <button
              onClick={() => setCategoryFilter('BAKALAVRIAT')}
              className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
                categoryFilter === 'BAKALAVRIAT' ? 'bg-dongeun-royal text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              🎓 Bakalavriat ({bakCount})
            </button>
            <button
              onClick={() => setCategoryFilter('KOLLEJ')}
              className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
                categoryFilter === 'KOLLEJ' ? 'bg-dongeun-royal text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              🏛️ Kollejlar ({colCount})
            </button>
            <button
              onClick={() => setCategoryFilter('MAGISTRATURA')}
              className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
                categoryFilter === 'MAGISTRATURA' ? 'bg-dongeun-royal text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              📜 Magistratura ({magCount})
            </button>
          </div>

          {/* E-Visa Filter */}
          <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
            <input
              type="checkbox"
              checked={eVisaOnly}
              onChange={(e) => setEVisaOnly(e.target.checked)}
              className="rounded text-emerald-600 focus:ring-emerald-500"
            />
            <span>E-VISA Turi Borlar</span>
          </label>
        </div>
      </div>

      {/* University Grid Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((uni) => (
          <div
            key={uni.id}
            className="group relative rounded-2xl bg-white p-5 shadow-xs border border-slate-200 hover:border-dongeun-royal hover:shadow-md transition-all duration-200 flex flex-col justify-between"
          >
            <div onClick={() => setSelectedUni(uni)} className="cursor-pointer">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-extrabold uppercase font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                    #{uni.number} {uni.category}
                  </span>
                  <h3 className="text-sm font-black text-slate-900 group-hover:text-dongeun-royal transition-colors mt-1">
                    {uni.name}
                  </h3>
                  {uni.koreanName && (
                    <p className="text-xs font-bold text-slate-500">{uni.koreanName}</p>
                  )}
                </div>
                {uni.eVisaAvailable && (
                  <span className="text-[9px] font-black uppercase text-emerald-800 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <Sparkles className="w-2.5 h-2.5 text-emerald-600" />
                    E-VISA
                  </span>
                )}
              </div>

              <div className="mt-3 space-y-1.5 text-xs">
                <div className="flex items-center gap-1.5 text-slate-600 text-[11px]">
                  <MapPin className="w-3.5 h-3.5 text-dongeun-royal flex-shrink-0" />
                  <span>{uni.location}</span>
                </div>
                <div className="flex items-center gap-1.5 font-bold text-slate-900">
                  <DollarSign className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
                  <span>Kontrakt: <strong className="text-emerald-700">{uni.tuitionDisplay}</strong></span>
                </div>
              </div>

              {/* Majors List Preview */}
              <div className="mt-3 pt-3 border-t border-slate-100">
                <div className="text-[10px] font-bold text-slate-400 uppercase">Yo‘nalishlar:</div>
                <div className="flex flex-wrap gap-1 mt-1">
                  {(Array.isArray(uni.majors) ? uni.majors : []).slice(0, 3).map((m, idx) => (
                    <span key={idx} className="text-[10px] font-medium bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                      {m}
                    </span>
                  ))}
                  {Array.isArray(uni.majors) && uni.majors.length > 3 && (
                    <span className="text-[10px] text-slate-400 font-bold">+{uni.majors.length - 3} ta</span>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs font-bold">
              <button
                onClick={() => setSelectedUni(uni)}
                className="text-dongeun-royal hover:underline"
              >
                Batafsil shartlarni ko‘rish →
              </button>

              {/* Edit Button for DIRECTOR and ADMIN ONLY */}
              {canEdit && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingUni(uni);
                  }}
                  className="text-slate-500 hover:text-dongeun-royal font-bold flex items-center gap-1 bg-slate-50 px-2 py-0.5 rounded border border-slate-200 shadow-2xs hover:border-dongeun-royal"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>Tahrirlash</span>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Detail Modal */}
      {selectedUni && (
        <Modal
          isOpen={!!selectedUni}
          onClose={() => setSelectedUni(null)}
          title={`#${selectedUni.number} ${selectedUni.name} (${selectedUni.category})`}
          maxWidth="xl"
        >
          <div className="space-y-4 text-xs text-slate-800">
            <div className="bg-slate-900 text-white p-4 rounded-xl border border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-sky-400">{selectedUni.name}</h3>
                <p className="text-xs text-slate-300 font-bold">{selectedUni.koreanName} | {selectedUni.location}</p>
              </div>
              
              <div className="flex items-center gap-2">
                {selectedUni.eVisaAvailable && (
                  <span className="text-xs font-black uppercase text-emerald-300 bg-emerald-950 border border-emerald-500 px-3 py-1 rounded-full">
                    E-VISA MAVJUD
                  </span>
                )}
                {canEdit && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const current = selectedUni;
                      setSelectedUni(null);
                      setEditingUni(current);
                    }}
                    icon={<Edit3 className="w-3.5 h-3.5 text-sky-400" />}
                    className="border-slate-700 bg-slate-800 text-white"
                  >
                    ✏️ Tahrirlash
                  </Button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200">
              <div>
                <div className="text-[10px] text-slate-400 font-bold uppercase">Kontrakt To‘lovi:</div>
                <div className="font-extrabold text-emerald-700 text-sm mt-0.5">{selectedUni.tuitionDisplay}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400 font-bold uppercase">Application Fee:</div>
                <div className="font-bold text-slate-900 text-xs mt-0.5">{selectedUni.applicationFeeDisplay}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400 font-bold uppercase">Yosh Chegarasi:</div>
                <div className="font-bold text-slate-900 text-xs mt-0.5">{selectedUni.ageLimitDisplay}</div>
              </div>
            </div>

            {/* Majors */}
            <div className="space-y-1.5">
              <h4 className="text-xs font-extrabold uppercase text-slate-900">Mavjud Yo‘nalishlar:</h4>
              <div className="flex flex-wrap gap-1.5">
                {(Array.isArray(selectedUni.majors) ? selectedUni.majors : []).map((m, idx) => (
                  <span key={idx} className="bg-blue-50 text-blue-900 font-bold px-2 py-1 rounded border border-blue-200">
                    {m}
                  </span>
                ))}
              </div>
            </div>

            {/* Requirements */}
            <div className="space-y-1.5 border-t border-slate-100 pt-3">
              <h4 className="text-xs font-extrabold uppercase text-slate-900">Kirish Uchun Talab Qilinadigan Hujjatlar:</h4>
              <ul className="space-y-1">
                {(Array.isArray(selectedUni.requirements) ? selectedUni.requirements : []).map((req, idx) => (
                  <li key={idx} className="flex items-start gap-1.5 text-slate-700">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0 mt-0.5" />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Discounts */}
            {selectedUni.discounts && Array.isArray(selectedUni.discounts) && selectedUni.discounts.length > 0 && (
              <div className="space-y-1.5 border-t border-slate-100 pt-3 bg-blue-50/60 p-3 rounded-xl border border-blue-200">
                <h4 className="text-xs font-extrabold uppercase text-blue-900 flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-blue-600" />
                  <span>Kontraktdan Chegirmalar:</span>
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {selectedUni.discounts.map((disc, idx) => (
                    <span key={idx} className="bg-white text-blue-900 font-bold text-[11px] px-2 py-0.5 rounded border border-blue-300">
                      {disc}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Add / Edit University Modal */}
      {(editingUni || isAddingUni) && (
        <EditUniversityModal
          isOpen={!!editingUni || isAddingUni}
          onClose={() => {
            setEditingUni(null);
            setIsAddingUni(false);
          }}
          university={editingUni}
          onSave={handleSaveUniversity}
        />
      )}
    </div>
  );
};
