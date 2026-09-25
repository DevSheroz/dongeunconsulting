import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { Input } from '../common/Input';
import { Button } from '../common/Button';
import { UniversitySelect } from '../common/UniversitySelect';
import { UniversityItem } from '../../types';
import { Lead, LeadSource, LeadStatus, CallAttempt } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { formatDate } from '../../utils/formatters';
import { PhoneCall, Clock, CheckCircle2, User, AlertCircle } from 'lucide-react';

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
  const { user } = useAuth();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [telegram, setTelegram] = useState('');
  const [dob, setDob] = useState('');
  const [interestedProgram, setInterestedProgram] = useState('TIL KURSI — TOPIKSIZ');
  const [topikLevel, setTopikLevel] = useState('Yo‘q');
  const [skaLevel, setSkaLevel] = useState('Yo‘q');
  const [ieltsScore, setIeltsScore] = useState('Yo‘q');
  const [desiredUniversity, setDesiredUniversity] = useState('');
  const [desiredUniversities, setDesiredUniversities] = useState<string[]>([]);
  // Ids are the real selection; the names above are the display copy kept in
  // step with them for everything that renders a university name.
  const [desiredUniversityIds, setDesiredUniversityIds] = useState<string[]>([]);
  const [desiredMajor, setDesiredMajor] = useState('');
  const [leadSource, setLeadSource] = useState<LeadSource>('Instagram');
  const [status, setStatus] = useState<LeadStatus>('Yangi Murojaat');
  const [notes, setNotes] = useState('');

  // 1-5 Call Attempts State
  const [callAttempts, setCallAttempts] = useState<CallAttempt[]>([]);
  const [activeCallAttemptNum, setActiveCallAttemptNum] = useState<number>(1);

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
      setSkaLevel(initialLead.ska_level || 'Yo‘q');
      setIeltsScore(initialLead.ielts_score || 'Yo‘q');
      setDesiredUniversity(initialLead.desired_university || '');
      // Fall back to the single field for leads created before multi-select.
      setDesiredUniversities(
        initialLead.desired_universities?.length
          ? initialLead.desired_universities
          : initialLead.desired_university
          ? [initialLead.desired_university]
          : []
      );
      // Leads saved before ids existed, and the two whose name matched more
      // than one university, have none — the picker simply starts empty for
      // those and the stored names stay visible until it is set again.
      setDesiredUniversityIds(initialLead.desired_university_ids || []);
      setDesiredMajor(initialLead.desired_major || '');
      setLeadSource(initialLead.lead_source || 'Instagram');
      setStatus(initialLead.status || 'Yangi Murojaat');
      setNotes(initialLead.notes || '');
      setCallAttempts(Array.isArray(initialLead.call_attempts) ? initialLead.call_attempts : []);
      setActiveCallAttemptNum(
        Array.isArray(initialLead.call_attempts) && initialLead.call_attempts.length > 0
          ? Math.min(initialLead.call_attempts.length, 5)
          : 1
      );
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
      setCallAttempts([]);
      setActiveCallAttemptNum(1);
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
      ska_level: skaLevel,
      ielts_score: ieltsScore,
      // The first pick stays in desired_university so everything reading that
      // field — the student record above all — keeps working unchanged.
      desired_university: desiredUniversities[0] || desiredUniversity || '',
      desired_universities: desiredUniversities,
      desired_university_ids: desiredUniversityIds,
      desired_major: desiredMajor,
      lead_source: leadSource,
      status,
      notes,
      call_attempts: callAttempts,
    });

    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialLead ? 'Lid Ma’lumotlarini Tahrirlash' : 'Yangi Lid Qo‘shish (CRM)'}
      maxWidth="1028px"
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

        {/* 📞 1-5 Qo'ng'iroqlar Boshqaruvi va Nazorati */}
        <div className="bg-slate-50 text-slate-900 p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PhoneCall className="w-4 h-4 text-amber-600" />
              <h4 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wider">
                Qo‘ng‘iroqlar Tarixi va Natijasi (1-5 Qo‘ng‘iroq)
              </h4>
            </div>
            <span className="text-xs text-slate-500 italic">
              Rahbar va Konsultant nazorati uchun
            </span>
          </div>

          {/* 5 Attempt Tabs */}
          <div className="grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((num) => {
              const existing = callAttempts.find((c) => c.attempt_number === num);
              const isSelected = activeCallAttemptNum === num;

              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => setActiveCallAttemptNum(num)}
                  className={`py-2.5 px-1.5 rounded-xl text-xs font-extrabold transition-all text-center border cursor-pointer ${
                    isSelected
                      ? 'bg-dongeun-royal text-white border-blue-600 shadow-md ring-2 ring-blue-400/40 font-black'
                      : existing
                      ? existing.call_status === 'Javob Berdi'
                        ? 'bg-emerald-50 text-emerald-900 border-emerald-300 font-bold'
                        : existing.call_status === 'Gushakni ko‘tarmadi'
                        ? 'bg-red-50 text-red-900 border-red-300 font-bold'
                        : 'bg-amber-50 text-amber-900 border-amber-300 font-bold'
                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100 font-semibold'
                  }`}
                >
                  <div>{num}-Qo‘ng‘iroq</div>
                  {existing && (
                    <span className="block text-[10px] font-bold truncate mt-0.5 opacity-90">
                      {existing.call_status === 'Javob Berdi' ? '🟢 Javob Berdi' : existing.call_status === 'Gushakni ko‘tarmadi' ? '🔴 Ko‘tarmadi' : '🟡 ' + existing.call_status}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Active Attempt Logger */}
          {(() => {
            const currentAttempt = callAttempts.find((c) => c.attempt_number === activeCallAttemptNum) || {
              attempt_number: activeCallAttemptNum,
              call_status: 'Gushakni ko‘tarmadi',
              notes: '',
              called_at: new Date().toISOString(),
              called_by: user?.full_name || 'Call Center Xodimi',
            };

            const updateCurrentAttempt = (updates: Partial<CallAttempt>) => {
              setCallAttempts((prev) => {
                const filtered = prev.filter((c) => c.attempt_number !== activeCallAttemptNum);
                return [
                  ...filtered,
                  {
                    ...currentAttempt,
                    ...updates,
                    attempt_number: activeCallAttemptNum,
                    called_at: new Date().toISOString(),
                    called_by: user?.full_name || 'Call Center Xodimi',
                  },
                ].sort((a, b) => a.attempt_number - b.attempt_number);
              });
            };

            return (
              <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                  <span>{activeCallAttemptNum}-Qo‘ng‘iroq Ma’lumotlarini Kiritish:</span>
                  {currentAttempt.called_at && (
                    <span className="text-xs text-slate-500 font-mono">
                      Yozgan: {currentAttempt.called_by}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 uppercase mb-1">
                      Qo‘ng‘iroq Natijasi
                    </label>
                    <select
                      value={currentAttempt.call_status}
                      onChange={(e) => updateCurrentAttempt({ call_status: e.target.value as any })}
                      className="w-full text-xs sm:text-sm rounded-xl border border-slate-300 bg-white text-slate-900 p-2.5 focus:outline-none focus:border-sky-500 font-bold"
                    >
                      <option value="Javob Berdi">🟢 Javob Berdi (Gaplashildi)</option>
                      <option value="Gushakni ko‘tarmadi">🔴 Gushakni ko‘tarmadi / Band</option>
                      <option value="O‘chirilgan">🟡 O‘chirilgan / Xizmat doirasida emas</option>
                      <option value="Qayta bog‘lanishni so‘radi">🔵 Qayta bog‘lanishni so‘radi</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-extrabold text-slate-700 uppercase mb-1">
                      Mijoz Nima Dedi / Qo‘ng‘iroq Izohi
                    </label>
                    <input
                      type="text"
                      value={currentAttempt.notes}
                      onChange={(e) => updateCurrentAttempt({ notes: e.target.value })}
                      placeholder="Masalan: Telni ko'tarmadi / Ertaga soat 10:00 da tel qiling"
                      style={{ color: '#0f172a', backgroundColor: '#ffffff' }}
                      className="w-full text-xs sm:text-sm rounded-xl border border-slate-300 bg-white text-slate-900 p-2.5 focus:outline-none focus:border-sky-500 font-semibold placeholder:text-slate-400"
                    />
                  </div>
                </div>
              </div>
            );
          })()}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              Qiziqqan Yo‘nalishi
            </label>
            <select
              value={interestedProgram}
              onChange={(e) => setInterestedProgram(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-900 focus:border-dongeun-royal focus:outline-none font-semibold"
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
              className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-900 focus:border-dongeun-royal focus:outline-none font-semibold"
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
              SKA Darajasi
            </label>
            {/* Sejong Korean Language Assessment — named tiers, not numbers. */}
            <select
              value={skaLevel}
              onChange={(e) => setSkaLevel(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-900 focus:border-dongeun-royal focus:outline-none font-semibold"
            >
              <option value="Yo‘q">Yo‘q</option>
              <option value="SKA Beginner 1">SKA Beginner 1</option>
              <option value="SKA Beginner 2">SKA Beginner 2</option>
              <option value="SKA Intermediate 1">SKA Intermediate 1</option>
              <option value="SKA Intermediate 2">SKA Intermediate 2</option>
              <option value="SKA Advanced 1">SKA Advanced 1</option>
              <option value="SKA Advanced 2">SKA Advanced 2</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1">
              IELTS Balli
            </label>
            <select
              value={ieltsScore}
              onChange={(e) => setIeltsScore(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2 text-slate-900 focus:border-dongeun-royal focus:outline-none font-semibold"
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
          multiple
          selectedIds={desiredUniversityIds}
          onChangeMultiple={(items: UniversityItem[]) => {
            setDesiredUniversityIds(items.map((u) => u.id));
            const names = items.map((u) => u.name);
            setDesiredUniversities(names);
            setDesiredUniversity(names[0] || '');
          }}
          value={desiredUniversity}
          onChange={(uniName) => setDesiredUniversity(uniName)}
          label="Tavsiya Etilgan Koreya Universitetlari (bir nechta tanlash mumkin)"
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
            Qo‘shimcha Izohlar & Umumi Murojaat Natijasi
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
            Saqlash
          </Button>
        </div>
      </form>
    </Modal>
  );
};
