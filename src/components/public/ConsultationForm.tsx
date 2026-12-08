import React, { useEffect, useRef, useState } from 'react';
import { CalendarDays, Check, ChevronLeft, Info, Pencil, RotateCcw } from 'lucide-react';
import { useCentralData } from '../../hooks/useCentralData';
import { PrivacyPolicyDialog } from './PrivacyPolicy';

const STEPS = [
  { title: 'Shaxsiy ma’lumotlar', short: 'Shaxsiy', lead: 'Siz bilan qanday bog‘lanishimizni bilib olamiz.' },
  { title: 'Ta’lim', short: 'Ta’lim', lead: 'Hozirgi darajangiz va til sertifikatlaringiz.' },
  { title: 'Koreyadagi reja', short: 'Reja', lead: 'Qaysi bosqichda va nima o‘qimoqchisiz.' },
  { title: 'Moliyaviy ma’lumotlar', short: 'Moliya', lead: 'Viza uchun so‘raladigan moliyaviy hujjatlar.' },
  { title: 'Qo‘shimcha', short: 'Qo‘shimcha', lead: 'Pasport, safarlar va savollaringiz.' },
  { title: 'Tekshiring va yuboring', short: 'Tekshirish', lead: 'Javoblaringizni ko‘zdan kechiring. Xato bo‘lsa, «Tahrirlash» orqali tuzating.' },
];
const TOTAL = STEPS.length;
const REVIEW_STEP = TOTAL;

/** One group of answers on the review step, with a jump back to the step it came from. */
type Row = [label: string, value: string];
const ReviewGroup: React.FC<{ title: string; onEdit: () => void; rows: Row[] }> = ({ title, onEdit, rows }) => (
  <section className="rounded-2xl border border-line">
    <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
      <h4 className="text-[15px] font-bold text-ink sm:text-sm">{title}</h4>
      <button
        type="button"
        onClick={onEdit}
        className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[13px] font-semibold text-brand transition-colors hover:bg-brand/[0.06] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 sm:text-xs"
      >
        <Pencil className="h-3.5 w-3.5" />
        Tahrirlash
      </button>
    </div>
    <dl className="divide-y divide-line-soft">
      {rows.map(([k, v]) => (
        <div key={k} className="grid grid-cols-1 gap-0.5 px-4 py-2.5 sm:grid-cols-[11rem_1fr] sm:gap-4">
          <dt className="text-[13px] text-slate-500 sm:text-xs sm:leading-5">{k}</dt>
          <dd className={`text-[15px] font-medium leading-snug break-words sm:text-sm ${v ? 'text-ink' : 'text-slate-400'}`}>
            {v ? pretty(v) : 'Ko‘rsatilmagan'}
          </dd>
        </div>
      ))}
    </dl>
  </section>
);

/*
 * Birth date: the picker speaks ISO (yyyy-mm-dd); the stored answer stays
 * dd/mm/yyyy, the format staff have always seen in consultation_form_data.
 */
const pad = (n: number) => String(n).padStart(2, '0');
const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const isoToDmy = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
};
const dmyToIso = (dmy: string) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dmy);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : '';
};
const ageFromIso = (iso: string): number | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const now = new Date();
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < mo || (now.getMonth() + 1 === mo && now.getDate() < d)) age -= 1;
  return age >= 0 && age < 120 ? age : null;
};

/** Stored option values keep their ASCII apostrophes; this only prettifies what is shown. */
const pretty = (s: string) => s.replace(/([oOgG])'/g, '$1‘').replace(/'/g, '’');

const inputClass =
  'w-full h-12 rounded-xl border border-line-strong bg-white px-4 text-[15px] font-medium sm:h-11 sm:px-3.5 sm:text-sm text-ink placeholder:text-slate-400 transition-colors focus:outline-none focus:border-brand focus:ring-4 focus:ring-brand/10';

const Field: React.FC<{ label: string; hint?: string; required?: boolean; error?: string; htmlFor?: string; children: React.ReactNode }> = ({
  label,
  hint,
  required,
  error,
  htmlFor,
  children,
}) => (
  <div>
    <label htmlFor={htmlFor} className="mb-1.5 block text-[14px] font-semibold leading-snug text-ink sm:text-[13px]">
      {label}
      {required && <span className="ml-0.5 text-danger">*</span>}
      {hint && <span className="ml-1.5 font-normal text-slate-500">{hint}</span>}
    </label>
    {children}
    {error && <p className="mt-1.5 text-[13px] font-medium leading-snug text-danger-strong sm:text-xs">{error}</p>}
  </div>
);

const Choices: React.FC<{
  name: string;
  label: string;
  hint?: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
  cols?: string;
  /** Give the first option a row of its own (e.g. a long "none" answer above short levels). */
  spanFirst?: boolean;
}> = ({ name, label, hint, options, value, onChange, cols = 'grid-cols-1 sm:grid-cols-2', spanFirst }) => (
  <fieldset>
    <legend className="mb-2 block text-[14px] font-semibold leading-snug text-ink sm:text-[13px]">
      {label}
      {hint && <span className="ml-1.5 font-normal text-slate-500">{hint}</span>}
    </legend>
    <div className={`grid gap-2 ${cols}`}>
      {options.map((opt, i) => {
        const checked = value === opt;
        return (
          <label key={opt} className={`relative flex cursor-pointer ${spanFirst && i === 0 ? 'col-span-full' : ''}`}>
            <input type="radio" name={name} checked={checked} onChange={() => onChange(opt)} className="peer sr-only" />
            <span
              className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-[15px] leading-snug transition-colors sm:py-2.5 sm:text-sm peer-focus-visible:ring-4 peer-focus-visible:ring-brand/15 ${
                checked
                  ? 'border-brand bg-brand/[0.06] font-semibold text-brand'
                  : 'border-line-strong bg-white font-medium text-ink hover:border-brand/45'
              }`}
            >
              <span
                aria-hidden="true"
                className={`grid h-[18px] w-[18px] shrink-0 sm:h-4 sm:w-4 place-items-center rounded-full border-2 transition-colors ${
                  checked ? 'border-brand bg-brand' : 'border-line-muted bg-white'
                }`}
              >
                {checked && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
              </span>
              {pretty(opt)}
            </span>
          </label>
        );
      })}
    </div>
  </fieldset>
);

/** A fresh questionnaire. Option values keep their ASCII apostrophes (see pretty). */
const INITIAL_FORM = {
  // 1. SHAXSIY MA'LUMOTLAR
  fullName: '',
  birthDate: '',
  age: '',
  phone: '',
  socialHandle: '',
  address: '',

  // 2. TA'LIM MA'LUMOTLARI
  educationLevel: 'Maktab o\'quvchisi/bitiruvchisi',
  gpa: '',
  topikLevel: 'Yo\'q / Topshirmaganman',
  englishLevel: 'Yo\'q',
  englishScore: '',

  // 3. KOREYADAGI TA'LIM REJASI
  programTarget: 'Til kursi',
  fieldOfStudy: '',
  targetUniversity: '',
  universityPreference: 'Hali tanlamaganman, maslahat kerak',
  startSemester: 'Kuz semestri',
  startYear: '2026',

  // 4. MOLIYAVIY MA'LUMOTLAR
  topOnePercent: 'Bilmayman',
  parentAnnualIncome: '',
  bankAccountStatus: 'Yo\'q, hali yo\'q',

  // 5. QO'SHIMCHA MA'LUMOTLAR
  foreignPassport: 'Yo\'q, hali yo\'q',
  travelHistory: 'Yo\'q',
  additionalNotes: ''
};

/**
 * The free-consultation questionnaire: six steps, then a lead in the CRM
 * ("Website", "Yangi Murojaat"). It lives on its own page (ApplyPage, at
 * /apply and on apply.* hosts); it used to be a dialog inside the login page.
 */
export const ConsultationForm: React.FC = () => {
  const { addLead } = useCentralData();
  const [currentStep, setCurrentStep] = useState<number>(1);
  // Set when the visitor jumps back from the summary to fix one step.
  const [editingFromReview, setEditingFromReview] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ fullName?: string; phone?: string }>({});
  // Foydalanish shartlariga rozilik (shartlarning 1.2-bandi): oxirgi qadamda belgilanadi.
  // Belgini faqat shartlar oxirigacha o‘qilgandan keyin qo‘yish mumkin;
  // shungacha "yuborish" tugmasi bosilmaydi.
  const [consent, setConsent] = useState(false);
  const [policyRead, setPolicyRead] = useState(false);
  const [policyOpen, setPolicyOpen] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  // Form State matching PDF 100% 1-to-1
  const [formData, setFormData] = useState(() => ({ ...INITIAL_FORM }));

  // Each step starts at the top of the form: the page scrolls back up to it
  // if the visitor had scrolled past it.
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const top = bodyRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) window.scrollTo({ top: window.scrollY + top - 16, behavior: 'smooth' });
  }, [currentStep, isSubmitted]);

  const handleChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (field === 'fullName' || field === 'phone') {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validateContact = () => {
    const errors: { fullName?: string; phone?: string } = {};
    if (!formData.fullName.trim()) errors.fullName = 'Ism va familiyangizni kiriting.';
    if (formData.phone.replace(/\D/g, '').length < 9) errors.phone = 'Telefon raqamini to‘liq kiriting.';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentStep === 1 && !validateContact()) return;
    if (editingFromReview && currentStep < REVIEW_STEP) {
      setEditingFromReview(false);
      setCurrentStep(REVIEW_STEP);
    } else if (currentStep < TOTAL) {
      setCurrentStep((prev) => prev + 1);
    } else {
      handleSubmit();
    }
  };

  const editStep = (n: number) => {
    setEditingFromReview(true);
    setCurrentStep(n);
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const handleSubmit = async () => {
    if (!validateContact()) {
      editStep(1);
      return;
    }
    // The button is disabled without consent; Enter in a field still reaches here.
    if (!consent || submitting) return;

    const nameParts = formData.fullName.trim().split(/\s+/);
    const lastName = nameParts[0] || 'Arizachi';
    const firstName = nameParts.slice(1).join(' ') || nameParts[0] || 'Talaba';

    setSubmitting(true);
    setSubmitError('');
    try {
      await addLead({
        first_name: firstName,
        last_name: lastName,
        full_name: formData.fullName,
        phone: formData.phone,
        telegram: formData.socialHandle || '',
        interested_program: `${formData.programTarget} (${formData.fieldOfStudy || 'Yo\'nalish belgilanmagan'})`,
        topik_level: formData.topikLevel,
        ielts_score: formData.englishScore || formData.englishLevel,
        desired_university: formData.targetUniversity || '',
        desired_major: formData.fieldOfStudy || '',
        lead_source: 'Website',
        status: 'Yangi Murojaat',
        notes: `[📝 Bepul Maslahat So'rovnomasi]\n` +
          `• F.I.Sh: ${formData.fullName}\n` +
          `• Telefon: ${formData.phone}\n` +
          `• Manzil: ${formData.address || 'Kiritilmadi'}\n` +
          `• Ta'lim: ${formData.educationLevel} (GPA: ${formData.gpa || 'N/A'})\n` +
          `• TOPIK: ${formData.topikLevel} | Ingliz: ${formData.englishLevel} (${formData.englishScore || 'N/A'})\n` +
          `• Dastur: ${formData.programTarget} (${formData.fieldOfStudy || 'Yo\'nalish belgilanmagan'})\n` +
          `• Semestr: ${formData.startSemester} ${formData.startYear}\n` +
          `• TOP 1% Uni: ${formData.topOnePercent}\n` +
          `• Ota-ona daromadi: ${formData.parentAnnualIncome || 'Ko\'rsatilmadi'}\n` +
          `• Bank KDB $13k-18k: ${formData.bankAccountStatus}\n` +
          `• Pasport: ${formData.foreignPassport} | Chet el safari: ${formData.travelHistory}\n` +
          `• Qo'shimcha Izoh: ${formData.additionalNotes || 'Yo\'q'}\n` +
          `• Foydalanish shartlariga rozilik: Ha`,
        consultation_form_data: formData
      } as any, 'So‘rovnoma (Public)');
      setIsSubmitted(true);
    } catch (err: any) {
      console.error('Error submitting public consultation form:', err);
      setSubmitError(`So‘rovnoma yuborilmadi: ${err?.message || 'serverga ulanib bo‘lmadi'}. Qayta urinib ko‘ring yoki bizga qo‘ng‘iroq qiling.`);
    } finally {
      setSubmitting(false);
    }
  };

  /** After sending: an empty form for the next person (a family member, say). */
  function startOver() {
    setFormData({ ...INITIAL_FORM });
    setIsSubmitted(false);
    setCurrentStep(1);
    setEditingFromReview(false);
    setSubmitError('');
    setFieldErrors({});
    // The next person must agree for themselves; the policy, once read, stays read.
    setConsent(false);
  }

  const step = STEPS[currentStep - 1];
  const financeRequired = formData.topOnePercent !== 'Ha';

  return (
    <div className="font-display overflow-clip rounded-3xl border border-line bg-white shadow-[0_1px_2px_rgba(15,27,61,0.04)]">
        {/* Qadamlar */}
        {!isSubmitted && (
          <div className="border-b border-line px-5 pt-4 pb-3 sm:px-8">
            <ol className="grid grid-cols-6 gap-1.5" aria-label="So‘rovnoma qadamlari">
              {STEPS.map((s, i) => {
                const n = i + 1;
                const state =
                  n === currentStep ? 'current' : n < currentStep || editingFromReview ? 'done' : 'todo';
                return (
                  <li key={s.short} aria-current={state === 'current' ? 'step' : undefined}>
                    <span
                      className={`block h-1.5 rounded-full transition-colors duration-300 ${
                        state === 'todo' ? 'bg-line' : 'bg-brand'
                      }`}
                    />
                    <span
                      className={`mt-2 hidden items-center gap-1 text-[12px] font-semibold sm:flex ${
                        state === 'current' ? 'text-brand' : state === 'done' ? 'text-ink' : 'text-slate-400'
                      }`}
                    >
                      {state === 'done' && <Check className="h-3.5 w-3.5" />}
                      {s.short}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        )}

        {/* Tana */}
        <div ref={bodyRef} className="scroll-mt-4">
          {isSubmitted ? (
            <div className="de-rise flex flex-col items-center px-6 py-14 text-center sm:px-10 sm:py-16">
              <span className="grid h-16 w-16 place-items-center rounded-full bg-brand text-white">
                <Check className="h-8 w-8" strokeWidth={2.5} />
              </span>
              <h3 className="mt-6 text-2xl font-extrabold tracking-[-0.02em] text-ink">So‘rovnomangiz qabul qilindi</h3>
              <p className="mt-3 max-w-md text-[15px] leading-relaxed text-slate-600">
                Rahmat! Dong-Eun Consulting mutaxassisi tez orada siz ko‘rsatgan raqamga qo‘ng‘iroq qiladi.
              </p>
              <button
                type="button"
                onClick={startOver}
                className="mt-8 inline-flex h-12 items-center gap-2 rounded-xl border border-line-strong bg-white px-6 text-[15px] font-semibold text-ink transition-[color,border-color,transform] duration-150 hover:border-brand hover:text-brand active:scale-[0.97] cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/20"
              >
                <RotateCcw className="h-4 w-4" />
                Yana bir so‘rovnoma
              </button>
            </div>
          ) : (
            <form id="consult-form" onSubmit={handleNext} noValidate className="px-5 py-6 sm:px-8 sm:py-7">
              <div key={currentStep} className="de-rise">
                <p className="text-[13px] font-semibold text-brand sm:text-xs">{currentStep}-qadam, jami {TOTAL}</p>
                <h3 className="mt-1 text-[1.4rem] font-extrabold leading-tight tracking-[-0.02em] text-ink sm:text-xl">{step.title}</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-slate-600 sm:text-sm">{step.lead}</p>

                <div className="mt-6 space-y-5 sm:mt-5 sm:space-y-4">
                  {/* 1-QADAM: SHAXSIY MA'LUMOTLAR */}
                  {currentStep === 1 && (
                    <>
                      <Field label="Familiya, ism, sharif" required error={fieldErrors.fullName} htmlFor="c-name">
                        <input
                          id="c-name"
                          type="text"
                          autoComplete="name"
                          placeholder="Masalan: Shomurodov Eldor Botirovich"
                          value={formData.fullName}
                          onChange={(e) => handleChange('fullName', e.target.value)}
                          aria-invalid={!!fieldErrors.fullName}
                          className={`${inputClass} ${fieldErrors.fullName ? 'border-danger' : ''}`}
                        />
                      </Field>

                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4">
                        <Field label="Telefon raqami" required error={fieldErrors.phone} htmlFor="c-phone">
                          <input
                            id="c-phone"
                            type="tel"
                            inputMode="tel"
                            autoComplete="tel"
                            placeholder="+998 90 123 45 67"
                            value={formData.phone}
                            onChange={(e) => handleChange('phone', e.target.value)}
                            aria-invalid={!!fieldErrors.phone}
                            className={`${inputClass} ${fieldErrors.phone ? 'border-danger' : ''}`}
                          />
                        </Field>
                        <Field label="Telegram yoki Instagram" hint="ixtiyoriy" htmlFor="c-social">
                          <input
                            id="c-social"
                            type="text"
                            placeholder="@username"
                            value={formData.socialHandle}
                            onChange={(e) => handleChange('socialHandle', e.target.value)}
                            className={inputClass}
                          />
                        </Field>
                      </div>

                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-4">
                        <Field label="Tug‘ilgan sana" htmlFor="c-birth">
                          <div className="relative">
                            <input
                              id="c-birth"
                              type="date"
                              min="1950-01-01"
                              max={todayIso()}
                              value={dmyToIso(formData.birthDate)}
                              onChange={(e) => {
                                const iso = e.target.value;
                                handleChange('birthDate', isoToDmy(iso));
                                const age = ageFromIso(iso);
                                if (age !== null) handleChange('age', String(age));
                              }}
                              // The global stylesheet hides the native calendar icon, so the
                              // whole field opens the picker instead.
                              onClick={(e) => {
                                try {
                                  (e.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.();
                                } catch {
                                  /* not user-activated or unsupported: typing still works */
                                }
                              }}
                              className={`${inputClass} cursor-pointer appearance-none pr-11 text-left [&::-webkit-date-and-time-value]:text-left`}
                            />
                            <CalendarDays
                              aria-hidden="true"
                              className="pointer-events-none absolute right-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-400"
                            />
                          </div>
                        </Field>
                        <Field label="Yoshingiz" htmlFor="c-age">
                          <input
                            id="c-age"
                            type="text"
                            inputMode="numeric"
                            placeholder="22"
                            value={formData.age}
                            onChange={(e) => handleChange('age', e.target.value)}
                            className={inputClass}
                          />
                        </Field>
                      </div>

                      <Field label="Yashash manzili" hint="viloyat, shahar" htmlFor="c-address">
                        <input
                          id="c-address"
                          type="text"
                          placeholder="Masalan: Farg‘ona viloyati, Qo‘qon shahri"
                          value={formData.address}
                          onChange={(e) => handleChange('address', e.target.value)}
                          className={inputClass}
                        />
                      </Field>
                    </>
                  )}

                  {/* 2-QADAM: TA'LIM MA'LUMOTLARI */}
                  {currentStep === 2 && (
                    <>
                      <Choices
                        name="educationLevel"
                        label="Hozirgi ta’lim darajangiz"
                        options={[
                          'Maktab o\'quvchisi/bitiruvchisi',
                          'Kollej/litsey bitiruvchisi',
                          'Bakalavr talabasi',
                          'Bakalavr bitiruvchisi',
                          'Magistr'
                        ]}
                        value={formData.educationLevel}
                        onChange={(v) => handleChange('educationLevel', v)}
                      />

                      <Field label="O‘rtacha baho (GPA)" hint="bo‘lsa" htmlFor="c-gpa">
                        <input
                          id="c-gpa"
                          type="text"
                          placeholder="Masalan: 4.5 yoki 85%"
                          value={formData.gpa}
                          onChange={(e) => handleChange('gpa', e.target.value)}
                          className={inputClass}
                        />
                      </Field>

                      <Choices
                        name="topikLevel"
                        label="TOPIK darajangiz"
                        options={[
                          'Yo\'q / Topshirmaganman',
                          'TOPIK 1',
                          'TOPIK 2',
                          'TOPIK 3',
                          'TOPIK 4',
                          'TOPIK 5',
                          'TOPIK 6'
                        ]}
                        value={formData.topikLevel}
                        onChange={(v) => handleChange('topikLevel', v)}
                        cols="grid-cols-2 sm:grid-cols-3"
                        spanFirst
                      />

                      <Choices
                        name="englishLevel"
                        label="Ingliz tili sertifikati"
                        options={['Yo\'q', 'IELTS', 'TOEFL', 'Boshqa']}
                        value={formData.englishLevel}
                        onChange={(v) => handleChange('englishLevel', v)}
                        cols="grid-cols-2 sm:grid-cols-4"
                      />

                      {formData.englishLevel !== 'Yo\'q' && (
                        <div className="de-rise">
                          <Field label="Ballingiz" htmlFor="c-eng">
                            <input
                              id="c-eng"
                              type="text"
                              placeholder="Masalan: IELTS 6.0"
                              value={formData.englishScore}
                              onChange={(e) => handleChange('englishScore', e.target.value)}
                              className={inputClass}
                            />
                          </Field>
                        </div>
                      )}
                    </>
                  )}

                  {/* 3-QADAM: KOREYADAGI TA'LIM REJASI */}
                  {currentStep === 3 && (
                    <>
                      <Choices
                        name="programTarget"
                        label="Qaysi bosqichga hujjat topshirmoqchisiz?"
                        options={[
                          'Til kursi',
                          'Kasbiy ta\'lim (Kollej)',
                          'Bakalavr',
                          'Magistratura',
                          'PhD (Doktorantura)'
                        ]}
                        value={formData.programTarget}
                        onChange={(v) => handleChange('programTarget', v)}
                      />

                      <Field label="Yo‘nalish (mutaxassislik)" htmlFor="c-field">
                        <input
                          id="c-field"
                          type="text"
                          placeholder="Masalan: biznes boshqaruvi, IT, dizayn"
                          value={formData.fieldOfStudy}
                          onChange={(e) => handleChange('fieldOfStudy', e.target.value)}
                          className={inputClass}
                        />
                      </Field>

                      <Choices
                        name="universityPreference"
                        label="Universitetni tanladingizmi?"
                        options={['Aniq tanlaganman', 'Hali tanlamaganman, maslahat kerak']}
                        value={formData.universityPreference}
                        onChange={(v) => handleChange('universityPreference', v)}
                      />

                      <Field label="Universitet nomi" hint="tanlagan bo‘lsangiz" htmlFor="c-uni">
                        <input
                          id="c-uni"
                          type="text"
                          placeholder="Masalan: Seul Milliy Universiteti, Inha, Kookmin"
                          value={formData.targetUniversity}
                          onChange={(e) => handleChange('targetUniversity', e.target.value)}
                          className={inputClass}
                        />
                      </Field>

                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-[1fr_9rem]">
                        <Choices
                          name="startSemester"
                          label="Qachon boshlamoqchisiz?"
                          options={['Bahor semestri', 'Kuz semestri']}
                          value={formData.startSemester}
                          onChange={(v) => handleChange('startSemester', v)}
                          cols="grid-cols-2"
                        />
                        <Field label="Yil" htmlFor="c-year">
                          <input
                            id="c-year"
                            type="text"
                            inputMode="numeric"
                            maxLength={4}
                            placeholder="2026"
                            value={formData.startYear}
                            onChange={(e) => handleChange('startYear', e.target.value)}
                            className={`${inputClass} mt-0.5`}
                          />
                        </Field>
                      </div>
                    </>
                  )}

                  {/* 4-QADAM: MOLIYAVIY MA'LUMOTLAR */}
                  {currentStep === 4 && (
                    <>
                      <Choices
                        name="topOnePercent"
                        label="TOP 1% universitetlarga topshirasizmi?"
                        hint="yuqori TOPIK/GPA asosida"
                        options={['Ha', 'Yo\'q', 'Bilmayman']}
                        value={formData.topOnePercent}
                        onChange={(v) => handleChange('topOnePercent', v)}
                        cols="grid-cols-1 sm:grid-cols-3"
                      />

                      <div className="flex gap-3 rounded-xl bg-brand-tint px-4 py-3.5 text-[14px] leading-relaxed sm:py-3 sm:text-[13px] text-ink">
                        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                        <p className="text-ink">
                          TOP 1% universitetlarga topshirsangiz, ota-onangiz daromadi va bank hisobvarag‘i talab qilinmaydi.
                          {financeRequired ? ' Aks holda quyidagilarni to‘ldiring.' : ''}
                        </p>
                      </div>

                      {financeRequired && (
                        <div className="de-rise space-y-5">
                          <Field label="Ota-onangizning yillik daromadi" htmlFor="c-income">
                            <input
                              id="c-income"
                              type="text"
                              placeholder="Masalan: rasmiy daromad bor, $5 000 dan ortiq"
                              value={formData.parentAnnualIncome}
                              onChange={(e) => handleChange('parentAnnualIncome', e.target.value)}
                              className={inputClass}
                            />
                          </Field>

                          <Choices
                            name="bankAccountStatus"
                            label="Bank hisobvarag‘ingiz bormi?"
                            hint="KDB, $13 000–18 000"
                            options={['Ha, bor', 'Yo\'q, hali yo\'q']}
                            value={formData.bankAccountStatus}
                            onChange={(v) => handleChange('bankAccountStatus', v)}
                          />
                        </div>
                      )}
                    </>
                  )}

                  {/* 5-QADAM: QO'SHIMCHA MA'LUMOTLAR */}
                  {currentStep === 5 && (
                    <>
                      <Choices
                        name="foreignPassport"
                        label="Xorijga chiqish pasportingiz bormi?"
                        options={['Ha, bor', 'Yo\'q, hali yo\'q']}
                        value={formData.foreignPassport}
                        onChange={(v) => handleChange('foreignPassport', v)}
                      />

                      <Choices
                        name="travelHistory"
                        label="Ilgari chet elga chiqqanmisiz?"
                        options={['Ha', 'Yo\'q']}
                        value={formData.travelHistory}
                        onChange={(v) => handleChange('travelHistory', v)}
                      />

                      <Field label="Savol yoki izohingiz" hint="ixtiyoriy" htmlFor="c-notes">
                        <textarea
                          id="c-notes"
                          rows={4}
                          placeholder="Bizga nima haqida gaplashmoqchi ekaningizni yozing"
                          value={formData.additionalNotes}
                          onChange={(e) => handleChange('additionalNotes', e.target.value)}
                          className={`${inputClass} h-auto min-h-[7rem] resize-y py-3 leading-relaxed sm:h-auto sm:min-h-[6rem]`}
                        />
                      </Field>
                    </>
                  )}
                  {/* 6-QADAM: TEKSHIRISH */}
                  {currentStep === REVIEW_STEP && (
                    <>
                      <ReviewGroup
                        title="Shaxsiy ma’lumotlar"
                        onEdit={() => editStep(1)}
                        rows={[
                          ['F.I.Sh.', formData.fullName],
                          ['Telefon', formData.phone],
                          ['Telegram / Instagram', formData.socialHandle],
                          ['Tug‘ilgan sana', formData.birthDate],
                          ['Yosh', formData.age],
                          ['Manzil', formData.address],
                        ]}
                      />
                      <ReviewGroup
                        title="Ta’lim"
                        onEdit={() => editStep(2)}
                        rows={[
                          ['Ta’lim darajasi', formData.educationLevel],
                          ['GPA', formData.gpa],
                          ['TOPIK', formData.topikLevel],
                          [
                            'Ingliz tili',
                            formData.englishLevel === "Yo'q"
                              ? formData.englishLevel
                              : [formData.englishLevel, formData.englishScore].filter(Boolean).join(', '),
                          ],
                        ]}
                      />
                      <ReviewGroup
                        title="Koreyadagi reja"
                        onEdit={() => editStep(3)}
                        rows={[
                          ['Bosqich', formData.programTarget],
                          ['Yo‘nalish', formData.fieldOfStudy],
                          ['Universitet tanlovi', formData.universityPreference],
                          ['Universitet', formData.targetUniversity],
                          ['Boshlash', [formData.startSemester, formData.startYear].filter(Boolean).join(', ')],
                        ]}
                      />
                      <ReviewGroup
                        title="Moliyaviy ma’lumotlar"
                        onEdit={() => editStep(4)}
                        rows={[
                          ['TOP 1% universitet', formData.topOnePercent],
                          ...(financeRequired
                            ? ([
                                ['Ota-ona daromadi', formData.parentAnnualIncome],
                                ['Bank hisobvarag‘i', formData.bankAccountStatus],
                              ] as Row[])
                            : []),
                        ]}
                      />
                      <ReviewGroup
                        title="Qo‘shimcha"
                        onEdit={() => editStep(5)}
                        rows={[
                          ['Xorijga chiqish pasporti', formData.foreignPassport],
                          ['Chet elga chiqqanmi', formData.travelHistory],
                          ['Savol yoki izoh', formData.additionalNotes],
                        ]}
                      />

                      <div>
                        <label
                          className={`flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3.5 transition-colors ${
                            consent ? 'border-brand bg-brand/[0.04]' : 'border-line-strong'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={consent}
                            onClick={(e) => {
                              // Not read yet: open the policy instead of ticking the box.
                              if (!policyRead) {
                                e.preventDefault();
                                setPolicyOpen(true);
                              }
                            }}
                            // React may still fire onChange after preventDefault; the guard keeps the box clear.
                            onChange={(e) => policyRead && setConsent(e.target.checked)}
                            aria-describedby={!policyRead ? 'c-consent-hint' : undefined}
                            className="mt-0.5 h-[18px] w-[18px] shrink-0 cursor-pointer rounded accent-brand"
                          />
                          <span className="text-[14px] leading-relaxed text-ink sm:text-[13px]">
                            <button
                              type="button"
                              onClick={(e) => {
                                // Inside the label: open the policy without ticking the box.
                                e.preventDefault();
                                setPolicyOpen(true);
                              }}
                              className="font-semibold text-brand underline underline-offset-2 hover:text-brand-hover cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 rounded"
                            >
                              Foydalanish shartlari
                            </button>{' '}
                            bilan tanishdim va shaxsga doir ma’lumotlarimga ishlov berilishiga roziman.
                          </span>
                        </label>
                        {!policyRead && (
                          <p id="c-consent-hint" className="mt-1.5 text-[13px] font-medium leading-snug text-slate-500 sm:text-xs">
                            So‘rovnomani yuborish uchun avval foydalanish shartlarini oxirigacha o‘qing va rozilik bildiring.
                          </p>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Tugmalar */}
        {!isSubmitted && (
          <footer className="sticky bottom-0 z-10 border-t border-line bg-white/95 px-5 py-4 backdrop-blur sm:px-8">
            {submitError && (
              <p role="alert" className="mb-3 rounded-xl border border-danger/25 bg-danger-tint px-4 py-3 text-sm font-semibold text-danger-strong">
                {submitError}
              </p>
            )}
            <div className="flex items-center gap-3">
              {currentStep > 1 && (
                <button
                  type="button"
                  onClick={handlePrev}
                  className="inline-flex h-12 items-center gap-1.5 rounded-xl px-4 text-[15px] font-semibold sm:h-11 sm:text-sm text-slate-600 transition-colors hover:bg-slate-100 hover:text-ink cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/20"
                >
                  <ChevronLeft className="h-5 w-5" />
                  Orqaga
                </button>
              )}
              <button
                type="submit"
                form="consult-form"
                disabled={submitting || (currentStep === REVIEW_STEP && !consent)}
                title={currentStep === REVIEW_STEP && !consent ? 'Avval foydalanish shartlariga rozilik bildiring' : undefined}
                className="ml-auto inline-flex h-12 min-w-[9rem] items-center justify-center gap-2 rounded-xl bg-brand px-6 text-[15px] font-bold sm:h-11 sm:text-sm text-white transition-colors hover:bg-brand-hover active:bg-brand-press disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/30"
              >
                {submitting && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" aria-hidden="true" />}
                {editingFromReview && currentStep < REVIEW_STEP ? 'Tekshirishga qaytish' : currentStep < TOTAL ? 'Keyingisi' : submitting ? 'Yuborilmoqda' : 'So‘rovnomani yuborish'}
              </button>
            </div>
          </footer>
        )}

        <PrivacyPolicyDialog
          open={policyOpen}
          onClose={() => setPolicyOpen(false)}
          onAccept={() => {
            setPolicyRead(true);
            setConsent(true);
            setPolicyOpen(false);
          }}
        />
    </div>
  );
};
