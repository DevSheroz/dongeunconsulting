import React, { useState, useEffect } from 'react';
import { Archive, ArrowLeft, FolderPlus, Info, Plus, RotateCcw, Search, Trash2, UserPlus, Users, X } from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { PageHeader } from '../../components/common/PageHeader';
import { useCentralData } from '../../hooks/useCentralData';
import { useAuth } from '../../contexts/AuthContext';
import { migrateLocalStores, fetchCollection, upsertRow, deleteRow } from '../../lib/cloudSync';
import { formatCurrency } from '../../utils/formatters';
import { initials, ui } from '../../components/layout/admin/adminUi';
import { useFreshIds } from '../../hooks/useFreshIds';
import { useCanEdit } from '../../hooks/useCanEdit';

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

const STATUS_BADGE: Record<StudentGroup['status'], string> = {
  Faol: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  'Viza Kutilmoqda': 'bg-amber-50 text-amber-700 ring-amber-600/20',
  Tugallangan: 'bg-brand-tint text-brand ring-brand/20',
  Arxivlangan: 'bg-slate-100 text-slate-600 ring-slate-500/20',
};

const badge = 'inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-semibold ring-1 ring-inset';
const label = 'mb-1.5 block text-[13px] font-semibold text-ink';
const MEMBER_PREVIEW = 4;
// Beyond this many places the seat row would wrap into a wall; use a bar.
const MAX_SEATS_DRAWN = 40;

/**
 * Capacity drawn as seats: one per place, filled in brand blue. A cohort is a
 * fixed number of places, and seats read faster than a percentage bar.
 */
const SeatRow: React.FC<{ taken: number; capacity: number; muted?: boolean }> = ({ taken, capacity, muted }) => {
  const full = taken >= capacity;
  const fill = muted ? 'bg-slate-400' : full ? 'bg-emerald-600' : 'bg-brand';
  const summary = `${taken} / ${capacity} o‘rin band`;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[13px] font-semibold text-ink">
          <span className="tabular-nums">{taken}</span>
          <span className="text-slate-400"> / {capacity}</span> o‘rin
        </span>
        <span className={`text-[12px] font-medium ${full ? 'text-emerald-700' : 'text-slate-500'}`}>
          {taken > capacity ? `${taken - capacity} ta ortiqcha` : full ? 'To‘ldi' : `${capacity - taken} ta bo‘sh`}
        </span>
      </div>
      {capacity <= MAX_SEATS_DRAWN ? (
        <div role="img" aria-label={summary} className="mt-2 flex flex-wrap gap-1">
          {Array.from({ length: Math.max(capacity, taken) }, (_, i) => (
            <span
              key={i}
              className={`h-2.5 w-2.5 rounded-[3px] transition-colors duration-300 ${
                i >= capacity ? 'bg-danger' : i < taken ? fill : 'bg-line'
              }`}
            />
          ))}
        </div>
      ) : (
        <div role="img" aria-label={summary} className="mt-2 h-2.5 overflow-hidden rounded-full bg-line">
          <div className={`h-full ${fill}`} style={{ width: `${Math.min(100, (taken / capacity) * 100)}%` }} />
        </div>
      )}
    </div>
  );
};

/** Modal title in the shell's style: an icon chip and the heading. */
const ModalTitle: React.FC<{ icon: React.ReactNode; children: React.ReactNode }> = ({ icon, children }) => (
  <span className="font-display inline-flex min-w-0 items-center gap-2.5 text-[15px] font-bold text-ink">
    <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg bg-brand-tint text-brand">{icon}</span>
    <span className="truncate">{children}</span>
  </span>
);

export const GroupsPage: React.FC = () => {
  const { user, role } = useAuth();
  const centralData = useCentralData();
  const students = centralData?.students || [];
  const employees = centralData?.employees || [];
  const contracts = centralData?.contracts || [];

  /**
   * A group member is worth seeing as a person with a phone and an outstanding
   * balance, not just a name - the card is where a consultant decides who to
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

  // Restoring and permanent deletion are for ADMIN and DIRECTOR (enforced by RLS).
  const isManagementRole = role === 'ADMIN' || role === 'DIRECTOR';
  // ACCOUNTANT sees every group, the archive included, and changes none.
  const canEdit = useCanEdit();
  const canSeeArchive = isManagementRole || !canEdit;

  const [groups, setGroups] = useState<StudentGroup[]>([]);

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [showArchived, setShowArchived] = useState<boolean>(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [assigningGroup, setAssigningGroup] = useState<StudentGroup | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [studentQuery, setStudentQuery] = useState('');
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
   * own members as its consultant. Consultants sort first - the field is
   * "Mas'ul Konsultant" - with the other staff roles after them.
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
   * still holds the old value - so the group would be saved against a name the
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

  // Writes only the groups that changed. Rewriting every row also touched
  // archived groups, which RLS lets only managers modify.
  const saveGroups = (newGroups: StudentGroup[]) => {
    if (!canEdit) return;
    const before = new Map(groups.map((g) => [g.id, JSON.stringify(g)]));
    const removed = groups.filter((g) => !newGroups.some((n) => n.id === g.id));
    setGroups(newGroups);
    newGroups.filter((g) => before.get(g.id) !== JSON.stringify(g)).forEach((g) => upsertRow('groups', g));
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
      notes: notes || '',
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
  };

  // Archiving is allowed for all staff.
  const handleArchiveGroup = (groupId: string, groupNameStr: string) => {
    if (!confirm(`"${groupNameStr}" guruhini arxivga ko‘chirasizmi? Uni faqat Admin yoki Rahbar qaytara oladi.`)) return;

    saveGroups(groups.map((g) => (g.id === groupId ? { ...g, status: 'Arxivlangan' as const } : g)));
    if (viewDetailGroup && viewDetailGroup.id === groupId) {
      setViewDetailGroup(null);
    }
  };

  const handleRestoreGroup = (groupId: string) => {
    if (!isManagementRole) return;
    saveGroups(groups.map((g) => (g.id === groupId ? { ...g, status: 'Faol' as const } : g)));
  };

  const handlePermanentDelete = (groupId: string, groupNameStr: string) => {
    if (!isManagementRole) return;
    if (!confirm(`"${groupNameStr}" guruhi butunlay o‘chiriladi. Buni ortga qaytarib bo‘lmaydi. Davom etasizmi?`)) return;
    saveGroups(groups.filter((g) => g.id !== groupId));
  };

  const closeAssign = () => {
    setAssigningGroup(null);
    setSelectedStudentId('');
    setStudentQuery('');
  };

  const handleAddStudentToGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assigningGroup || !selectedStudentId) return;

    if (assigningGroup.student_ids.includes(selectedStudentId)) {
      alert('Ushbu talaba allaqachon ushbu guruhga biriktirilgan!');
      return;
    }

    saveGroups(
      groups.map((g) => (g.id === assigningGroup.id ? { ...g, student_ids: [...g.student_ids, selectedStudentId] } : g))
    );
    closeAssign();
  };

  const handleRemoveStudentFromGroup = (groupId: string, studentId: string) => {
    if (!confirm('Talabani guruhdan chiqarasizmi?')) return;

    saveGroups(
      groups.map((g) => (g.id === groupId ? { ...g, student_ids: g.student_ids.filter((id) => id !== studentId) } : g))
    );
    if (viewDetailGroup && viewDetailGroup.id === groupId) {
      setViewDetailGroup({
        ...viewDetailGroup,
        student_ids: viewDetailGroup.student_ids.filter((id) => id !== studentId),
      });
    }
  };

  const activeGroups = groups.filter((g) => g.status !== 'Arxivlangan');
  const archivedCount = groups.length - activeGroups.length;

  // Only managers can open the archive.
  const actualShowArchived = canSeeArchive && showArchived;

  // Categories are free text, so the filter offers the ones actually in use.
  const categories = Array.from(new Set(activeGroups.map((g) => g.category).filter(Boolean))).sort();

  const query = searchTerm.trim().toLowerCase();
  const filteredGroups = groups.filter((g) => {
    if (actualShowArchived) return g.status === 'Arxivlangan';
    if (g.status === 'Arxivlangan') return false;

    const matchesCat = categoryFilter === 'ALL' || g.category === categoryFilter;
    const matchesSearch = `${g.name} ${g.category} ${g.target_university} ${g.intake_season} ${g.consultant_name}`
      .toLowerCase()
      .includes(query);
    return matchesCat && matchesSearch;
  });

  const freshGroups = useFreshIds(groups.map((g) => g.id));

  const memberRow = (s: any, groupId: string, removable: boolean, compact: boolean) => {
    const info = memberDetails(s.id);

    // The detail view shows everything in full, wrapping rather than truncating.
    if (!compact) {
      const facts = [info.phone || 'Telefon kiritilmagan', s.program, s.desired_university].filter(Boolean);
      return (
        <li key={s.id} className="flex items-start gap-3 py-3">
          <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-full bg-brand-tint text-[12px] font-bold text-brand">
            {initials(s.full_name)}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <div className="min-w-0">
              <p className="break-words text-[14px] font-semibold text-ink">{s.full_name}</p>
              <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-slate-500">
                {facts.map((f, i) => (
                  <li key={i} className="break-words">{f}</li>
                ))}
              </ul>
            </div>
            <div className="flex-shrink-0 text-[13px] tabular-nums sm:text-right">
              {!info.hasContract ? (
                <p className="font-semibold text-slate-400">Shartnoma yo‘q</p>
              ) : (
                <>
                  <p className={`font-semibold ${info.remaining > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                    {info.remaining > 0 ? `Qarz ${formatCurrency(info.remaining)}` : 'To‘liq to‘langan'}
                  </p>
                  <p className="text-slate-500">To‘landi {formatCurrency(info.paid)}</p>
                </>
              )}
            </div>
          </div>
          {removable && (
            <button
              type="button"
              onClick={() => handleRemoveStudentFromGroup(groupId, s.id)}
              className={`${ui.iconButton} -mr-1.5 h-8 w-8 flex-shrink-0 hover:text-danger`}
              aria-label={`${s.full_name}ni guruhdan chiqarish`}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </li>
      );
    }

    return (
      <li key={s.id} className="flex items-center gap-3 py-2">
        <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-full bg-brand-tint text-[11px] font-bold text-brand">
          {initials(s.full_name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold text-ink">{s.full_name}</p>
          <p className="truncate text-[12px] text-slate-500">
            {info.phone || 'Telefon kiritilmagan'}
          </p>
        </div>
        <span
          className={`flex-shrink-0 text-right text-[12px] font-semibold tabular-nums ${
            !info.hasContract ? 'text-slate-400' : info.remaining > 0 ? 'text-amber-700' : 'text-emerald-700'
          }`}
        >
          {!info.hasContract
            ? 'Shartnoma yo‘q'
            : info.remaining > 0
              ? `Qarz ${formatCurrency(info.remaining)}`
              : 'To‘langan'}
        </span>
        {removable && (
          <button
            type="button"
            onClick={() => handleRemoveStudentFromGroup(groupId, s.id)}
            className={`${ui.iconButton} -mr-1.5 h-8 w-8 flex-shrink-0 hover:text-danger`}
            aria-label={`${s.full_name}ni guruhdan chiqarish`}
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </li>
    );
  };

  const assignCandidates = assigningGroup
    ? students
        .filter((s: any) => !assigningGroup.student_ids.includes(s.id))
        .filter((s: any) =>
          `${s.full_name} ${s.phone || ''} ${s.program || ''}`.toLowerCase().includes(studentQuery.trim().toLowerCase())
        )
    : [];

  return (
    <div className={`${ui.page} space-y-6`}>
      <PageHeader
        shellLook
        icon={<Users className="h-4 w-4" />}
        eyebrow="Talabalar"
        title={actualShowArchived ? 'Arxivlangan guruhlar' : 'Guruhlar'}
        description={
          actualShowArchived
            ? 'Arxivga ko‘chirilgan guruhlar. Qaytarilgan guruh yana faol ro‘yxatda ko‘rinadi.'
            : 'Qabul mavsumi bo‘yicha talaba guruhlari: kim qaysi guruhda, nechta o‘rin bo‘sh va kimda qarz qolgan.'
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canSeeArchive && (
              <button
                type="button"
                onClick={() => setShowArchived(!showArchived)}
                aria-pressed={showArchived}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl px-3.5 text-[14px] font-semibold text-white ring-1 ring-inset ring-white/30 transition-colors hover:bg-white/10 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
              >
                {showArchived ? <ArrowLeft className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
                {showArchived ? 'Faol guruhlar' : `Arxiv (${archivedCount})`}
              </button>
            )}
            {canEdit && !actualShowArchived && (
              <button type="button" onClick={() => setIsAddModalOpen(true)} className={ui.bannerButton}>
                <Plus className="h-4 w-4" />
                Yangi guruh
              </button>
            )}
          </div>
        }
      />

      {!actualShowArchived && activeGroups.length > 0 && (
        <div className="space-y-3">
          <label className="relative block sm:max-w-md">
            <span className="sr-only">Guruhlarni qidirish</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Nom, universitet, mavsum yoki mas’ul"
              className={`${ui.input} pl-9`}
            />
          </label>
          <div role="group" aria-label="Toifa bo‘yicha saralash" className="flex flex-wrap gap-1.5">
            {['ALL', ...categories].map((cat) => {
              const active = categoryFilter === cat;
              const count = cat === 'ALL' ? activeGroups.length : activeGroups.filter((g) => g.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  aria-pressed={active}
                  className={`inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3 text-[13px] font-semibold transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/20 active:scale-[0.97] ${
                    active
                      ? 'bg-ink text-white'
                      : 'bg-white text-slate-600 ring-1 ring-inset ring-line-strong hover:text-ink hover:ring-brand'
                  }`}
                >
                  {cat === 'ALL' ? 'Barchasi' : cat}
                  <span className={`tabular-nums ${active ? 'text-white/60' : 'text-slate-400'}`}>{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {filteredGroups.length === 0 ? (
        <div key={`empty-${actualShowArchived}`} className={`${ui.card} de-swap flex flex-col items-center px-6 py-14 text-center`}>
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-tint text-brand">
            {actualShowArchived ? <Archive className="h-6 w-6" /> : <Users className="h-6 w-6" />}
          </span>
          <h3 className="mt-4 text-[16px] font-bold text-ink">
            {actualShowArchived
              ? 'Arxiv bo‘sh'
              : activeGroups.length === 0
                ? 'Hali guruh yo‘q'
                : 'Hech narsa topilmadi'}
          </h3>
          <p className="mt-1 max-w-sm text-[14px] text-slate-500">
            {actualShowArchived
              ? 'Arxivga ko‘chirilgan guruhlar shu yerda saqlanadi.'
              : activeGroups.length === 0
                ? 'Birinchi guruhni yarating va unga talabalarni biriktiring.'
                : 'Qidiruv yoki toifani o‘zgartirib ko‘ring.'}
          </p>
          {canEdit && !actualShowArchived && activeGroups.length === 0 && (
            <button type="button" onClick={() => setIsAddModalOpen(true)} className={`${ui.primaryButton} mt-5`}>
              <FolderPlus className="h-4 w-4" />
              Yangi guruh
            </button>
          )}
        </div>
      ) : (
        <div key={`${actualShowArchived}-${categoryFilter}`} className="de-swap grid grid-cols-1 gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {filteredGroups.map((group) => {
            const members = students.filter((s: any) => group.student_ids.includes(s.id));
            const isArchived = group.status === 'Arxivlangan';
            const capacity = group.max_capacity || 15;

            return (
              <article key={group.id} className={`${ui.card} flex flex-col ${isArchived ? 'bg-panel' : ''} ${freshGroups.has(group.id) ? 'de-enter' : ''}`}>
                <div className="flex items-start justify-between gap-3 px-5 pt-5">
                  <div className="min-w-0">
                    <p className="text-[12px] font-semibold text-brand">{group.category}</p>
                    <h3 className="mt-1 text-[17px] font-bold leading-snug text-ink">{group.name}</h3>
                  </div>
                  <span className={`${badge} ${STATUS_BADGE[group.status] || STATUS_BADGE.Faol} flex-shrink-0`}>
                    {group.status}
                  </span>
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 px-5 text-[13px]">
                  <div className="min-w-0">
                    <dt className="text-slate-500">Qabul mavsumi</dt>
                    <dd className="mt-0.5 truncate font-semibold text-ink">{group.intake_season}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-slate-500">Mas’ul</dt>
                    <dd className="mt-0.5 truncate font-semibold text-ink">{group.consultant_name}</dd>
                  </div>
                  <div className="col-span-2 min-w-0">
                    <dt className="text-slate-500">Mo‘ljal universitet</dt>
                    <dd className="mt-0.5 truncate font-semibold text-ink">{group.target_university}</dd>
                  </div>
                </dl>

                <div className="mx-5 mt-4 border-t border-line-soft pt-4">
                  <SeatRow taken={group.student_ids.length} capacity={capacity} muted={isArchived} />
                </div>

                <div className="mx-5 mt-4 flex-1">
                  {members.length > 0 ? (
                    <ul className="divide-y divide-line-soft">
                      {members.slice(0, MEMBER_PREVIEW).map((s: any) => memberRow(s, group.id, false, true))}
                    </ul>
                  ) : (
                    <p className="rounded-xl bg-canvas px-3.5 py-3 text-[13px] text-slate-500">
                      Hali talaba biriktirilmagan.
                    </p>
                  )}
                  {members.length > MEMBER_PREVIEW && (
                    <button
                      type="button"
                      onClick={() => setViewDetailGroup(group)}
                      className="mt-1 cursor-pointer text-[13px] font-semibold text-brand hover:underline"
                    >
                      Yana {members.length - MEMBER_PREVIEW} ta talaba
                    </button>
                  )}
                </div>

                <div className="mt-5 flex items-center gap-2 border-t border-line-soft px-5 py-4">
                  {!canEdit ? (
                    <button type="button" onClick={() => setViewDetailGroup(group)} className={`${ui.secondaryButton} h-10 flex-1`}>
                      Batafsil
                    </button>
                  ) : isArchived ? (
                    <>
                      <button type="button" onClick={() => handleRestoreGroup(group.id)} className={`${ui.primaryButton} flex-1`}>
                        <RotateCcw className="h-4 w-4" />
                        Qaytarish
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePermanentDelete(group.id, group.name)}
                        className={`${ui.secondaryButton} h-10 hover:border-danger hover:text-danger`}
                      >
                        <Trash2 className="h-4 w-4" />
                        O‘chirish
                      </button>
                    </>
                  ) : (
                    <>
                      <button type="button" onClick={() => setAssigningGroup(group)} className={`${ui.primaryButton} flex-1`}>
                        <UserPlus className="h-4 w-4" />
                        Talaba qo‘shish
                      </button>
                      <button type="button" onClick={() => setViewDetailGroup(group)} className={`${ui.secondaryButton} h-10`}>
                        Batafsil
                      </button>
                      <button
                        type="button"
                        onClick={() => handleArchiveGroup(group.id, group.name)}
                        className={`${ui.iconButton} h-10 w-10`}
                        aria-label={`${group.name} guruhini arxivga ko‘chirish`}
                        title="Arxivga ko‘chirish"
                      >
                        <Archive className="h-4 w-4" />
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* New group */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title={<ModalTitle icon={<FolderPlus className="h-4 w-4" />}>Yangi guruh</ModalTitle>}
        maxWidth="lg"
      >
        <form onSubmit={handleCreateGroup} className="font-display space-y-4 text-ink">
          <div>
            <label htmlFor="grp-name" className={label}>Guruh nomi</label>
            <input
              id="grp-name"
              type="text"
              required
              placeholder="Masalan: Seul til kursi, sentyabr 2026"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className={ui.input}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="grp-category" className={label}>Toifa</label>
              <input
                id="grp-category"
                type="text"
                required
                list="grp-category-options"
                placeholder="TIL KURSI, BAKALAVRIAT…"
                value={groupCategory}
                onChange={(e) => setGroupCategory(e.target.value)}
                className={ui.input}
              />
              <datalist id="grp-category-options">
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            <div>
              <label htmlFor="grp-season" className={label}>Qabul mavsumi</label>
              <input
                id="grp-season"
                type="text"
                required
                placeholder="Kuz 2026 (Sentyabr)"
                value={intakeSeason}
                onChange={(e) => setIntakeSeason(e.target.value)}
                className={ui.input}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="grp-uni" className={label}>Mo‘ljal universitet</label>
              <input
                id="grp-uni"
                type="text"
                placeholder="Hanyang, Sejong"
                value={targetUni}
                onChange={(e) => setTargetUni(e.target.value)}
                className={ui.input}
              />
            </div>
            <div>
              <label htmlFor="grp-owner" className={label}>Mas’ul xodim</label>
              <select
                id="grp-owner"
                value={selectedConsultant}
                onChange={(e) => setConsultantName(e.target.value)}
                className={ui.input}
              >
                {assignableStaff.map((emp: any) => (
                  <option key={emp.id} value={emp.full_name}>
                    {emp.full_name} ({emp.role})
                  </option>
                ))}
                {assignableStaff.length === 0 && <option value="">Xodim topilmadi</option>}
              </select>
            </div>
          </div>

          <div className="sm:w-1/2 sm:pr-2">
            <label htmlFor="grp-capacity" className={label}>O‘rinlar soni</label>
            <input
              id="grp-capacity"
              type="number"
              inputMode="numeric"
              min={1}
              max={100}
              required
              value={maxCapacity}
              onChange={(e) => setMaxCapacity(e.target.value.replace(/\D/g, '').slice(0, 3))}
              className={ui.input}
            />
          </div>

          <div>
            <label htmlFor="grp-notes" className={label}>
              Izoh <span className="font-normal text-slate-400">(ixtiyoriy)</span>
            </label>
            <textarea
              id="grp-notes"
              rows={2}
              placeholder="Masalan: depozit va viza hujjatlari tayyorlanmoqda"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={`${ui.input} h-auto py-2.5`}
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-line-soft pt-4">
            <button type="button" onClick={() => setIsAddModalOpen(false)} className={`${ui.secondaryButton} h-10`}>
              Bekor qilish
            </button>
            <button type="submit" className={ui.primaryButton}>
              Guruhni yaratish
            </button>
          </div>
        </form>
      </Modal>

      {/* Assign a student */}
      {assigningGroup && (
        <Modal
          isOpen={!!assigningGroup}
          onClose={closeAssign}
          title={<ModalTitle icon={<UserPlus className="h-4 w-4" />}>Talaba qo‘shish</ModalTitle>}
          maxWidth="lg"
        >
          <form onSubmit={handleAddStudentToGroup} className="font-display space-y-4 text-ink">
            <p className="text-[14px] text-slate-500">
              Guruh: <span className="font-semibold text-ink">{assigningGroup.name}</span>
            </p>
            <SeatRow taken={assigningGroup.student_ids.length} capacity={assigningGroup.max_capacity || 15} />

            <label className="relative block">
              <span className="sr-only">Talabani qidirish</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                autoFocus
                value={studentQuery}
                onChange={(e) => setStudentQuery(e.target.value)}
                placeholder="Ism, telefon yoki dastur"
                className={`${ui.input} pl-9`}
              />
            </label>

            <div role="radiogroup" aria-label="Talaba" className="max-h-72 overflow-y-auto rounded-xl ring-1 ring-inset ring-line">
              {assignCandidates.length === 0 ? (
                <p className="px-4 py-8 text-center text-[13px] text-slate-500">
                  {studentQuery ? 'Bu qidiruvga mos talaba yo‘q.' : 'Qo‘shish uchun boshqa talaba yo‘q.'}
                </p>
              ) : (
                assignCandidates.map((s: any) => {
                  const picked = selectedStudentId === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      role="radio"
                      aria-checked={picked}
                      onClick={() => setSelectedStudentId(s.id)}
                      className={`flex w-full cursor-pointer items-center gap-3 border-b border-line-soft px-4 py-2.5 text-left last:border-b-0 focus:outline-none focus-visible:bg-canvas ${
                        picked ? 'bg-brand-tint' : 'hover:bg-canvas'
                      }`}
                    >
                      <span
                        className={`grid h-8 w-8 flex-shrink-0 place-items-center rounded-full text-[11px] font-bold ${
                          picked ? 'bg-brand text-white' : 'bg-brand-tint text-brand'
                        }`}
                      >
                        {initials(s.full_name)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[14px] font-semibold">{s.full_name}</span>
                        <span className="block truncate text-[12px] text-slate-500">
                          {[s.phone, s.program, s.desired_university].filter(Boolean).join(', ') || 'Ma’lumot kiritilmagan'}
                        </span>
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-line-soft pt-4">
              <button type="button" onClick={closeAssign} className={`${ui.secondaryButton} h-10`}>
                Bekor qilish
              </button>
              <button type="submit" disabled={!selectedStudentId} className={ui.primaryButton}>
                <UserPlus className="h-4 w-4" />
                Guruhga qo‘shish
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Group details */}
      {viewDetailGroup && (
        <Modal
          isOpen={!!viewDetailGroup}
          onClose={() => setViewDetailGroup(null)}
          title={<ModalTitle icon={<Info className="h-4 w-4" />}>{viewDetailGroup.name}</ModalTitle>}
          maxWidth="2xl"
        >
          <div className="font-display space-y-5 text-ink">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-semibold text-brand">{viewDetailGroup.category}</span>
              <span className={`${badge} ${STATUS_BADGE[viewDetailGroup.status] || STATUS_BADGE.Faol}`}>
                {viewDetailGroup.status}
              </span>
            </div>

            <dl className="grid grid-cols-1 gap-3 text-[13px] sm:grid-cols-3">
              <div>
                <dt className="text-slate-500">Qabul mavsumi</dt>
                <dd className="mt-0.5 font-semibold">{viewDetailGroup.intake_season}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Mas’ul</dt>
                <dd className="mt-0.5 font-semibold">{viewDetailGroup.consultant_name}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Mo‘ljal universitet</dt>
                <dd className="mt-0.5 font-semibold">{viewDetailGroup.target_university}</dd>
              </div>
            </dl>

            {viewDetailGroup.notes && (
              <p className="rounded-xl bg-canvas px-4 py-3 text-[14px] leading-relaxed text-slate-700">
                {viewDetailGroup.notes}
              </p>
            )}

            <SeatRow
              taken={viewDetailGroup.student_ids.length}
              capacity={viewDetailGroup.max_capacity || 15}
              muted={viewDetailGroup.status === 'Arxivlangan'}
            />

            <section>
              <div className="flex items-center justify-between gap-3 border-b border-line-soft pb-3">
                <h4 className="text-[15px] font-bold">
                  A’zolar <span className="font-semibold text-slate-400">{viewDetailGroup.student_ids.length}</span>
                </h4>
                {canEdit && viewDetailGroup.status !== 'Arxivlangan' && (
                  <button
                    type="button"
                    onClick={() => {
                      setAssigningGroup(viewDetailGroup);
                      setViewDetailGroup(null);
                    }}
                    className={ui.secondaryButton}
                  >
                    <UserPlus className="h-4 w-4" />
                    Talaba qo‘shish
                  </button>
                )}
              </div>

              {viewDetailGroup.student_ids.length > 0 ? (
                <ul className="divide-y divide-line-soft">
                  {students
                    .filter((s: any) => viewDetailGroup.student_ids.includes(s.id))
                    .map((s: any) =>
                      memberRow(s, viewDetailGroup.id, canEdit && viewDetailGroup.status !== 'Arxivlangan', false)
                    )}
                </ul>
              ) : (
                <p className="py-6 text-center text-[14px] text-slate-500">Bu guruhga hali talaba biriktirilmagan.</p>
              )}
            </section>
          </div>
        </Modal>
      )}
    </div>
  );
};
