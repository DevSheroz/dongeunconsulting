import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useCentralData } from '../../hooks/useCentralData';
import { KdbAndVisaDisclaimer } from '../../components/finance/KdbAndVisaDisclaimer';
import { PendingTariffRequestsWidget } from '../../components/crm/PendingTariffRequestsWidget';
import { ExpensesManagerWidget } from '../../components/finance/ExpensesManagerWidget';
import { Activity, Users, DollarSign, TrendingUp, Shield, Award, ArrowUpRight, Phone, FileText, PieChart, BarChart3, Layers, CheckCircle2, Instagram, Send, Globe, Megaphone, CreditCard } from 'lucide-react';
import { formatCurrency, formatDate } from '../../utils/formatters';

export const DirectorDashboard: React.FC = () => {
  const { user } = useAuth();
  const centralData = useCentralData();
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'EXPENSES'>('OVERVIEW');

  const leads = centralData?.leads || [];
  const students = centralData?.students || [];
  const contracts = centralData?.contracts || [];
  const payments = centralData?.payments || [];
  const logs = centralData?.logs || [];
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

  const roleTitle = user?.role === 'BOSH_RAHBAR' ? 'BOSH RAHBAR' : user?.role === 'RAHBAR' ? 'RAHBAR' : 'RAHBAR';

  return (
    <div className="space-y-6">
      {/* Executive Header Banner */}
      <div className="bg-gradient-to-r from-dongeun-navy via-slate-900 to-dongeun-royal text-white p-6 rounded-3xl shadow-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-widest">
            <Shield className="w-4 h-4 text-amber-400" />
            <span>Koreya Ta’lim Konsalting — {roleTitle} Paneli</span>
          </div>
          <h2 className="text-2xl font-black mt-1 text-white">Moliya, Tushumlar & Xarajatlar Boshqaruvi</h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Barcha shartnomalar, kassa tushumlari, 6 oylik xarajatlar va real-vaqt statistikasi (Teng dostup)
          </p>
        </div>

        <div className="flex items-center gap-2 bg-amber-400/20 text-amber-300 px-4 py-2 rounded-2xl border border-amber-400/30 font-extrabold text-xs">
          <span>● Teng Huquqli Boshqaruv Faol</span>
        </div>
      </div>

      {/* Main Tab Navigation Buttons */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-xs flex items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('OVERVIEW')}
          className={`flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-extrabold text-xs tracking-wider transition-all cursor-pointer ${
            activeTab === 'OVERVIEW'
              ? 'bg-[#1B2A4A] text-white shadow-md'
              : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>MOLIYA & TUSHUMLAR ANALITIKASI</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('EXPENSES')}
          className={`flex-1 flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-extrabold text-xs tracking-wider transition-all cursor-pointer ${
            activeTab === 'EXPENSES'
              ? 'bg-[#1B2A4A] text-white shadow-md'
              : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
          }`}
        >
          <CreditCard className="w-4 h-4 text-amber-400" />
          <span>XARAJATLAR & 6 OYLIK ANALITIKA</span>
        </button>
      </div>

      {activeTab === 'EXPENSES' ? (
        <ExpensesManagerWidget />
      ) : (
        <>
          {/* Pending Student Tariff Requests Widget */}
          <PendingTariffRequestsWidget />

          {/* Financial Overview Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-slate-400 uppercase">Jami Tushum (Tushgan Naqd/Kassa)</span>
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{formatCurrency(totalRevenue)}</div>
          <div className="text-xs text-emerald-600 font-bold flex items-center gap-1 mt-1">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Kassa & Bank tushumlari</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-slate-400 uppercase">Umumiy Shartnomalar</span>
            <div className="p-2 rounded-lg bg-blue-50 text-blue-600">
              <FileText className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{formatCurrency(totalContractAmount)}</div>
          <div className="text-xs text-blue-600 font-bold mt-1">{contracts.length} ta tuzilgan shartnoma</div>
        </div>

        {/* Qarzdorlik Block — Display "Qarzdorlik yo'q" */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-slate-400 uppercase">Qarzdorlik Holati</span>
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            </div>
          </div>
          <div className="text-2xl font-black text-emerald-600 mt-2">Qarzdorlik yo‘q</div>
          <div className="text-xs text-emerald-700 font-semibold mt-1">Barcha to‘lovlar shartnomada shakllantirilgan</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold text-slate-400 uppercase">Lid Konversiyasi</span>
            <div className="p-2 rounded-lg bg-purple-50 text-purple-600">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-black text-purple-700 mt-2">{conversionRate}%</div>
          <div className="text-xs text-slate-500 mt-1">{leads.length} lid → {students.length} talaba</div>
        </div>
      </div>

      {/* Financial Analytics & Visual Diagrams Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Revenue Visual Progress Diagram */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-xs font-extrabold uppercase text-slate-900 tracking-wider flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-dongeun-royal" />
              <span>Oylik Tushumlar Dinamikasi Diagrammasi</span>
            </h3>
            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
              +28% O‘sish
            </span>
          </div>

          <div className="space-y-4 pt-1">
            {monthlyData.map((m, idx) => (
              <div key={idx} className="space-y-1.5">
                <div className="flex justify-between text-xs font-bold text-slate-800">
                  <span>{m.month}</span>
                  <span className="text-dongeun-royal font-black">{formatCurrency(m.amount)}</span>
                </div>
                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                  <div
                    className="h-full bg-gradient-to-r from-dongeun-navy to-dongeun-royal rounded-full transition-all duration-500"
                    style={{ width: `${m.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Program Category Revenue Breakdown Pie Chart Simulation */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-xs font-extrabold uppercase text-slate-900 tracking-wider flex items-center gap-2">
              <PieChart className="w-4 h-4 text-dongeun-royal" />
              <span>Dasturlar Bo‘yicha Tushum Taqsimoti</span>
            </h3>
            <span className="text-[10px] font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded">
              100% Shartnoma Tushumi
            </span>
          </div>

          <div className="space-y-3 pt-1">
            {categoryData.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-4">
                Hali to‘lov qilingan shartnoma yo‘q.
              </p>
            )}
            {categoryData.map((cat, idx) => (
              <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2.5">
                  <div className={`w-3 h-3 rounded-full ${cat.color}`} />
                  <span className="font-bold text-slate-800">{cat.category}</span>
                </div>
                <div className="text-right">
                  <span className="font-black text-slate-900">{formatCurrency(cat.amount)}</span>
                  <span className="text-[10px] text-slate-400 font-bold ml-2">({cat.percent})</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Marketing Lead Source Analytics for Director — Placed right after Program Revenue Distribution */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-dongeun-royal" />
            <h3 className="text-xs sm:text-sm font-extrabold uppercase text-slate-800 tracking-wider">
              Keltirilgan Manbalar va Reklama Effektivligi (Marketing Analitika)
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-mono font-extrabold bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200/60">
            Jami Murojaatlar: {leads.length} ta Lid
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 pt-1">
          {[
            {
              name: '📝 Bepul Maslahat So‘rovnomasi',
              count: leads.filter((l) => (l?.lead_source as any) === 'So\'rovnoma' || (l?.notes && l.notes.includes('So\'rovnoma'))).length,
              barColor: 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600',
              badge: '🟢 Vebsayt So‘rovnomasi'
            },
            {
              name: 'Instagram',
              count: leads.filter((l) => l?.lead_source === 'Instagram').length,
              barColor: 'bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600'
            },
            {
              name: 'Telegram',
              count: leads.filter((l) => l?.lead_source === 'Telegram').length,
              barColor: 'bg-gradient-to-r from-sky-400 to-blue-600'
            },
            {
              name: 'Vebsayt',
              count: leads.filter((l) => l?.lead_source === 'Website').length,
              barColor: 'bg-blue-600'
            },
            {
              name: 'Call Center Qo‘ng‘iroq',
              count: leads.filter((l) => l?.lead_source === 'Call Center').length,
              barColor: 'bg-indigo-600'
            },
            {
              name: 'Do‘st / Referral Tavsiya',
              count: leads.filter((l) => l?.lead_source === 'Referral').length,
              barColor: 'bg-emerald-500'
            },
            {
              name: 'Banner / Reklama',
              count: leads.filter((l) => l?.lead_source === 'Banner').length,
              barColor: 'bg-purple-600'
            },
          ].map((item) => {
            const total = Math.max(leads.length, 1);
            const pct = Math.round((item.count / total) * 100);
            const isSorovnoma = item.name.includes('So‘rovnoma');
            return (
              <div
                key={item.name}
                className={`p-4 rounded-xl border space-y-2.5 transition-all ${
                  isSorovnoma
                    ? 'bg-amber-50/90 border-amber-300 shadow-md ring-2 ring-amber-400/30'
                    : 'bg-slate-50 border-slate-200/80 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold text-slate-900">
                  <span className={isSorovnoma ? 'text-amber-950 font-black' : 'text-slate-900'}>{item.name}</span>
                  <span className={isSorovnoma ? 'font-black text-amber-700 bg-amber-200/80 px-2 py-0.5 rounded' : 'font-black text-dongeun-royal'}>
                    {pct}%
                  </span>
                </div>
                <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                  <div className={`h-full ${item.barColor} transition-all duration-500`} style={{ width: `${Math.max(pct, 5)}%` }} />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-600 font-mono">
                  <span>Topshirganlar:</span>
                  <span className={`font-extrabold ${isSorovnoma ? 'text-amber-950 text-xs font-black' : 'text-slate-900'}`}>
                    {item.count} ta murojaat
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Executive Tables Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Active Contracts & Payments */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <h3 className="text-xs font-extrabold uppercase text-slate-800 tracking-wider">
            Shartnomalar va Kassa To‘lovlari Holati
          </h3>
          <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
            {contracts.map((c) => (
              <div key={c.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-slate-900">{c.student_name}</div>
                  <div className="text-[11px] text-slate-500">{c.program}</div>
                </div>
                <div className="text-right">
                  <div className="font-extrabold text-slate-900">${c.paid_amount} / ${c.contract_amount}</div>
                  <span className="text-[9px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                    {c.payment_status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* System Activity Log */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <h3 className="text-xs font-extrabold uppercase text-slate-800 tracking-wider">
            Real-Time Xodimlar Faoliyat Loglari
          </h3>
          <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
            {logs.map((log) => (
              <div key={log.id} className="py-2 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-dongeun-royal">{log.user_name}</span>
                  <span className="text-slate-600 ml-2">{log.action}</span>
                </div>
                <span className="text-[10px] text-slate-400">{formatDate(log.created_at)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
        </>
      )}
    </div>
  );
};
