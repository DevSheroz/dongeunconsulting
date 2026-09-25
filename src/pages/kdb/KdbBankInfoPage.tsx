import React from 'react';
import { AlertTriangle, Briefcase, CheckCircle2, GraduationCap, Info, Landmark } from 'lucide-react';

export const KdbBankInfoPage: React.FC = () => {
  return (
    <div className="space-y-6 font-sans">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-dongeun-navy via-slate-900 to-dongeun-royal text-white p-6 rounded-2xl shadow-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sky-400 font-bold text-xs uppercase tracking-widest">
            <Landmark className="w-4 h-4 text-sky-400" />
            <span>DONG-EUN CONSULTING RASMIY MA’LUMOTNOMASI</span>
          </div>
          <h2 className="text-xl font-black mt-1 text-white">
            <Landmark className="w-5 h-5 inline-block mr-2 -mt-1" />KDB BANK SHO‘T MA’LUMOTLARI VA VIZA DEPOZIT SHARTLARI (KOREYA)
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Koreya elchixonasi va universitetlari talab qiladigan bank depozit muzlatish va moliyaviy kafolat ko‘rsatkichlari
          </p>
        </div>
        <div className="bg-sky-400/20 text-sky-300 px-3.5 py-1.5 rounded-full border border-sky-400/30 font-extrabold text-xs w-fit">
          Rasmiy Viza & Bank Standarti
        </div>
      </div>

      {/* Row 1: TIL KURSI KDB BANK SHOT SHARTLARI (KOREYA) */}
      <div className="bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-xl space-y-5">
        <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
          <div className="flex items-center gap-2 text-sky-400 font-black text-sm uppercase tracking-wider">
            <Landmark className="w-5 h-5 text-sky-400 flex-shrink-0" />
            <span>TIL KURSI KDB BANK SHOT SHARTLARI (KOREYA)</span>
          </div>
          <span className="text-xs font-bold text-amber-400 bg-amber-950/60 px-2.5 py-1 rounded-full border border-amber-500/30">
            Muddati: 4 oy (Locked)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-slate-950/90 p-5 rounded-xl border border-slate-800/80 text-center">
            <div className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">SEUL UNIVERSITETLARI</div>
            <div className="text-3xl font-black text-white mt-2">$8,000</div>
            <div className="text-xs text-slate-400 mt-1 font-semibold">Depozit muzlatish muddati: 4 oy</div>
          </div>

          <div className="bg-slate-950/90 p-5 rounded-xl border border-slate-800/80 text-center">
            <div className="text-xs font-extrabold text-slate-400 uppercase tracking-wider">SEULDAN TASHQARI</div>
            <div className="text-3xl font-black text-white mt-2">$6,500</div>
            <div className="text-xs text-slate-400 mt-1 font-semibold">Depozit muzlatish muddati: 4 oy</div>
          </div>
        </div>

        <p className="text-[11px] text-slate-400 italic leading-relaxed pt-2 border-t border-slate-800/80">
          "Amaldagi bank, universitet va viza talablari o‘zgarishi mumkin. Yakuniy talablarni tegishli universitet, bank va rasmiy davlat manbalaridan tekshiring."
        </p>
      </div>

      {/* Row 2: Bakalavr/Magistratura & Kasbiy Ta'lim (Muddati: 1 oy) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card: BAKALAVR & MAGISTRATURA BANK SHOT SHARTLARI */}
        <div className="bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-xl space-y-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-sky-400 font-black text-sm uppercase tracking-wider mb-4 border-b border-slate-800/80 pb-3">
              <GraduationCap className="w-5 h-5 text-sky-400 flex-shrink-0" />
              <span>BAKALAVR & MAGISTRATURA BANK SHOT SHARTLARI</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-950/90 p-4 rounded-xl border border-slate-800/80 text-center">
                <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">SEUL UNIVERSITETLARI</div>
                <div className="text-xl sm:text-2xl font-black text-white mt-1.5">$16,000 ~ $18,000</div>
                <div className="text-xs text-sky-400 mt-1 font-extrabold bg-sky-950/60 px-2 py-0.5 rounded border border-sky-400/30 w-fit mx-auto">Muddati: 1 oy</div>
              </div>

              <div className="bg-slate-950/90 p-4 rounded-xl border border-slate-800/80 text-center">
                <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">SEULDAN TASHQARI</div>
                <div className="text-xl sm:text-2xl font-black text-white mt-1.5">$13,000 ~ $15,000</div>
                <div className="text-xs text-sky-400 mt-1 font-extrabold bg-sky-950/60 px-2 py-0.5 rounded border border-sky-400/30 w-fit mx-auto">Muddati: 1 oy</div>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-400 italic leading-relaxed pt-3 border-t border-slate-800/80">
            "Bakalavriat va Magistratura bosqichlariga topshiruvchi talabalar bank depozitini kamida 1 oy muddatga muzlatilgan (locked) holatda ushlab turishlari talab etiladi."
          </p>
        </div>

        {/* Card: KASBIY TA’LIM BANK SHOT SHARTLARI */}
        <div className="bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-xl space-y-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-sky-400 font-black text-sm uppercase tracking-wider mb-4 border-b border-slate-800/80 pb-3">
              <Briefcase className="w-5 h-5 text-sky-400 flex-shrink-0" />
              <span>KASBIY TA’LIM BANK SHOT SHARTLARI</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-950/90 p-4 rounded-xl border border-slate-800/80 text-center">
                <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">SEUL ICHIGA</div>
                <div className="text-xl sm:text-2xl font-black text-white mt-1.5">$16,000</div>
                <div className="text-xs text-sky-400 mt-1 font-extrabold bg-sky-950/60 px-2 py-0.5 rounded border border-sky-400/30 w-fit mx-auto">Muddati: 1 oy</div>
              </div>

              <div className="bg-slate-950/90 p-4 rounded-xl border border-slate-800/80 text-center">
                <div className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">SEUL TASHQARISIGA</div>
                <div className="text-xl sm:text-2xl font-black text-white mt-1.5">$13,000</div>
                <div className="text-xs text-sky-400 mt-1 font-extrabold bg-sky-950/60 px-2 py-0.5 rounded border border-sky-400/30 w-fit mx-auto">Muddati: 1 oy</div>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-400 italic leading-relaxed pt-3 border-t border-slate-800/80">
            "Kasbiy ta’lim dasturlari bo‘yicha topshirayotgan talabalar uchun bank depoziti talabi kamida 1 oy muddatga o‘rnatiladi."
          </p>
        </div>
      </div>

      {/* Row 3: Bank Depozit Yo'riqnomasi */}
      <div className="bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-xl space-y-4">
        <div className="flex items-center gap-2 text-sky-400 font-black text-sm uppercase tracking-wider border-b border-slate-800/80 pb-3">
          <Info className="w-5 h-5 text-sky-400 flex-shrink-0" />
          <span>KDB BANK DEPOZIT YO‘RIQNOMASI VA QOIDALARI</span>
        </div>

        <ul className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs text-slate-300 font-medium">
          <li className="flex items-start gap-2 bg-slate-950/90 p-3.5 rounded-xl border border-slate-800/80">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
            <span><strong>O‘zbekiston KDB Bank:</strong> Depozit O‘zbekistondagi KDB Bank filiali orqali ochiladi va Koreyaga viza olish uchun rasmiy bank ma’lumotnomasi olinadi.</span>
          </li>
          <li className="flex items-start gap-2 bg-slate-950/90 p-3.5 rounded-xl border border-slate-800/80">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
            <span><strong>Muzlatish Muddati:</strong> Til kursi uchun 4 oy; Bakalavr, Magistratura va Kasbiy ta’lim uchun 1 oy muddat tugagach pulni yechish yoki Koreyaga o‘tkazish mumkin.</span>
          </li>
          <li className="flex items-start gap-2 bg-slate-950/90 p-3.5 rounded-xl border border-slate-800/80">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
            <span><strong>Konsultatsiya Ko‘magi:</strong> DONG-EUN CONSULTING mutaxassislari KDB Bank depozitini rasmiylashtirishda to‘liq ko‘mak beradi.</span>
          </li>
        </ul>
      </div>

      {/* Row 4 (ENG OXIRIDA): VIZA BO‘YICHA RASMIY BILDIRISHNOMA */}
      <div className="bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-xl space-y-4">
        <div className="flex items-center gap-2 text-rose-400 font-black text-sm uppercase tracking-wider border-b border-slate-800/80 pb-3">
          <AlertTriangle className="w-5 h-5 text-rose-400 flex-shrink-0" />
          <span>VIZA BO‘YICHA RASMIY BILDIRISHNOMA</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-red-950/50 p-4 rounded-xl border border-red-500/40 space-y-2">
            <div className="flex items-center gap-2 text-red-300 font-extrabold text-sm">
              <AlertTriangle className="w-4 h-4 text-amber-400 flex-shrink-0" />
              <span>Viza hech qachon 100% kafolatlanmaydi.</span>
            </div>
            <p className="text-xs text-red-200/90 leading-relaxed font-normal">
              Viza berish bo‘yicha yakuniy qaror faqat Koreya Respublikasi elchixonasi va konsullik xizmatiga tegishli.
            </p>
          </div>

          <div className="bg-emerald-950/50 p-4 rounded-xl border border-emerald-500/40 flex items-start gap-2.5 text-xs text-emerald-300 font-bold leading-relaxed">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
            <span>
              Shartnomada qaytarish siyosati mavjud bo‘lganda: "Viza chiqmaganda to‘lov 100% qaytarilishi kafolatlangan."
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
