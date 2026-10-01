import React, { useState } from 'react';
import { useCentralDataContext } from '../../contexts/CentralDataContext';
import { useAuth } from '../../contexts/AuthContext';
import { Expense, ExpenseCategory, ExpensePeriod } from '../../types';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { Plus, Calendar, Filter, Search, Pencil, PieChart, BarChart3, DollarSign, Briefcase, Megaphone, Building2, FileText, Truck, X, ShieldCheck, Users } from 'lucide-react';

const CATEGORY_COLORS: Record<ExpenseCategory, { bg: string; text: string; border: string; icon: React.ReactNode }> = {
  'Ofis Ijarasi': {
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    icon: <Building2 className="w-4 h-4 text-amber-600" />,
  },
  'Reklama & Marketing': {
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    border: 'border-purple-200',
    icon: <Megaphone className="w-4 h-4 text-purple-600" />,
  },
  'Oylik Maoshlar': {
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
    icon: <Users className="w-4 h-4 text-blue-600" />,
  },
  'Kommunal To‘lovlar': {
    bg: 'bg-sky-50',
    text: 'text-sky-700',
    border: 'border-sky-200',
    icon: <Briefcase className="w-4 h-4 text-sky-600" />,
  },
  'Transport & Viza': {
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    icon: <Truck className="w-4 h-4 text-emerald-600" />,
  },
  'Kantselyariya': {
    bg: 'bg-slate-50',
    text: 'text-slate-700',
    border: 'border-slate-200',
    icon: <FileText className="w-4 h-4 text-slate-600" />,
  },
  'Boshqalar': {
    bg: 'bg-rose-50',
    text: 'text-rose-700',
    border: 'border-rose-200',
    icon: <DollarSign className="w-4 h-4 text-rose-600" />,
  },
};

const PERIOD_1_MONTHS = ['Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust'];
const PERIOD_2_MONTHS = ['Sentabr', 'Oktyabr', 'Noyabr', 'Dekabr', 'Yanvar', 'Fevral'];

/** 0 = Jan … 11 = Dec. Mart–Avgust is period 1; Sentabr–Fevral is period 2. */
const periodForMonth = (month: number): ExpensePeriod =>
  month >= 2 && month <= 7 ? 'PERIOD_1_MAR_AUG' : 'PERIOD_2_SEP_FEB';

export const ExpensesManagerWidget: React.FC = () => {
  const { user } = useAuth();
  const { expenses = [], addExpense, updateExpense } = useCentralDataContext();

  // Open on the period today falls in. A hardcoded Mart–Avgust default hid
  // every expense entered from September to February, so a saved expense
  // looked like it had not been saved at all.
  const [activePeriod, setActivePeriod] = useState<ExpensePeriod>(() => periodForMonth(new Date().getMonth()));
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  /**
   * expenses.date is a timestamptz, so a stored value arrives as
   * "2027-02-15T00:00:00+00:00". <input type="date"> accepts only a bare
   * YYYY-MM-DD and renders blank for anything else — which is why editing an
   * expense showed an empty date field and, on save, wrote whatever the
   * browser made of "". Read the calendar day off the front of the string
   * rather than via new Date(), so the value cannot shift a day by timezone.
   */
  const toDateInputValue = (value?: string): string => {
    if (!value) return '';
    const iso = String(value).match(/^(\d{4}-\d{2}-\d{2})/);
    if (iso) return iso[1];
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${parsed.getFullYear()}-${pad(parsed.getMonth() + 1)}-${pad(parsed.getDate())}`;
  };

  // New Expense Form State
  const [newTitle, setNewTitle] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newCategory, setNewCategory] = useState<ExpenseCategory>('Reklama & Marketing');
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);
  const [newNotes, setNewNotes] = useState('');
  const [formError, setFormError] = useState('');

  // Filter expenses by selected 6-month period
  const periodExpenses = expenses.filter((e) => e.period === activePeriod);

  // Filtered by Search and Category
  const filteredExpenses = periodExpenses.filter((exp) => {
    const matchesCategory = selectedCategoryFilter === 'ALL' || exp.category === selectedCategoryFilter;
    const matchesSearch =
      exp.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      exp.logged_by.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (exp.notes && exp.notes.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  })
    // Rows arrive from Postgres in no particular order; newest first, so a
    // just-saved expense is at the top rather than somewhere in the middle.
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.created_at || '').localeCompare(a.created_at || ''));

  // Calculate totals
  const totalPeriodAmount = periodExpenses.reduce((sum, e) => sum + e.amount, 0);

  // Calculate monthly distribution for active 6-month period
  const monthNames = activePeriod === 'PERIOD_1_MAR_AUG' ? PERIOD_1_MONTHS : PERIOD_2_MONTHS;
  const monthIndexMap: Record<number, string> =
    activePeriod === 'PERIOD_1_MAR_AUG'
      ? { 2: 'Mart', 3: 'Aprel', 4: 'May', 5: 'Iyun', 6: 'Iyul', 7: 'Avgust' }
      : { 8: 'Sentabr', 9: 'Oktyabr', 10: 'Noyabr', 11: 'Dekabr', 0: 'Yanvar', 1: 'Fevral' };

  const monthlyTotals = monthNames.map((mName) => {
    const matchingExps = periodExpenses.filter((e) => {
      const expDate = new Date(e.date);
      const mIdx = expDate.getMonth();
      return monthIndexMap[mIdx] === mName;
    });
    const amount = matchingExps.reduce((sum, e) => sum + e.amount, 0);
    return { month: mName, amount };
  });

  const maxMonthAmount = Math.max(...monthlyTotals.map((m) => m.amount), 1000);

  // Category Aggregates
  const categoryTotals = Object.keys(CATEGORY_COLORS).map((cat) => {
    const amount = periodExpenses.filter((e) => e.category === cat).reduce((sum, e) => sum + e.amount, 0);
    const percentage = totalPeriodAmount > 0 ? Math.round((amount / totalPeriodAmount) * 100) : 0;
    return { category: cat as ExpenseCategory, amount, percentage };
  });

  const handleOpenAddModal = () => {
    setEditingExpense(null);
    setNewTitle('');
    setNewAmount('');
    setNewCategory('Reklama & Marketing');
    setNewDate(new Date().toISOString().split('T')[0]);
    setNewNotes('');
    setFormError('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (exp: Expense) => {
    setEditingExpense(exp);
    setNewTitle(exp.title);
    setNewAmount(exp.amount.toString());
    setNewCategory(exp.category);
    setNewDate(toDateInputValue(exp.date));
    setNewNotes(exp.notes || '');
    setFormError('');
    setIsModalOpen(true);
  };

  const handleAddExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!newTitle.trim() || !newAmount || parseFloat(newAmount) <= 0) {
      setFormError('Iltimos, xarajat nomi va summasini to‘g‘ri kiriting!');
      return;
    }

    if (!newDate) {
      setFormError('Iltimos, xarajat sanasini tanlang!');
      return;
    }

    // Determine the 6-month period from the entered date. The month is taken
    // from the string itself: new Date('2026-09-19') is UTC midnight while
    // getMonth() reads local time, which can land on the previous month and
    // file the expense under the wrong period.
    const month = Number(newDate.slice(5, 7)) - 1; // 0 = Jan … 11 = Dec
    const calculatedPeriod = periodForMonth(month);

    const actorName = user?.full_name ? `${user.full_name} (${user.role === 'BOSH_RAHBAR' ? 'Bosh Rahbar' : 'Rahbar'})` : 'Rahbar';

    if (editingExpense) {
      updateExpense(
        editingExpense.id,
        {
          title: newTitle.trim(),
          amount: parseFloat(newAmount),
          category: newCategory,
          date: newDate,
          period: calculatedPeriod,
          notes: newNotes.trim() || undefined,
        },
        actorName
      );
    } else {
      addExpense({
        title: newTitle.trim(),
        amount: parseFloat(newAmount),
        category: newCategory,
        date: newDate,
        period: calculatedPeriod,
        logged_by: actorName,
        notes: newNotes.trim() || undefined,
      });
    }

    // Show the period the expense was filed under, or it vanishes from view.
    setActivePeriod(calculatedPeriod);

    // Reset Form & Close Modal
    setEditingExpense(null);
    setNewTitle('');
    setNewAmount('');
    setNewNotes('');
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Executive Header banner for Expenses */}
      <div className="bg-gradient-to-r from-slate-900 via-[#1B2A4A] to-slate-900 text-white p-6 rounded-3xl shadow-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-widest">
            <ShieldCheck className="w-4 h-4 text-amber-400" />
            <span>Bosh Rahbar & Rahbar Teng Huquqli Xarajatlar Boshqaruvi</span>
          </div>
          <h2 className="text-2xl font-black mt-1 text-white flex items-center gap-3">
            <span>Xarajatlar va 6 Oylik Moliya Analitikasi</span>
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            2 ta olti oylik davr (Mart-Avgust & Sentabr-Fevral) bo‘yicha barcha harajatlar statistikasi va nazorati
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 px-5 py-3 rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg transition-all border border-amber-300 cursor-pointer"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            <span>Yangi Xarajat Yozish</span>
          </button>
        </div>
      </div>

      {/* 2 Ta Olti Oylik Davr Switcher Tabs */}
      <div className="bg-white p-2 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setActivePeriod('PERIOD_1_MAR_AUG')}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-extrabold text-xs tracking-wider transition-all cursor-pointer ${
              activePeriod === 'PERIOD_1_MAR_AUG'
                ? 'bg-[#1B2A4A] text-white shadow-md'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>1-OLTI OYLIK: MART – AVGUST</span>
          </button>

          <button
            type="button"
            onClick={() => setActivePeriod('PERIOD_2_SEP_FEB')}
            className={`flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-extrabold text-xs tracking-wider transition-all cursor-pointer ${
              activePeriod === 'PERIOD_2_SEP_FEB'
                ? 'bg-[#1B2A4A] text-white shadow-md'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>2-OLTI OYLIK: SENTABR – FEVRAL</span>
          </button>
        </div>

        <div className="text-right px-3 py-1">
          <span className="text-[10px] font-extrabold text-slate-400 uppercase block">Ushbu Davr Jami Xarajati</span>
          <span className="text-lg font-black text-rose-600">{formatCurrency(totalPeriodAmount)}</span>
        </div>
      </div>

      {/* 6-Month Monthly Expense Bar Chart */}
      <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-blue-600" />
              <span>
                {activePeriod === 'PERIOD_1_MAR_AUG'
                  ? '1-Olti Oylik Xarajatlar Dinamikasi (Mart - Avgust)'
                  : '2-Olti Oylik Xarajatlar Dinamikasi (Sentabr - Fevral)'}
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">Har bir oy bo‘yicha qilingan umumiy xarajat summasi ($)</p>
          </div>
          <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
            {monthNames[0]} – {monthNames[monthNames.length - 1]}
          </span>
        </div>

        {/* Bar Visualizer */}
        <div className="grid grid-cols-6 gap-3 sm:gap-4 pt-4 pb-2 items-end h-48 border-b border-slate-100">
          {monthlyTotals.map((m, idx) => {
            const barHeightPercent = Math.max(Math.round((m.amount / maxMonthAmount) * 100), 8);
            return (
              <div key={idx} className="flex flex-col items-center gap-2 h-full justify-end group">
                <span className="text-[11px] font-black text-slate-700 opacity-90 group-hover:opacity-100">
                  ${m.amount.toLocaleString()}
                </span>
                <div className="w-full bg-slate-100 rounded-2xl h-full flex items-end p-1 max-w-[50px]">
                  <div
                    style={{ height: `${barHeightPercent}%` }}
                    className="w-full bg-gradient-to-t from-[#1B2A4A] to-blue-600 rounded-xl transition-all duration-500 group-hover:from-blue-700 group-hover:to-sky-500 shadow-xs"
                  />
                </div>
                <span className="text-[11px] font-extrabold text-slate-600 uppercase tracking-wider">{m.month}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Category Summaries Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {categoryTotals.map((c) => {
          const style = CATEGORY_COLORS[c.category];
          return (
            <div key={c.category} className={`p-4 rounded-2xl border ${style.bg} ${style.border} transition-all`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black uppercase text-slate-600 truncate">{c.category}</span>
                {style.icon}
              </div>
              <div className={`text-base font-black ${style.text}`}>{formatCurrency(c.amount)}</div>
              <div className="text-[10px] font-bold text-slate-500 mt-1">{c.percentage}% ulush</div>
            </div>
          );
        })}
      </div>

      {/* Expenses Table & Search / Filter Section */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden space-y-4 p-5">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
              <PieChart className="w-4 h-4 text-amber-500" />
              <span>Qilingan Xarajatlar Ro‘yxati</span>
            </h3>
            <p className="text-xs text-slate-400">Jami {filteredExpenses.length} ta yozuv topildi</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {/* Search */}
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
              <input
                type="text"
                placeholder="Qidirish (Nomi, kirituvchi...)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 pl-9 pr-3 py-2.5 font-semibold focus:outline-none focus:border-blue-600 focus:bg-white"
              />
            </div>

            {/* Category Filter */}
            <div className="relative">
              <select
                value={selectedCategoryFilter}
                onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                className="text-xs rounded-xl border border-slate-300 bg-slate-50 px-3 py-2.5 font-semibold focus:outline-none focus:border-blue-600 cursor-pointer"
              >
                <option value="ALL">Barcha Kategoriyalar</option>
                {Object.keys(CATEGORY_COLORS).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Expenses Data Table */}
        <div className="overflow-x-auto border border-slate-100 rounded-2xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase text-slate-500 tracking-wider">
              <tr>
                <th className="p-3.5">Xarajat Nomi & Izoh</th>
                <th className="p-3.5">Kategoriya</th>
                <th className="p-3.5">Sana</th>
                <th className="p-3.5">Kiritgan Rahbar</th>
                <th className="p-3.5 text-right">Summa ($)</th>
                <th className="p-3.5 text-center">Amal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
              {filteredExpenses.length > 0 ? (
                filteredExpenses.map((exp) => {
                  const catStyle = CATEGORY_COLORS[exp.category];
                  return (
                    <tr key={exp.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3.5">
                        <div className="font-extrabold text-slate-900">{exp.title}</div>
                        {exp.notes && <div className="text-[11px] text-slate-400 mt-0.5">{exp.notes}</div>}
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase border ${catStyle.bg} ${catStyle.text} ${catStyle.border}`}
                        >
                          {catStyle.icon}
                          <span>{exp.category}</span>
                        </span>
                      </td>
                      <td className="p-3.5 font-mono text-slate-600">{formatDate(exp.date)}</td>
                      <td className="p-3.5">
                        <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 text-[11px]">
                          {exp.logged_by}
                        </span>
                      </td>
                      <td className="p-3.5 text-right font-black text-rose-600 text-sm font-mono">
                        ${exp.amount.toLocaleString()}
                      </td>
                      <td className="p-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleOpenEditModal(exp)}
                          title="Xarajatni tahrirlash / o‘zgartirish"
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all cursor-pointer border border-slate-200"
                        >
                          <Pencil className="w-4 h-4 text-blue-600" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-400 font-bold">
                    Ushbu bo‘limda xarajatlar topilmadi.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Expense Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            {/* Modal Header */}
            <div className="bg-gradient-to-r from-[#1B2A4A] to-slate-900 text-white p-5 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black uppercase tracking-wider flex items-center gap-2">
                  <Pencil className="w-5 h-5 text-amber-400" />
                  <span>{editingExpense ? 'Xarajatni Tahrirlash / O‘zgartirish' : 'Yangi Xarajat Yozish'}</span>
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">Kompaniya xarajatlarini boshqarish paneli</p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleAddExpenseSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold text-center">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1">
                  Xarajat Nomi *
                </label>
                <input
                  type="text"
                  placeholder="Masalan: Instagram Target Reklama to‘lovi..."
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-3 font-semibold focus:outline-none focus:border-blue-600 focus:bg-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1">
                    Summa ($ USD) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Masalan: 500"
                    value={newAmount}
                    onChange={(e) => setNewAmount(e.target.value)}
                    className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-3 font-mono font-bold text-rose-600 focus:outline-none focus:border-blue-600 focus:bg-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1">
                    Sana *
                  </label>
                  <input
                    type="date"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-3 font-semibold focus:outline-none focus:border-blue-600 focus:bg-white cursor-pointer"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1">
                  Kategoriya *
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as ExpenseCategory)}
                  className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-3 font-semibold focus:outline-none focus:border-blue-600 cursor-pointer"
                >
                  {Object.keys(CATEGORY_COLORS).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-black text-slate-700 uppercase tracking-wider mb-1">
                  Izoh / Qoshimcha ma’lumot (Ixtiyoriy)
                </label>
                <textarea
                  rows={2}
                  placeholder="Xarajat bo‘yicha qo‘shimcha izoh kiriting..."
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full text-xs rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 font-medium focus:outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 font-bold text-xs text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs uppercase tracking-wider shadow-md border border-amber-400 cursor-pointer"
                >
                  Saqlash va Yozish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
