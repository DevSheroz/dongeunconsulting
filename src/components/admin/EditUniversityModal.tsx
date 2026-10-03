import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { UniversityItem } from '../../types';
import { Pencil, Plus, X } from 'lucide-react';
import { ui } from '../layout/admin/adminUi';

interface EditUniversityModalProps {
  isOpen: boolean;
  onClose: () => void;
  university?: UniversityItem | null;
  /** Number for a newly added university (one past the highest in the list). */
  nextNumber?: number;
  onSave: (updatedUni: UniversityItem) => void;
}

const label = 'mb-1.5 block text-[13px] font-semibold text-[#0F1B3D]';

/** A list of short strings edited as removable chips plus an add field. */
const ListEditor: React.FC<{
  title: string;
  hint?: string;
  items: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
  tone?: 'blue' | 'emerald';
}> = ({ title, hint, items, onChange, placeholder, tone = 'blue' }) => {
  const [draft, setDraft] = useState('');
  const add = () => {
    if (!draft.trim()) return;
    onChange([...items, draft.trim()]);
    setDraft('');
  };
  const chip = tone === 'emerald' ? 'bg-emerald-50 text-emerald-800' : 'bg-[#EEF2FC] text-[#1A47B8]';
  return (
    <section className="space-y-2.5">
      <p className="text-[13px] font-semibold">
        {title} {hint && <span className="font-normal text-slate-400">{hint}</span>}
      </p>
      {items.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {items.map((it, idx) => (
            <span key={`${it}-${idx}`} className={`inline-flex items-center gap-1 rounded-lg py-1 pl-2.5 pr-1 text-[13px] font-medium ${chip}`}>
              {it}
              <button
                type="button"
                onClick={() => onChange(items.filter((_, i) => i !== idx))}
                className="grid h-5 w-5 cursor-pointer place-items-center rounded-md opacity-60 transition-opacity hover:bg-white/70 hover:opacity-100"
                aria-label={`${it}ni olib tashlash`}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <input
          type="text"
          placeholder={placeholder}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className={`${ui.input} min-w-0 flex-1`}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
        />
        <button type="button" onClick={add} className={`${ui.secondaryButton} h-10`}>
          <Plus className="h-4 w-4" />
          Qo‘shish
        </button>
      </div>
    </section>
  );
};

export const EditUniversityModal: React.FC<EditUniversityModalProps> = ({
  isOpen,
  onClose,
  university,
  nextNumber,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [koreanName, setKoreanName] = useState('');
  const [category, setCategory] = useState<'KOLLEJ' | 'MAGISTRATURA' | 'BAKALAVRIAT'>('BAKALAVRIAT');
  const [location, setLocation] = useState('');
  const [tuitionDisplay, setTuitionDisplay] = useState('');
  const [applicationFeeDisplay, setApplicationFeeDisplay] = useState('');
  const [ageLimitDisplay, setAgeLimitDisplay] = useState('');
  const [eVisaAvailable, setEVisaAvailable] = useState(false);
  const [telexVisaAvailable, setTelexVisaAvailable] = useState(false);
  const [dormitoryInfo, setDormitoryInfo] = useState('');
  const [majors, setMajors] = useState<string[]>([]);
  const [requirements, setRequirements] = useState<string[]>([]);
  const [discounts, setDiscounts] = useState<string[]>([]);
  const [perks, setPerks] = useState<string[]>([]);

  useEffect(() => {
    if (university) {
      setName(university.name || '');
      setKoreanName(university.koreanName || '');
      setCategory(university.category || 'BAKALAVRIAT');
      setLocation(university.location || '');
      setTuitionDisplay(university.tuitionDisplay || '');
      setApplicationFeeDisplay(university.applicationFeeDisplay || '');
      setAgeLimitDisplay(university.ageLimitDisplay || '');
      setEVisaAvailable(university.eVisaAvailable || false);
      setTelexVisaAvailable(university.telexVisaAvailable || false);
      setDormitoryInfo(university.dormitoryInfo && university.dormitoryInfo !== 'Ma’lumot kiritilmagan' ? university.dormitoryInfo : '');
      setMajors(Array.isArray(university.majors) ? [...university.majors] : []);
      setRequirements(Array.isArray(university.requirements) ? [...university.requirements] : []);
      setDiscounts(Array.isArray(university.discounts) ? [...university.discounts] : []);
      setPerks(Array.isArray(university.perks) ? [...university.perks] : []);
    } else {
      setName('');
      setKoreanName('');
      setCategory('BAKALAVRIAT');
      setLocation('');
      setTuitionDisplay('');
      setApplicationFeeDisplay('$100');
      setAgeLimitDisplay('18-30 yosh');
      setEVisaAvailable(true);
      setTelexVisaAvailable(false);
      setDormitoryInfo('');
      setMajors([]);
      setRequirements([]);
      setDiscounts([]);
      setPerks([]);
    }
  }, [university, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !location.trim() || !tuitionDisplay.trim()) {
      alert('Iltimos, Universitet Nomi, Joylashuvi va Kontrakt Narxini kiriting!');
      return;
    }

    // Every stored field goes back in the payload. Telex visa and perks used to
    // be left out, so saving an edit wiped them from the university.
    const payload: UniversityItem = {
      id: university?.id || 'u_' + Date.now(),
      number: university?.number || nextNumber || 1,
      name: name.trim(),
      koreanName: koreanName.trim() || undefined,
      category,
      location: location.trim(),
      tuitionDisplay: tuitionDisplay.trim(),
      applicationFeeDisplay: applicationFeeDisplay.trim() || '$100',
      ageLimitDisplay: ageLimitDisplay.trim() || '18-30 yosh',
      eVisaAvailable,
      telexVisaAvailable,
      dormitoryInfo: dormitoryInfo.trim() || 'Ma’lumot kiritilmagan',
      // Saved as entered. Empty lists used to be filled with invented majors
      // and requirements that then showed as real catalogue data.
      majors,
      requirements,
      discounts: discounts.length > 0 ? discounts : undefined,
      perks,
    };

    onSave(payload);
    onClose();
  };

  const toggle = (on: boolean, onClick: () => void, text: string) => (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onClick}
      className={`inline-flex h-10 cursor-pointer items-center gap-2.5 rounded-xl px-3.5 text-[14px] font-semibold ring-1 ring-inset transition-colors active:scale-[0.97] ${
        on ? 'bg-emerald-50 text-emerald-800 ring-emerald-600/30' : 'bg-white text-slate-600 ring-[#D8E0EF] hover:ring-[#1A47B8]'
      }`}
    >
      <span className={`relative h-5 w-9 rounded-full transition-colors duration-200 ${on ? 'bg-emerald-600' : 'bg-slate-300'}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-[left] duration-200 ${on ? 'left-[18px]' : 'left-0.5'}`} />
      </span>
      {text}
    </button>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <span className="font-display inline-flex min-w-0 items-center gap-2.5 text-[15px] font-bold text-[#0F1B3D]">
          <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg bg-[#EEF2FC] text-[#1A47B8]">
            {university ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          </span>
          <span className="truncate">{university ? `${university.name} (#${university.number})` : 'Yangi universitet'}</span>
        </span>
      }
      maxWidth="2xl"
    >
      <form onSubmit={handleSubmit} className="font-display space-y-5 text-[#0F1B3D]">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="uni-name" className={label}>Nomi (inglizcha)</label>
            <input id="uni-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Seoul National University" className={ui.input} />
          </div>
          <div>
            <label htmlFor="uni-kr" className={label}>
              Nomi (koreyscha) <span className="font-normal text-slate-400">(ixtiyoriy)</span>
            </label>
            <input id="uni-kr" value={koreanName} onChange={(e) => setKoreanName(e.target.value)} placeholder="서울대학교" className={ui.input} />
          </div>
          <div>
            <label htmlFor="uni-cat" className={label}>Toifa</label>
            <select
              id="uni-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as 'KOLLEJ' | 'MAGISTRATURA' | 'BAKALAVRIAT')}
              className={`${ui.input} cursor-pointer`}
            >
              <option value="KOLLEJ">Kasbiy ta’lim (Kollej, D-2-1)</option>
              <option value="BAKALAVRIAT">Bakalavriat (D-2-2)</option>
              <option value="MAGISTRATURA">Magistratura (D-2-3, D-2-4)</option>
            </select>
          </div>
          <div>
            <label htmlFor="uni-loc" className={label}>Joylashuvi</label>
            <input id="uni-loc" required value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Seul, Pusan" className={ui.input} />
          </div>
          <div>
            <label htmlFor="uni-tuition" className={label}>Kontrakt narxi</label>
            <input
              id="uni-tuition"
              required
              value={tuitionDisplay}
              onChange={(e) => setTuitionDisplay(e.target.value)}
              placeholder="$1,400 ~ $2,800 / semestr"
              className={`${ui.input} font-semibold tabular-nums`}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="uni-fee" className={label}>Hujjat badali</label>
              <input id="uni-fee" value={applicationFeeDisplay} onChange={(e) => setApplicationFeeDisplay(e.target.value)} placeholder="$100" className={ui.input} />
            </div>
            <div>
              <label htmlFor="uni-age" className={label}>Yosh chegarasi</label>
              <input id="uni-age" value={ageLimitDisplay} onChange={(e) => setAgeLimitDisplay(e.target.value)} placeholder="18-28 yosh" className={ui.input} />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {toggle(eVisaAvailable, () => setEVisaAvailable((v) => !v), 'E-VISA mavjud')}
          {toggle(telexVisaAvailable, () => setTelexVisaAvailable((v) => !v), 'Telex viza mavjud')}
        </div>

        <ListEditor title="Yo‘nalishlar" items={majors} onChange={setMajors} placeholder="Yangi yo‘nalish" />
        <ListEditor title="Kirish uchun hujjatlar" items={requirements} onChange={setRequirements} placeholder="Yangi talab" />
        <ListEditor title="Chegirmalar" hint="(ixtiyoriy)" items={discounts} onChange={setDiscounts} placeholder="Masalan: TOPIK 3 bo‘lsa 30%" tone="emerald" />
        <ListEditor title="Imtiyozlar" hint="(ixtiyoriy)" items={perks} onChange={setPerks} placeholder="Masalan: bepul aeroport transferi" />

        <div>
          <label htmlFor="uni-dorm" className={label}>
            Yotoqxona <span className="font-normal text-slate-400">(ixtiyoriy)</span>
          </label>
          <textarea
            id="uni-dorm"
            rows={2}
            value={dormitoryInfo}
            onChange={(e) => setDormitoryInfo(e.target.value)}
            placeholder="Narxi, sharoiti, joylar soni"
            className={`${ui.input} h-auto py-2.5`}
          />
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-[#EDF1F7] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] text-slate-500">O‘zgarishlar barcha xodimlarda darhol ko‘rinadi.</p>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className={`${ui.secondaryButton} h-10`}>
              Bekor qilish
            </button>
            <button type="submit" className={ui.primaryButton}>
              {university ? 'O‘zgarishlarni saqlash' : 'Universitetni qo‘shish'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
