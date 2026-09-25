import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useCentralData } from '../../hooks/useCentralData';
import { FollowUp, Lead, Student } from '../../types';
import { formatDate } from '../../utils/formatters';
import { Bell, BellRing, Calendar, CheckCircle2, Clock, Filter, PhoneCall, Plus, Search, Trash2, User } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Input } from '../../components/common/Input';
import { Modal } from '../../components/common/Modal';

export const RemindersPage: React.FC = () => {
  const { user, role } = useAuth();
  const centralData = useCentralData();

  const leads = centralData?.leads || [];
  const students = centralData?.students || [];
  const followUps = centralData?.followUps || [];
  const addFollowUp = centralData?.addFollowUp;
  const updateFollowUp = centralData?.updateFollowUp;
  const deleteFollowUp = centralData?.deleteFollowUp;

  const safeLeads = Array.isArray(leads) ? leads : [];
  const safeStudents = Array.isArray(students) ? students : [];
  const safeFollowUps = Array.isArray(followUps) ? followUps : [];

  // CALL_CENTER -> 'today' (Urgent calls due today), OTHER ROLES -> 'all' (Complete overview)
  const [activeTab, setActiveTab] = useState<'all' | 'today' | 'upcoming' | 'completed'>(
    role === 'CALL_CENTER' ? 'today' : 'all'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // Form State
  const [selectedClientId, setSelectedClientId] = useState('');
  const [reminderTitle, setReminderTitle] = useState('');
  const [reminderDateTime, setReminderDateTime] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(10, 0, 0, 0);
    return tomorrow.toISOString().slice(0, 16);
  });
  const [reminderNotes, setReminderNotes] = useState('');

  // Combined client options list for dropdown
  const clientOptions = [
    ...safeLeads.map((l) => ({
      id: l.id,
      type: 'LEAD',
      name: `${l.first_name} ${l.last_name}`,
      phone: l.phone,
      program: l.interested_program,
    })),
    ...safeStudents.map((s) => ({
      id: s.id,
      type: 'STUDENT',
      name: s.full_name,
      phone: s.phone,
      program: s.program,
    })),
  ];

  // Auto-fill title when client is selected
  const handleClientSelect = (clientId: string) => {
    setSelectedClientId(clientId);
    const client = clientOptions.find((c) => c.id === clientId);
    if (client && !reminderTitle) {
      setReminderTitle(`${client.name} bilan qayta bog‘lanish (Qo‘ng‘iroq)`);
    }
  };

  const handleCreateReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reminderTitle.trim()) {
      alert('Iltimos, eslatma mazmunini kiriting!');
      return;
    }

    const client = clientOptions.find((c) => c.id === selectedClientId);

    if (!addFollowUp) return;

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
      alert(`Eslatma saqlanmadi:\n\n${err?.message || 'Noma’lum xatolik'}`);
      return;
    }

    alert('Eslatma (Qo‘ng‘iroq vaqti) muvaffaqiyatli saqlandi!');
    setIsAddModalOpen(false);
    setSelectedClientId('');
    setReminderTitle('');
    setReminderNotes('');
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

  // Date filtering logic
  const todayStr = new Date().toISOString().split('T')[0];

  const filteredFollowUps = safeFollowUps.filter((f) => {
    if (!f) return false;
    const rawDate = f.follow_up_date || '';
    const fDate = rawDate.split('T')[0].split(' ')[0];
    const matchesSearch =
      `${f.title || ''} ${f.notes || ''} ${f.assigned_to_name || ''}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (activeTab === 'all') return true;
    if (activeTab === 'completed') return f.completed;
    if (f.completed) return false;

    if (activeTab === 'today') return fDate === todayStr || fDate <= todayStr;
    if (activeTab === 'upcoming') return fDate > todayStr;

    return true;
  });

  // Check urgent calls due today
  const urgentTodayCalls = safeFollowUps.filter((f) => {
    if (!f || f.completed) return false;
    const rawDate = f.follow_up_date || '';
    const fDate = rawDate.split('T')[0].split(' ')[0];
    return fDate <= todayStr;
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-dongeun-navy via-slate-900 to-dongeun-royal text-white p-6 rounded-2xl shadow-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-amber-400 font-bold text-xs uppercase tracking-widest">
            <Bell className="w-4 h-4 text-amber-400 animate-bounce" />
            <span>Eslatmalar va Qayta Qo‘ng‘iroqlar Boshqaruvi</span>
          </div>
          <h2 className="text-xl font-black mt-1 text-white">Mijozlar Bilan Bog‘lanish Vaqtlari</h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Har bir talaba va klient bilan gaplashgandan so‘ng belgilangan qayta telefon qilish soatlari
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="primary"
            size="md"
            onClick={() => setIsAddModalOpen(true)}
            icon={<Plus className="w-4 h-4" />}
            className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs py-2.5 shadow-lg shadow-amber-950/40 border border-amber-400/40"
          >
            Yangi Eslatma Qo‘shish
          </Button>
        </div>
      </div>

      {/* Urgent Today Calls Alert Banner */}
      {urgentTodayCalls.length > 0 && (
        <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/20 to-orange-500/10 border-2 border-amber-400/60 p-4 rounded-2xl flex items-center justify-between gap-4 shadow-sm animate-pulse">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center flex-shrink-0 font-black">
              <PhoneCall className="w-5 h-5 animate-spin" />
            </div>
            <div>
              <h4 className="text-xs font-black text-amber-900 uppercase tracking-wider">
                <BellRing className="w-4 h-4 inline-block mr-1.5 -mt-0.5" />DIQQAT! Bugun Qo‘ng‘iroq Qilinishi Kerak Bo‘lgan {urgentTodayCalls.length} Ta Eslatma Mavjud!
              </h4>
              <p className="text-[11px] text-amber-800 font-semibold mt-0.5">
                Mijozlar belgilagan soat bo‘yicha zudlik bilan aloqaga chiqing.
              </p>
            </div>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setActiveTab('today')}
            className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs whitespace-nowrap"
          >
            Ko‘rish ({urgentTodayCalls.length})
          </Button>
        </div>
      )}

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {role === 'CALL_CENTER' ? (
            <>
              {/* Call Center: 1st tab is Bugungi / O'tgan */}
              <button
                onClick={() => setActiveTab('today')}
                className={`py-2 px-3.5 text-xs font-extrabold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'today'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Bugungi / O‘tgan ({safeFollowUps.filter((f) => !f.completed && (f.follow_up_date || '').split('T')[0].split(' ')[0] <= todayStr).length})</span>
              </button>

              <button
                onClick={() => setActiveTab('upcoming')}
                className={`py-2 px-3.5 text-xs font-extrabold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'upcoming'
                    ? 'bg-dongeun-royal text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Kutilayotgan ({safeFollowUps.filter((f) => !f.completed && (f.follow_up_date || '').split('T')[0].split(' ')[0] > todayStr).length})</span>
              </button>

              <button
                onClick={() => setActiveTab('all')}
                className={`py-2 px-3.5 text-xs font-extrabold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'all'
                    ? 'bg-dongeun-navy text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Bell className="w-3.5 h-3.5 text-sky-400" />
                <span>Barcha Eslatmalar ({safeFollowUps.length})</span>
              </button>
            </>
          ) : (
            <>
              {/* Other Roles (Admin, Director, Consultant): 1st tab is Barcha Eslatmalar */}
              <button
                onClick={() => setActiveTab('all')}
                className={`py-2 px-3.5 text-xs font-extrabold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'all'
                    ? 'bg-dongeun-navy text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Bell className="w-3.5 h-3.5 text-sky-400" />
                <span>Barcha Eslatmalar ({safeFollowUps.length})</span>
              </button>

              <button
                onClick={() => setActiveTab('today')}
                className={`py-2 px-3.5 text-xs font-extrabold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'today'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Bugungi / O‘tgan ({safeFollowUps.filter((f) => !f.completed && (f.follow_up_date || '').split('T')[0].split(' ')[0] <= todayStr).length})</span>
              </button>

              <button
                onClick={() => setActiveTab('upcoming')}
                className={`py-2 px-3.5 text-xs font-extrabold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === 'upcoming'
                    ? 'bg-dongeun-royal text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Kutilayotgan ({safeFollowUps.filter((f) => !f.completed && (f.follow_up_date || '').split('T')[0].split(' ')[0] > todayStr).length})</span>
              </button>
            </>
          )}

          <button
            onClick={() => setActiveTab('completed')}
            className={`py-2 px-3.5 text-xs font-extrabold rounded-lg flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'completed'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Bajarilganlar ({safeFollowUps.filter((f) => f.completed).length})</span>
          </button>
        </div>

        {/* Search Box */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Eslatmani qidirish..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-slate-900 focus:outline-none focus:border-dongeun-royal"
          />
        </div>
      </div>

      {/* Reminders List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredFollowUps.length === 0 ? (
          <div className="col-span-full bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-400 italic">
            Ushbu bo‘limda hech qanday eslatma topilmadi.
          </div>
        ) : (
          filteredFollowUps.map((item) => {
            const fDateStr = (item.follow_up_date || '').replace('T', ' ');
            const isTodayOrPast = !item.completed && (item.follow_up_date || '').split('T')[0] <= todayStr;

            return (
              <div
                key={item.id}
                className={`bg-white rounded-2xl border p-4 shadow-xs flex flex-col justify-between space-y-3 transition-all ${
                  isTodayOrPast
                    ? 'border-amber-400 bg-amber-50/20 shadow-md ring-2 ring-amber-400/30'
                    : item.completed
                    ? 'border-slate-200 bg-slate-50/60 opacity-85'
                    : 'border-slate-200 hover:border-dongeun-royal'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-amber-500" />
                      <span>{fDateStr || 'Sana ko‘rsatilmadi'}</span>
                    </span>

                    {item.completed ? (
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-300">
                        <CheckCircle2 className="w-3 h-3" /> Bajarildi
                      </span>
                    ) : isTodayOrPast ? (
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-amber-500 text-slate-950 animate-pulse">
                        <BellRing className="w-3 h-3" /> Bugun Qo‘ng‘iroq Qiling!
                      </span>
                    ) : (
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-blue-100 text-blue-800">
                        ⏳ Rejalashtirilgan
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm font-black text-slate-900 mt-2.5 line-clamp-2">
                    {item.title}
                  </h3>

                  {item.notes && (
                    <p className="text-xs text-slate-600 mt-1.5 bg-slate-50 p-2.5 rounded-lg border border-slate-200/80 leading-relaxed font-medium">
                      {item.notes}
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-[11px] text-slate-400 font-semibold flex items-center gap-1">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    <span>Mas’ul: {item.assigned_to_name || 'Xodim'}</span>
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleToggleComplete(item)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1 ${
                        item.completed
                          ? 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{item.completed ? 'Qaytarish' : 'Tel Qilindi'}</span>
                    </button>

                    <button
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="O‘chirish"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add New Call Reminder Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="⏰ Yangi Eslatma (Qo‘ng‘iroq Vaqti) Qo‘shish"
        maxWidth="md"
      >
        <form onSubmit={handleCreateReminder} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Klient yoki Talabani Tanlang
            </label>
            <select
              value={selectedClientId}
              onChange={(e) => handleClientSelect(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2.5 focus:outline-none focus:border-dongeun-royal font-medium"
            >
              <option value="">-- Klient / Talabani Tanlang --</option>
              {clientOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.phone}) — {c.program}
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Eslatma Mazmuni / Qo‘ng‘iroq Maqsadi"
            value={reminderTitle}
            onChange={(e) => setReminderTitle(e.target.value)}
            placeholder="Masalan: Ertaga soat 10:00 da tel qilib bakalavr kontrakti bo‘yicha ma’lumot berish"
            required
          />

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Qo‘ng‘iroq Qilinishi Kerak Bo‘lgan Kuni va Aniq Soati
            </label>
            <input
              type="datetime-local"
              value={reminderDateTime}
              onChange={(e) => setReminderDateTime(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2.5 focus:outline-none focus:border-dongeun-royal font-semibold"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Qo‘shimcha Izoh / Qaydlar (Ixtiyoriy)
            </label>
            <textarea
              rows={3}
              value={reminderNotes}
              onChange={(e) => setReminderNotes(e.target.value)}
              placeholder="Masalan: Klient narx so‘radi, ota-onasi bilan maslahatlashib javob beradi."
              className="w-full text-xs rounded-lg border border-slate-300 bg-white p-2.5 focus:outline-none focus:border-dongeun-royal font-medium"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="outline" type="button" onClick={() => setIsAddModalOpen(false)}>
              Bekor Qilish
            </Button>
            <Button variant="primary" type="submit" icon={<Bell className="w-4 h-4" />}>
              Eslatmani Saqlash
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
