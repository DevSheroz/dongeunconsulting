import React, { useState, useEffect } from 'react';
import { Modal } from '../common/Modal';
import { UniversitySelect } from '../common/UniversitySelect';
import { UniversityItem } from '../../types';
import { Lead, LeadSource, LeadStatus, CallAttempt } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import { PhoneCall, UserPlus, UserRound } from 'lucide-react';
import { ui } from '../layout/admin/adminUi';

interface LeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (leadData: any) => void;
  initialLead?: Lead | null;
  /** View only (ACCOUNTANT): fields are disabled and there is no save button. */
  readOnly?: boolean;
}

const PROGRAMS = [
  'TIL KURSI - TOPIKSIZ',
  'TIL KURSI - TOPIK 1',
  'KASBIY TA’LIM - TOPIK 2 / IELTS 5.5',
  'KASBIY TA’LIM ELECTRON VIZA',
  'BAKALAVR - TOPIK 3 / IELTS 5.5',
  'MAGISTRATURA - TOPIK 3 / IELTS 5.5',
];
const TOPIK = ['Yo‘q', 'TOPIK 1', 'TOPIK 2', 'TOPIK 3', 'TOPIK 4', 'TOPIK 5', 'TOPIK 6'];
// Sejong Korean Language Assessment - named tiers, not numbers.
const SKA = ['Yo‘q', 'SKA Beginner 1', 'SKA Beginner 2', 'SKA Intermediate 1', 'SKA Intermediate 2', 'SKA Advanced 1', 'SKA Advanced 2'];
const IELTS = ['Yo‘q', '5.0', '5.5', '6.0', '6.5', '7.0+'];
const SOURCES: { value: LeadSource; label: string }[] = [
  { value: 'Instagram', label: 'Instagram Business' },
  { value: 'Telegram', label: 'Telegram Bot / Kanal' },
  { value: 'Website', label: 'Rasmiy Vebsayt' },
  { value: 'Banner', label: 'Banner / Reklama' },
  { value: 'Call Center', label: 'Call Center Qo‘ng‘iroq' },
  { value: 'Referral', label: 'Do‘st Taklifi (Referral)' },
  { value: 'Friend', label: 'Tanishlar Tavsiyasi' },
  { value: 'Other', label: 'Boshqa Manba' },
];
const CALL_RESULTS: { value: CallAttempt['call_status']; label: string; tone: string }[] = [
  { value: 'Javob Berdi', label: 'Javob berdi', tone: 'emerald' },
  { value: 'Gushakni ko‘tarmadi', label: 'Ko‘tarmadi / band', tone: 'red' },
  { value: 'O‘chirilgan', label: 'O‘chirilgan', tone: 'slate' },
  { value: 'Qayta bog‘lanishni so‘radi', label: 'Qayta bog‘lanish so‘radi', tone: 'amber' },
];
const TONE: Record<string, { on: string; soft: string }> = {
  emerald: { on: 'bg-emerald-600 text-white', soft: 'bg-emerald-50 text-emerald-800 ring-emerald-600/25' },
  red: { on: 'bg-danger text-white', soft: 'bg-danger-tint text-danger-strong ring-danger/25' },
  slate: { on: 'bg-slate-600 text-white', soft: 'bg-slate-100 text-slate-700 ring-slate-500/25' },
  amber: { on: 'bg-amber-600 text-white', soft: 'bg-amber-50 text-amber-800 ring-amber-600/25' },
};
const toneOf = (status?: string) => CALL_RESULTS.find((r) => r.value === status)?.tone || 'amber';

const label = 'mb-1.5 block text-[13px] font-semibold text-ink';
const section = 'space-y-4 rounded-2xl p-4 ring-1 ring-inset ring-line sm:p-5';
const sectionTitle = 'text-[15px] font-bold text-ink';
/** A <fieldset> that only switches its fields off; it adds no box of its own. */
const plainFieldset = 'm-0 min-w-0 border-0 p-0';

export const LeadModal: React.FC<LeadModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialLead,
  readOnly = false,
}) => {
  const { user } = useAuth();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('+998 ');
  const [telegram, setTelegram] = useState('');
  const [dob, setDob] = useState('');
  const [interestedProgram, setInterestedProgram] = useState('TIL KURSI - TOPIKSIZ');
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
      setInterestedProgram(initialLead.interested_program || 'TIL KURSI - TOPIKSIZ');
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
      // than one university, have none - the picker simply starts empty for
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
      setInterestedProgram('TIL KURSI - TOPIKSIZ');
      setTopikLevel('Yo‘q');
      // These three used to keep the previous lead's values, so a new lead
      // opened after editing another was saved with its SKA and universities.
      setSkaLevel('Yo‘q');
      setDesiredUniversities([]);
      setDesiredUniversityIds([]);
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
    if (readOnly) return;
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
      // field - the student record above all - keeps working unchanged.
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

  const currentAttempt: CallAttempt = callAttempts.find((c) => c.attempt_number === activeCallAttemptNum) || {
    attempt_number: activeCallAttemptNum,
    call_status: 'Gushakni ko‘tarmadi',
    notes: '',
    called_at: new Date().toISOString(),
    called_by: user?.full_name || 'Call Center Xodimi',
  };
  const currentIsSaved = callAttempts.some((c) => c.attempt_number === activeCallAttemptNum);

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

  const selectField = (id: string, text: string, value: string, onChange: (v: string) => void, options: { value: string; label: string }[]) => (
    <div>
      <label htmlFor={id} className={label}>{text}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={`${ui.input} cursor-pointer`}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  );
  const asOptions = (list: string[]) => list.map((v) => ({ value: v, label: v }));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <span className="font-display inline-flex items-center gap-2.5 text-[15px] font-bold text-ink">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-tint text-brand">
            {initialLead ? <UserRound className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
          </span>
          {initialLead ? `${initialLead.first_name} ${initialLead.last_name}` : 'Yangi lid'}
        </span>
      }
      maxWidth="4xl"
    >
      <form onSubmit={handleSubmit} className="font-display space-y-5 text-ink">
        {/* Contact */}
        <fieldset disabled={readOnly} className={plainFieldset}>
        <section className={section}>
          <h3 className={sectionTitle}>Aloqa ma’lumotlari</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="lead-first" className={label}>Ism</label>
              <input id="lead-first" required value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="Jasur" className={ui.input} />
            </div>
            <div>
              <label htmlFor="lead-last" className={label}>Familiya</label>
              <input id="lead-last" required value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Karimov" className={ui.input} />
            </div>
            <div>
              <label htmlFor="lead-phone" className={label}>Telefon</label>
              <input
                id="lead-phone"
                type="tel"
                inputMode="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+998 90 123-45-67"
                className={`${ui.input} tabular-nums`}
              />
            </div>
            <div>
              <label htmlFor="lead-tg" className={label}>
                Telegram <span className="font-normal text-slate-400">(ixtiyoriy)</span>
              </label>
              <input id="lead-tg" value={telegram} onChange={(e) => setTelegram(e.target.value)} placeholder="@jasur_k" className={ui.input} />
            </div>
          </div>
        </section>
        </fieldset>

        {/* Calls 1-5 */}
        <section className={section}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className={`${sectionTitle} flex items-center gap-2`}>
              <PhoneCall className="h-4 w-4 text-brand" />
              Qo‘ng‘iroqlar
            </h3>
            <span className="text-[13px] text-slate-500">5 tagacha urinish, rahbar va konsultant nazorati uchun</span>
          </div>

          <div role="tablist" aria-label="Qo‘ng‘iroq urinishlari" className="grid grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5].map((num) => {
              const existing = callAttempts.find((c) => c.attempt_number === num);
              const isSelected = activeCallAttemptNum === num;
              const tone = existing ? TONE[toneOf(existing.call_status)] : null;
              return (
                <button
                  key={num}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveCallAttemptNum(num)}
                  className={`flex min-h-[3.25rem] cursor-pointer flex-col items-center justify-center rounded-xl px-1 py-1.5 text-center transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 ${
                    isSelected
                      ? 'bg-ink text-white'
                      : tone
                        ? `${tone.soft} ring-1 ring-inset`
                        : 'bg-white text-slate-600 ring-1 ring-inset ring-line-strong hover:ring-brand'
                  }`}
                >
                  <span className="text-[13px] font-bold tabular-nums">{num}-qo‘ng‘iroq</span>
                  {existing && (
                    <span className={`mt-0.5 max-w-full truncate text-[11px] font-medium ${isSelected ? 'text-white/70' : ''}`}>
                      {CALL_RESULTS.find((r) => r.value === existing.call_status)?.label || existing.call_status}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <fieldset disabled={readOnly} className={`${plainFieldset} space-y-3 rounded-xl bg-canvas p-3.5 sm:p-4`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-[13px] font-semibold">{activeCallAttemptNum}-qo‘ng‘iroq natijasi</p>
              {currentIsSaved && <p className="text-[12px] text-slate-500">Yozgan: {currentAttempt.called_by}</p>}
            </div>
            <div role="radiogroup" aria-label="Qo‘ng‘iroq natijasi" className="flex flex-wrap gap-1.5">
              {CALL_RESULTS.map((r) => {
                const picked = currentIsSaved && currentAttempt.call_status === r.value;
                return (
                  <button
                    key={r.value}
                    type="button"
                    role="radio"
                    aria-checked={picked}
                    onClick={() => updateCurrentAttempt({ call_status: r.value })}
                    className={`inline-flex h-9 cursor-pointer items-center rounded-xl px-3 text-[13px] font-semibold transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 ${
                      picked ? TONE[r.tone].on : 'bg-white text-slate-600 ring-1 ring-inset ring-line-strong hover:text-ink hover:ring-brand'
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
            <div>
              <label htmlFor="call-note" className="sr-only">Mijoz nima dedi</label>
              <input
                id="call-note"
                type="text"
                value={currentAttempt.notes}
                onChange={(e) => updateCurrentAttempt({ notes: e.target.value })}
                placeholder="Mijoz nima dedi? Masalan: ertaga soat 10:00 da qayta qo‘ng‘iroq qiling"
                className={ui.input}
              />
            </div>
          </fieldset>
        </section>

        {/* Interest */}
        <fieldset disabled={readOnly} className={`${plainFieldset} space-y-5`}>
        <section className={section}>
          <h3 className={sectionTitle}>Qiziqishi va darajasi</h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {selectField('lead-program', 'Yo‘nalish', interestedProgram, setInterestedProgram, asOptions(PROGRAMS))}
            {selectField('lead-topik', 'TOPIK', topikLevel, setTopikLevel, asOptions(TOPIK))}
            {selectField('lead-ska', 'SKA', skaLevel, setSkaLevel, asOptions(SKA))}
            {selectField('lead-ielts', 'IELTS', ieltsScore, setIeltsScore, asOptions(IELTS))}
          </div>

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
            label="Tavsiya etilgan universitetlar (bir nechtasini tanlash mumkin)"
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="lead-major" className={label}>
                Mutaxassislik <span className="font-normal text-slate-400">(ixtiyoriy)</span>
              </label>
              <input
                id="lead-major"
                value={desiredMajor}
                onChange={(e) => setDesiredMajor(e.target.value)}
                placeholder="Computer Science, IT, Biznes"
                className={ui.input}
              />
            </div>
            {selectField('lead-source', 'Qayerdan keldi', leadSource, (v) => setLeadSource(v as LeadSource), SOURCES)}
          </div>
        </section>

        <div>
          <label htmlFor="lead-notes" className={label}>
            Izoh <span className="font-normal text-slate-400">(ixtiyoriy)</span>
          </label>
          <textarea
            id="lead-notes"
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Murojaat tafsilotlari va umumiy natija"
            className={`${ui.input} h-auto py-2.5`}
          />
        </div>
        </fieldset>

        <div className="flex justify-end gap-2 border-t border-line-soft pt-4">
          <button type="button" onClick={onClose} className={`${ui.secondaryButton} h-10`}>
            {readOnly ? 'Yopish' : 'Bekor qilish'}
          </button>
          {!readOnly && (
            <button type="submit" className={ui.primaryButton}>
              {initialLead ? 'O‘zgarishlarni saqlash' : 'Lidni qo‘shish'}
            </button>
          )}
        </div>
      </form>
    </Modal>
  );
};
