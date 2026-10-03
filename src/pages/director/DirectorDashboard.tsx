import React, { useState } from 'react';
import { useCentralData } from '../../hooks/useCentralData';
import { PendingTariffRequestsWidget } from '../../components/crm/PendingTariffRequestsWidget';
import { ExpensesManagerWidget } from '../../components/finance/ExpensesManagerWidget';
import { BarChart3, ClipboardList, CreditCard, DollarSign, Globe, Handshake, Instagram, Megaphone, PhoneCall } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';
import { PageHeader } from '../../components/common/PageHeader';
import { ui } from '../../components/layout/admin/adminUi';

/** Telegram's paper plane; lucide-react has no Telegram icon. */
const TelegramIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M21.94 4.3 18.9 18.63c-.23 1.01-.83 1.26-1.68.79l-4.63-3.41-2.23 2.15c-.25.25-.46.46-.94.46l.33-4.72 8.6-7.77c.37-.33-.08-.52-.58-.19L7.13 12.6 2.56 11.17c-.99-.31-1.01-.99.21-1.47l17.86-6.88c.83-.31 1.55.19 1.31 1.48Z" />
  </svg>
);

export const DirectorDashboard: React.FC = () => {
  const centralData = useCentralData();
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'EXPENSES'>('OVERVIEW');

  const leads = centralData?.leads || [];
  const students = centralData?.students || [];
  const contracts = centralData?.contracts || [];
  const payments = centralData?.payments || [];
  const expenses = centralData?.expenses || [];

  const totalRevenue = (contracts || []).reduce((acc, c) => acc + (c?.paid_amount || 0), 0);
  const totalContractAmount = (contracts || []).reduce((acc, c) => acc + (c?.contract_amount || 0), 0);
  const totalExpenses = (expenses || []).reduce((acc, e) => acc + (e?.amount || 0), 0);
  const conversionRate = leads.length > 0 ? Math.round((students.length / leads.length) * 100) : 0;

  /**
   * Both charts below used to be invented. The monthly series carried two
   * hardcoded months and floored the current one at $22,000
   * (`Math.max(22000, totalRevenue)`), so it reported revenue the business had
   * not earned; the category split was a fixed 45/35/20 of the total rather
   * than a real breakdown, so it showed those same proportions whatever was
   * actually sold. Both are now derived from the records.
   */
  const MONTH_NAMES = [
    'Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun',
    'Iyul', 'Avgust', 'Sentyabr', 'Oktyabr', 'Noyabr', 'Dekabr',
  ];

  // Cash actually received, by month of payment, for the last six months.
  const monthlyData = (() => {
    const now = new Date();
    const buckets: { key: string; month: string; amount: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      buckets.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        month: `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}` + (i === 0 ? ' (joriy)' : ''),
        amount: 0,
      });
    }
    const index = new Map(buckets.map((b) => [b.key, b]));
    (payments || []).forEach((p) => {
      if (!p?.payment_date) return;
      const d = new Date(p.payment_date);
      if (Number.isNaN(d.getTime())) return;
      const bucket = index.get(`${d.getFullYear()}-${d.getMonth()}`);
      if (bucket) bucket.amount += p.amount || 0;
    });
    // Bars are scaled against the best month, so the tallest reads as full.
    const peak = Math.max(...buckets.map((b) => b.amount), 0);
    return buckets.map((b) => ({
      month: b.month,
      amount: b.amount,
      percentage: peak > 0 ? Math.round((b.amount / peak) * 100) : 0,
    }));
  })();

  // Paid-up revenue grouped by the programme on each contract.
  const categoryData = (() => {
    const palette = ['bg-blue-600', 'bg-emerald-600', 'bg-purple-600', 'bg-amber-600', 'bg-rose-600', 'bg-cyan-600'];
    const byProgram = new Map<string, number>();
    (contracts || []).forEach((c) => {
      if (!c) return;
      const key = c.program || 'Boshqa';
      byProgram.set(key, (byProgram.get(key) || 0) + (c.paid_amount || 0));
    });
    const total = [...byProgram.values()].reduce((a, b) => a + b, 0);
    return [...byProgram.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([category, amount], i) => ({
        category,
        amount,
        percent: total > 0 ? `${Math.round((amount / total) * 100)}%` : '0%',
        color: palette[i % palette.length],
      }));
  })();

  // What is still owed: the unpaid part of every contract. This card used to
  // print a fixed "Qarzdorlik yo‘q" whatever the contracts said.
  const outstanding = (contracts || []).reduce(
    (acc, c) => acc + Math.max((c?.contract_amount || 0) - (c?.paid_amount || 0), 0),
    0
  );
  const debtors = (contracts || []).filter((c) => (c?.contract_amount || 0) - (c?.paid_amount || 0) > 0).length;
  const paidShare = totalContractAmount > 0 ? Math.min(100, Math.round((totalRevenue / totalContractAmount) * 100)) : 0;

  // This month against last, from the payments. Replaces a fixed "+28% O‘sish".
  const thisMonth = monthlyData[monthlyData.length - 1]?.amount || 0;
  const lastMonth = monthlyData[monthlyData.length - 2]?.amount || 0;
  const monthChange = lastMonth > 0 ? Math.round(((thisMonth - lastMonth) / lastMonth) * 100) : null;
  const peakMonth = Math.max(...monthlyData.map((m) => m.amount), 0);

  const sources = [
    {
      name: 'Bepul maslahat so‘rovnomasi',
      count: leads.filter((l) => (l?.lead_source as any) === 'So\'rovnoma' || (l?.notes && l.notes.includes('So\'rovnoma'))).length,
      bar: 'bg-amber-500',
      chip: 'bg-amber-50 text-amber-600',
      Icon: ClipboardList,
    },
    { name: 'Instagram', count: leads.filter((l) => l?.lead_source === 'Instagram').length, bar: 'bg-pink-500', chip: 'bg-pink-50 text-pink-600', Icon: Instagram },
    { name: 'Telegram', count: leads.filter((l) => l?.lead_source === 'Telegram').length, bar: 'bg-sky-500', chip: 'bg-sky-50 text-sky-600', Icon: TelegramIcon },
    { name: 'Vebsayt', count: leads.filter((l) => l?.lead_source === 'Website').length, bar: 'bg-blue-600', chip: 'bg-blue-50 text-blue-600', Icon: Globe },
    { name: 'Call Center', count: leads.filter((l) => l?.lead_source === 'Call Center').length, bar: 'bg-indigo-500', chip: 'bg-indigo-50 text-indigo-600', Icon: PhoneCall },
    { name: 'Do‘st tavsiyasi', count: leads.filter((l) => l?.lead_source === 'Referral').length, bar: 'bg-emerald-500', chip: 'bg-emerald-50 text-emerald-600', Icon: Handshake },
    { name: 'Banner / reklama', count: leads.filter((l) => l?.lead_source === 'Banner').length, bar: 'bg-purple-500', chip: 'bg-purple-50 text-purple-600', Icon: Megaphone },
  ].sort((a, b) => b.count - a.count);
  const leadTotal = Math.max(leads.length, 1);

  const statusTone = (st?: string) =>
    st === 'To‘liq to‘langan'
      ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
      : st === 'Qisman to‘langan'
        ? 'bg-amber-50 text-amber-700 ring-amber-600/20'
        : st === 'Qaytarilgan'
          ? 'bg-slate-100 text-slate-600 ring-slate-500/20'
          : 'bg-[#FCEEF0] text-[#9B1C2E] ring-[#B3263A]/20';

  const kpis = [
    { label: 'Tushgan pul', value: formatCurrency(totalRevenue), hint: 'Kassa va bank', tone: 'text-[#0F1B3D]' },
    { label: 'Shartnomalar', value: formatCurrency(totalContractAmount), hint: `${contracts.length} ta shartnoma`, tone: 'text-[#0F1B3D]' },
    {
      label: 'Qarzdorlik',
      value: formatCurrency(outstanding),
      hint: debtors > 0 ? `${debtors} ta shartnoma to‘liq to‘lanmagan` : 'Barcha shartnomalar to‘langan',
      tone: outstanding > 0 ? 'text-amber-700' : 'text-emerald-700',
    },
    { label: 'Xarajatlar', value: formatCurrency(totalExpenses), hint: `Sof: ${formatCurrency(totalRevenue - totalExpenses)}`, tone: 'text-[#B3263A]' },
    { label: 'Lid konversiyasi', value: `${conversionRate}%`, hint: `${leads.length} lid, ${students.length} talaba`, tone: 'text-[#1A47B8]' },
  ];

  return (
    <div className={`${ui.page} space-y-6`}>
      <PageHeader
        shellLook
        icon={<DollarSign className="h-4 w-4" />}
        eyebrow="Moliya"
        title="Moliya va tushumlar"
        description="Qancha pul tushdi, qancha shartnoma tuzildi, qancha qarz qoldi va qayerga sarflandi."
        footer={
          <div role="tablist" aria-label="Bo‘lim" className="flex gap-1.5">
            {([
              { id: 'OVERVIEW', label: 'Tushumlar', icon: <BarChart3 className="h-4 w-4" /> },
              { id: 'EXPENSES', label: 'Xarajatlar', icon: <CreditCard className="h-4 w-4" /> },
            ] as const).map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(t.id)}
                  className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl px-4 text-[14px] font-semibold transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40 ${
                    active ? 'bg-white text-[#1A47B8]' : 'text-white/85 ring-1 ring-inset ring-white/25 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {t.icon}
                  {t.label}
                </button>
              );
            })}
          </div>
        }
      />

      <div key={activeTab} className="de-swap space-y-6">
      {activeTab === 'EXPENSES' ? (
        <ExpensesManagerWidget />
      ) : (
        <>
          <PendingTariffRequestsWidget />

          {/* The money in one line: of all contract value, how much is in. */}
          <section className={`${ui.card} p-5 sm:p-6`} aria-label="Shartnomalar bo‘yicha to‘lov holati">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
              <h3 className={ui.cardTitle}>Shartnomalar qanchaga to‘langan</h3>
              <p className="text-[13px] text-slate-500 tabular-nums">
                Jami {formatCurrency(totalContractAmount)} dan <span className="font-semibold text-[#0F1B3D]">{paidShare}%</span> tushgan
              </p>
            </div>
            <div className="mt-4 flex h-4 overflow-hidden rounded-full bg-[#F1F4FA]" role="img" aria-label={`${paidShare}% to‘langan`}>
              <div className="h-full bg-[#1A47B8] transition-[width] duration-700 ease-out" style={{ width: `${paidShare}%` }} />
              {outstanding > 0 && <div className="h-full bg-amber-400 transition-[width] duration-700 ease-out" style={{ width: `${100 - paidShare}%` }} />}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[13px]">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#1A47B8]" />
                To‘langan <span className="font-semibold tabular-nums">{formatCurrency(totalRevenue)}</span>
              </span>
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                Qarz <span className="font-semibold tabular-nums">{formatCurrency(outstanding)}</span>
              </span>
            </div>
          </section>

          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {kpis.map((k) => (
              <div key={k.label} className={`${ui.card} px-5 py-4`}>
                <dt className="text-[13px] text-slate-500">{k.label}</dt>
                <dd className={`mt-1 text-[22px] font-extrabold leading-tight tabular-nums ${k.tone}`}>{k.value}</dd>
                <dd className="mt-1 text-[12px] text-slate-500">{k.hint}</dd>
              </div>
            ))}
          </dl>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Months */}
            <section className={ui.card}>
              <div className={ui.cardHeader}>
                <div>
                  <h3 className={ui.cardTitle}>Oylik tushum</h3>
                  <p className={ui.cardSubtitle}>So‘nggi 6 oyda tushgan to‘lovlar</p>
                </div>
                {monthChange !== null && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ring-1 ring-inset tabular-nums ${
                      monthChange >= 0 ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' : 'bg-[#FCEEF0] text-[#9B1C2E] ring-[#B3263A]/20'
                    }`}
                    title="Joriy oy o‘tgan oyga nisbatan"
                  >
                    {monthChange >= 0 ? '+' : ''}
                    {monthChange}% o‘tgan oyga nisbatan
                  </span>
                )}
              </div>
              <div className="grid h-56 grid-cols-6 items-end gap-2 px-5 pb-4 pt-6 sm:gap-4">
                {monthlyData.map((m, i) => {
                  const h = peakMonth > 0 ? Math.max(Math.round((m.amount / peakMonth) * 100), m.amount > 0 ? 6 : 2) : 2;
                  const current = i === monthlyData.length - 1;
                  return (
                    <div key={m.month} className="flex h-full flex-col items-center justify-end gap-2" title={`${m.month}: ${formatCurrency(m.amount)}`}>
                      <span className="text-[11px] font-semibold tabular-nums text-slate-600">
                        {m.amount > 0 ? `$${Math.round(m.amount).toLocaleString()}` : ''}
                      </span>
                      <div className="flex w-full max-w-[44px] flex-1 items-end rounded-lg bg-[#F1F4FA]">
                        <div className={`w-full rounded-lg transition-[height] duration-500 ease-out ${current ? 'bg-[#1A47B8]' : 'bg-[#1A47B8]/45'}`} style={{ height: `${h}%` }} />
                      </div>
                      <span className={`text-[12px] ${current ? 'font-semibold text-[#0F1B3D]' : 'text-slate-500'}`}>
                        {m.month.split(' ')[0].slice(0, 3)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Programmes */}
            <section className={ui.card}>
              <div className={ui.cardHeader}>
                <div>
                  <h3 className={ui.cardTitle}>Dasturlar bo‘yicha tushum</h3>
                  <p className={ui.cardSubtitle}>Shartnomalarga to‘langan pul</p>
                </div>
              </div>
              {categoryData.length === 0 ? (
                <p className="px-5 py-10 text-center text-[14px] text-slate-500">Hali to‘lov qilingan shartnoma yo‘q.</p>
              ) : (
                <ul className="space-y-3 px-5 py-4">
                  {categoryData.map((cat) => (
                    <li key={cat.category}>
                      <div className="flex items-center justify-between gap-3 text-[13px]">
                        <span className="flex min-w-0 items-center gap-2">
                          <span className={`h-2.5 w-2.5 flex-shrink-0 rounded-full ${cat.color}`} />
                          <span className="truncate font-medium">{cat.category}</span>
                        </span>
                        <span className="flex-shrink-0 tabular-nums">
                          <span className="font-semibold">{formatCurrency(cat.amount)}</span>
                          <span className="ml-1.5 text-slate-400">{cat.percent}</span>
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#F1F4FA]">
                        <div className={`h-full rounded-full transition-[width] duration-500 ease-out ${cat.color}`} style={{ width: cat.percent }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Lead sources */}
          <section className={ui.card}>
            <div className={ui.cardHeader}>
              <div>
                <h3 className={ui.cardTitle}>Lidlar qayerdan keladi</h3>
                <p className={ui.cardSubtitle}>Reklama va manbalar samaradorligi</p>
              </div>
              <span className="text-[13px] text-slate-500 tabular-nums">{leads.length} ta lid</span>
            </div>
            <ul className="grid grid-cols-1 gap-x-8 gap-y-3 px-5 py-4 md:grid-cols-2">
              {sources.map((src) => {
                const pct = Math.round((src.count / leadTotal) * 100);
                return (
                  <li key={src.name} className="group">
                    <div className="flex items-center gap-3">
                      <span className={`grid h-9 w-9 flex-shrink-0 place-items-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${src.chip}`}>
                        <src.Icon className="h-[18px] w-[18px]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-3 text-[13px]">
                          <span className="truncate font-medium">{src.name}</span>
                          <span className="flex-shrink-0 tabular-nums">
                            <span className="font-semibold">{src.count}</span>
                            <span className="ml-1.5 text-slate-400">{pct}%</span>
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#F1F4FA]">
                          <div className={`h-full rounded-full transition-[width] duration-500 ease-out ${src.bar}`} style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <div>
            {/* Contracts */}
            <section className={ui.card}>
              <div className={ui.cardHeader}>
                <div>
                  <h3 className={ui.cardTitle}>Shartnomalar va to‘lovlar</h3>
                  <p className={ui.cardSubtitle}>{contracts.length} ta shartnoma</p>
                </div>
              </div>
              {contracts.length === 0 ? (
                <p className="px-5 py-10 text-center text-[14px] text-slate-500">Hali shartnoma yo‘q.</p>
              ) : (
                <ul className="max-h-80 divide-y divide-[#EDF1F7] overflow-y-auto">
                  {contracts.map((c) => {
                    const share = c.contract_amount > 0 ? Math.min(100, Math.round(((c.paid_amount || 0) / c.contract_amount) * 100)) : 0;
                    return (
                      <li key={c.id} className="px-5 py-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-[14px] font-semibold">{c.student_name}</p>
                            <p className="truncate text-[12px] text-slate-500">{c.program}</p>
                          </div>
                          <div className="flex-shrink-0 text-right">
                            <p className="text-[13px] font-semibold tabular-nums">
                              {formatCurrency(c.paid_amount || 0)} <span className="font-normal text-slate-400">/ {formatCurrency(c.contract_amount || 0)}</span>
                            </p>
                            <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${statusTone(c.payment_status)}`}>
                              {c.payment_status}
                            </span>
                          </div>
                        </div>
                        <div className="mt-2 h-1 overflow-hidden rounded-full bg-[#F1F4FA]">
                          <div className="h-full bg-[#1A47B8] transition-[width] duration-500 ease-out" style={{ width: `${share}%` }} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

          </div>
        </>
      )}
      </div>
    </div>
  );
};
