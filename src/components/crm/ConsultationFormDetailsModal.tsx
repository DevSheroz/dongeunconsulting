import React from 'react';
import { Compass, DollarSign, FileText, GraduationCap, HelpCircle, User, X } from 'lucide-react';

interface ConsultationFormDetailsModalProps {
  isOpen: boolean;
  onClose: () => void;
  leadName: string;
  phone: string;
  formData?: any;
  rawNotes?: string;
}

export const ConsultationFormDetailsModal: React.FC<ConsultationFormDetailsModalProps> = ({
  isOpen,
  onClose,
  leadName,
  phone,
  formData,
  rawNotes
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/80 backdrop-blur-md overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto">
        
        {/* Modal Header */}
        <div className="bg-slate-900 text-white p-5 sm:p-6 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-sky-500/20 border border-sky-400/40 text-sky-400 flex items-center justify-center font-bold">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black tracking-wider uppercase text-white flex items-center gap-2">
                <span>{leadName}</span>
                <span className="text-xs font-normal text-sky-400 bg-sky-950 px-2 py-0.5 rounded-md border border-sky-800">
                  {phone}
                </span>
              </h2>
              <p className="text-xs text-amber-400 font-bold tracking-wide">
                <FileText className="w-4 h-4 inline-block mr-1.5 -mt-0.5" />Bepul Maslahat So'rovnomasi Ma'lumotlari (5 Bo'lim)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 sm:p-8 max-h-[80vh] overflow-y-auto space-y-6">
          {formData ? (
            <>
              {/* 1. SHAXSIY MA'LUMOTLAR */}
              <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200 space-y-3">
                <h3 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 pb-2">
                  <User className="w-4 h-4 text-sky-600" />
                  <span>1. SHAXSIY MA'LUMOTLAR</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                  <div><span className="text-slate-500 font-semibold">F.I.Sh:</span> <span className="font-bold text-slate-900">{formData.fullName || leadName}</span></div>
                  <div><span className="text-slate-500 font-semibold">Telefon:</span> <span className="font-bold text-slate-900">{formData.phone || phone}</span></div>
                  <div><span className="text-slate-500 font-semibold">Tug'ilgan sana:</span> <span className="font-bold text-slate-900">{formData.birthDate || 'N/A'}</span></div>
                  <div><span className="text-slate-500 font-semibold">Yoshi:</span> <span className="font-bold text-slate-900">{formData.age || 'N/A'}</span></div>
                  <div><span className="text-slate-500 font-semibold">Telegram / IG:</span> <span className="font-bold text-slate-900">{formData.socialHandle || 'N/A'}</span></div>
                  <div><span className="text-slate-500 font-semibold">Yashash manzili:</span> <span className="font-bold text-slate-900">{formData.address || 'N/A'}</span></div>
                </div>
              </div>

              {/* 2. TA'LIM MA'LUMOTLARI */}
              <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200 space-y-3">
                <h3 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 pb-2">
                  <GraduationCap className="w-4 h-4 text-emerald-600" />
                  <span>2. TA'LIM MA'LUMOTLARI</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                  <div><span className="text-slate-500 font-semibold">Hozirgi daraja:</span> <span className="font-bold text-slate-900">{formData.educationLevel}</span></div>
                  <div><span className="text-slate-500 font-semibold">GPA (Baho):</span> <span className="font-bold text-slate-900">{formData.gpa || 'N/A'}</span></div>
                  <div><span className="text-slate-500 font-semibold">TOPIK darajasi:</span> <span className="font-bold text-dongeun-royal">{formData.topikLevel}</span></div>
                  <div><span className="text-slate-500 font-semibold">Ingliz tili:</span> <span className="font-bold text-slate-900">{formData.englishLevel} ({formData.englishScore || 'N/A'})</span></div>
                </div>
              </div>

              {/* 3. KOREYADAGI TA'LIM REJASI */}
              <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200 space-y-3">
                <h3 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 pb-2">
                  <Compass className="w-4 h-4 text-purple-600" />
                  <span>3. KOREYADAGI TA'LIM REJASI</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                  <div><span className="text-slate-500 font-semibold">Topshiriladigan bosqich:</span> <span className="font-bold text-slate-900">{formData.programTarget}</span></div>
                  <div><span className="text-slate-500 font-semibold">Yo'nalish:</span> <span className="font-bold text-slate-900">{formData.fieldOfStudy || 'Tanlanmagan'}</span></div>
                  <div><span className="text-slate-500 font-semibold">Maqsad Universitet:</span> <span className="font-bold text-slate-900">{formData.targetUniversity || 'Tanlanmagan'}</span></div>
                  <div><span className="text-slate-500 font-semibold">Tanlov holati:</span> <span className="font-bold text-slate-900">{formData.universityPreference}</span></div>
                  <div><span className="text-slate-500 font-semibold">O'qish muddati:</span> <span className="font-bold text-slate-900">{formData.startSemester} {formData.startYear}</span></div>
                </div>
              </div>

              {/* 4. MOLIYAVIY MA'LUMOTLAR */}
              <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200 space-y-3">
                <h3 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 pb-2">
                  <DollarSign className="w-4 h-4 text-amber-600" />
                  <span>4. MOLIYAVIY MA'LUMOTLAR</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                  <div><span className="text-slate-500 font-semibold">TOP 1% Universitet:</span> <span className="font-bold text-slate-900">{formData.topOnePercent}</span></div>
                  <div><span className="text-slate-500 font-semibold">Ota-ona daromadi:</span> <span className="font-bold text-slate-900">{formData.parentAnnualIncome || 'N/A'}</span></div>
                  <div className="col-span-1 sm:col-span-2"><span className="text-slate-500 font-semibold">Bank KDB $13,000~$18,000:</span> <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">{formData.bankAccountStatus}</span></div>
                </div>
              </div>

              {/* 5. QO'SHIMCHA MA'LUMOTLAR */}
              <div className="bg-slate-50 p-4 sm:p-5 rounded-2xl border border-slate-200 space-y-3">
                <h3 className="text-xs sm:text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 pb-2">
                  <HelpCircle className="w-4 h-4 text-rose-600" />
                  <span>5. QO'SHIMCHA MA'LUMOTLAR</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                  <div><span className="text-slate-500 font-semibold">Zagran pasport:</span> <span className="font-bold text-slate-900">{formData.foreignPassport}</span></div>
                  <div><span className="text-slate-500 font-semibold">Chet el safari:</span> <span className="font-bold text-slate-900">{formData.travelHistory}</span></div>
                </div>
                {formData.additionalNotes && (
                  <div className="pt-2">
                    <span className="text-slate-500 font-semibold block text-xs mb-1">Izoh / Savol:</span>
                    <p className="p-3 bg-white rounded-xl border border-slate-200 text-xs sm:text-sm text-slate-800 leading-relaxed italic">
                      "{formData.additionalNotes}"
                    </p>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 text-xs sm:text-sm text-slate-700 whitespace-pre-line font-mono">
              {rawNotes || 'So\'rovnoma ma\'lumotlari topilmadi.'}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-100 border-t border-slate-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm rounded-xl transition-all cursor-pointer"
          >
            Yopish
          </button>
        </div>

      </div>
    </div>
  );
};
