import React, { useState } from 'react';
import { useCentralDataContext } from '../../contexts/CentralDataContext';
import { useAuth } from '../../contexts/AuthContext';
import { useCanEdit } from '../../hooks/useCanEdit';
import { Expense, ExpenseCategory, ExpensePeriod } from '../../types';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { Plus, Calendar, Search, Pencil, Trash2, DollarSign, Briefcase, Megaphone, Building2, FileText, Truck, Users } from 'lucide-react';
import { Modal } from '../common/Modal';
import { DateTimePicker } from '../common/DateTimePicker';
import { ui } from '../layout/admin/adminUi';
import { useFreshIds } from '../../hooks/useFreshIds';

const CATEGORY_COLORS: Record<ExpenseCategory, { bg: string; text: string; border: string; bar?: string; icon: React.ReactNode }> = {
  'Ofis Ijarasi': {
    bar: 'bg-amber-500',
    bg: 'bg-amber-50',
    text: 'text-amber-700',
    border: 'border-amber-200',
    icon: <Building2 className="w-4 h-4 text-amber-600" />,
  },
  'Reklama & Marketing': {
    bar: 'bg-purple-500',
    bg: 'bg-purple-50',
    text: 'text-purple-700',
    border: 'border-purple-200',
    icon: <Megaphone className="w-4 h-4 text-purple-600" />,
  },
  'Oylik Maoshlar': {
    bar: 'bg-blue-500',
    bg: 'bg-blue-50',
    text: 'text-blue-700',
    border: 'border-blue-200',
    icon: <Users className="w-4 h-4 text-blue-600" />,
  },
  'Kommunal To‘lovlar': {
    bar: 'bg-sky-500',
    bg: 'bg-sky-50',
    text: 'text-sky-700',
    border: 'border-sky-200',
    icon: <Briefcase className="w-4 h-4 text-sky-600" />,
  },
  'Transport & Viza': {
    bar: 'bg-emerald-500',
    bg: 'bg-emerald-50',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
    icon: <Truck className="w-4 h-4 text-emerald-600" />,
  },
  'Kantselyariya': {
    bar: 'bg-slate-400',
    bg: 'bg-slate-50',
    text: 'text-slate-700',
    border: 'border-slate-200',
    icon: <FileText className="w-4 h-4 text-slate-600" />,
  },
  'Boshqalar': {
    bar: 'bg-rose-500',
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
  const { expenses = [], addExpense, updateExpense, deleteExpense } = useCentralDataContext();
  // Deleting is for managers only; RLS (expenses_manager_delete) enforces it too.
  const canDelete = user?.role === 'ADMIN' || user?.role === 'DIRECTOR';
  // ACCOUNTANT reads the expenses and their totals; it records none.
  const canEdit = useCanEdit();
  const [deletingId, setDeletingId] = useState<string | null>(null);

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
   * YYYY-MM-DD and renders blank for anything else - which is why editing an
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
  // The local calendar day; toISOString() is UTC, which in Tashkent gave
  // yesterday's date between midnight and 05:00.
  const localToday = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const [newDate, setNewDate] = useState(localToday);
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
    setNewDate(localToday());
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

  const handleDeleteExpense = async (exp: Expense) => {
    if (!canDelete || deletingId) return;
    if (!confirm(`"${exp.title}" ($${exp.amount.toLocaleString()}) xarajati butunlay o‘chiriladi. Davom etasizmi?`)) return;
    setDeletingId(exp.id);
    const actorName = user?.full_name ? `${user.full_name} (${user.role === 'ADMIN' ? 'Admin' : 'Rahbar'})` : 'Rahbar';
    const result = await deleteExpense(exp.id, actorName);
    setDeletingId(null);
    if (!result.success) {
      alert(`Xarajat o‘chirilmadi:\n\n${result.error || 'Noma’lum xatolik'}`);
      return;
    }
    if (editingExpense?.id === exp.id) {
      setEditingExpense(null);
      setIsModalOpen(false);
    }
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

  const freshExpenses = useFreshIds(expenses.map((e) => e.id));
  const periodLabel = (p: ExpensePeriod) => (p === 'PERIOD_1_MAR_AUG' ? 'Mart - avgust' : 'Sentabr - fevral');
  const peakMonth = Math.max(...monthlyTotals.map((m) => m.amount), 0);
  const label = 'mb-1.5 block text-[13px] font-semibold text-ink';

  return (
    <div className="font-display space-y-5 text-ink">
      {/* Period, total, add */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Olti oylik davr" className="flex gap-1.5">
          {(['PERIOD_1_MAR_AUG', 'PERIOD_2_SEP_FEB'] as ExpensePeriod[]).map((p) => {
            const active = activePeriod === p;
            return (
              <button
                key={p}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActivePeriod(p)}
                className={`inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 text-[14px] font-semibold transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 sm:flex-none ${
                  active ? 'bg-ink text-white' : 'bg-white text-slate-600 ring-1 ring-inset ring-line-strong hover:text-ink hover:ring-brand'
                }`}
              >
                <Calendar className="h-4 w-4" />
                {periodLabel(p)}
              </button>
            );
          })}
        </div>
        {canEdit && (
          <button type="button" onClick={handleOpenAddModal} className={ui.primaryButton}>
            <Plus className="h-4 w-4" />
            Yangi xarajat
          </button>
        )}
      </div>

      <div key={activePeriod} className="de-swap grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        {/* Months */}
        <section className={ui.card}>
          <div className={ui.cardHeader}>
            <div>
              <h3 className={ui.cardTitle}>Oylar bo‘yicha xarajat</h3>
              <p className={ui.cardSubtitle}>{periodLabel(activePeriod)}, har oy qancha sarflangan</p>
            </div>
            <div className="text-right">
              <p className="text-[12px] text-slate-500">Davr jami</p>
              <p className="text-[20px] font-extrabold tabular-nums text-danger">{formatCurrency(totalPeriodAmount)}</p>
            </div>
          </div>
          <div className="grid h-56 grid-cols-6 items-end gap-2 px-5 pb-4 pt-6 sm:gap-4">
            {monthlyTotals.map((m) => {
              const h = peakMonth > 0 ? Math.max(Math.round((m.amount / peakMonth) * 100), m.amount > 0 ? 6 : 2) : 2;
              return (
                <div key={m.month} className="flex h-full flex-col items-center justify-end gap-2">
                  <span className="text-[11px] font-semibold tabular-nums text-slate-600">
                    {m.amount > 0 ? `$${m.amount.toLocaleString()}` : ''}
                  </span>
                  <div className="flex w-full max-w-[44px] flex-1 items-end rounded-lg bg-mist">
                    <div className="w-full rounded-lg bg-brand transition-[height] duration-500 ease-out" style={{ height: `${h}%` }} />
                  </div>
                  <span className="text-[12px] font-medium text-slate-500">{m.month}</span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Categories */}
        <section className={ui.card}>
          <div className={ui.cardHeader}>
            <div>
              <h3 className={ui.cardTitle}>Toifalar bo‘yicha</h3>
              <p className={ui.cardSubtitle}>Davr xarajatining ulushi</p>
            </div>
          </div>
          <ul className="space-y-3 px-5 py-4">
            {categoryTotals
              .slice()
              .sort((a, b) => b.amount - a.amount)
              .map((c) => {
                const style = CATEGORY_COLORS[c.category];
                return (
                  <li key={c.category}>
                    <div className="flex items-center justify-between gap-3 text-[13px]">
                      <span className="flex min-w-0 items-center gap-2">
                        {style.icon}
                        <span className="truncate font-medium">{c.category}</span>
                      </span>
                      <span className="flex-shrink-0 tabular-nums">
                        <span className="font-semibold">{formatCurrency(c.amount)}</span>
                        <span className="ml-1.5 text-slate-400">{c.percentage}%</span>
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-mist">
                      <div className={`h-full rounded-full transition-[width] duration-500 ease-out ${style.bar || 'bg-slate-400'}`} style={{ width: `${c.percentage}%` }} />
                    </div>
                  </li>
                );
              })}
          </ul>
        </section>
      </div>

      {/* Table */}
      <section className={ui.card}>
        <div className={ui.cardHeader}>
          <div>
            <h3 className={ui.cardTitle}>Xarajatlar ro‘yxati</h3>
            <p className={ui.cardSubtitle}>{filteredExpenses.length} ta yozuv</p>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
            <label className="relative sm:w-64">
              <span className="sr-only">Xarajatlarni qidirish</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                placeholder="Nomi, izoh yoki kiritgan"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`${ui.input} pl-9`}
              />
            </label>
            <label className="sm:w-52">
              <span className="sr-only">Toifa bo‘yicha saralash</span>
              <select value={selectedCategoryFilter} onChange={(e) => setSelectedCategoryFilter(e.target.value)} className={`${ui.input} cursor-pointer`}>
                <option value="ALL">Barcha toifalar</option>
                {Object.keys(CATEGORY_COLORS).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {filteredExpenses.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-12 text-center">
            <p className="text-[14px] text-slate-500">
              {searchQuery || selectedCategoryFilter !== 'ALL' ? 'Bu qidiruvga mos xarajat yo‘q.' : 'Bu davrda hali xarajat yozilmagan.'}
            </p>
            {canEdit && !searchQuery && selectedCategoryFilter === 'ALL' && (
              <button type="button" onClick={handleOpenAddModal} className={`${ui.primaryButton} mt-4`}>
                <Plus className="h-4 w-4" />
                Yangi xarajat
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="border-b border-line-soft">
                <tr>
                  <th className={ui.th}>Xarajat</th>
                  <th className={`${ui.th} hidden md:table-cell`}>Toifa</th>
                  <th className={`${ui.th} hidden sm:table-cell`}>Sana</th>
                  <th className={`${ui.th} hidden lg:table-cell`}>Kiritgan</th>
                  <th className={`${ui.th} text-right`}>Summa</th>
                  {canEdit && <th className={`${ui.th} ${canDelete ? 'w-24' : 'w-12'}`}><span className="sr-only">Amal</span></th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {filteredExpenses.map((exp) => {
                  const catStyle = CATEGORY_COLORS[exp.category];
                  return (
                    <tr key={exp.id} className={`align-top ${freshExpenses.has(exp.id) ? 'de-enter' : ''}`}>
                      <td className={ui.td}>
                        <p className="font-semibold">{exp.title}</p>
                        {exp.notes && <p className="mt-0.5 text-[13px] text-slate-500">{exp.notes}</p>}
                        <p className="mt-1 text-[12px] text-slate-500 sm:hidden">{formatDate(exp.date)}</p>
                      </td>
                      <td className={`${ui.td} hidden md:table-cell`}>
                        <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2 py-1 text-[12px] font-semibold ${catStyle.bg} ${catStyle.text}`}>
                          {catStyle.icon}
                          {exp.category}
                        </span>
                      </td>
                      <td className={`${ui.td} hidden whitespace-nowrap tabular-nums text-slate-600 sm:table-cell`}>{formatDate(exp.date)}</td>
                      <td className={`${ui.td} hidden text-[13px] text-slate-600 lg:table-cell`}>{exp.logged_by}</td>
                      <td className={`${ui.td} whitespace-nowrap text-right font-semibold tabular-nums text-danger`}>
                        ${exp.amount.toLocaleString()}
                      </td>
                      {canEdit && (
                      <td className={`${ui.td} pl-0`}>
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(exp)}
                            className={ui.iconButton}
                            aria-label={`${exp.title} xarajatini tahrirlash`}
                            title="Tahrirlash"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDeleteExpense(exp)}
                              disabled={deletingId === exp.id}
                              className={`${ui.iconButton} hover:bg-danger-tint hover:text-danger disabled:opacity-40`}
                              aria-label={`${exp.title} xarajatini o‘chirish`}
                              title="O‘chirish"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add / edit */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={
          <span className="font-display inline-flex items-center gap-2.5 text-[15px] font-bold text-ink">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-tint text-brand">
              {editingExpense ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            </span>
            {editingExpense ? 'Xarajatni tahrirlash' : 'Yangi xarajat'}
          </span>
        }
        maxWidth="lg"
      >
        <form onSubmit={handleAddExpenseSubmit} className="font-display space-y-4 text-ink">
          {formError && (
            <p role="alert" className="rounded-xl bg-danger-tint px-3.5 py-2.5 text-[13px] font-semibold text-danger-strong ring-1 ring-inset ring-danger/20">
              {formError}
            </p>
          )}

          <div>
            <label htmlFor="exp-title" className={label}>Nima uchun</label>
            <input
              id="exp-title"
              type="text"
              required
              placeholder="Masalan: Instagram target reklama"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className={ui.input}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="exp-amount" className={label}>Summa (USD)</label>
              <div className="relative">
                <DollarSign className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="exp-amount"
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  required
                  placeholder="500"
                  value={newAmount}
                  onChange={(e) => setNewAmount(e.target.value)}
                  className={`${ui.input} pl-9 font-semibold tabular-nums`}
                />
              </div>
            </div>
            <div>
              <label htmlFor="exp-category" className={label}>Toifa</label>
              <select
                id="exp-category"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as ExpenseCategory)}
                className={`${ui.input} cursor-pointer`}
              >
                {Object.keys(CATEGORY_COLORS).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <span className={label}>Sana</span>
            <DateTimePicker dateOnly value={newDate} onChange={setNewDate} label="Xarajat sanasi" />
            <p className="mt-1.5 text-[12px] text-slate-500">
              Sanaga qarab xarajat avtomatik ravishda {periodLabel(periodForMonth(Number(newDate.slice(5, 7)) - 1)).toLowerCase()} davriga yoziladi.
            </p>
          </div>

          <div>
            <label htmlFor="exp-notes" className={label}>
              Izoh <span className="font-normal text-slate-400">(ixtiyoriy)</span>
            </label>
            <textarea
              id="exp-notes"
              rows={2}
              placeholder="Qo‘shimcha ma’lumot"
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              className={`${ui.input} h-auto py-2.5`}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line-soft pt-4">
            {editingExpense && canDelete ? (
              <button
                type="button"
                onClick={() => handleDeleteExpense(editingExpense)}
                disabled={deletingId === editingExpense.id}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl px-2 text-[14px] font-semibold text-danger hover:bg-danger-tint focus:outline-none focus-visible:ring-4 focus-visible:ring-danger/20 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
                {deletingId === editingExpense.id ? 'O‘chirilmoqda…' : 'O‘chirish'}
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <button type="button" onClick={() => setIsModalOpen(false)} className={`${ui.secondaryButton} h-10`}>
                Bekor qilish
              </button>
              <button type="submit" className={ui.primaryButton}>
                {editingExpense ? 'O‘zgarishlarni saqlash' : 'Xarajatni saqlash'}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
