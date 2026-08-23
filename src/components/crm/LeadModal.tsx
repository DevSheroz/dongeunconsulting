import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { UniversitySelect } from '../common/UniversitySelect';
import { Lead, LeadSource, LeadStatus } from '../../types';

interface LeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (leadData: any) => void;
  initialLead?: Lead | null;
}

export const LeadModal: React.FC<LeadModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialLead,
}) => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [telegram, setTelegram] = useState('');
  const [dob, setDob] = useState('');
  const [interestedProgram, setInterestedProgram] = useState('TIL KURSI — TOPIKSIZ');
  const [topikLevel, setTopikLevel] = useState('Yo‘q');
  const [ieltsScore, setIeltsScore] = useState('Yo‘q');
  const [desiredUniversity, setDesiredUniversity] = useState('');
  const [desiredMajor, setDesiredMajor] = useState('');
  const [leadSource, setLeadSource] = useState<LeadSource>('Instagram');
  const [status, setStatus] = useState<LeadStatus>('Yangi Murojaat');
  const [notes, setNotes] = useState('');

  // Sync form state whenever initialLead or isOpen changes
  useEffect(() => {
    if (isOpen && initialLead) {
      setFirstName(initialLead.first_name || '');
      setLastName(initialLead.last_name || '');
      setPhone(initialLead.phone || '+998 ');
      setTelegram(initialLead.telegram || '');
      setDob(initialLead.dob || '');
      setInterestedProgram(initialLead.interested_program || 'TIL KURSI — TOPIKSIZ');
      setTopikLevel(initialLead.topik_level || 'Yo‘q');
      setIeltsScore(initialLead.ielts_score || 'Yo‘q');
      setDesiredUniversity(initialLead.desired_university || '');
      setDesiredMajor(initialLead.desired_major || '');
      setLeadSource(initialLead.lead_source || 'Instagram');
      setStatus(initialLead.status || 'Yangi Murojaat');
      setNotes(initialLead.notes || '');
    } else if (isOpen && !initialLead) {
      setFirstName('');
      setLastName('');
      setPhone('+998 ');
      setTelegram('');
      setDob('');
      setInterestedProgram('TIL KURSI — TOPIKSIZ');
      setTopikLevel('Yo‘q');
      setIeltsScore('Yo‘q');
      setDesiredUniversity('');
      setDesiredMajor('');
      setLeadSource('Instagram');
      setStatus('Yangi Murojaat');
      setNotes('');
    }
  }, [initialLead, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName || !lastName || !phone) {
      alert('Ism, Familiya va Telefon raqamini kiriting!');
      return;
    }

    onSave({
      first_name: firstName,
      last_name: lastName,
      phone,
      telegram,
      dob,
      interested_program: interestedProgram,
      topik_level: topikLevel,
      ielts_score: ieltsScore,
      desired_university: desiredUniversity,
      desired_major: desiredMajor,
      lead_source: leadSource,
      status,
      notes,
    });

    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialLead ? 'Lid Ma’lumotlarini Tahrirlash' : 'Yangi Lid Qo‘shish (CRM)'}
      maxWidth="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Ism"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder="Jasur"
            required
          />
          <Input
            label="Familiya"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            placeholder="Karimov"
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Telefon Raqam"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+998 90 123-45-67"
            required
          />
          <Input
            label="Telegram Nik / Username"
            value={telegram}
            onChange={(e) => setTelegram(e.target.value)}
            placeholder="@jasur_k"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Qiziqqan Yo‘nalishi
            </label>
            <select
              value={interestedProgram}
              onChange={(e) => setInterestedProgram(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-900 focus:border-dongeun-royal focus:outline-none"
            >
              <option value="TIL KURSI — TOPIKSIZ">TIL KURSI — TOPIKSIZ</option>
              <option value="TIL KURSI — TOPIK 1">TIL KURSI — TOPIK 1</option>
              <option value="KASBIY TA’LIM — TOPIK 2 / IELTS 5.5">KASBIY TA’LIM — TOPIK 2 / IELTS 5.5</option>
              <option value="KASBIY TA’LIM ELECTRON VIZA">KASBIY TA’LIM ELECTRON VIZA</option>
              <option value="BAKALAVR — TOPIK 3 / IELTS 5.5">BAKALAVR — TOPIK 3 / IELTS 5.5</option>
              <option value="MAGISTRATURA — TOPIK 3 / IELTS 5.5">MAGISTRATURA — TOPIK 3 / IELTS 5.5</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              TOPIK Darajasi
            </label>
            <select
              value={topikLevel}
              onChange={(e) => setTopikLevel(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-900 focus:border-dongeun-royal focus:outline-none"
            >
              <option value="Yo‘q">Yo‘q</option>
              <option value="TOPIK 1">TOPIK 1</option>
              <option value="TOPIK 2">TOPIK 2</option>
              <option value="TOPIK 3">TOPIK 3</option>
              <option value="TOPIK 4">TOPIK 4</option>
              <option value="TOPIK 5">TOPIK 5</option>
              <option value="TOPIK 6">TOPIK 6</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              IELTS Balli
            </label>
            <select
              value={ieltsScore}
              onChange={(e) => setIeltsScore(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-900 focus:border-dongeun-royal focus:outline-none"
            >
              <option value="Yo‘q">Yo‘q</option>
              <option value="5.0">5.0</option>
              <option value="5.5">5.5</option>
              <option value="6.0">6.0</option>
              <option value="6.5">6.5</option>
              <option value="7.0+">7.0+</option>
            </select>
          </div>
        </div>

        {/* Dynamic PDF Universities Selector */}
        <UniversitySelect
          value={desiredUniversity}
          onChange={(uniName) => setDesiredUniversity(uniName)}
          label="Tavsiya Etilgan Koreya Universitetini Tanlang (PDF Baza)"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Keltirilgan Manba (Manbani Tanlang)
            </label>
            <select
              value={leadSource}
              onChange={(e) => setLeadSource(e.target.value as LeadSource)}
              className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-900 focus:border-dongeun-royal focus:outline-none font-bold"
            >
              <option value="Instagram">📸 Instagram Business</option>
              <option value="Telegram">✈️ Telegram Bot / Kanal</option>
              <option value="Website">🌐 Rasmiy Vebsayt</option>
              <option value="Banner">🪧 Banner / Reklama</option>
              <option value="Call Center">📞 Call Center Qo‘ng‘iroq</option>
              <option value="Referral">🤝 Do‘st Taklifi (Referral)</option>
              <option value="Friend">👤 Tanishlar Tavsiyasi</option>
              <option value="Other">🔍 Boshqa Manba</option>
            </select>
          </div>
          <Input
            label="Tanlangan Mutaxassislik"
            value={desiredMajor}
            onChange={(e) => setDesiredMajor(e.target.value)}
            placeholder="Computer Science, IT, Biznes..."
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
            Qo‘shimcha Izohlar & Qo‘ng‘iroq Natijasi
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Murojaat tafsilotlarini yozing..."
            className="w-full text-xs rounded-lg border border-slate-300 p-2 text-slate-900 focus:border-dongeun-royal focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <Button variant="outline" type="button" onClick={onClose}>
            Bekor qilish
          </Button>
          <Button variant="primary" type="submit">
            Saqlash (Supabase Dynamic Sync)
          </Button>
        </div>
      </form>
    </Modal>
  );
};
