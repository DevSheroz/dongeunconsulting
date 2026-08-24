import React, { useState } from 'react';
import { X, CheckCircle2, ChevronRight, ChevronLeft, Send, Sparkles, FileText } from 'lucide-react';
import { useCentralData } from '../../hooks/useCentralData';

interface ConsultationFormModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ConsultationFormModal: React.FC<ConsultationFormModalProps> = ({ isOpen, onClose }) => {
  const { addLead } = useCentralData();
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);

  // Form State matching PDF 100% 1-to-1
  const [formData, setFormData] = useState({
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
  });

  if (!isOpen) return null;

  const handleChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentStep < 5) {
      setCurrentStep((prev) => prev + 1);
    } else {
      handleSubmit();
    }
  };

  const handlePrev = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const handleSubmit = async () => {
    if (!formData.fullName || !formData.phone) {
      alert('Iltimos, ismingiz va telefon raqamingizni to\'liq kiriting!');
      setCurrentStep(1);
      return;
    }

    try {
      await addLead({
        full_name: formData.fullName,
        phone: formData.phone,
        lead_source: 'So\'rovnoma',
        notes: `[📝 Bepul Maslahat So'rovnomasi]\n` +
          `• Manzil: ${formData.address || 'Kiritilmadi'}\n` +
          `• Ta'lim: ${formData.educationLevel} (GPA: ${formData.gpa || 'N/A'})\n` +
          `• TOPIK: ${formData.topikLevel} | Ingliz: ${formData.englishLevel} (${formData.englishScore || 'N/A'})\n` +
          `• Dastur: ${formData.programTarget} (${formData.fieldOfStudy || 'Yo\'nalish belgilanmagan'})\n` +
          `• Semestr: ${formData.startSemester} ${formData.startYear}\n` +
          `• TOP 1% Uni: ${formData.topOnePercent}\n` +
          `• Ota-ona daromadi: ${formData.parentAnnualIncome || 'Ko\'rsatilmadi'}\n` +
          `• Bank KDB $13k-18k: ${formData.bankAccountStatus}\n` +
          `• Pasport: ${formData.foreignPassport} | Chet el safari: ${formData.travelHistory}\n` +
          `• Qo'shimcha Izoh: ${formData.additionalNotes || 'Yo\'q'}`,
        consultation_form_data: formData
      });
      setIsSubmitted(true);
    } catch (err) {
      console.error('Error submitting form:', err);
      setIsSubmitted(true);
    }
  };

  const resetAndClose = () => {
    setIsSubmitted(false);
    setCurrentStep(1);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/85 backdrop-blur-md overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-4xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto">
        
        {/* Header with DONG-EUN Logo */}
        <div className="bg-slate-900 text-white p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-slate-950 p-1 border border-sky-400/60 flex items-center justify-center flex-shrink-0">
              <img src="/dong_eun_logo_transparent.png" alt="Dong-Eun" className="h-full w-full object-contain" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-wider uppercase text-white">Dong - Eun Consulting</h2>
              <p className="text-xs sm:text-sm text-amber-400 font-bold tracking-wide">/ Bepul Maslahat So'rovnomasi</p>
            </div>
          </div>
          <button
            onClick={resetAndClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Stepper Progress Bar */}
        {!isSubmitted && (
          <div className="bg-slate-50 px-6 sm:px-8 py-3.5 border-b border-slate-200 flex items-center justify-between text-xs sm:text-sm font-bold text-slate-600">
            {[
              { num: 1, label: 'Shaxsiy' },
              { num: 2, label: 'Ta\'lim' },
              { num: 3, label: 'Reja' },
              { num: 4, label: 'Moliya' },
              { num: 5, label: 'Qo\'shimcha' },
            ].map((s) => (
              <div
                key={s.num}
                className={`flex items-center gap-2 ${
                  currentStep === s.num
                    ? 'text-dongeun-royal font-black'
                    : currentStep > s.num
                    ? 'text-emerald-600'
                    : 'text-slate-400'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full text-xs flex items-center justify-center font-bold ${
                    currentStep === s.num
                      ? 'bg-dongeun-royal text-white shadow-md shadow-blue-600/30'
                      : currentStep > s.num
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {currentStep > s.num ? '✓' : s.num}
                </span>
                <span className="hidden sm:inline">{s.label}</span>
              </div>
            ))}
          </div>
        )}

        {/* Body Content */}
        <div className="p-6 sm:p-8 max-h-[80vh] overflow-y-auto">
          {isSubmitted ? (
            <div className="py-12 text-center space-y-5">
              <div className="w-20 h-20 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center border-2 border-emerald-300 shadow-lg">
                <CheckCircle2 className="w-12 h-12 animate-bounce" />
              </div>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 uppercase tracking-wide">RAHMAT!</h3>
              <p className="text-sm sm:text-base text-slate-700 leading-relaxed max-w-lg mx-auto bg-amber-50 p-5 rounded-2xl border border-amber-200 text-amber-950 font-semibold shadow-sm">
                So'rovnomani to'ldirganingiz uchun tashakkur. Dong-Eun Consulting mutaxassisi tez orada siz bilan bog'lanadi.
              </p>
              <button
                onClick={resetAndClose}
                className="mt-6 px-8 py-3 bg-dongeun-royal hover:bg-blue-700 text-white font-extrabold text-sm rounded-xl shadow-lg transition-all"
              >
                Oynani Yopish
              </button>
            </div>
          ) : (
            <form onSubmit={handleNext} className="space-y-6">
              
              {/* STEP 1: SHAXSIY MA'LUMOTLAR */}
              {currentStep === 1 && (
                <div className="space-y-5 animate-fade-in">
                  <div className="bg-slate-900 text-white text-xs sm:text-sm font-black uppercase px-4 py-2.5 rounded-xl tracking-wider shadow-sm">
                    1. SHAXSIY MA'LUMOTLAR
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-1.5">
                      F.I.Sh. (to'liq) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Masalan: Shomurodov Eldor Botirovich"
                      value={formData.fullName}
                      onChange={(e) => handleChange('fullName', e.target.value)}
                      className="w-full px-4 py-3 text-xs sm:text-sm bg-white text-slate-900 font-semibold placeholder:text-slate-400 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 shadow-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-1.5">
                        Tug'ilgan sana <span className="text-slate-400 font-normal">(kun/oy/yil)</span>
                      </label>
                      <input
                        type="text"
                        placeholder="Masalan: 15/04/2004"
                        value={formData.birthDate}
                        onChange={(e) => handleChange('birthDate', e.target.value)}
                        className="w-full px-4 py-3 text-xs sm:text-sm bg-white text-slate-900 font-semibold placeholder:text-slate-400 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 shadow-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-1.5">Yoshi</label>
                      <input
                        type="text"
                        placeholder="Masalan: 22 yosh"
                        value={formData.age}
                        onChange={(e) => handleChange('age', e.target.value)}
                        className="w-full px-4 py-3 text-xs sm:text-sm bg-white text-slate-900 font-semibold placeholder:text-slate-400 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 shadow-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-1.5">
                        Telefon raqami <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="+998 (90) 123-45-67"
                        value={formData.phone}
                        onChange={(e) => handleChange('phone', e.target.value)}
                        className="w-full px-4 py-3 text-xs sm:text-sm bg-white text-slate-900 font-semibold placeholder:text-slate-400 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 shadow-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-1.5">
                        Telegram / Instagram <span className="text-slate-400 font-normal">(ixtiyoriy)</span>
                      </label>
                      <input
                        type="text"
                        placeholder="@username"
                        value={formData.socialHandle}
                        onChange={(e) => handleChange('socialHandle', e.target.value)}
                        className="w-full px-4 py-3 text-xs sm:text-sm bg-white text-slate-900 font-semibold placeholder:text-slate-400 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 shadow-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-1.5">
                      Yashash manzili <span className="text-slate-400 font-normal">(viloyat / shahar)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Masalan: Farg'ona viloyati, Qo'qon shahar"
                      value={formData.address}
                      onChange={(e) => handleChange('address', e.target.value)}
                      className="w-full px-4 py-3 text-xs sm:text-sm bg-white text-slate-900 font-semibold placeholder:text-slate-400 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 shadow-xs"
                    />
                  </div>
                </div>
              )}

              {/* STEP 2: TA'LIM MA'LUMOTLARI */}
              {currentStep === 2 && (
                <div className="space-y-5 animate-fade-in">
                  <div className="bg-slate-900 text-white text-xs sm:text-sm font-black uppercase px-4 py-2.5 rounded-xl tracking-wider shadow-sm">
                    2. TA'LIM MA'LUMOTLARI
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-2.5">Hozirgi ta'lim darajangiz:</label>
                    <div className="space-y-2.5">
                      {[
                        'Maktab o\'quvchisi/bitiruvchisi',
                        'Kollej/litsey bitiruvchisi',
                        'Bakalavr talabasi',
                        'Bakalavr bitiruvchisi',
                        'Magistr'
                      ].map((item) => (
                        <label key={item} className="flex items-center gap-3 text-xs sm:text-sm text-slate-800 font-medium cursor-pointer hover:text-slate-900 p-2 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200">
                          <input
                            type="radio"
                            name="educationLevel"
                            checked={formData.educationLevel === item}
                            onChange={() => handleChange('educationLevel', item)}
                            className="w-4 h-4 text-dongeun-royal focus:ring-sky-500"
                          />
                          <span>{item}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-1.5">
                      O'rtacha baho (GPA) <span className="text-slate-400 font-normal">(agar bor bo'lsa)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Masalan: 4.5 yoki 85%"
                      value={formData.gpa}
                      onChange={(e) => handleChange('gpa', e.target.value)}
                      className="w-full px-4 py-3 text-xs sm:text-sm bg-white text-slate-900 font-semibold placeholder:text-slate-400 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 shadow-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-2.5">TOPIK darajangiz:</label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {[
                        'Yo\'q / Topshirmaganman',
                        'TOPIK 1',
                        'TOPIK 2',
                        'TOPIK 3',
                        'TOPIK 4',
                        'TOPIK 5',
                        'TOPIK 6'
                      ].map((lvl) => (
                        <label key={lvl} className="flex items-center gap-2.5 text-xs sm:text-sm font-medium text-slate-800 p-2.5 border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer">
                          <input
                            type="radio"
                            name="topikLevel"
                            checked={formData.topikLevel === lvl}
                            onChange={() => handleChange('topikLevel', lvl)}
                            className="w-4 h-4 text-dongeun-royal focus:ring-sky-500"
                          />
                          <span>{lvl}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-1.5">
                      Ingliz tili darajangiz: <span className="text-slate-400 font-normal">(ball bo'lsa, pastda yozing)</span>
                    </label>
                    <div className="flex flex-wrap gap-4 mb-2.5">
                      {['Yo\'q', 'IELTS', 'TOEFL', 'Boshqa'].map((eng) => (
                        <label key={eng} className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-800 cursor-pointer">
                          <input
                            type="radio"
                            name="englishLevel"
                            checked={formData.englishLevel === eng}
                            onChange={() => handleChange('englishLevel', eng)}
                            className="w-4 h-4 text-dongeun-royal focus:ring-sky-500"
                          />
                          <span>{eng}</span>
                        </label>
                      ))}
                    </div>
                    <input
                      type="text"
                      placeholder="Til balingiz (masalan: IELTS 6.0)"
                      value={formData.englishScore}
                      onChange={(e) => handleChange('englishScore', e.target.value)}
                      className="w-full px-4 py-3 text-xs sm:text-sm bg-white text-slate-900 font-semibold placeholder:text-slate-400 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 shadow-xs"
                    />
                  </div>
                </div>
              )}

              {/* STEP 3: KOREYADAGI TA'LIM REJASI */}
              {currentStep === 3 && (
                <div className="space-y-5 animate-fade-in">
                  <div className="bg-slate-900 text-white text-xs sm:text-sm font-black uppercase px-4 py-2.5 rounded-xl tracking-wider shadow-sm">
                    3. KOREYADAGI TA'LIM REJASI
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-2.5">Qaysi bosqichga hujjat topshirmoqchisiz?</label>
                    <div className="space-y-2.5">
                      {[
                        'Til kursi',
                        'Kasbiy ta\'lim (Kollej)',
                        'Bakalavr',
                        'Magistratura',
                        'PhD (Doktorantura)'
                      ].map((prog) => (
                        <label key={prog} className="flex items-center gap-3 text-xs sm:text-sm text-slate-800 font-medium cursor-pointer hover:text-slate-900 p-2 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200">
                          <input
                            type="radio"
                            name="programTarget"
                            checked={formData.programTarget === prog}
                            onChange={() => handleChange('programTarget', prog)}
                            className="w-4 h-4 text-dongeun-royal focus:ring-sky-500"
                          />
                          <span>{prog}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-1.5">
                      O'qimoqchi bo'lgan yo'nalish <span className="text-slate-400 font-normal">(mutaxassislik)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Masalan: Biznes Boshqaruvi, IT, Dizayn..."
                      value={formData.fieldOfStudy}
                      onChange={(e) => handleChange('fieldOfStudy', e.target.value)}
                      className="w-full px-4 py-3 text-xs sm:text-sm bg-white text-slate-900 font-semibold placeholder:text-slate-400 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 shadow-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-1.5">
                      Topshirmoqchi bo'lgan universitet <span className="text-slate-400 font-normal">(bo'lsa; bo'lmasa bo'sh qoldiring)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Masalan: Seul Milliy Universiteti, Inha, Kookmin..."
                      value={formData.targetUniversity}
                      onChange={(e) => handleChange('targetUniversity', e.target.value)}
                      className="w-full px-4 py-3 text-xs sm:text-sm bg-white text-slate-900 font-semibold placeholder:text-slate-400 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 shadow-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-2.5">Universitet tanlovi bo'yicha:</label>
                    <div className="space-y-2.5">
                      {[
                        'Aniq tanlaganman',
                        'Hali tanlamaganman, maslahat kerak'
                      ].map((pref) => (
                        <label key={pref} className="flex items-center gap-3 text-xs sm:text-sm text-slate-800 font-medium cursor-pointer">
                          <input
                            type="radio"
                            name="universityPreference"
                            checked={formData.universityPreference === pref}
                            onChange={() => handleChange('universityPreference', pref)}
                            className="w-4 h-4 text-dongeun-royal focus:ring-sky-500"
                          />
                          <span>{pref}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-1.5">
                        O'qishni boshlamoqchi bo'lgan muddat:
                      </label>
                      <div className="flex gap-4 pt-1">
                        {['Bahor semestri', 'Kuz semestri'].map((sem) => (
                          <label key={sem} className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-800 cursor-pointer">
                            <input
                              type="radio"
                              name="startSemester"
                              checked={formData.startSemester === sem}
                              onChange={() => handleChange('startSemester', sem)}
                              className="w-4 h-4 text-dongeun-royal focus:ring-sky-500"
                            />
                            <span>{sem}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-1.5">Yil <span className="text-slate-400 font-normal">(masalan: 2027)</span></label>
                      <input
                        type="text"
                        placeholder="2026"
                        value={formData.startYear}
                        onChange={(e) => handleChange('startYear', e.target.value)}
                        className="w-full px-4 py-3 text-xs sm:text-sm bg-white text-slate-900 font-semibold placeholder:text-slate-400 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 shadow-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: MOLIYAVIY MA'LUMOTLAR */}
              {currentStep === 4 && (
                <div className="space-y-5 animate-fade-in">
                  <div className="bg-slate-900 text-white text-xs sm:text-sm font-black uppercase px-4 py-2.5 rounded-xl tracking-wider shadow-sm">
                    4. MOLIYAVIY MA'LUMOTLAR
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-2.5">
                      1% TOP Universitetlar toifasiga topshirasizmi ? <span className="text-slate-400 font-normal">(yuqori TOPIK/GPA asosida)</span>
                    </label>
                    <div className="flex gap-5">
                      {['Ha', 'Yo\'q', 'Bilmayman'].map((top) => (
                        <label key={top} className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-800 cursor-pointer">
                          <input
                            type="radio"
                            name="topOnePercent"
                            checked={formData.topOnePercent === top}
                            onChange={() => handleChange('topOnePercent', top)}
                            className="w-4 h-4 text-dongeun-royal focus:ring-sky-500"
                          />
                          <span>{top}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 text-amber-950 text-xs sm:text-sm leading-relaxed font-medium shadow-xs">
                    <span className="font-extrabold">ESLATMA:</span> Agar siz TOP 1%lik Universitetlar toifasiga topshirsangiz — ota-ona yillik daromadi va bank hisobvarag'i (1 oylik) talab qilinmaydi. Agar topshirmasangiz, quyidagi maydonlarni to'ldiring.
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-1.5">
                      Ota-ona yillik daromadi <span className="text-slate-400 font-normal">(1% ga kirmasa — majburiy)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Masalan: Rasmiy daromad bor / $5,000+"
                      value={formData.parentAnnualIncome}
                      onChange={(e) => handleChange('parentAnnualIncome', e.target.value)}
                      className="w-full px-4 py-3 text-xs sm:text-sm bg-white text-slate-900 font-semibold placeholder:text-slate-400 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 shadow-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-2.5">
                      Bank hisobvarag'i mavjudmi? <span className="text-slate-400 font-normal">(1% ga kirmasa — majburiy, KDB $13,000~18000$)</span>
                    </label>
                    <div className="flex gap-5">
                      {['Ha, bor', 'Yo\'q, hali yo\'q'].map((bank) => (
                        <label key={bank} className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-800 cursor-pointer">
                          <input
                            type="radio"
                            name="bankAccountStatus"
                            checked={formData.bankAccountStatus === bank}
                            onChange={() => handleChange('bankAccountStatus', bank)}
                            className="w-4 h-4 text-dongeun-royal focus:ring-sky-500"
                          />
                          <span>{bank}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 5: QO'SHIMCHA MA'LUMOTLAR */}
              {currentStep === 5 && (
                <div className="space-y-5 animate-fade-in">
                  <div className="bg-slate-900 text-white text-xs sm:text-sm font-black uppercase px-4 py-2.5 rounded-xl tracking-wider shadow-sm">
                    5. QO'SHIMCHA MA'LUMOTLAR
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-2.5">Zagran pasportingiz bormi?</label>
                    <div className="flex gap-5">
                      {['Ha, bor', 'Yo\'q, hali yo\'q'].map((pass) => (
                        <label key={pass} className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-800 cursor-pointer">
                          <input
                            type="radio"
                            name="foreignPassport"
                            checked={formData.foreignPassport === pass}
                            onChange={() => handleChange('foreignPassport', pass)}
                            className="w-4 h-4 text-dongeun-royal focus:ring-sky-500"
                          />
                          <span>{pass}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-2.5">Ilgari chet elga chiqqanmisiz?</label>
                    <div className="flex gap-5">
                      {['Ha', 'Yo\'q'].map((trv) => (
                        <label key={trv} className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-800 cursor-pointer">
                          <input
                            type="radio"
                            name="travelHistory"
                            checked={formData.travelHistory === trv}
                            onChange={() => handleChange('travelHistory', trv)}
                            className="w-4 h-4 text-dongeun-royal focus:ring-sky-500"
                          />
                          <span>{trv}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs sm:text-sm font-extrabold text-slate-800 mb-1.5">
                      Qo'shimcha savol yoki izohingiz bo'lsa, shu yerga yozing:
                    </label>
                    <textarea
                      rows={4}
                      placeholder="Savolingiz yoki takliflaringizni yozing..."
                      value={formData.additionalNotes}
                      onChange={(e) => handleChange('additionalNotes', e.target.value)}
                      className="w-full px-4 py-3 text-xs sm:text-sm bg-white text-slate-900 font-semibold placeholder:text-slate-400 border border-slate-300 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-sky-500 shadow-xs"
                    />
                  </div>
                </div>
              )}

              {/* Form Action Buttons */}
              <div className="pt-5 border-t border-slate-200 flex items-center justify-between">
                {currentStep > 1 ? (
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="flex items-center gap-1.5 px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-xs sm:text-sm rounded-xl transition-all cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                    Orqaga
                  </button>
                ) : (
                  <div />
                )}

                {currentStep < 5 ? (
                  <button
                    type="submit"
                    className="flex items-center gap-2 px-6 py-3 bg-dongeun-royal hover:bg-blue-700 text-white font-extrabold text-xs sm:text-sm rounded-xl shadow-md transition-all ml-auto cursor-pointer"
                  >
                    <span>Keyingisi</span>
                    <ChevronRight className="w-5 h-5" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="flex items-center gap-2 px-7 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-black text-xs sm:text-sm rounded-xl shadow-lg transition-all ml-auto cursor-pointer"
                  >
                    <Send className="w-5 h-5" />
                    <span>Bepul Maslahat So'rovnomasi Yuborish</span>
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
