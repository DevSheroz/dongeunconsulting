import React from 'react';
import { Landmark, ShieldAlert, AlertTriangle, CheckCircle2 } from 'lucide-react';

export const KdbAndVisaDisclaimer: React.FC = () => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* 1. KDB BANK SHOT BOX (Requirement 28) */}
      <div className="bg-slate-900 text-white p-5 rounded-2xl border border-slate-800 shadow-lg relative overflow-hidden">
        <div className="absolute -right-4 -bottom-4 w-28 h-28 bg-blue-600/10 rounded-full blur-2xl pointer-events-none" />
        <div className="flex items-center gap-2 text-dongeun-gold font-bold text-xs uppercase tracking-wider mb-2">
          <Landmark className="w-4 h-4" />
          <span>KDB BANK SHOT SHARTLARI (KOREYA)</span>
        </div>

        <div className="grid grid-cols-2 gap-3 my-3">
          <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700">
            <div className="text-[10px] text-slate-400 font-semibold uppercase">Seul Universitetlari</div>
            <div className="text-xl font-extrabold text-white mt-0.5">$8,000</div>
            <div className="text-[9px] text-slate-400 mt-0.5">Muddati: 4 oy</div>
          </div>
          <div className="bg-slate-800/80 p-3 rounded-xl border border-slate-700">
            <div className="text-[10px] text-slate-400 font-semibold uppercase">Seuldan Tashqari</div>
            <div className="text-xl font-extrabold text-white mt-0.5">$6,500</div>
            <div className="text-[9px] text-slate-400 mt-0.5">Muddati: 4 oy</div>
          </div>
        </div>

        <p className="text-[10px] text-slate-400 italic leading-relaxed border-t border-slate-800 pt-2.5">
          "Amaldagi bank, universitet va viza talablari o‘zgarishi mumkin. Yakuniy talablarni tegishli universitet, bank va rasmiy davlat manbalaridan tekshiring."
        </p>
      </div>

      {/* 2. VISA DISCLAIMER BOX (Requirement 29) */}
      <div className="bg-slate-900 text-white p-5 rounded-2xl border border-slate-800 shadow-lg relative overflow-hidden">
        <div className="flex items-center gap-2 text-red-400 font-bold text-xs uppercase tracking-wider mb-2">
          <ShieldAlert className="w-4 h-4 text-red-400" />
          <span>VIZA BO‘YICHA RASMIY BILDIRISHNOMA</span>
        </div>

        <div className="bg-red-950/40 border border-red-800/60 p-3.5 rounded-xl my-3">
          <div className="flex items-center gap-2 text-red-200 font-black text-sm">
            <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
            <span>Viza hech qachon 100% kafolatlanmaydi.</span>
          </div>
          <p className="text-[11px] text-slate-300 mt-1.5 leading-relaxed">
            Viza berish bo‘yicha yakuniy qaror faqat Koreya Respublikasi elchixonasi va konsullik xizmatiga tegishli.
          </p>
        </div>

        <div className="flex items-center gap-2 text-[10px] text-emerald-300 font-semibold border-t border-slate-800 pt-2.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
          <span>Shartnomada qaytarish siyosati mavjud bo‘lganda: "Viza chiqmaganda to‘lov 100% qaytarilishi kafolatlangan."</span>
        </div>
      </div>
    </div>
  );
};
