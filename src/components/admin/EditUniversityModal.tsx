import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { UniversityItem } from '../../data/universitiesData';
import { Building2, MapPin, DollarSign, Sparkles, CheckCircle2, Plus, Trash2 } from 'lucide-react';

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
    }
  }, [university]);

  if (!university) return null;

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

    onSave({
      ...university,
      name: name.trim(),
      koreanName: koreanName.trim() || undefined,
      category,
      location: location.trim(),
      tuitionDisplay: tuitionDisplay.trim(),
      applicationFeeDisplay: applicationFeeDisplay.trim() || '$100',
      ageLimitDisplay: ageLimitDisplay.trim() || '18-30 yosh',
      eVisaAvailable,
      majors,
      requirements,
      discounts: discounts.length > 0 ? discounts : undefined,
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`✏️ UNIVERSITET MA’LUMOTLARINI TAHRIRLASH (#${university.number})`}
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
            <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
              Kategoriya:
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as 'KOLLEJ' | 'MAGISTRATURA' | 'BAKALAVRIAT')}
              className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2.5 font-bold text-slate-900 focus:outline-none focus:border-dongeun-royal"
            >
              <option value="BAKALAVRIAT">🎓 BAKALAVRIAT (D-2-2)</option>
              <option value="KOLLEJ">🏛️ KOLLEJ (Kasbiy Ta’lim / D-2-1)</option>
              <option value="MAGISTRATURA">📜 MAGISTRATURA (D-2-3 / D-2-4)</option>
            </select>
          </div>

          <Input
            label="Joylashuvi (Shahar / Viloyat)"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Masalan: Seul shahri"
            required
            className="bg-white font-medium text-slate-900"
          />

          <Input
            label="Kontrakt Narxi (Tuition)"
            value={tuitionDisplay}
            onChange={(e) => setTuitionDisplay(e.target.value)}
            placeholder="Masalan: $1,800 ~ $3,800"
            required
            className="bg-white font-extrabold text-emerald-700"
          />

          <Input
            label="Application Fee"
            value={applicationFeeDisplay}
            onChange={(e) => setApplicationFeeDisplay(e.target.value)}
            placeholder="Masalan: 70 000 von ($50)"
            className="bg-white font-medium text-slate-900"
          />

          <Input
            label="Yosh Chegarasi"
            value={ageLimitDisplay}
            onChange={(e) => setAgeLimitDisplay(e.target.value)}
            placeholder="Masalan: 18-25 yosh"
            className="bg-white font-medium text-slate-900"
          />

          <div className="flex items-center pt-5">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-900 bg-emerald-50 px-3 py-2 rounded-lg border border-emerald-200 w-full">
              <input
                type="checkbox"
                checked={eVisaAvailable}
                onChange={(e) => setEVisaAvailable(e.target.checked)}
                className="rounded text-emerald-600 focus:ring-emerald-500"
              />
              <span>E-VISA (Elektron Viza) Mavjud</span>
            </label>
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
                  ×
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
                <span>✅ {req}</span>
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
                  ×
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
