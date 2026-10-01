import React, { useState, useEffect } from 'react';
import { Archive, BookOpen, CheckCircle2, ChevronLeft, FolderPlus, GraduationCap, Info, Pin, RefreshCw, RotateCcw, Search, Trash2, UserPlus, Users, X, Zap } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { useCentralData } from '../../hooks/useCentralData';
import { useAuth } from '../../contexts/AuthContext';
import { migrateLocalStores, fetchCollection, upsertRow, deleteRow } from '../../lib/cloudSync';
import { formatCurrency } from '../../utils/formatters';

export interface StudentGroup {
  id: string;
  name: string;
  category: string; // Free-form custom category string
  intake_season: string; // Free-form string e.g., 'Kuz 2026 (Sentyabr)', 'Bahor 2027 (Mart)'
  target_university: string;
  consultant_name: string;
  max_capacity: number;
  notes?: string;
  student_ids: string[];
  status: 'Faol' | 'Viza Kutilmoqda' | 'Tugallangan' | 'Arxivlangan';
  created_at: string;
}


export const GroupsPage: React.FC = () => {
  const { user, role } = useAuth();
  const centralData = useCentralData();
  const students = centralData?.students || [];
  const employees = centralData?.employees || [];
  const contracts = centralData?.contracts || [];

  /**
   * A group member is worth seeing as a person with a phone and an outstanding
   * balance, not just a name — the card is where a consultant decides who to
   * chase. Balance comes from the student's contract; a student with no
   * contract has no figure to show rather than a misleading $0.
   */
  const memberDetails = (studentId: string) => {
    const student = students.find((s: any) => s.id === studentId);
    const contract = contracts.find((c: any) => c.student_id === studentId);
    return {
      phone: student?.phone || '',
      hasContract: !!contract,
      remaining: Number(contract?.remaining_amount ?? 0),
      paid: Number(contract?.paid_amount ?? 0),
    };
  };


  // Strictly check if current logged in user is Admin or Director
  const isManagementRole = role === 'ADMIN' || role === 'DIRECTOR';

  const [groups, setGroups] = useState<StudentGroup[]>([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [showArchived, setShowArchived] = useState<boolean>(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [assigningGroup, setAssigningGroup] = useState<StudentGroup | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [viewDetailGroup, setViewDetailGroup] = useState<StudentGroup | null>(null);

  // New Group Form State
  const [groupName, setGroupName] = useState('');
  const [groupCategory, setGroupCategory] = useState<string>('TIL KURSI');
  const [intakeSeason, setIntakeSeason] = useState('Kuz 2026 (Sentyabr)');
  const [targetUni, setTargetUni] = useState('');
  const [consultantName, setConsultantName] = useState(user?.full_name || '');

  /**
   * Only staff can be responsible for a group. `employees` is every row in
   * public.users, students included, so the picker was offering the group's
   * own members as its consultant. Consultants sort first — the field is
   * "Mas'ul Konsultant" — with the other staff roles after them.
   */
  const STAFF_ROLES = ['CONSULTANT', 'CALL_CENTER', 'DIRECTOR', 'ADMIN'];
  const assignableStaff = employees
    .filter((emp: any) => emp?.full_name && STAFF_ROLES.includes(emp.role))
    .sort((a: any, b: any) => {
      if (a.role === 'CONSULTANT' && b.role !== 'CONSULTANT') return -1;
      if (b.role === 'CONSULTANT' && a.role !== 'CONSULTANT') return 1;
      return String(a.full_name).localeCompare(String(b.full_name));
    });

  /**
   * A <select> whose value matches no option renders the first one while state
   * still holds the old value — so the group would be saved against a name the
   * operator never saw. Fall back to the first real option instead.
   */
  const selectedConsultant =
    assignableStaff.some((emp: any) => emp.full_name === consultantName)
      ? consultantName
      : assignableStaff[0]?.full_name || '';
  // Held as the raw text, not a number: parsing on every keystroke with a
  // `|| 15` fallback snapped an emptied field straight back to 15, so the
  // value could only be shrunk to "1" and never retyped.
  const [maxCapacity, setMaxCapacity] = useState('15');
  const [notes, setNotes] = useState('');

  const saveGroups = (newGroups: StudentGroup[]) => {
    const removed = groups.filter((g) => !newGroups.some((n) => n.id === g.id));
    setGroups(newGroups);
    newGroups.forEach((g) => upsertRow('groups', g));
    removed.forEach((g) => deleteRow('groups', g.id));
  };

  // Groups live in Postgres; this browser is just a view onto them.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await migrateLocalStores();
      const dbGroups = await fetchCollection<StudentGroup>('groups');
      if (!cancelled && dbGroups) setGroups(dbGroups);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Create Group Handler
  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName) return;

    const capacity = parseInt(maxCapacity, 10);
    if (!Number.isFinite(capacity) || capacity < 1 || capacity > 100) {
      alert('Guruh sig‘imi 1 dan 100 gacha bo‘lgan son bo‘lishi kerak.');
      return;
    }

    const newGroup: StudentGroup = {
      id: 'grp_' + Date.now(),
      name: groupName,
      category: groupCategory || 'TIL KURSI',
      intake_season: intakeSeason || 'Kuz 2026',
      target_university: targetUni || 'Koreya Universitetlari',
      consultant_name: selectedConsultant || user?.full_name || 'Konsultant',
      max_capacity: capacity,
      notes: notes || 'Yangi yaratilgan talaba guruhi',
      student_ids: [],
      status: 'Faol',
      created_at: new Date().toISOString(),
    };

    saveGroups([newGroup, ...groups]);
    setIsAddModalOpen(false);
    setGroupName('');
    setTargetUni('');
    setNotes('');
    setMaxCapacity('15');
    alert(`✅ "${newGroup.name}" guruhi muvaffaqiyatli yaratildi!`);
  };

  // Soft Delete (Move to Archive) — Allowed for all staff
  const handleArchiveGroup = (groupId: string, groupNameStr: string) => {
    if (!confirm(`"${groupNameStr}" guruhini Arxivga ko'chirmoqchimisiz?`)) return;

    const updated = groups.map((g) => {
      if (g.id === groupId) {
        return { ...g, status: 'Arxivlangan' as const };
      }
      return g;
    });

    saveGroups(updated);
    if (viewDetailGroup && viewDetailGroup.id === groupId) {
      setViewDetailGroup(null);
    }
  };

  // Restore Group from Archive — Only Admin & Director
  const handleRestoreGroup = (groupId: string, groupNameStr: string) => {
    if (!isManagementRole) return;

    const updated = groups.map((g) => {
      if (g.id === groupId) {
        return { ...g, status: 'Faol' as const };
      }
      return g;
    });

    saveGroups(updated);
    alert(`🔄 "${groupNameStr}" guruhi Admin/Rahbar tomonidan qayta tiklandi!`);
  };

  // Permanent Delete Group — Only Admin & Director
  const handlePermanentDelete = (groupId: string, groupNameStr: string) => {
    if (!isManagementRole) return;
    if (!confirm(`⚠️ DIQQAT! "${groupNameStr}" guruhini BUTUNLAY o'chirasizmi? Ushbu amalni ortga qaytarib bo'lmaydi!`)) return;

    const updated = groups.filter((g) => g.id !== groupId);
    saveGroups(updated);
  };

  // Add Student to Group
  const handleAddStudentToGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assigningGroup || !selectedStudentId) return;

    if (assigningGroup.student_ids.includes(selectedStudentId)) {
      alert('Ushbu talaba allaqachon ushbu guruhga biriktirilgan!');
      return;
    }

    const updatedGroups = groups.map((g) => {
      if (g.id === assigningGroup.id) {
        return {
          ...g,
          student_ids: [...g.student_ids, selectedStudentId],
        };
      }
      return g;
    });

    saveGroups(updatedGroups);
    setAssigningGroup(null);
    setSelectedStudentId('');
  };

  // Remove Student from Group
  const handleRemoveStudentFromGroup = (groupId: string, studentId: string) => {
    if (!confirm('Haqiqatan ham ushbu talabani guruhdan chiqarmoqchimisiz?')) return;

    const updatedGroups = groups.map((g) => {
      if (g.id === groupId) {
        return {
          ...g,
          student_ids: g.student_ids.filter((id) => id !== studentId),
        };
      }
      return g;
    });

    saveGroups(updatedGroups);
    if (viewDetailGroup && viewDetailGroup.id === groupId) {
      setViewDetailGroup({
        ...viewDetailGroup,
        student_ids: viewDetailGroup.student_ids.filter((id) => id !== studentId),
      });
    }
  };

  const archivedCount = groups.filter((g) => g.status === 'Arxivlangan').length;

  // Active view toggle restriction
  const actualShowArchived = isManagementRole && showArchived;

  const filteredGroups = groups.filter((g) => {
    if (actualShowArchived) {
      return g.status === 'Arxivlangan';
    }
    if (g.status === 'Arxivlangan') return false;

    const matchesCat = categoryFilter === 'ALL' || g.category === categoryFilter;
    const matchesSearch = `${g.name} ${g.category} ${g.target_university} ${g.intake_season} ${g.consultant_name}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase());
    return matchesCat && matchesSearch;
  });

  return (
    <div className="space-y-6 font-sans">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-dongeun-navy via-slate-900 to-dongeun-royal text-white p-6 rounded-2xl shadow-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sky-400 font-bold text-xs uppercase tracking-widest">
            <Users className="w-4 h-4 text-sky-400" />
            <span>XODIMLAR UCHUN GURUHLAR BOSHGARUVI (CRM)</span>
          </div>
          <h2 className="text-xl font-black mt-1 text-white flex items-center gap-2">
            <Users className="w-5 h-5" /> Guruhlar Boshqaruvi va Talaba Biriktirish Paneli
          </h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Til kursi, Bakalavr, Magistratura va Kasbiy ta'lim guruhlarini yarating va talabalarni biriktiring
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Arxiv Access Button: STRICTLY RESTRICTED TO ADMIN & DIRECTOR ONLY */}
          {isManagementRole && (
            <button
              onClick={() => setShowArchived(!showArchived)}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-bold text-xs transition-all border ${
                showArchived
                  ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-lg'
                  : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
              }`}
              title="Faqat Admin va Rahbar uchun ruxsat berilgan"
            >
              <Archive className="w-4 h-4" />
              <span className="inline-flex items-center gap-1.5">
                {showArchived ? <ChevronLeft className="w-3.5 h-3.5" /> : <Archive className="w-3.5 h-3.5" />}
                {showArchived ? 'Faol Guruhlarga Qaytish' : `Arxivlangan Guruhlar (${archivedCount})`}
              </span>
            </button>
          )}

          <Button
            variant="primary"
            size="md"
            onClick={() => setIsAddModalOpen(true)}
            icon={<FolderPlus className="w-4 h-4" />}
            className="bg-gradient-to-r from-dongeun-royal to-blue-700 hover:from-blue-600 hover:to-blue-800 text-white font-bold text-xs py-2.5 shadow-lg shadow-blue-900/40"
          >
            Yangi Guruh Yaratish
          </Button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      {!actualShowArchived && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex flex-wrap items-center gap-3 w-full">
            {/* Search Box */}
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Guruh nomi, toifasi, universitet yoki qabul mavsumi bo‘yicha qidirish..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full text-xs rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-slate-900 focus:outline-none focus:border-dongeun-royal"
              />
            </div>

            {/* Category Tabs */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
              <button
                onClick={() => setCategoryFilter('ALL')}
                className={`px-3 py-1 text-xs font-bold rounded-md transition-all inline-flex items-center gap-1.5 ${
                  categoryFilter === 'ALL' ? 'bg-dongeun-royal text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Barcha Faol ({groups.filter((g) => g.status !== 'Arxivlangan').length})
              </button>
              <button
                onClick={() => setCategoryFilter('TIL KURSI')}
                className={`px-3 py-1 text-xs font-bold rounded-md transition-all inline-flex items-center gap-1.5 ${
                  categoryFilter === 'TIL KURSI' ? 'bg-dongeun-royal text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" /> Til Kursi
              </button>
              <button
                onClick={() => setCategoryFilter('BAKALAVRIAT')}
                className={`px-3 py-1 text-xs font-bold rounded-md transition-all inline-flex items-center gap-1.5 ${
                  categoryFilter === 'BAKALAVRIAT' ? 'bg-dongeun-royal text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" /> Bakalavriat
              </button>
              <button
                onClick={() => setCategoryFilter('KASBIY TA’LIM (E-VISA)')}
                className={`px-3 py-1 text-xs font-bold rounded-md transition-all inline-flex items-center gap-1.5 ${
                  categoryFilter === 'KASBIY TA’LIM (E-VISA)' ? 'bg-dongeun-royal text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Zap className="w-3.5 h-3.5" /> E-VISA Guruhlari
              </button>
            </div>
          </div>
        </div>
      )}

      {actualShowArchived && (
        <div className="bg-amber-950/40 border border-amber-500/40 p-4 rounded-xl text-amber-200 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Archive className="w-5 h-5 text-amber-400 flex-shrink-0" />
            <span>
              <strong>Admin / Rahbar Arxiv Paneli:</strong> Bu yerda o‘chirilgan guruhlar saqlanadi. Istalgan guruhni <strong>"Qaytarish"</strong> tugmasi orqali faol holatga qaytarishingiz mumkin!
            </span>
          </div>
        </div>
      )}

      {/* Groups Grid Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredGroups.map((group) => {
          const assignedStudentObjects = students.filter((s) => group.student_ids.includes(s.id));
          const isArchived = group.status === 'Arxivlangan';

          return (
            <div
              key={group.id}
              className={`group relative rounded-2xl p-5 shadow-xl border flex flex-col justify-between transition-all duration-200 ${
                isArchived
                  ? 'bg-slate-950/90 text-slate-300 border-amber-800/60 opacity-90'
                  : 'bg-slate-900 text-white border-slate-800 hover:border-sky-400/60'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[9px] font-extrabold uppercase bg-sky-400/20 text-sky-300 px-2 py-0.5 rounded border border-sky-400/30">
                      {group.category}
                    </span>
                    <h3 className="text-base font-black text-white group-hover:text-sky-300 transition-colors mt-2">
                      {group.name}
                    </h3>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full flex items-center gap-1 border ${
                        isArchived
                          ? 'bg-amber-950 text-amber-300 border-amber-500/40'
                          : 'bg-emerald-950 text-emerald-300 border-emerald-500/40'
                      }`}
                    >
                      {isArchived ? <Archive className="w-3 h-3 text-amber-400" /> : <CheckCircle2 className="w-3 h-3 text-emerald-400" />}
                      {group.status}
                    </span>

                    {!isArchived && (
                      <button
                        onClick={() => handleArchiveGroup(group.id, group.name)}
                        className="text-slate-500 hover:text-red-400 transition-colors p-1"
                        title="Guruhni Arxivga ko'chirish"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-4 space-y-2 text-xs text-slate-300">
                  <div className="flex items-center justify-between bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-slate-400 font-medium">Qabul Mavsumi:</span>
                    <span className="font-bold text-white">{group.intake_season}</span>
                  </div>

                  <div className="flex items-center justify-between bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-slate-400 font-medium">Mo‘ljal Universitet:</span>
                    <span className="font-bold text-sky-300 truncate max-w-[140px]">{group.target_university}</span>
                  </div>

                  <div className="flex items-center justify-between bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-slate-400 font-medium">Mas’ul Konsultant:</span>
                    <span className="font-bold text-slate-200">{group.consultant_name}</span>
                  </div>

                  <div className="flex items-center justify-between bg-slate-950/80 p-2.5 rounded-xl border border-slate-800">
                    <span className="text-slate-400 font-medium">Sig'im & Talabalar Soni:</span>
                    <span className="font-mono font-black text-emerald-400 text-sm">
                      {group.student_ids.length} / {group.max_capacity || 15} ta talaba
                    </span>
                  </div>
                </div>

                {/* Assigned Students Preview List */}
                <div className="mt-3 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800/80 space-y-1.5">
                  <div className="text-[10px] font-extrabold text-slate-400 uppercase">Guruh A’zolari:</div>
                  {assignedStudentObjects.length > 0 ? (
                    <div className="space-y-1">
                      {assignedStudentObjects.map((s) => {
                        const info = memberDetails(s.id);
                        return (
                          <div
                            key={s.id}
                            className="flex items-center justify-between gap-2 bg-slate-800 rounded-md border border-slate-700 px-2 py-1.5"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="text-[11px] font-bold text-slate-100 truncate">
                                <GraduationCap className="w-3 h-3 inline-block mr-1 -mt-0.5" />{s.full_name}
                              </div>
                              <div className="flex items-center gap-2 mt-0.5 text-[10px] font-semibold">
                                <span className="text-slate-400 truncate">
                                  {info.phone || 'Tel. yo‘q'}
                                </span>
                                <span className="text-slate-600">|</span>
                                {!info.hasContract ? (
                                  <span className="text-slate-500">Shartnoma yo‘q</span>
                                ) : info.remaining > 0 ? (
                                  <span className="text-amber-400 tabular-nums">
                                    Qoldiq: {formatCurrency(info.remaining)}
                                  </span>
                                ) : (
                                  <span className="text-emerald-400">To‘liq to‘langan</span>
                                )}
                              </div>
                            </div>
                            {!isArchived && (
                              <button
                                onClick={() => handleRemoveStudentFromGroup(group.id, s.id)}
                                className="text-red-400 hover:text-red-300 flex-shrink-0"
                                title="Guruhdan chiqarish"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-500 italic">Hali talaba biriktirilmagan</div>
                  )}
                </div>
              </div>

              {/* Action Buttons for Active vs Archived */}
              <div className="mt-5 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                {isArchived ? (
                  <>
                    <button
                      onClick={() => handleRestoreGroup(group.id, group.name)}
                      className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition-all shadow-md flex-1 justify-center"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span className="inline-flex items-center gap-1.5"><RotateCcw className="w-3.5 h-3.5" /> Qaytarish (Tiklash)</span>
                    </button>

                    <button
                      onClick={() => handlePermanentDelete(group.id, group.name)}
                      className="bg-red-950/60 hover:bg-red-900 text-red-300 font-bold text-xs px-3 py-2 rounded-xl border border-red-800 transition-colors"
                      title="Butunlay o'chirish"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> O‘chirish
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => setAssigningGroup(group)}
                      className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition-all shadow-md flex-1 justify-center"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Talaba Biriktirish</span>
                    </button>

                    <button
                      onClick={() => setViewDetailGroup(group)}
                      className="bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold text-xs px-3 py-2 rounded-xl border border-slate-700 transition-colors"
                    >
                      Batafsil
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}

        {filteredGroups.length === 0 && (
          <div className="col-span-full bg-slate-900 text-slate-400 p-8 rounded-2xl border border-slate-800 text-center italic">
            {actualShowArchived ? 'Arxivda hozircha o‘chirilgan guruhlar yo‘q.' : 'Guruhlar topilmadi.'}
          </div>
        )}
      </div>

      {/* Add New Group Modal */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title={<><Users className="w-4 h-4 text-dongeun-royal flex-shrink-0" /> YANGI TALABA GURUHI YARATISH</>}
        maxWidth="md"
      >
        <form onSubmit={handleCreateGroup} className="space-y-4 text-xs text-slate-800">
          <div>
            <label className="block text-[11px] font-extrabold text-slate-900 uppercase mb-1">
              Guruh Nomi: *
            </label>
            <input
              type="text"
              required
              placeholder="Masalan: Seul Til Kursi — Sentyabr 2026 Guruhi..."
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-300 p-2.5 text-slate-900 font-bold focus:outline-none focus:border-dongeun-royal"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Guruh Toifasi: *
              </label>
              <input
                type="text"
                required
                placeholder="Masalan: TIL KURSI, BAKALAVRIAT, MAGISTRATURA..."
                value={groupCategory}
                onChange={(e) => setGroupCategory(e.target.value)}
                className="w-full text-xs rounded-lg border border-slate-300 p-2.5 text-slate-900 font-bold focus:outline-none focus:border-dongeun-royal"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Qabul Mavsumi: *
              </label>
              <input
                type="text"
                required
                placeholder="Masalan: Kuz 2026 (Sentyabr), Bahor 2027..."
                value={intakeSeason}
                onChange={(e) => setIntakeSeason(e.target.value)}
                className="w-full text-xs rounded-lg border border-slate-300 p-2.5 text-slate-900 font-bold focus:outline-none focus:border-dongeun-royal"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Mo‘ljal Universitet:
              </label>
              <input
                type="text"
                placeholder="Masalan: Hanyang & Sejong..."
                value={targetUni}
                onChange={(e) => setTargetUni(e.target.value)}
                className="w-full text-xs rounded-lg border border-slate-300 p-2 text-slate-900 focus:outline-none focus:border-dongeun-royal"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Mas’ul Konsultant:
              </label>
              <select
                value={selectedConsultant}
                onChange={(e) => setConsultantName(e.target.value)}
                className="w-full text-xs rounded-lg border border-slate-300 p-2 text-slate-900 font-semibold focus:outline-none focus:border-dongeun-royal"
              >
                {assignableStaff.map((emp: any) => (
                  <option key={emp.id} value={emp.full_name}>
                    {emp.full_name} ({emp.role})
                  </option>
                ))}
                {assignableStaff.length === 0 && (
                  <option value="">Xodim topilmadi</option>
                )}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
              Maksimal Talabalar Sig'imi (Sig'im):
            </label>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={100}
              required
              value={maxCapacity}
              onChange={(e) => setMaxCapacity(e.target.value.replace(/\D/g, '').slice(0, 3))}
              className="w-full text-xs rounded-lg border border-slate-300 p-2 text-slate-900 font-bold focus:outline-none focus:border-dongeun-royal"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
              Guruh Eslatmasi / Izoh:
            </label>
            <textarea
              rows={2}
              placeholder="Masalan: Depozit va viza fayllari tayyorlanmoqda..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-300 p-2 text-slate-900 focus:outline-none focus:border-dongeun-royal"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="outline" type="button" onClick={() => setIsAddModalOpen(false)}>
              Bekor Qilish
            </Button>
            <Button variant="primary" type="submit">
              Yangi Guruhni Saqlash
            </Button>
          </div>
        </form>
      </Modal>

      {/* Assign Student Modal */}
      {assigningGroup && (
        <Modal
          isOpen={!!assigningGroup}
          onClose={() => setAssigningGroup(null)}
          title={<><UserPlus className="w-4 h-4 text-dongeun-royal flex-shrink-0" /> TALABA BIRIKTIRISH — {assigningGroup.name}</>}
          maxWidth="md"
        >
          <form onSubmit={handleAddStudentToGroup} className="space-y-4 text-xs text-slate-800">
            <div className="bg-slate-900 text-white p-3 rounded-xl border border-slate-800 text-xs">
              <strong>Guruh:</strong> {assigningGroup.name} ({assigningGroup.category})
            </div>

            <div>
              <label className="block text-[11px] font-extrabold text-slate-900 uppercase mb-1">
                Tizimdagi Talabani Tanlang:
              </label>
              <select
                required
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="w-full text-xs rounded-lg border border-slate-300 p-2.5 text-slate-900 font-bold focus:outline-none focus:border-dongeun-royal"
              >
                <option value="">-- Talabani Tanlang --</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    <GraduationCap className="w-3.5 h-3.5 inline-block mr-1 -mt-0.5" />{s.full_name} ({s.phone || 'Tel kiritilmagan'}) | {s.program} | {s.desired_university || 'Koreya'}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <Button variant="outline" type="button" onClick={() => setAssigningGroup(null)}>
                Bekor Qilish
              </Button>
              <Button variant="success" type="submit" icon={<UserPlus className="w-4 h-4" />}>
                Guruhga Qo‘shish
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Detail View Modal */}
      {viewDetailGroup && (
        <Modal
          isOpen={!!viewDetailGroup}
          onClose={() => setViewDetailGroup(null)}
          title={<><Info className="w-4 h-4 text-dongeun-royal flex-shrink-0" /> GURUH BATAFSIL MA’LUMOTLARI — {viewDetailGroup.name}</>}
          maxWidth="md"
        >
          <div className="space-y-4 text-xs text-slate-800">
            <div className="bg-slate-900 text-white p-4 rounded-xl border border-slate-800 space-y-2">
              <span className="text-[10px] font-bold uppercase bg-sky-400/20 text-sky-300 px-2 py-0.5 rounded border border-sky-400/30">
                {viewDetailGroup.category}
              </span>
              <h3 className="text-base font-black text-white">{viewDetailGroup.name}</h3>
              <p className="text-xs text-slate-300">
                Mavsum: {viewDetailGroup.intake_season} | Mas'ul: {viewDetailGroup.consultant_name} | Sig'im: {viewDetailGroup.student_ids.length}/{viewDetailGroup.max_capacity || 15}
              </p>
              {viewDetailGroup.notes && (
                <p className="text-[11px] text-sky-300 italic bg-slate-950 p-2 rounded border border-slate-800">
                  <Pin className="w-3.5 h-3.5 inline-block mr-1 -mt-0.5" />{viewDetailGroup.notes}
                </p>
              )}
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-3">
              <h4 className="font-black text-slate-900 text-xs uppercase tracking-wider border-b pb-2 flex items-center justify-between">
                <span>Guruh A’zolari Ro‘yxati ({viewDetailGroup.student_ids.length} ta)</span>
                <Button
                  size="sm"
                  variant="success"
                  onClick={() => {
                    setAssigningGroup(viewDetailGroup);
                    setViewDetailGroup(null);
                  }}
                  icon={<UserPlus className="w-3.5 h-3.5" />}
                >
                  Qo‘shish
                </Button>
              </h4>

              {viewDetailGroup.student_ids.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {students
                    .filter((s) => viewDetailGroup.student_ids.includes(s.id))
                    .map((s) => {
                      const info = memberDetails(s.id);
                      return (
                      <div key={s.id} className="py-2 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 flex items-center gap-1.5"><GraduationCap className="w-4 h-4 text-dongeun-royal" />{s.full_name}</div>
                          <div className="text-[10px] text-slate-500">
                            {s.phone || 'Tel. yo‘q'} | {s.program} | {s.desired_university}
                          </div>
                          <div className="text-[10px] font-bold mt-0.5">
                            {!info.hasContract ? (
                              <span className="text-slate-400">Shartnoma tuzilmagan</span>
                            ) : (
                              <>
                                <span className="text-emerald-700 tabular-nums">
                                  To‘langan: {formatCurrency(info.paid)}
                                </span>
                                <span className="text-slate-300 mx-1.5">|</span>
                                <span
                                  className={
                                    info.remaining > 0
                                      ? 'text-amber-700 tabular-nums'
                                      : 'text-emerald-700'
                                  }
                                >
                                  {info.remaining > 0
                                    ? `Qoldiq: ${formatCurrency(info.remaining)}`
                                    : 'To‘liq to‘langan'}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => handleRemoveStudentFromGroup(viewDetailGroup.id, s.id)}
                          className="text-red-600 hover:text-red-800 text-xs font-bold bg-red-50 px-2 py-1 rounded border border-red-200"
                        >
                          Chiqarish
                        </button>
                      </div>
                      );
                    })}
                </div>
              ) : (
                <div className="text-slate-400 italic text-center py-4">Ushbu guruhga hali talaba biriktirilmagan.</div>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
