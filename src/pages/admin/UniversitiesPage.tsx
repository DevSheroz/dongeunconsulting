import React, { useState, useEffect } from 'react';
import { UniversityItem } from '../../types';
import { fetchUniversities, saveUniversity } from '../../lib/universities';
import { Award, BedDouble, Check, Gift, GraduationCap, MapPin, Pencil, Plus, Search, Sparkles } from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { EditUniversityModal } from '../../components/admin/EditUniversityModal';
import { useAuth } from '../../contexts/AuthContext';
import { PageHeader } from '../../components/common/PageHeader';
import { ui } from '../../components/layout/admin/adminUi';
import { useFreshIds } from '../../hooks/useFreshIds';

type Category = 'ALL' | 'BAKALAVRIAT' | 'KOLLEJ' | 'MAGISTRATURA';

const CATEGORY_LABELS: Record<Exclude<Category, 'ALL'>, string> = {
  BAKALAVRIAT: 'Bakalavriat',
  KOLLEJ: 'Kollej',
  MAGISTRATURA: 'Magistratura',
};

const MAJOR_PREVIEW = 4;

export const UniversitiesPage: React.FC = () => {
  const { role } = useAuth();
  const canEdit = role === 'DIRECTOR' || role === 'ADMIN' || role === 'CONSULTANT';

  const [universities, setUniversities] = useState<UniversityItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<Category>('ALL');
  const [eVisaOnly, setEVisaOnly] = useState(false);
  const [selectedUni, setSelectedUni] = useState<UniversityItem | null>(null);
  const [editingUni, setEditingUni] = useState<UniversityItem | null>(null);
  const [isAddingUni, setIsAddingUni] = useState(false);

  // The catalogue is shared data; load it from Postgres.
  useEffect(() => {
    let cancelled = false;
    fetchUniversities().then((rows) => {
      if (cancelled) return;
      setUniversities(rows);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const safeUnis = Array.isArray(universities) ? universities : [];
  const freshUnis = useFreshIds(safeUnis.map((u) => u.id));

  const query = searchTerm.trim().toLowerCase();
  const filtered = safeUnis.filter((uni) => {
    if (!uni) return false;
    const matchesCategory = categoryFilter === 'ALL' || uni.category === categoryFilter;
    const matchesEVisa = !eVisaOnly || uni.eVisaAvailable;
    const majorsList = Array.isArray(uni.majors) ? uni.majors.join(' ') : '';
    const matchesSearch = `${uni.name || ''} ${uni.koreanName || ''} ${uni.location || ''} ${majorsList}`
      .toLowerCase()
      .includes(query);
    return matchesCategory && matchesEVisa && matchesSearch;
  });

  const handleSaveUniversity = async (updated: UniversityItem) => {
    setUniversities((prev) => {
      const safe = Array.isArray(prev) ? prev : [];
      return safe.some((u) => u.id === updated.id)
        ? safe.map((u) => (u.id === updated.id ? updated : u))
        : [updated, ...safe];
    });
    const ok = await saveUniversity(updated);
    if (!ok) alert('Universitet saqlanmadi. Internet aloqasini tekshiring.');
  };

  const counts: Record<Category, number> = {
    ALL: safeUnis.length,
    BAKALAVRIAT: safeUnis.filter((u) => u?.category === 'BAKALAVRIAT').length,
    KOLLEJ: safeUnis.filter((u) => u?.category === 'KOLLEJ').length,
    MAGISTRATURA: safeUnis.filter((u) => u?.category === 'MAGISTRATURA').length,
  };
  const nextNumber = safeUnis.reduce((max, u) => Math.max(max, Number(u?.number) || 0), 0) + 1;

  const chip = (active: boolean) =>
    `inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-[13px] font-semibold transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1A47B8]/20 active:scale-[0.97] ${
      active ? 'bg-[#0F1B3D] text-white' : 'bg-white text-slate-600 ring-1 ring-inset ring-[#D8E0EF] hover:text-[#0F1B3D] hover:ring-[#1A47B8]'
    }`;

  const sel = selectedUni;
  const listSection = (title: string, icon: React.ReactNode, items?: string[]) =>
    Array.isArray(items) && items.length > 0 ? (
      <section>
        <h4 className="mb-2 flex items-center gap-2 text-[15px] font-bold">
          {icon}
          {title}
        </h4>
        <ul className="space-y-1.5">
          {items.map((it, i) => (
            <li key={i} className="flex items-start gap-2 text-[14px] text-slate-700">
              <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#1A47B8]" />
              <span>{it}</span>
            </li>
          ))}
        </ul>
      </section>
    ) : null;

  return (
    <div className={`${ui.page} space-y-6`}>
      <PageHeader
        shellLook
        icon={<GraduationCap className="h-4 w-4" />}
        eyebrow="Ma’lumotlar"
        title="Universitetlar katalogi"
        description={
          canEdit
            ? `${safeUnis.length} ta Koreya universiteti: kontrakt narxi, viza turi, talablar va chegirmalar. Ma’lumotlarni tahrirlashingiz mumkin.`
            : `${safeUnis.length} ta Koreya universiteti: kontrakt narxi, viza turi, talablar va chegirmalar.`
        }
        actions={
          canEdit ? (
            <button type="button" onClick={() => setIsAddingUni(true)} className={ui.bannerButton}>
              <Plus className="h-4 w-4" />
              Yangi universitet
            </button>
          ) : undefined
        }
      />

      <div className="space-y-3">
        <label className="relative block sm:max-w-md">
          <span className="sr-only">Universitetlarni qidirish</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            placeholder="Nom, shahar yoki yo‘nalish"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className={`${ui.input} pl-9`}
          />
        </label>
        <div className="flex flex-wrap gap-1.5">
          {(['ALL', 'BAKALAVRIAT', 'KOLLEJ', 'MAGISTRATURA'] as Category[]).map((c) => (
            <button key={c} type="button" aria-pressed={categoryFilter === c} onClick={() => setCategoryFilter(c)} className={chip(categoryFilter === c)}>
              {c === 'ALL' ? 'Barchasi' : CATEGORY_LABELS[c]}
              <span className={`tabular-nums ${categoryFilter === c ? 'text-white/60' : 'text-slate-400'}`}>{counts[c]}</span>
            </button>
          ))}
          <span className="mx-1 hidden w-px self-stretch bg-[#E3E8F2] sm:block" aria-hidden="true" />
          <button
            type="button"
            aria-pressed={eVisaOnly}
            onClick={() => setEVisaOnly((v) => !v)}
            className={`inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-[13px] font-semibold transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-600/20 active:scale-[0.97] ${
              eVisaOnly ? 'bg-emerald-600 text-white' : 'bg-white text-emerald-700 ring-1 ring-inset ring-emerald-600/30 hover:ring-emerald-600'
            }`}
          >
            <Sparkles className="h-4 w-4" />
            Faqat E-VISA
          </button>
        </div>
      </div>

      {loading ? (
        <div className={`${ui.card} px-6 py-12 text-center text-[14px] text-slate-500`}>Universitetlar yuklanmoqda…</div>
      ) : filtered.length === 0 ? (
        <div key={`empty-${categoryFilter}-${eVisaOnly}`} className={`${ui.card} de-swap px-6 py-12 text-center text-[14px] text-slate-500`}>
          {safeUnis.length === 0 ? 'Katalog hali bo‘sh.' : 'Bu qidiruvga mos universitet yo‘q.'}
        </div>
      ) : (
        <div key={`${categoryFilter}-${eVisaOnly}`} className="de-swap grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {filtered.map((uni) => {
            const majors = Array.isArray(uni.majors) ? uni.majors : [];
            return (
              <article key={uni.id} className={`${ui.card} flex flex-col p-5 ${freshUnis.has(uni.id) ? 'de-enter' : ''}`}>
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[12px] font-semibold text-[#1A47B8]">
                    <span className="text-slate-400 tabular-nums">#{uni.number}</span> {CATEGORY_LABELS[uni.category] || uni.category}
                  </p>
                  <div className="flex flex-shrink-0 gap-1">
                    {uni.eVisaAvailable && (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">E-VISA</span>
                    )}
                    {uni.telexVisaAvailable && (
                      <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700 ring-1 ring-inset ring-sky-600/20">Telex</span>
                    )}
                  </div>
                </div>
                <h3 className="mt-1 text-[16px] font-bold leading-snug">{uni.name}</h3>
                {uni.koreanName && <p className="text-[13px] text-slate-500">{uni.koreanName}</p>}
                {uni.location && (
                  <p className="mt-2 flex items-center gap-1.5 text-[13px] text-slate-600">
                    <MapPin className="h-4 w-4 flex-shrink-0 text-slate-400" />
                    {uni.location}
                  </p>
                )}

                <div className="mt-4 rounded-xl bg-[#F5F7FB] px-4 py-3">
                  <p className="text-[12px] text-slate-500">Kontrakt</p>
                  <p className="mt-0.5 text-[17px] font-extrabold leading-snug text-[#1A47B8] tabular-nums">{uni.tuitionDisplay || '-'}</p>
                </div>

                {majors.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {majors.slice(0, MAJOR_PREVIEW).map((m, i) => (
                      <span key={i} className="rounded-lg bg-[#F1F4FA] px-2 py-1 text-[12px] font-medium text-slate-700">
                        {m}
                      </span>
                    ))}
                    {majors.length > MAJOR_PREVIEW && (
                      <span className="px-1 py-1 text-[12px] font-semibold text-slate-400">+{majors.length - MAJOR_PREVIEW}</span>
                    )}
                  </div>
                )}

                <div className="mt-auto pt-5">
                  <div className="flex items-center gap-2 border-t border-[#EDF1F7] pt-4">
                    <button type="button" onClick={() => setSelectedUni(uni)} className={`${ui.secondaryButton} h-10 flex-1`}>
                      Batafsil
                    </button>
                    {canEdit && (
                      <button
                        type="button"
                        onClick={() => setEditingUni(uni)}
                        className={`${ui.iconButton} h-10 w-10`}
                        aria-label={`${uni.name}ni tahrirlash`}
                        title="Tahrirlash"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Details */}
      {sel && (
        <Modal
          isOpen={!!sel}
          onClose={() => setSelectedUni(null)}
          title={
            <span className="font-display inline-flex min-w-0 items-center gap-2.5 text-[15px] font-bold text-[#0F1B3D]">
              <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg bg-[#EEF2FC] text-[#1A47B8]">
                <GraduationCap className="h-4 w-4" />
              </span>
              <span className="truncate">{sel.name}</span>
            </span>
          }
          maxWidth="2xl"
        >
          <div className="font-display space-y-5 text-[#0F1B3D]">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-[#1A47B8]">
                  #{sel.number} {CATEGORY_LABELS[sel.category] || sel.category}
                </p>
                {sel.koreanName && <p className="text-[14px] text-slate-500">{sel.koreanName}</p>}
                {sel.location && (
                  <p className="mt-1 flex items-center gap-1.5 text-[14px] text-slate-600">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    {sel.location}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ring-1 ring-inset ${
                      sel.eVisaAvailable ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' : 'bg-slate-100 text-slate-600 ring-slate-500/20'
                    }`}
                  >
                    {sel.eVisaAvailable ? 'E-VISA mavjud' : 'Oddiy viza'}
                  </span>
                  {sel.telexVisaAvailable && (
                    <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[12px] font-semibold text-sky-700 ring-1 ring-inset ring-sky-600/20">Telex viza</span>
                  )}
                </div>
              </div>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => {
                    const current = sel;
                    setSelectedUni(null);
                    setEditingUni(current);
                  }}
                  className={ui.secondaryButton}
                >
                  <Pencil className="h-4 w-4" />
                  Tahrirlash
                </button>
              )}
            </div>

            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {[
                ['Kontrakt', sel.tuitionDisplay, 'text-[#1A47B8]'],
                ['Hujjat badali', sel.applicationFeeDisplay, ''],
                ['Yosh chegarasi', sel.ageLimitDisplay, ''],
              ].map(([k, v, tone]) => (
                <div key={k} className="rounded-xl bg-[#F5F7FB] px-4 py-3">
                  <dt className="text-[12px] text-slate-500">{k}</dt>
                  <dd className={`mt-0.5 text-[15px] font-bold tabular-nums ${tone}`}>{v || '-'}</dd>
                </div>
              ))}
            </dl>

            {Array.isArray(sel.majors) && sel.majors.length > 0 && (
              <section>
                <h4 className="mb-2 text-[15px] font-bold">Yo‘nalishlar</h4>
                <div className="flex flex-wrap gap-1.5">
                  {sel.majors.map((m, i) => (
                    <span key={i} className="rounded-lg bg-[#EEF2FC] px-2.5 py-1 text-[13px] font-medium text-[#1A47B8]">
                      {m}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {listSection('Kirish uchun hujjatlar', null, sel.requirements)}

            {Array.isArray(sel.discounts) && sel.discounts.length > 0 && (
              <section className="rounded-xl bg-emerald-50 px-4 py-3.5 ring-1 ring-inset ring-emerald-600/15">
                <h4 className="mb-2 flex items-center gap-2 text-[15px] font-bold text-emerald-900">
                  <Award className="h-4 w-4 text-emerald-600" />
                  Chegirmalar
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {sel.discounts.map((d, i) => (
                    <span key={i} className="rounded-lg bg-white px-2.5 py-1 text-[13px] font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-600/20">
                      {d}
                    </span>
                  ))}
                </div>
              </section>
            )}

            {listSection('Imtiyozlar', <Gift className="h-4 w-4 text-[#1A47B8]" />, sel.perks)}

            {sel.dormitoryInfo && sel.dormitoryInfo !== 'Ma’lumot kiritilmagan' && (
              <section>
                <h4 className="mb-1.5 flex items-center gap-2 text-[15px] font-bold">
                  <BedDouble className="h-4 w-4 text-[#1A47B8]" />
                  Yotoqxona
                </h4>
                <p className="text-[14px] leading-relaxed text-slate-700">{sel.dormitoryInfo}</p>
              </section>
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
          nextNumber={nextNumber}
          onSave={handleSaveUniversity}
        />
      )}
    </div>
  );
};
