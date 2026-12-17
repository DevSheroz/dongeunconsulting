import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useCanEdit } from '../../hooks/useCanEdit';
import { useCentralData } from '../../hooks/useCentralData';
import { FollowUp } from '../../types';
import { AlarmClock, Bell, Check, Phone, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { PageHeader } from '../../components/common/PageHeader';
import { DateTimePicker, MONTHS, WEEKDAYS } from '../../components/common/DateTimePicker';
import { initials, ui } from '../../components/layout/admin/adminUi';
import { useFreshIds } from '../../hooks/useFreshIds';

type Tab = 'all' | 'today' | 'upcoming' | 'completed';


const pad = (n: number) => String(n).padStart(2, '0');
const localDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/**
 * follow_up_date holds the wall-clock time typed into the form
 * ("2026-10-05T10:00", read back as "2026-10-05T10:00:00+00:00"). It is shown
 * and compared as that wall-clock value, never shifted by a time zone.
 */
const splitDate = (raw?: string) => {
  const m = (raw || '').match(/^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}))?/);
  return { day: m?.[1] || '', time: m?.[2] || '' };
};

const dayLabel = (day: string, today: string, tomorrow: string) => {
  if (day === today) return 'Bugun';
  if (day === tomorrow) return 'Ertaga';
  const [y, mo, d] = day.split('-').map(Number);
  if (!y) return 'Sana ko‘rsatilmagan';
  const date = new Date(y, mo - 1, d);
  return `${d}-${MONTHS[mo - 1]}, ${WEEKDAYS[date.getDay()]}${y !== new Date().getFullYear() ? `, ${y}` : ''}`;
};

/** Tomorrow at 10:00 local time, in the datetime-local input's format. */
const defaultCallTime = () => {
  const t = new Date();
  t.setDate(t.getDate() + 1);
  return `${localDay(t)}T10:00`;
};

const label = 'mb-1.5 block text-[13px] font-semibold text-ink';

const ModalTitle: React.FC<{ icon: React.ReactNode; children: React.ReactNode }> = ({ icon, children }) => (
  <span className="font-display inline-flex min-w-0 items-center gap-2.5 text-[15px] font-bold text-ink">
    <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg bg-brand-tint text-brand">{icon}</span>
    <span className="truncate">{children}</span>
  </span>
);

export const RemindersPage: React.FC = () => {
  const { user, role } = useAuth();
  const canEdit = useCanEdit();
  const centralData = useCentralData();

  const leads = centralData?.leads || [];
  const students = centralData?.students || [];
  const followUps = centralData?.followUps || [];
  const addFollowUp = centralData?.addFollowUp;
  const updateFollowUp = centralData?.updateFollowUp;
  const deleteFollowUp = centralData?.deleteFollowUp;

  const safeLeads = Array.isArray(leads) ? leads : [];
  const safeStudents = Array.isArray(students) ? students : [];
  const safeFollowUps = (Array.isArray(followUps) ? followUps : []).filter(Boolean);

  // The call centre opens on what is due now; everyone else on the full list.
  const [activeTab, setActiveTab] = useState<Tab>(role === 'CALL_CENTER' ? 'today' : 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Form State
  const [selectedClientId, setSelectedClientId] = useState('');
  const [clientQuery, setClientQuery] = useState('');
  const [reminderTitle, setReminderTitle] = useState('');
  const [reminderDateTime, setReminderDateTime] = useState(defaultCallTime);
  const [reminderNotes, setReminderNotes] = useState('');
  const [saving, setSaving] = useState(false);

  // Leads and students in one list, for the picker and for naming a reminder's client.
  const clientOptions = [
    ...safeLeads.map((l) => ({
      id: l.id,
      type: 'LEAD' as const,
      name: `${l.first_name} ${l.last_name}`,
      phone: l.phone,
      program: l.interested_program,
    })),
    ...safeStudents.map((s) => ({
      id: s.id,
      type: 'STUDENT' as const,
      name: s.full_name,
      phone: s.phone,
      program: s.program,
    })),
  ];
  const clientById = new Map(clientOptions.map((c) => [c.id, c]));
  const selectedClient = clientById.get(selectedClientId);

  // Picking a client fills in the title, unless one was already typed.
  const handleClientSelect = (clientId: string) => {
    setSelectedClientId(clientId);
    const client = clientById.get(clientId);
    if (client && !reminderTitle) {
      setReminderTitle(`${client.name} bilan qayta bog‘lanish (Qo‘ng‘iroq)`);
    }
  };

  const closeModal = () => {
    setIsAddModalOpen(false);
    setClientQuery('');
  };

  const handleCreateReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reminderTitle.trim()) {
      alert('Iltimos, eslatma mazmunini kiriting!');
      return;
    }

    const client = selectedClient;

    if (!addFollowUp) return;

    setSaving(true);
    try {
      await addFollowUp({
        title: reminderTitle.trim(),
        follow_up_date: reminderDateTime,
        completed: false,
        notes: reminderNotes.trim() || (client ? `Tel: ${client.phone} | Dastur: ${client.program}` : undefined),
        // assigned_to is a uuid column; the name travels beside it.
        assigned_to: user?.id,
        assigned_to_name: user?.full_name || 'Xodim',
        lead_id: client?.type === 'LEAD' ? client.id : undefined,
        student_id: client?.type === 'STUDENT' ? client.id : undefined,
      });
    } catch (err: any) {
      setSaving(false);
      alert(`Eslatma saqlanmadi:\n\n${err?.message || 'Noma’lum xatolik'}`);
      return;
    }

    setSaving(false);
    closeModal();
    setSelectedClientId('');
    setReminderTitle('');
    setReminderNotes('');
    setReminderDateTime(defaultCallTime());
  };

  const handleToggleComplete = (followUp: FollowUp) => {
    if (updateFollowUp) {
      updateFollowUp(followUp.id, { completed: !followUp.completed });
    }
  };

  const handleDelete = (id: string) => {
    if (confirm('Ushbu eslatmani o‘chirishni tasdiqlaysizmi?') && deleteFollowUp) {
      deleteFollowUp(id);
    }
  };

  // Calendar days in local time, matching the wall-clock dates stored.
  const now = new Date();
  const todayStr = localDay(now);
  const tomorrowStr = localDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));

  const isDue = (f: FollowUp) => !f.completed && splitDate(f.follow_up_date).day <= todayStr;
  const isUpcoming = (f: FollowUp) => !f.completed && splitDate(f.follow_up_date).day > todayStr;

  const counts: Record<Tab, number> = {
    all: safeFollowUps.length,
    today: safeFollowUps.filter(isDue).length,
    upcoming: safeFollowUps.filter(isUpcoming).length,
    completed: safeFollowUps.filter((f) => f.completed).length,
  };

  const query = searchQuery.trim().toLowerCase();
  const filteredFollowUps = safeFollowUps.filter((f) => {
    const matchesSearch = `${f.title || ''} ${f.notes || ''} ${f.assigned_to_name || ''}`.toLowerCase().includes(query);
    if (!matchesSearch) return false;
    if (activeTab === 'completed') return f.completed;
    if (activeTab === 'today') return isDue(f);
    if (activeTab === 'upcoming') return isUpcoming(f);
    return true;
  });

  // An agenda: earliest first, done ones last-done first.
  const sorted = [...filteredFollowUps].sort((a, b) => {
    const cmp = (a.follow_up_date || '').localeCompare(b.follow_up_date || '');
    return activeTab === 'completed' ? -cmp : cmp;
  });

  // Day sections. Open calls from before today share one "overdue" section.
  const fresh = useFreshIds(safeFollowUps.map((f) => f.id));
  const sections: { key: string; title: string; overdue: boolean; items: FollowUp[] }[] = [];
  for (const f of sorted) {
    const { day } = splitDate(f.follow_up_date);
    const overdue = !f.completed && !!day && day < todayStr;
    const key = overdue ? 'overdue' : day || 'none';
    let section = sections.find((s) => s.key === key);
    if (!section) {
      section = {
        key,
        title: overdue ? 'Muddati o‘tgan' : dayLabel(day, todayStr, tomorrowStr),
        overdue,
        items: [],
      };
      if (overdue) sections.unshift(section);
      else sections.push(section);
    }
    section.items.push(f);
  }

  const tabs: { id: Tab; label: string }[] = [
    { id: 'all', label: 'Barchasi' },
    { id: 'today', label: 'Bugun va o‘tgan' },
    { id: 'upcoming', label: 'Kutilayotgan' },
    { id: 'completed', label: 'Bajarilgan' },
  ];

  const emptyText: Record<Tab, string> = {
    all: 'Hali eslatma yo‘q. Mijoz bilan gaplashgach, qayta qo‘ng‘iroq vaqtini shu yerda belgilang.',
    today: 'Bugun uchun qo‘ng‘iroq yo‘q.',
    upcoming: 'Rejalashtirilgan qo‘ng‘iroq yo‘q.',
    completed: 'Bajarilgan eslatma hali yo‘q.',
  };

  const pickerQuery = clientQuery.trim().toLowerCase();
  const pickerOptions = clientOptions.filter((c) =>
    `${c.name} ${c.phone || ''} ${c.program || ''}`.toLowerCase().includes(pickerQuery)
  );

  return (
    <div className={`${ui.page} space-y-6`}>
      <PageHeader
        shellLook
        icon={<Bell className="h-4 w-4" />}
        eyebrow="Mijozlar bilan aloqa"
        title="Eslatmalar"
        description="Kimga, qachon va nima uchun qayta qo‘ng‘iroq qilish kerak. Gaplashgandan keyin keyingi qo‘ng‘iroq vaqtini shu yerda belgilang."
        actions={
          canEdit && (
            <button type="button" onClick={() => setIsAddModalOpen(true)} className={ui.bannerButton}>
              <Plus className="h-4 w-4" />
              Yangi eslatma
            </button>
          )
        }
      />

      {counts.today > 0 && activeTab !== 'today' && (
        <div className="flex flex-col gap-3 rounded-2xl bg-amber-50 px-4 py-3.5 ring-1 ring-inset ring-amber-600/20 sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-3 text-[14px] text-amber-900">
            <AlarmClock className="h-5 w-5 flex-shrink-0 text-amber-600" />
            <span>
              <span className="font-bold">{counts.today} ta qo‘ng‘iroq</span> bugunga yoki undan oldinga belgilangan va hali
              bajarilmagan.
            </span>
          </p>
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className="inline-flex h-9 flex-shrink-0 cursor-pointer items-center justify-center rounded-xl bg-amber-600 px-3.5 text-[13px] font-bold text-white transition-colors hover:bg-amber-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-600/30"
          >
            Ko‘rish
          </button>
        </div>
      )}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div role="tablist" aria-label="Eslatmalar bo‘limi" className="flex flex-wrap gap-1.5">
          {tabs.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(t.id)}
                className={`inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-[13px] font-semibold transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 ${
                  active
                    ? 'bg-ink text-white'
                    : 'bg-white text-slate-600 ring-1 ring-inset ring-line-strong hover:text-ink hover:ring-brand'
                }`}
              >
                {t.label}
                <span className={`tabular-nums ${active ? 'text-white/60' : t.id === 'today' && counts.today > 0 ? 'font-bold text-amber-600' : 'text-slate-400'}`}>
                  {counts[t.id]}
                </span>
              </button>
            );
          })}
        </div>
        <label className="relative lg:w-80">
          <span className="sr-only">Eslatmalarni qidirish</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Mazmun, izoh yoki mas’ul"
            className={`${ui.input} pl-9`}
          />
        </label>
      </div>

      {sections.length === 0 ? (
        <div key={`empty-${activeTab}`} className={`${ui.card} de-swap flex flex-col items-center px-6 py-14 text-center`}>
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-tint text-brand">
            <Bell className="h-6 w-6" />
          </span>
          <p className="mt-4 max-w-sm text-[14px] text-slate-500">
            {query ? 'Bu qidiruvga mos eslatma yo‘q.' : emptyText[activeTab]}
          </p>
          {canEdit && !query && activeTab === 'all' && (
            <button type="button" onClick={() => setIsAddModalOpen(true)} className={`${ui.primaryButton} mt-5`}>
              <Plus className="h-4 w-4" />
              Yangi eslatma
            </button>
          )}
        </div>
      ) : (
        <div key={activeTab} className="de-swap space-y-6">
          {sections.map((section) => (
            <section key={section.key} aria-label={section.title}>
              <h3
                className={`mb-2 flex items-baseline gap-2 px-1 text-[14px] font-bold ${
                  section.overdue ? 'text-amber-700' : 'text-ink'
                }`}
              >
                {section.title}
                <span className="text-[13px] font-semibold text-slate-400 tabular-nums">{section.items.length}</span>
              </h3>
              <ul className={`${ui.card} divide-y divide-line-soft`}>
                {section.items.map((item) => {
                  const { day, time } = splitDate(item.follow_up_date);
                  const overdue = !item.completed && !!day && day < todayStr;
                  const dueToday = !item.completed && day === todayStr;
                  const client = clientById.get(item.lead_id || item.student_id || '');

                  return (
                    <li key={item.id} className={`flex gap-4 px-4 py-4 sm:px-5 ${fresh.has(item.id) ? 'de-enter' : ''}`}>
                      <div className="w-14 flex-shrink-0 pt-0.5 sm:w-16">
                        <p
                          className={`text-[20px] font-extrabold leading-none tracking-[-0.02em] tabular-nums ${
                            item.completed
                              ? 'text-slate-300'
                              : overdue || dueToday
                                ? 'text-amber-600'
                                : 'text-ink'
                          }`}
                        >
                          {time || '--:--'}
                        </p>
                        {overdue && (
                          <p className="mt-1 text-[11px] font-semibold text-amber-700">
                            {dayLabel(day, todayStr, tomorrowStr).split(',')[0]}
                          </p>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`break-words text-[15px] font-semibold leading-snug transition-colors duration-200 ${
                            item.completed ? 'text-slate-400 line-through decoration-slate-300' : 'text-ink'
                          }`}
                        >
                          {item.title}
                        </p>

                        {client && (
                          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
                            <span className="font-semibold text-ink">{client.name}</span>
                            <span className="rounded-md bg-mist px-1.5 py-0.5 text-[11px] font-semibold text-slate-500">
                              {client.type === 'LEAD' ? 'Lid' : 'Talaba'}
                            </span>
                            {client.phone && (
                              <a
                                href={`tel:${client.phone.replace(/[^\d+]/g, '')}`}
                                className="inline-flex items-center gap-1 font-semibold text-brand tabular-nums hover:underline"
                              >
                                <Phone className="h-3.5 w-3.5" />
                                {client.phone}
                              </a>
                            )}
                          </p>
                        )}

                        {item.notes && (
                          <p className="mt-2 whitespace-pre-line break-words text-[13px] leading-relaxed text-slate-600">
                            {item.notes}
                          </p>
                        )}

                        <p className="mt-2 flex items-center gap-1.5 text-[12px] text-slate-500">
                          <span className="grid h-5 w-5 place-items-center rounded-full bg-brand-tint text-[9px] font-bold text-brand">
                            {initials(item.assigned_to_name || 'Xodim')}
                          </span>
                          {item.assigned_to_name || 'Xodim'}
                        </p>
                      </div>

                      {canEdit && (
                      <div className="flex flex-shrink-0 flex-col items-end gap-2 sm:flex-row sm:items-start">
                        <button
                          type="button"
                          onClick={() => handleToggleComplete(item)}
                          className={
                            item.completed
                              ? `${ui.secondaryButton}`
                              : 'inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-[13px] font-bold text-white transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-600/30'
                          }
                        >
                          {item.completed ? <RotateCcw className="h-4 w-4" /> : <Check className="h-4 w-4" />}
                          <span className="hidden sm:inline">{item.completed ? 'Qaytarish' : 'Tel qilindi'}</span>
                          <span className="sr-only sm:hidden">{item.completed ? 'Qaytarish' : 'Tel qilindi'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className={`${ui.iconButton} hover:bg-danger-tint hover:text-danger`}
                          aria-label="Eslatmani o‘chirish"
                          title="O‘chirish"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}

      {/* New reminder */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={closeModal}
        title={<ModalTitle icon={<AlarmClock className="h-4 w-4" />}>Yangi eslatma</ModalTitle>}
        maxWidth="xl"
      >
        <form onSubmit={handleCreateReminder} className="font-display space-y-4 text-ink">
          <div>
            <span className={label}>
              Kim bilan <span className="font-normal text-slate-400">(ixtiyoriy)</span>
            </span>
            {selectedClient ? (
              <div className="flex items-center gap-3 rounded-xl bg-brand-tint px-3.5 py-2.5">
                <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-full bg-brand text-[11px] font-bold text-white">
                  {initials(selectedClient.name)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold">{selectedClient.name}</span>
                  <span className="block truncate text-[12px] text-slate-500">
                    {[selectedClient.type === 'LEAD' ? 'Lid' : 'Talaba', selectedClient.phone, selectedClient.program]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedClientId('')}
                  className={`${ui.iconButton} h-8 w-8`}
                  aria-label="Tanlovni bekor qilish"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <>
                <label className="relative block">
                  <span className="sr-only">Lid yoki talabani qidirish</span>
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={clientQuery}
                    onChange={(e) => setClientQuery(e.target.value)}
                    placeholder="Ism, telefon yoki dastur"
                    className={`${ui.input} pl-9`}
                  />
                </label>
                <div
                  role="listbox"
                  aria-label="Lidlar va talabalar"
                  className="mt-2 max-h-52 overflow-y-auto rounded-xl ring-1 ring-inset ring-line"
                >
                  {pickerOptions.length === 0 ? (
                    <p className="px-4 py-6 text-center text-[13px] text-slate-500">Mos lid yoki talaba topilmadi.</p>
                  ) : (
                    pickerOptions.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        role="option"
                        aria-selected={false}
                        onClick={() => handleClientSelect(c.id)}
                        className="flex w-full cursor-pointer items-center gap-3 border-b border-line-soft px-3.5 py-2 text-left last:border-b-0 hover:bg-canvas focus:outline-none focus-visible:bg-canvas"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[14px] font-semibold">{c.name}</span>
                          <span className="block truncate text-[12px] text-slate-500">
                            {[c.phone, c.program].filter(Boolean).join(', ') || 'Ma’lumot kiritilmagan'}
                          </span>
                        </span>
                        <span className="flex-shrink-0 rounded-md bg-mist px-1.5 py-0.5 text-[11px] font-semibold text-slate-500">
                          {c.type === 'LEAD' ? 'Lid' : 'Talaba'}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </>
            )}
          </div>

          <div>
            <label htmlFor="rem-title" className={label}>Nima qilish kerak</label>
            <input
              id="rem-title"
              type="text"
              required
              value={reminderTitle}
              onChange={(e) => setReminderTitle(e.target.value)}
              placeholder="Masalan: bakalavr shartnomasi bo‘yicha ma’lumot berish"
              className={ui.input}
            />
          </div>

          <div>
            <span className={label}>Qachon qo‘ng‘iroq qilish</span>
            <DateTimePicker value={reminderDateTime} onChange={setReminderDateTime} label="Qo‘ng‘iroq sanasi" />
          </div>

          <div>
            <label htmlFor="rem-notes" className={label}>
              Izoh <span className="font-normal text-slate-400">(ixtiyoriy)</span>
            </label>
            <textarea
              id="rem-notes"
              rows={3}
              value={reminderNotes}
              onChange={(e) => setReminderNotes(e.target.value)}
              placeholder="Masalan: narxni so‘radi, ota-onasi bilan maslahatlashib javob beradi"
              className={`${ui.input} h-auto py-2.5`}
            />
            {selectedClient && !reminderNotes.trim() && (
              <p className="mt-1.5 text-[12px] text-slate-500">
                Bo‘sh qoldirilsa, telefon va dastur izohga avtomatik yoziladi.
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-line-soft pt-4">
            <button type="button" onClick={closeModal} className={`${ui.secondaryButton} h-10`}>
              Bekor qilish
            </button>
            <button type="submit" disabled={saving} className={ui.primaryButton}>
              <Bell className="h-4 w-4" />
              {saving ? 'Saqlanmoqda…' : 'Eslatmani saqlash'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
