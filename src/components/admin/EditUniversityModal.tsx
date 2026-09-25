import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { UniversityItem } from '../../types';
import { Check, CheckCircle2, Pencil, Plus, Trash2, X, XCircle, Zap } from 'lucide-react';

interface EditUniversityModalProps {
  isOpen: boolean;
  onClose: () => void;
  university?: UniversityItem | null;
  onSave: (updatedUni: UniversityItem) => void;
}

export const EditUniversityModal: React.FC<EditUniversityModalProps> = ({
  isOpen,
  onClose,
  university,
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
  
  const [majors, setMajors] = useState<string[]>([]);
  const [newMajor, setNewMajor] = useState('');
  
  const [requirements, setRequirements] = useState<string[]>([]);
  const [newRequirement, setNewRequirement] = useState('');

  const [discounts, setDiscounts] = useState<string[]>([]);
  const [newDiscount, setNewDiscount] = useState('');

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
      setMajors(Array.isArray(university.majors) ? [...university.majors] : []);
      setRequirements(Array.isArray(university.requirements) ? [...university.requirements] : []);
      setDiscounts(Array.isArray(university.discounts) ? [...university.discounts] : []);
    } else {
      setName('');
      setKoreanName('');
      setCategory('BAKALAVRIAT');
      setLocation('');
      setTuitionDisplay('');
      setApplicationFeeDisplay('$100');
      setAgeLimitDisplay('18-30 yosh');
      setEVisaAvailable(true);
      setMajors([]);
      setRequirements([]);
      setDiscounts([]);
    }
  }, [university, isOpen]);

  const handleAddMajor = () => {
    if (newMajor.trim()) {
      setMajors((prev) => [...prev, newMajor.trim()]);
      setNewMajor('');
    }
  };

  const handleAddRequirement = () => {
    if (newRequirement.trim()) {
      setRequirements((prev) => [...prev, newRequirement.trim()]);
      setNewRequirement('');
    }
  };

  const handleAddDiscount = () => {
    if (newDiscount.trim()) {
      setDiscounts((prev) => [...prev, newDiscount.trim()]);
      setNewDiscount('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !location.trim() || !tuitionDisplay.trim()) {
      alert('Iltimos, Universitet Nomi, Joylashuvi va Kontrakt Narxini kiriting!');
      return;
    }

    const payload: UniversityItem = {
      // The form has no dormitory field, so carry the existing value through on
      // edit rather than dropping it. Omitting it erased dormitory info from
      // every university that was edited.
      dormitoryInfo: university?.dormitoryInfo || 'Ma’lumot kiritilmagan',
      id: university?.id || 'u_' + Date.now(),
      number: university?.number || Math.floor(Math.random() * 900) + 100,
      name: name.trim(),
      koreanName: koreanName.trim() || undefined,
      category,
      location: location.trim(),
      tuitionDisplay: tuitionDisplay.trim(),
      applicationFeeDisplay: applicationFeeDisplay.trim() || '$100',
      ageLimitDisplay: ageLimitDisplay.trim() || '18-30 yosh',
      eVisaAvailable,
      majors: majors.length > 0 ? majors : ['Biznes Boshqaruvi', 'IT & Dasturlash', 'Kasbiy Ta\'lim'],
      requirements: requirements.length > 0 ? requirements : ['Zagran Pasport', 'Diplom / Attestat'],
      discounts: discounts.length > 0 ? discounts : undefined,
    };

    onSave(payload);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={university
        ? <><Pencil className="w-4 h-4 text-dongeun-royal flex-shrink-0" /> UNIVERSITET TAHRIRLASH (#{university.number})</>
        : <><Plus className="w-4 h-4 text-dongeun-royal flex-shrink-0" /> YANGI KOREYA UNIVERSITETINI QO‘SHISH</>}
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4 text-xs text-slate-800">
        {/* Basic Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
          <Input
            label="Universitet Nomi (English)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Masalan: Seoul National University"
            required
            className="bg-white font-bold text-slate-900"
          />

          <Input
            label="Universitet Nomi (Koreyscha)"
            value={koreanName}
            onChange={(e) => setKoreanName(e.target.value)}
            placeholder="Masalan: 서울대학교"
            className="bg-white font-medium text-slate-900"
          />

          <div>
            <label className="block text-[11px] font-black text-slate-800 uppercase tracking-wider mb-1">
              Universitet Toifasi (Kategoriya):
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as 'KOLLEJ' | 'MAGISTRATURA' | 'BAKALAVRIAT')}
              className="w-full text-xs rounded-xl border-2 border-slate-300 bg-white p-3 font-black text-slate-900 focus:outline-none focus:border-sky-500 shadow-xs"
            >
              <option value="KOLLEJ">Kasbiy ta'lim (Kollej / D-2-1)</option>
              <option value="BAKALAVRIAT">Bakalavr (Bakalavriat / D-2-2)</option>
              <option value="MAGISTRATURA">Magistratura (D-2-3 / D-2-4)</option>
            </select>
          </div>

          <Input
            label="Joylashuvi (Shahar / Viloyat)"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Masalan: Seul shahri / Pusan"
            required
            className="bg-white font-bold text-slate-900"
          />

          <Input
            label="Kontrakt Narxi (Tuition Fee)"
            value={tuitionDisplay}
            onChange={(e) => setTuitionDisplay(e.target.value)}
            placeholder="Masalan: $1,400 ~ $2,800 / Semestr"
            required
            className="bg-white font-extrabold text-emerald-700"
          />

          <Input
            label="Application Fee (Hujjat Badali)"
            value={applicationFeeDisplay}
            onChange={(e) => setApplicationFeeDisplay(e.target.value)}
            placeholder="Masalan: $100 (70,000 KRW)"
            className="bg-white font-bold text-slate-900"
          />

          <Input
            label="Yosh Chegarasi"
            value={ageLimitDisplay}
            onChange={(e) => setAgeLimitDisplay(e.target.value)}
            placeholder="Masalan: 18-28 yosh"
            className="bg-white font-bold text-slate-900"
          />

          {/* E-VISA Belgilash Radiolari */}
          <div className="col-span-1 sm:col-span-2 bg-emerald-50/80 p-3.5 rounded-2xl border-2 border-emerald-200">
            <label className="block text-xs font-black text-emerald-950 uppercase tracking-wider mb-2">
              <Zap className="w-3.5 h-3.5 inline-block mr-1 -mt-0.5" />ELEKTRON VIZA (E-VISA) SUPPORT STATUSI:
            </label>
            <div className="flex items-center gap-6">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-black text-emerald-900">
                <input
                  type="radio"
                  name="eVisaStatus"
                  checked={eVisaAvailable === true}
                  onChange={() => setEVisaAvailable(true)}
                  className="w-4 h-4 text-emerald-600 focus:ring-emerald-500"
                />
                <span className="inline-flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" /> Ha, E-VISA (Elektron Viza) Mavjud</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-xs font-black text-slate-700">
                <input
                  type="radio"
                  name="eVisaStatus"
                  checked={eVisaAvailable === false}
                  onChange={() => setEVisaAvailable(false)}
                  className="w-4 h-4 text-slate-500 focus:ring-slate-400"
                />
                <span className="inline-flex items-center gap-1.5"><XCircle className="w-3.5 h-3.5" /> Yo'q, Oddiy Viza</span>
              </label>
            </div>
          </div>
        </div>

        {/* Majors List Editor */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
          <div className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            Mavjud Yo‘nalishlar:
          </div>
          <div className="flex flex-wrap gap-1.5">
            {majors.map((m, idx) => (
              <span key={idx} className="bg-blue-50 text-blue-900 font-bold px-2 py-1 rounded border border-blue-200 flex items-center gap-1.5 text-[11px]">
                <span>{m}</span>
                <button type="button" onClick={() => setMajors(majors.filter((_, i) => i !== idx))} className="text-red-500 hover:text-red-700">
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2 pt-1">
            <input
              type="text"
              placeholder="Yangi yo‘nalish..."
              value={newMajor}
              onChange={(e) => setNewMajor(e.target.value)}
              className="flex-1 text-xs rounded-lg border border-slate-300 px-3 py-1.5"
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddMajor(); } }}
            />
            <Button type="button" variant="outline" size="sm" onClick={handleAddMajor} icon={<Plus className="w-3.5 h-3.5" />}>
              Qo‘shish
            </Button>
          </div>
        </div>

        {/* Requirements List Editor */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
          <div className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            Kirish Uchun Hujjatlar Talablari:
          </div>
          <div className="space-y-1.5">
            {requirements.map((req, idx) => (
              <div key={idx} className="flex items-center justify-between bg-slate-50 p-2 rounded border border-slate-200 text-xs">
                <span className="inline-flex items-start gap-1.5"><Check className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />{req}</span>
                <button type="button" onClick={() => setRequirements(requirements.filter((_, i) => i !== idx))} className="text-red-500">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex gap-2 pt-1">
            <input
              type="text"
              placeholder="Yangi talab..."
              value={newRequirement}
              onChange={(e) => setNewRequirement(e.target.value)}
              className="flex-1 text-xs rounded-lg border border-slate-300 px-3 py-1.5"
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddRequirement(); } }}
            />
            <Button type="button" variant="outline" size="sm" onClick={handleAddRequirement} icon={<Plus className="w-3.5 h-3.5" />}>
              Qo‘shish
            </Button>
          </div>
        </div>

        {/* Discounts List Editor */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
          <div className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            Kontrakti Chegirmalari:
          </div>
          <div className="flex flex-wrap gap-1.5">
            {discounts.map((disc, idx) => (
              <span key={idx} className="bg-emerald-50 text-emerald-900 font-bold px-2 py-1 rounded border border-emerald-200 flex items-center gap-1.5 text-[11px]">
                <span>{disc}</span>
                <button type="button" onClick={() => setDiscounts(discounts.filter((_, i) => i !== idx))} className="text-red-500">
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-2 pt-1">
            <input
              type="text"
              placeholder="Yangi chegirma..."
              value={newDiscount}
              onChange={(e) => setNewDiscount(e.target.value)}
              className="flex-1 text-xs rounded-lg border border-slate-300 px-3 py-1.5"
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddDiscount(); } }}
            />
            <Button type="button" variant="outline" size="sm" onClick={handleAddDiscount} icon={<Plus className="w-3.5 h-3.5" />}>
              Qo‘shish
            </Button>
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <span className="text-[10px] text-slate-400 font-semibold italic">
            O‘zgarishlar barcha foydalanuvchilarda real-vaqt rejimida saqlanadi.
          </span>
          <div className="flex gap-2">
            <Button variant="outline" type="button" onClick={onClose}>
              Bekor qilish
            </Button>
            <Button variant="primary" type="submit" icon={<CheckCircle2 className="w-4 h-4" />}>
              Saqlash & Yangilash
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
