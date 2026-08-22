import React, { useState } from 'react';
import { Users, Plus, GraduationCap, Search, CheckCircle2, UserPlus, Trash2, UserCheck, Building2, Info, FolderPlus, Archive, RefreshCw, AlertTriangle } from 'lucide-react';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { useCentralData } from '../../hooks/useCentralData';
import { useAuth } from '../../contexts/AuthContext';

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

const INITIAL_GROUPS: StudentGroup[] = [
  {
    id: 'grp-1',
    name: 'Seul Til Kursi — Sentyabr 2026 Guruhi',
    category: 'TIL KURSI',
    intake_season: 'Kuz 2026 (Sentyabr)',
    target_university: 'Hanyang & Sejong University',
    consultant_name: 'Malika Odilova',
    max_capacity: 15,
    notes: 'KDB bank depoziti va visa fayllari topshirilmoqda',
    student_ids: ['std_001', 's-201'],
    status: 'Faol',
    created_at: new Date().toISOString(),
  },
  {
    id: 'grp-2',
    name: 'Bakalavriat Kookmin / Inha — Bahor 2026',
    category: 'BAKALAVRIAT',
    intake_season: 'Bahor 2026 (Mart)',
    target_university: 'Kookmin University',
    consultant_name: 'Sardor Rahimov',
    max_capacity: 20,
    notes: 'IELTS / TOPIK va portfolio topshirish guruhi',
    student_ids: ['s-201'],
    status: 'Faol',
    created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
  },
  {
    id: 'grp-3',
    name: 'Kasbiy Ta’lim E-VISA Guruhi — 2026 Batch',
    category: 'KASBIY TA’LIM (E-VISA)',
    intake_season: 'Kuz 2026 (Sentyabr)',
    target_university: 'Kollej va Kasbiy Dasturlar',
    consultant_name: 'Sardor Rahimov',
    max_capacity: 12,
    notes: 'Kasalxona va sertifikat topshiriqlari jarayonda',
    student_ids: [],
    status: 'Viza Kutilmoqda',
    created_at: new Date(Date.now() - 86400000 * 10).toISOString(),
  },
];

export const GroupsPage: React.FC = () => {
  const { user, role } = useAuth();
  const centralData = useCentralData();
  const students = centralData?.students || [];
  const employees = centralData?.employees || [];

  // Strictly check if current logged in user is Admin or Director
  const isManagementRole = role === 'ADMIN' || role === 'DIRECTOR';

  const [groups, setGroups] = useState<StudentGroup[]>(() => {
    try {
      const saved = localStorage.getItem('dongeun_groups');
      if (saved && saved !== 'undefined') {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      return INITIAL_GROUPS;
    } catch {
      return INITIAL_GROUPS;
    }
  });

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
  const [consultantName, setConsultantName] = useState(user?.full_name || 'Sardor Rahimov');
  const [maxCapacity, setMaxCapacity] = useState<number>(15);
  const [notes, setNotes] = useState('');

  const saveGroups = (newGroups: StudentGroup[]) => {
    setGroups(newGroups);
    localStorage.setItem('dongeun_groups', JSON.stringify(newGroups));
  };

  // Create Group Handler
  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName) return;

    const newGroup: StudentGroup = {
      id: 'grp_' + Date.now(),
      name: groupName,
      category: groupCategory || 'TIL KURSI',
      intake_season: intakeSeason || 'Kuz 2026',
      target_university: targetUni || 'Koreya Universitetlari',
      consultant_name: consultantName || user?.full_name || 'Konsultant',
      max_capacity: maxCapacity || 15,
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
          <h2 className="text-xl font-black mt-1 text-white">
            👥 Guruhlar Boshqaruvi va Talaba Biriktirish Paneli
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
              <span>{showArchived ? '◀ Faol Guruhlarga Qaytish' : `🗄️ Arxivlangan Guruhlar (${archivedCount})`}</span>
            </button>
          )}

          <Button
            variant="primary"
            size="md"
            onClick={() => setIsAddModalOpen(true)}
            icon={<FolderPlus className="w-4 h-4" />}
            className="bg-gradient-to-r from-dongeun-royal to-blue-700 hover:from-blue-600 hover:to-blue-800 text-white font-bold text-xs py-2.5 shadow-lg shadow-blue-900/40"
          >
            + Yangi Guruh Yaratish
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
                className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
                  categoryFilter === 'ALL' ? 'bg-dongeun-royal text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Barcha Faol ({groups.filter((g) => g.status !== 'Arxivlangan').length})
              </button>
              <button
                onClick={() => setCategoryFilter('TIL KURSI')}
                className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
                  categoryFilter === 'TIL KURSI' ? 'bg-dongeun-royal text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                📚 Til Kursi
              </button>
              <button
                onClick={() => setCategoryFilter('BAKALAVRIAT')}
                className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
                  categoryFilter === 'BAKALAVRIAT' ? 'bg-dongeun-royal text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                🎓 Bakalavriat
              </button>
              <button
                onClick={() => setCategoryFilter('KASBIY TA’LIM (E-VISA)')}
                className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
                  categoryFilter === 'KASBIY TA’LIM (E-VISA)' ? 'bg-dongeun-royal text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ⚡ E-VISA Guruhlari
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
              <strong>Admin / Rahbar Arxiv Paneli:</strong> Bu yerda o‘chirilgan guruhlar saqlanadi. Istalgan guruhni <strong>"🔄 Qaytarish"</strong> tugmasi orqali faol holatga qaytarishingiz mumkin!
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
                    <div className="flex flex-wrap gap-1.5">
                      {assignedStudentObjects.map((s) => (
                        <span
                          key={s.id}
                          className="inline-flex items-center gap-1 bg-slate-800 text-slate-200 text-[10px] font-bold px-2 py-1 rounded-md border border-slate-700"
                        >
                          <span>🎓 {s.full_name}</span>
                          {!isArchived && (
                            <button
                              onClick={() => handleRemoveStudentFromGroup(group.id, s.id)}
                              className="text-red-400 hover:text-red-300 ml-1 font-black"
                              title="Guruhdan chiqarish"
                            >
                              ×
                            </button>
                          )}
                        </span>
                      ))}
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
                      <span>🔄 Qaytarish (Tiklash)</span>
                    </button>

                    <button
                      onClick={() => handlePermanentDelete(group.id, group.name)}
                      className="bg-red-950/60 hover:bg-red-900 text-red-300 font-bold text-xs px-3 py-2 rounded-xl border border-red-800 transition-colors"
                      title="Butunlay o'chirish"
                    >
                      ❌ O‘chirish
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => setAssigningGroup(group)}
                      className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl transition-all shadow-md flex-1 justify-center"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>+ Talaba Biriktirish</span>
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
        title="👥 YANGI TALABA GURUHI YARATISH"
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
                list="category-suggestions"
              />
              <datalist id="category-suggestions">
                <option value="TIL KURSI" />
                <option value="BAKALAVRIAT" />
                <option value="MAGISTRATURA" />
                <option value="KASBIY TA’LIM (E-VISA)" />
              </datalist>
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
                value={consultantName}
                onChange={(e) => setConsultantName(e.target.value)}
                className="w-full text-xs rounded-lg border border-slate-300 p-2 text-slate-900 font-semibold focus:outline-none focus:border-dongeun-royal"
              >
                {employees.map((emp) => (
                  <option key={emp.id} value={emp.full_name}>
                    {emp.full_name} ({emp.role})
                  </option>
                ))}
                {employees.length === 0 && (
                  <>
                    <option value="Malika Odilova">Malika Odilova (CONSULTANT)</option>
                    <option value="Sardor Rahimov">Sardor Rahimov (CONSULTANT)</option>
                  </>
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
              min={1}
              max={100}
              value={maxCapacity}
              onChange={(e) => setMaxCapacity(parseInt(e.target.value) || 15)}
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
          title={`👥 TALABA BIRIKTIRISH — ${assigningGroup.name}`}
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
                    🎓 {s.full_name} ({s.phone || 'Tel kiritilmagan'}) | {s.program} | {s.desired_university || 'Koreya'}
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
          title={`👥 GURUH BATAFSIL MA’LUMOTLARI — ${viewDetailGroup.name}`}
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
                  📌 {viewDetailGroup.notes}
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
                  + Qo‘shish
                </Button>
              </h4>

              {viewDetailGroup.student_ids.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {students
                    .filter((s) => viewDetailGroup.student_ids.includes(s.id))
                    .map((s) => (
                      <div key={s.id} className="py-2 flex items-center justify-between">
                        <div>
                          <div className="font-bold text-slate-900">🎓 {s.full_name}</div>
                          <div className="text-[10px] text-slate-500">
                            {s.phone} | {s.program} | {s.desired_university}
                          </div>
                        </div>
                        <button
                          onClick={() => handleRemoveStudentFromGroup(viewDetailGroup.id, s.id)}
                          className="text-red-600 hover:text-red-800 text-xs font-bold bg-red-50 px-2 py-1 rounded border border-red-200"
                        >
                          Chiqarish
                        </button>
                      </div>
                    ))}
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
