import React from 'react';
import { AlertTriangle, Briefcase, CheckCircle2, GraduationCap, Landmark, Languages, Lock } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { ui } from '../../components/layout/admin/adminUi';

/**
 * Deposit a student must hold in a KDB Bank account, frozen for the lock
 * period, to apply for a Korean student visa. Amounts are in USD.
 */
const DEPOSITS = [
  {
    program: 'Til kursi',
    Icon: Languages,
    seoul: '$8,000',
    outside: '$6,500',
    lock: '4 oy',
    note: 'Depozit 4 oy davomida muzlatilgan holda turadi.',
  },
  {
    program: 'Bakalavr va magistratura',
    Icon: GraduationCap,
    seoul: '$16,000 ~ $18,000',
    outside: '$13,000 ~ $15,000',
    lock: '1 oy',
    note: 'Bakalavriat va magistraturaga topshiruvchilar depozitni kamida 1 oy muzlatib turishi kerak.',
  },
  {
    program: 'Kasbiy ta’lim',
    Icon: Briefcase,
    seoul: '$16,000',
    outside: '$13,000',
    lock: '1 oy',
    note: 'Kasbiy ta’lim dasturlari uchun depozit kamida 1 oy muddatga o‘rnatiladi.',
  },
];

const RULES = [
  {
    title: 'O‘zbekistondagi KDB Bank',
    text: 'Depozit O‘zbekistondagi KDB Bank filiali orqali ochiladi va viza uchun rasmiy bank ma’lumotnomasi olinadi.',
  },
  {
    title: 'Muzlatish muddati',
    text: 'Til kursi uchun 4 oy; bakalavr, magistratura va kasbiy ta’lim uchun 1 oy. Muddat tugagach pulni yechish yoki Koreyaga o‘tkazish mumkin.',
  },
  {
    title: 'Konsultant ko‘magi',
    text: 'DONG-EUN CONSULTING mutaxassislari KDB Bank depozitini rasmiylashtirishda to‘liq yordam beradi.',
  },
];

interface KdbBankInfoPageProps {
  /** Rendered inside another page (the student dashboard tab): no page banner. */
  embedded?: boolean;
}

export const KdbBankInfoPage: React.FC<KdbBankInfoPageProps> = ({ embedded = false }) => {
  return (
    <div className={`${ui.page} space-y-6`}>
      {!embedded && (
        <PageHeader
          shellLook
          icon={<Landmark className="h-4 w-4" />}
          eyebrow="Ma’lumotlar"
          title="KDB bank depoziti"
          description="Koreya talaba vizasi uchun bank hisobida qancha pul va qancha muddat muzlatilgan turishi kerak."
        />
      )}

      {/* The whole requirement in one table: programme by city, plus lock period. */}
      <section className={ui.card} aria-labelledby="kdb-deposits">
        <div className={ui.cardHeader}>
          <div>
            <h3 id="kdb-deposits" className={ui.cardTitle}>Depozit miqdori</h3>
            <p className={ui.cardSubtitle}>Dastur va universitet joylashuviga qarab, AQSh dollarida</p>
          </div>
        </div>

        {/* Desktop: a comparison table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left">
            <thead className="border-b border-[#EDF1F7]">
              <tr>
                <th className={ui.th}>Dastur</th>
                <th className={`${ui.th} text-right`}>Seul universitetlari</th>
                <th className={`${ui.th} text-right`}>Seuldan tashqari</th>
                <th className={`${ui.th} text-right`}>Muzlatish muddati</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF1F7]">
              {DEPOSITS.map(({ program, Icon, seoul, outside, lock, note }) => (
                <tr key={program} className="align-top">
                  <td className={`${ui.td} max-w-xs`}>
                    <div className="flex items-start gap-3">
                      <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-xl bg-[#EEF2FC] text-[#1A47B8]">
                        <Icon className="h-[18px] w-[18px]" />
                      </span>
                      <div>
                        <p className="font-semibold">{program}</p>
                        <p className="mt-0.5 text-[13px] leading-snug text-slate-500">{note}</p>
                      </div>
                    </div>
                  </td>
                  <td className={`${ui.td} whitespace-nowrap text-right text-[20px] font-extrabold tabular-nums text-[#1A47B8]`}>{seoul}</td>
                  <td className={`${ui.td} whitespace-nowrap text-right text-[20px] font-extrabold tabular-nums`}>{outside}</td>
                  <td className={`${ui.td} text-right`}>
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-amber-50 px-2.5 py-1 text-[13px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-600/20">
                      <Lock className="h-3.5 w-3.5" />
                      {lock}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Phones: one card per programme */}
        <ul className="divide-y divide-[#EDF1F7] md:hidden">
          {DEPOSITS.map(({ program, Icon, seoul, outside, lock, note }) => (
            <li key={program} className="px-5 py-4">
              <div className="flex items-center justify-between gap-3">
                <p className="flex items-center gap-2.5 font-semibold">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#EEF2FC] text-[#1A47B8]">
                    <Icon className="h-4 w-4" />
                  </span>
                  {program}
                </p>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[12px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-600/20">
                  <Lock className="h-3 w-3" />
                  {lock}
                </span>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-[#F5F7FB] px-3 py-2.5">
                  <dt className="text-[12px] text-slate-500">Seul</dt>
                  <dd className="text-[16px] font-extrabold tabular-nums text-[#1A47B8]">{seoul}</dd>
                </div>
                <div className="rounded-xl bg-[#F5F7FB] px-3 py-2.5">
                  <dt className="text-[12px] text-slate-500">Seuldan tashqari</dt>
                  <dd className="text-[16px] font-extrabold tabular-nums">{outside}</dd>
                </div>
              </dl>
              <p className="mt-2 text-[13px] text-slate-500">{note}</p>
            </li>
          ))}
        </ul>

        <p className="border-t border-[#EDF1F7] px-5 py-3 text-[12px] leading-relaxed text-slate-500">
          Bank, universitet va viza talablari o‘zgarishi mumkin. Yakuniy talablarni universitet, bank va rasmiy davlat manbalaridan
          tekshiring.
        </p>
      </section>

      {/* How it works */}
      <section className={ui.card} aria-labelledby="kdb-rules">
        <div className={ui.cardHeader}>
          <h3 id="kdb-rules" className={ui.cardTitle}>Qanday ishlaydi</h3>
        </div>
        <ol className="grid grid-cols-1 gap-px bg-[#EDF1F7] md:grid-cols-3">
          {RULES.map((r, i) => (
            <li key={r.title} className="bg-white px-5 py-4">
              <p className="flex items-center gap-2 text-[14px] font-semibold">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-[#1A47B8] text-[12px] font-bold text-white tabular-nums">{i + 1}</span>
                {r.title}
              </p>
              <p className="mt-1.5 text-[14px] leading-relaxed text-slate-600">{r.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Visa notice */}
      <section className="grid grid-cols-1 gap-3 md:grid-cols-2" aria-label="Viza bo‘yicha bildirishnoma">
        <div className="flex items-start gap-3 rounded-2xl bg-amber-50 px-5 py-4 ring-1 ring-inset ring-amber-600/20">
          <AlertTriangle className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-600" />
          <div>
            <p className="text-[15px] font-bold text-amber-950">Viza hech qachon 100% kafolatlanmaydi</p>
            <p className="mt-1 text-[14px] leading-relaxed text-amber-900">
              Viza bo‘yicha yakuniy qaror faqat Koreya Respublikasi elchixonasi va konsullik xizmatiga tegishli.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-2xl bg-emerald-50 px-5 py-4 ring-1 ring-inset ring-emerald-600/20">
          <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-emerald-600" />
          <div>
            <p className="text-[15px] font-bold text-emerald-950">Viza chiqmasa, to‘lov qaytariladi</p>
            <p className="mt-1 text-[14px] leading-relaxed text-emerald-900">
              Shartnomada qaytarish sharti bo‘lsa, viza chiqmaganda to‘lov 100% qaytarilishi kafolatlanadi.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
