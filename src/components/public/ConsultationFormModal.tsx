import React, { useState } from 'react';
import { Check, CheckCircle2, ChevronLeft, ChevronRight, Send, X } from 'lucide-react';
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

    const nameParts = formData.fullName.trim().split(/\s+/);
    const lastName = nameParts[0] || 'Arizachi';
    const firstName = nameParts.slice(1).join(' ') || nameParts[0] || 'Talaba';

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
          `• Qo'shimcha Izoh: ${formData.additionalNotes || 'Yo\'q'}`,
        consultation_form_data: formData
      } as any, 'So‘rovnoma (Public)');
      setIsSubmitted(true);
    } catch (err: any) {
      console.error('Error submitting public consultation form:', err);
      alert(`Arizangizni yuborishda xatolik yuz berdi: ${err?.message || 'Serverga ulanib bo‘lmadi'}. Iltimos, qayta urinib ko‘ring.`);
    }
  };

  const resetAndClose = () => {
    setIsSubmitted(false);
    setCurrentStep(1);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 bg-slate-950/85 backdrop-blur-md overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-6xl bg-white rounded-3xl shadow-2xl border-2 border-slate-300 overflow-hidden my-auto">
        
        {/* Header with DONG-EUN Logo */}
        <div className="bg-slate-900 text-white p-5 sm:p-7 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-gradient-to-br from-sky-600 via-dongeun-royal to-blue-900 p-1 border-2 border-sky-300/90 shadow-lg flex items-center justify-center flex-shrink-0">
              <img src="/dong_eun_logo_transparent.png" alt="Dong-Eun" className="h-full w-full object-contain" />
            </div>
            <div>
              <h2 className="text-lg sm:text-2xl font-black tracking-wider uppercase text-white">Dong - Eun Consulting</h2>
              <p className="text-xs sm:text-base text-amber-400 font-extrabold tracking-wide">/ Bepul Maslahat So'rovnomasi</p>
            </div>
          </div>
          <button
            onClick={resetAndClose}
            className="p-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-7 h-7" />
          </button>
        </div>

        {/* Stepper Progress Bar */}
        {!isSubmitted && (
          <div className="bg-slate-100/80 px-6 sm:px-10 py-4 border-b border-slate-200 flex items-center justify-between text-xs sm:text-base font-black text-slate-700">
            {[
              { num: 1, label: '1. Shaxsiy' },
              { num: 2, label: '2. Ta\'lim' },
              { num: 3, label: '3. Reja' },
              { num: 4, label: '4. Moliya' },
              { num: 5, label: '5. Qo\'shimcha' },
            ].map((s) => (
              <div
                key={s.num}
                className={`flex items-center gap-2.5 ${
                  currentStep === s.num
                    ? 'text-dongeun-royal font-black scale-105 transition-transform'
                    : currentStep > s.num
                    ? 'text-emerald-700 font-bold'
                    : 'text-slate-400'
                }`}
              >
                <span
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full text-xs sm:text-sm flex items-center justify-center font-black ${
                    currentStep === s.num
                      ? 'bg-dongeun-royal text-white shadow-lg shadow-blue-600/35'
                      : currentStep > s.num
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-300 text-slate-700'
                  }`}
                >
                  {currentStep > s.num ? <Check className="w-3.5 h-3.5" /> : s.num}
                </span>
                <span className="hidden md:inline text-sm sm:text-base">{s.label}</span>
              </div>
            ))}
          </div>
        )}

        {/* Body Content */}
        <div className="p-6 sm:p-10 max-h-[80vh] overflow-y-auto">
          {isSubmitted ? (
            <div className="py-14 text-center space-y-6">
              <div className="w-24 h-24 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center border-4 border-emerald-300 shadow-xl">
                <CheckCircle2 className="w-14 h-14 animate-bounce" />
              </div>
              <h3 className="text-2xl sm:text-3xl font-black text-slate-900 uppercase tracking-wide">RAHMAT!</h3>
              <p className="text-base sm:text-lg text-slate-800 leading-relaxed max-w-xl mx-auto bg-amber-50 p-6 rounded-2xl border-2 border-amber-200 text-amber-950 font-bold shadow-sm">
                So'rovnomani to'ldirganingiz uchun tashakkur. Dong-Eun Consulting mutaxassisi tez orada siz bilan bog'lanadi.
              </p>
              <button
                onClick={resetAndClose}
                className="mt-6 px-10 py-4 bg-dongeun-royal hover:bg-blue-700 text-white font-black text-base rounded-2xl shadow-xl transition-all cursor-pointer"
              >
                Oynani Yopish
              </button>
            </div>
          ) : (
            <form onSubmit={handleNext} className="space-y-7">
              
              {/* STEP 1: SHAXSIY MA'LUMOTLAR */}
              {currentStep === 1 && (
                <div className="space-y-6 animate-fade-in">
                  <div className="bg-slate-900 text-white text-sm sm:text-base font-black uppercase px-5 py-3 rounded-2xl tracking-wider shadow-md">
                    1. SHAXSIY MA'LUMOTLAR
                  </div>

                  <div>
                    <label className="block text-sm sm:text-base font-black text-slate-900 mb-2">
                      F.I.Sh. (to'liq) <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Masalan: Shomurodov Eldor Botirovich"
                      value={formData.fullName}
                      onChange={(e) => handleChange('fullName', e.target.value)}
                      style={{ color: '#0f172a', backgroundColor: '#ffffff' }}
                      className="w-full px-5 py-4 text-base sm:text-lg font-bold text-slate-900 bg-white placeholder:text-slate-400 border-2 border-slate-300 rounded-2xl focus:ring-4 focus:ring-sky-200 focus:border-sky-600 shadow-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm sm:text-base font-black text-slate-900 mb-2">
                        Tug'ilgan sana <span className="text-slate-500 font-normal">(kun/oy/yil)</span>
                      </label>
                      <input
                        type="text"
                        placeholder="Masalan: 15/04/2004"
                        value={formData.birthDate}
                        onChange={(e) => handleChange('birthDate', e.target.value)}
                        style={{ color: '#0f172a', backgroundColor: '#ffffff' }}
                        className="w-full px-5 py-4 text-base sm:text-lg font-bold text-slate-900 bg-white placeholder:text-slate-400 border-2 border-slate-300 rounded-2xl focus:ring-4 focus:ring-sky-200 focus:border-sky-600 shadow-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-sm sm:text-base font-black text-slate-900 mb-2">Yoshi</label>
                      <input
                        type="text"
                        placeholder="Masalan: 22 yosh"
                        value={formData.age}
                        onChange={(e) => handleChange('age', e.target.value)}
                        style={{ color: '#0f172a', backgroundColor: '#ffffff' }}
                        className="w-full px-5 py-4 text-base sm:text-lg font-bold text-slate-900 bg-white placeholder:text-slate-400 border-2 border-slate-300 rounded-2xl focus:ring-4 focus:ring-sky-200 focus:border-sky-600 shadow-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm sm:text-base font-black text-slate-900 mb-2">
                        Telefon raqami <span className="text-red-600">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="+998 (90) 123-45-67"
                        value={formData.phone}
                        onChange={(e) => handleChange('phone', e.target.value)}
                        style={{ color: '#0f172a', backgroundColor: '#ffffff' }}
                        className="w-full px-5 py-4 text-base sm:text-lg font-bold text-slate-900 bg-white placeholder:text-slate-400 border-2 border-slate-300 rounded-2xl focus:ring-4 focus:ring-sky-200 focus:border-sky-600 shadow-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-sm sm:text-base font-black text-slate-900 mb-2">
                        Telegram / Instagram <span className="text-slate-500 font-normal">(ixtiyoriy)</span>
                      </label>
                      <input
                        type="text"
                        placeholder="@username"
                        value={formData.socialHandle}
                        onChange={(e) => handleChange('socialHandle', e.target.value)}
                        style={{ color: '#0f172a', backgroundColor: '#ffffff' }}
                        className="w-full px-5 py-4 text-base sm:text-lg font-bold text-slate-900 bg-white placeholder:text-slate-400 border-2 border-slate-300 rounded-2xl focus:ring-4 focus:ring-sky-200 focus:border-sky-600 shadow-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm sm:text-base font-black text-slate-900 mb-2">
                      Yashash manzili <span className="text-slate-500 font-normal">(viloyat / shahar)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Masalan: Farg'ona viloyati, Qo'qon shahar"
                      value={formData.address}
                      onChange={(e) => handleChange('address', e.target.value)}
                      style={{ color: '#0f172a', backgroundColor: '#ffffff' }}
                      className="w-full px-5 py-4 text-base sm:text-lg font-bold text-slate-900 bg-white placeholder:text-slate-400 border-2 border-slate-300 rounded-2xl focus:ring-4 focus:ring-sky-200 focus:border-sky-600 shadow-xs"
                    />
                  </div>
                </div>
              )}

              {/* STEP 2: TA'LIM MA'LUMOTLARI */}
              {currentStep === 2 && (
                <div className="space-y-6 animate-fade-in">
                  <div className="bg-slate-900 text-white text-sm sm:text-base font-black uppercase px-5 py-3 rounded-2xl tracking-wider shadow-md">
                    2. TA'LIM MA'LUMOTLARI
                  </div>

                  <div>
                    <label className="block text-sm sm:text-base font-black text-slate-900 mb-3">Hozirgi ta'lim darajangiz:</label>
                    <div className="space-y-3">
                      {[
                        'Maktab o\'quvchisi/bitiruvchisi',
                        'Kollej/litsey bitiruvchisi',
                        'Bakalavr talabasi',
                        'Bakalavr bitiruvchisi',
                        'Magistr'
                      ].map((item) => (
                        <label key={item} className="flex items-center gap-3.5 text-sm sm:text-base text-slate-900 font-extrabold cursor-pointer hover:text-blue-900 p-3 rounded-2xl hover:bg-slate-100 border-2 border-slate-200 hover:border-blue-400 transition-all">
                          <input
                            type="radio"
                            name="educationLevel"
                            checked={formData.educationLevel === item}
                            onChange={() => handleChange('educationLevel', item)}
                            className="w-5 h-5 text-dongeun-royal focus:ring-sky-500"
                          />
                          <span>{item}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm sm:text-base font-black text-slate-900 mb-2">
                      O'rtacha baho (GPA) <span className="text-slate-500 font-normal">(agar bor bo'lsa)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Masalan: 4.5 yoki 85%"
                      value={formData.gpa}
                      onChange={(e) => handleChange('gpa', e.target.value)}
                      style={{ color: '#0f172a', backgroundColor: '#ffffff' }}
                      className="w-full px-5 py-4 text-base sm:text-lg font-bold text-slate-900 bg-white placeholder:text-slate-400 border-2 border-slate-300 rounded-2xl focus:ring-4 focus:ring-sky-200 focus:border-sky-600 shadow-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-sm sm:text-base font-black text-slate-900 mb-3">TOPIK darajangiz:</label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {[
                        'Yo\'q / Topshirmaganman',
                        'TOPIK 1',
                        'TOPIK 2',
                        'TOPIK 3',
                        'TOPIK 4',
                        'TOPIK 5',
                        'TOPIK 6'
                      ].map((lvl) => (
                        <label key={lvl} className="flex items-center gap-3 text-sm sm:text-base font-extrabold text-slate-900 p-3.5 border-2 border-slate-200 rounded-2xl hover:bg-slate-100 cursor-pointer">
                          <input
                            type="radio"
                            name="topikLevel"
                            checked={formData.topikLevel === lvl}
                            onChange={() => handleChange('topikLevel', lvl)}
                            className="w-5 h-5 text-dongeun-royal focus:ring-sky-500"
                          />
                          <span>{lvl}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm sm:text-base font-black text-slate-900 mb-2">
                      Ingliz tili darajangiz: <span className="text-slate-500 font-normal">(ball bo'lsa, pastda yozing)</span>
                    </label>
                    <div className="flex flex-wrap gap-5 mb-3">
                      {['Yo\'q', 'IELTS', 'TOEFL', 'Boshqa'].map((eng) => (
                        <label key={eng} className="flex items-center gap-2.5 text-sm sm:text-base font-extrabold text-slate-900 cursor-pointer">
                          <input
                            type="radio"
                            name="englishLevel"
                            checked={formData.englishLevel === eng}
                            onChange={() => handleChange('englishLevel', eng)}
                            className="w-5 h-5 text-dongeun-royal focus:ring-sky-500"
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
                      style={{ color: '#0f172a', backgroundColor: '#ffffff' }}
                      className="w-full px-5 py-4 text-base sm:text-lg font-bold text-slate-900 bg-white placeholder:text-slate-400 border-2 border-slate-300 rounded-2xl focus:ring-4 focus:ring-sky-200 focus:border-sky-600 shadow-xs"
                    />
                  </div>
                </div>
              )}

              {/* STEP 3: KOREYADAGI TA'LIM REJASI */}
              {currentStep === 3 && (
                <div className="space-y-6 animate-fade-in">
                  <div className="bg-slate-900 text-white text-sm sm:text-base font-black uppercase px-5 py-3 rounded-2xl tracking-wider shadow-md">
                    3. KOREYADAGI TA'LIM REJASI
                  </div>

                  <div>
                    <label className="block text-sm sm:text-base font-black text-slate-900 mb-3">Qaysi bosqichga hujjat topshirmoqchisiz?</label>
                    <div className="space-y-3">
                      {[
                        'Til kursi',
                        'Kasbiy ta\'lim (Kollej)',
                        'Bakalavr',
                        'Magistratura',
                        'PhD (Doktorantura)'
                      ].map((prog) => (
                        <label key={prog} className="flex items-center gap-3.5 text-sm sm:text-base text-slate-900 font-extrabold cursor-pointer hover:text-blue-900 p-3 rounded-2xl hover:bg-slate-100 border-2 border-slate-200 hover:border-blue-400 transition-all">
                          <input
                            type="radio"
                            name="programTarget"
                            checked={formData.programTarget === prog}
                            onChange={() => handleChange('programTarget', prog)}
                            className="w-5 h-5 text-dongeun-royal focus:ring-sky-500"
                          />
                          <span>{prog}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm sm:text-base font-black text-slate-900 mb-2">
                      O'qimoqchi bo'lgan yo'nalish <span className="text-slate-500 font-normal">(mutaxassislik)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Masalan: Biznes Boshqaruvi, IT, Dizayn..."
                      value={formData.fieldOfStudy}
                      onChange={(e) => handleChange('fieldOfStudy', e.target.value)}
                      style={{ color: '#0f172a', backgroundColor: '#ffffff' }}
                      className="w-full px-5 py-4 text-base sm:text-lg font-bold text-slate-900 bg-white placeholder:text-slate-400 border-2 border-slate-300 rounded-2xl focus:ring-4 focus:ring-sky-200 focus:border-sky-600 shadow-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-sm sm:text-base font-black text-slate-900 mb-2">
                      Topshirmoqchi bo'lgan universitet <span className="text-slate-500 font-normal">(bo'lsa; bo'lmasa bo'sh qoldiring)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Masalan: Seul Milliy Universiteti, Inha, Kookmin..."
                      value={formData.targetUniversity}
                      onChange={(e) => handleChange('targetUniversity', e.target.value)}
                      style={{ color: '#0f172a', backgroundColor: '#ffffff' }}
                      className="w-full px-5 py-4 text-base sm:text-lg font-bold text-slate-900 bg-white placeholder:text-slate-400 border-2 border-slate-300 rounded-2xl focus:ring-4 focus:ring-sky-200 focus:border-sky-600 shadow-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-sm sm:text-base font-black text-slate-900 mb-3">Universitet tanlovi bo'yicha:</label>
                    <div className="space-y-3">
                      {[
                        'Aniq tanlaganman',
                        'Hali tanlamaganman, maslahat kerak'
                      ].map((pref) => (
                        <label key={pref} className="flex items-center gap-3.5 text-sm sm:text-base text-slate-900 font-extrabold cursor-pointer">
                          <input
                            type="radio"
                            name="universityPreference"
                            checked={formData.universityPreference === pref}
                            onChange={() => handleChange('universityPreference', pref)}
                            className="w-5 h-5 text-dongeun-royal focus:ring-sky-500"
                          />
                          <span>{pref}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm sm:text-base font-black text-slate-900 mb-2">
                        O'qishni boshlamoqchi bo'lgan muddat:
                      </label>
                      <div className="flex gap-5 pt-1">
                        {['Bahor semestri', 'Kuz semestri'].map((sem) => (
                          <label key={sem} className="flex items-center gap-2.5 text-sm sm:text-base font-extrabold text-slate-900 cursor-pointer">
                            <input
                              type="radio"
                              name="startSemester"
                              checked={formData.startSemester === sem}
                              onChange={() => handleChange('startSemester', sem)}
                              className="w-5 h-5 text-dongeun-royal focus:ring-sky-500"
                            />
                            <span>{sem}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm sm:text-base font-black text-slate-900 mb-2">Yil <span className="text-slate-500 font-normal">(masalan: 2027)</span></label>
                      <input
                        type="text"
                        placeholder="2026"
                        value={formData.startYear}
                        onChange={(e) => handleChange('startYear', e.target.value)}
                        style={{ color: '#0f172a', backgroundColor: '#ffffff' }}
                        className="w-full px-5 py-4 text-base sm:text-lg font-bold text-slate-900 bg-white placeholder:text-slate-400 border-2 border-slate-300 rounded-2xl focus:ring-4 focus:ring-sky-200 focus:border-sky-600 shadow-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: MOLIYAVIY MA'LUMOTLAR */}
              {currentStep === 4 && (
                <div className="space-y-6 animate-fade-in">
                  <div className="bg-slate-900 text-white text-sm sm:text-base font-black uppercase px-5 py-3 rounded-2xl tracking-wider shadow-md">
                    4. MOLIYAVIY MA'LUMOTLAR
                  </div>

                  <div>
                    <label className="block text-sm sm:text-base font-black text-slate-900 mb-3">
                      1% TOP Universitetlar toifasiga topshirasizmi ? <span className="text-slate-500 font-normal">(yuqori TOPIK/GPA asosida)</span>
                    </label>
                    <div className="flex gap-6">
                      {['Ha', 'Yo\'q', 'Bilmayman'].map((top) => (
                        <label key={top} className="flex items-center gap-2.5 text-sm sm:text-base font-extrabold text-slate-900 cursor-pointer">
                          <input
                            type="radio"
                            name="topOnePercent"
                            checked={formData.topOnePercent === top}
                            onChange={() => handleChange('topOnePercent', top)}
                            className="w-5 h-5 text-dongeun-royal focus:ring-sky-500"
                          />
                          <span>{top}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="p-5 bg-amber-50 rounded-2xl border-2 border-amber-200 text-amber-950 text-sm sm:text-base leading-relaxed font-bold shadow-xs">
                    <span className="font-black text-amber-900">ESLATMA:</span> Agar siz TOP 1%lik Universitetlar toifasiga topshirsangiz — ota-ona yillik daromadi va bank hisobvarag'i (1 oylik) talab qilinmaydi. Agar topshirmasangiz, quyidagi maydonlarni to'ldiring.
                  </div>

                  <div>
                    <label className="block text-sm sm:text-base font-black text-slate-900 mb-2">
                      Ota-ona yillik daromadi <span className="text-slate-500 font-normal">(1% ga kirmasa — majburiy)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Masalan: Rasmiy daromad bor / $5,000+"
                      value={formData.parentAnnualIncome}
                      onChange={(e) => handleChange('parentAnnualIncome', e.target.value)}
                      style={{ color: '#0f172a', backgroundColor: '#ffffff' }}
                      className="w-full px-5 py-4 text-base sm:text-lg font-bold text-slate-900 bg-white placeholder:text-slate-400 border-2 border-slate-300 rounded-2xl focus:ring-4 focus:ring-sky-200 focus:border-sky-600 shadow-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-sm sm:text-base font-black text-slate-900 mb-3">
                      Bank hisobvarag'i mavjudmi? <span className="text-slate-500 font-normal">(1% ga kirmasa — majburiy, KDB $13,000~18000$)</span>
                    </label>
                    <div className="flex gap-6">
                      {['Ha, bor', 'Yo\'q, hali yo\'q'].map((bank) => (
                        <label key={bank} className="flex items-center gap-2.5 text-sm sm:text-base font-extrabold text-slate-900 cursor-pointer">
                          <input
                            type="radio"
                            name="bankAccountStatus"
                            checked={formData.bankAccountStatus === bank}
                            onChange={() => handleChange('bankAccountStatus', bank)}
                            className="w-5 h-5 text-dongeun-royal focus:ring-sky-500"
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
                <div className="space-y-6 animate-fade-in">
                  <div className="bg-slate-900 text-white text-sm sm:text-base font-black uppercase px-5 py-3 rounded-2xl tracking-wider shadow-md">
                    5. QO'SHIMCHA MA'LUMOTLAR
                  </div>

                  <div>
                    <label className="block text-sm sm:text-base font-black text-slate-900 mb-3">Zagran pasportingiz bormi?</label>
                    <div className="flex gap-6">
                      {['Ha, bor', 'Yo\'q, hali yo\'q'].map((pass) => (
                        <label key={pass} className="flex items-center gap-2.5 text-sm sm:text-base font-extrabold text-slate-900 cursor-pointer">
                          <input
                            type="radio"
                            name="foreignPassport"
                            checked={formData.foreignPassport === pass}
                            onChange={() => handleChange('foreignPassport', pass)}
                            className="w-5 h-5 text-dongeun-royal focus:ring-sky-500"
                          />
                          <span>{pass}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm sm:text-base font-black text-slate-900 mb-3">Ilgari chet elga chiqqanmisiz?</label>
                    <div className="flex gap-6">
                      {['Ha', 'Yo\'q'].map((trv) => (
                        <label key={trv} className="flex items-center gap-2.5 text-sm sm:text-base font-extrabold text-slate-900 cursor-pointer">
                          <input
                            type="radio"
                            name="travelHistory"
                            checked={formData.travelHistory === trv}
                            onChange={() => handleChange('travelHistory', trv)}
                            className="w-5 h-5 text-dongeun-royal focus:ring-sky-500"
                          />
                          <span>{trv}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm sm:text-base font-black text-slate-900 mb-2">
                      Qo'shimcha savol yoki izohingiz bo'lsa, shu yerga yozing:
                    </label>
                    <textarea
                      rows={5}
                      placeholder="Savolingiz yoki takliflaringizni yozing..."
                      value={formData.additionalNotes}
                      onChange={(e) => handleChange('additionalNotes', e.target.value)}
                      style={{ color: '#0f172a', backgroundColor: '#ffffff' }}
                      className="w-full px-5 py-4 text-base sm:text-lg font-bold text-slate-900 bg-white placeholder:text-slate-400 border-2 border-slate-300 rounded-2xl focus:ring-4 focus:ring-sky-200 focus:border-sky-600 shadow-xs"
                    />
                  </div>
                </div>
              )}

              {/* Form Action Buttons */}
              <div className="pt-6 border-t-2 border-slate-200 flex items-center justify-between">
                {currentStep > 1 ? (
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="flex items-center gap-2 px-6 py-3.5 bg-slate-200 hover:bg-slate-300 text-slate-900 font-black text-sm sm:text-base rounded-2xl transition-all cursor-pointer"
                  >
                    <ChevronLeft className="w-6 h-6" />
                    Orqaga
                  </button>
                ) : (
                  <div />
                )}

                {currentStep < 5 ? (
                  <button
                    type="submit"
                    className="flex items-center gap-2 px-8 py-3.5 bg-dongeun-royal hover:bg-blue-700 text-white font-black text-sm sm:text-base rounded-2xl shadow-xl transition-all ml-auto cursor-pointer"
                  >
                    <span>Keyingisi</span>
                    <ChevronRight className="w-6 h-6" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="flex items-center gap-2.5 px-9 py-4 bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white font-black text-sm sm:text-base rounded-2xl shadow-2xl transition-all ml-auto cursor-pointer"
                  >
                    <Send className="w-6 h-6" />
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
