import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Lead, LeadStatus, SYSTEM_LEAD_STATUSES } from '../../types';
import { getLeadStatusBadgeColor } from '../../utils/formatters';
import {
  migrateLocalStores,
  fetchKanbanColumns,
  addKanbanColumn,
  renameKanbanColumn,
  deleteKanbanColumn,
  saveKanbanColumnOrder,
} from '../../lib/cloudSync';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Columns3,
  Eye,
  GraduationCap,
  GripVertical,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { MONTHS } from '../common/DateTimePicker';
import { DynamicColumnModal } from './DynamicColumnModal';
import { ConvertLeadModal } from './ConvertLeadModal';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import { initials, ui } from '../layout/admin/adminUi';
import { useFreshIds } from '../../hooks/useFreshIds';
import { ConvertLeadResult, useCentralDataContext } from '../../contexts/CentralDataContext';
import { useAuth } from '../../contexts/AuthContext';
import { useCanEdit } from '../../hooks/useCanEdit';

interface KanbanBoardProps {
  leads?: Lead[];
  onUpdateStatus: (leadId: string, newStatus: LeadStatus) => void;
  onConvertToStudent: (
    leadId: string,
    customUsername?: string,
    customPassword?: string,
    customContractAmount?: number,
    email?: string,
    tariffName?: string
  ) => Promise<ConvertLeadResult | undefined> | undefined;
  onOpenLeadModal: (lead?: Lead) => void;
  onDeleteLead?: (lead: Lead) => void;
}

const SOURCE_FILTERS = [
  { value: 'ALL', label: 'Barcha manbalar' },
  { value: 'Website', label: 'Website / So‘rovnoma' },
  { value: 'Instagram', label: 'Instagram' },
  { value: 'Telegram', label: 'Telegram' },
  { value: 'Call Center', label: 'Call Center' },
  { value: 'Referral', label: 'Tavsiya (Referral)' },
  { value: 'Other', label: 'Boshqa' },
];

/** The dot colour of a stage, taken from its badge colour. */
const stageDot = (status: string) => {
  const badge = getLeadStatusBadgeColor(status as LeadStatus);
  const m = badge.match(/bg-([a-z]+)-100/);
  return m ? `bg-${m[1]}-500` : 'bg-slate-400';
};
// Tailwind only ships classes it can see in source; list the dot colours.
// bg-blue-500 bg-indigo-500 bg-sky-500 bg-amber-500 bg-purple-500 bg-teal-500
// bg-cyan-500 bg-emerald-500 bg-red-500 bg-orange-500 bg-slate-400

const DAY_MS = 24 * 60 * 60 * 1000;
/** Days without an update before an open lead's card turns red. */
const STALE_AFTER_DAYS = 3;
/** Finished leads need no follow-up, so they never read as neglected. */
const CLOSED_STATUSES = ['Talabaga Aylantirildi', 'Rad Etildi'];
/** Insert and first save can differ by moments; that is not an update. */
const SAME_MOMENT_MS = 60 * 1000;

const pad2 = (n: number) => String(n).padStart(2, '0');
const startOfDay = (t: number) => {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

/** "Bugun, 14:20", "Kecha, 09:05", "3-noyabr, 14:20", "3-noyabr 2025". */
const formatLeadDate = (t: number, now: number) => {
  const d = new Date(t);
  const time = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  const dayDiff = Math.round((startOfDay(now) - startOfDay(t)) / DAY_MS);
  if (dayDiff === 0) return `Bugun, ${time}`;
  if (dayDiff === 1) return `Kecha, ${time}`;
  const date = `${d.getDate()}-${MONTHS[d.getMonth()]}`;
  return d.getFullYear() === new Date(now).getFullYear() ? `${date}, ${time}` : `${date} ${d.getFullYear()}`;
};

/** Full date for the tooltip, whatever the card itself shows. */
const formatFullDate = (t: number) => {
  const d = new Date(t);
  return `${d.getDate()}-${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

/** "hozirgina", "5 daqiqa oldin", "3 soat oldin", "12 kun oldin". */
const formatAgo = (t: number, now: number) => {
  const mins = Math.max(0, Math.floor((now - t) / 60000));
  if (mins < 1) return 'hozirgina';
  if (mins < 60) return `${mins} daqiqa oldin`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} soat oldin`;
  return `${Math.floor(hours / 24)} kun oldin`;
};

/**
 * When the lead arrived and when anyone last touched it. The second line turns
 * red once an open lead has gone untouched for STALE_AFTER_DAYS, so a neglected
 * one stands out while scanning a column.
 */
const LeadDates: React.FC<{ lead: Lead; now: number }> = ({ lead, now }) => {
  const created = new Date(lead.created_at).getTime();
  const updated = new Date(lead.updated_at).getTime();
  const hasCreated = !Number.isNaN(created);
  const hasUpdated = !Number.isNaN(updated);
  if (!hasCreated && !hasUpdated) return null;

  const touched = hasUpdated && (!hasCreated || updated - created > SAME_MOMENT_MS);
  const lastActivity = touched ? updated : created;
  const idleDays = (now - lastActivity) / DAY_MS;
  const isOpen = !CLOSED_STATUSES.includes(lead.status);
  const needsAttention = isOpen && idleDays >= STALE_AFTER_DAYS;
  const tone = needsAttention ? 'font-semibold text-danger' : 'text-slate-500';
  // A brand-new lead has nothing to report yet; say so only once it matters.
  const showUpdateRow = touched || needsAttention;

  return (
    <dl className="mt-3 space-y-1 text-[12px]">
      {hasCreated && (
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-slate-400">Qo‘shildi</dt>
          <dd className="text-slate-500 tabular-nums" title={formatFullDate(created)}>
            <time dateTime={lead.created_at}>{formatLeadDate(created, now)}</time>
          </dd>
        </div>
      )}
      {showUpdateRow && (
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-slate-400">Yangilandi</dt>
          <dd className={`inline-flex items-center gap-1 tabular-nums ${tone}`} title={formatFullDate(lastActivity)}>
            {needsAttention && <Clock className="h-3 w-3 flex-shrink-0 self-center" aria-hidden="true" />}
            {touched ? <time dateTime={lead.updated_at}>{formatAgo(updated, now)}</time> : 'hali yo‘q'}
          </dd>
        </div>
      )}
    </dl>
  );
};

/**
 * A lead belongs to the column whose name is exactly its status. The database
 * guarantees an exact match (leads.status references kanban_columns.name); the
 * old loose match would also have put "Yangi Murojaat" leads into any custom
 * column whose name contains "yangi".
 */
const inColumn = (lead: Lead, column: string) => !!lead && lead.status === column;

const MAX_COLUMN_NAME = 40;
const isSystemColumn = (name: string) => SYSTEM_LEAD_STATUSES.includes(name);

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  leads = [],
  onUpdateStatus,
  onConvertToStudent,
  onOpenLeadModal,
  onDeleteLead,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [dbColumns, setColumns] = useState<string[]>([]);
  const [columnsLoaded, setColumnsLoaded] = useState(false);
  const { applyLeadStatusRename, logActivity } = useCentralDataContext();
  const { user } = useAuth();
  const actor = user?.full_name || 'Xodim';
  // ACCOUNTANT sees the board as is: no new leads or columns, no moving,
  // converting or deleting. A card opens the lead read-only.
  const canEdit = useCanEdit();

  const safeLeads = Array.isArray(leads) ? leads : [];

  // One clock for every card, so "5 daqiqa oldin" keeps moving on an open board.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60 * 1000);
    return () => window.clearInterval(id);
  }, []);

  // A lead whose status has no column (only possible for a moment, while a
  // rename from another device is still arriving) gets a column of its own so
  // it never goes invisible. Derived, not stored: once the leads catch up the
  // extra column disappears by itself.
  const columns = useMemo(() => {
    if (!columnsLoaded) return dbColumns;
    const known = new Set(dbColumns);
    const orphans: string[] = [];
    safeLeads.forEach((l) => {
      if (l?.status && !known.has(l.status)) {
        known.add(l.status);
        orphans.push(l.status);
      }
    });
    return orphans.length ? [...dbColumns, ...orphans] : dbColumns;
  }, [dbColumns, safeLeads, columnsLoaded]);

  const reloadColumns = async () => {
    const fresh = await fetchKanbanColumns();
    if (fresh) setColumns(fresh);
  };

  // Load the shared column set once this browser's own copy has been uploaded.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await migrateLocalStores();
      const fresh = await fetchKanbanColumns();
      if (cancelled) return;
      if (fresh?.length) setColumns(fresh);
      setColumnsLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Live column changes from every device, this one included, straight from
  // the table. A reorder writes one row per column, so the refetch is
  // debounced into one read.
  useEffect(() => {
    if (!isSupabaseConfigured() || !supabase) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const channel = supabase
      .channel('kanban-columns-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'kanban_columns' }, () => {
        clearTimeout(timer);
        timer = setTimeout(reloadColumns, 300);
      })
      .subscribe();

    return () => {
      clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, []);

  const [isColumnModalOpen, setIsColumnModalOpen] = useState(false);
  const [renamingColumn, setRenamingColumn] = useState<string | null>(null);
  const [selectedLeadForConvert, setSelectedLeadForConvert] = useState<Lead | null>(null);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // The column menu closes on any click outside it.
  useEffect(() => {
    if (!menuFor) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuFor(null);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [menuFor]);

  const filteredLeads = safeLeads.filter((lead) => {
    if (!lead) return false;
    const matchesSearch =
      `${lead.first_name || ''} ${lead.last_name || ''} ${lead.phone || ''} ${lead.interested_program || ''}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase());

    const leadSrc = (lead.lead_source || '') as string;
    const matchesSource =
      sourceFilter === 'ALL' ||
      leadSrc === sourceFilter ||
      (sourceFilter === 'Website' && (leadSrc === 'Website' || leadSrc === 'So\'rovnoma' || leadSrc === 'Website / So‘rovnoma')) ||
      (sourceFilter === 'So\'rovnoma' && (leadSrc === 'Website' || leadSrc === 'So\'rovnoma'));

    return matchesSearch && matchesSource;
  });

  /** Returns an error message, or null when the name can be used. */
  const validateColumnName = (name: string, except?: string): string | null => {
    if (!name) return 'Ustun nomini kiriting.';
    if (name.length > MAX_COLUMN_NAME) return `Ustun nomi ${MAX_COLUMN_NAME} belgidan oshmasin.`;
    const lower = name.toLowerCase();
    if (columns.some((c) => c !== except && c.toLowerCase() === lower)) return `"${name}" ustuni allaqachon mavjud.`;
    return null;
  };

  const handleAddCustomColumn = async (colName: string): Promise<string | null> => {
    const trimmed = colName.trim();
    const invalid = validateColumnName(trimmed);
    if (invalid) return invalid;
    const err = await addKanbanColumn(trimmed, columns.length);
    if (err) return err;
    setColumns((prev) => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
    logActivity(actor, `Ustun qo‘shildi: ${trimmed}`, 'Kanban', trimmed, null, trimmed);
    return null;
  };

  /**
   * Removing a column.
   *
   * A lead only appears on the board if its status matches a column name, so
   * deleting a column that still holds leads would make them invisible rather
   * than deleting them - the exact failure that hid 32 leads earlier. The
   * column is therefore only removable once it is empty.
   *
   * Auto-discovery re-creates a column for any status found in the data, so a
   * column cannot be deleted out from under a lead even by another device.
   */
  const handleDeleteColumn = async (colName: string) => {
    if (isSystemColumn(colName)) {
      alert(`"${colName}" tizim bosqichi: uni o‘chirib bo‘lmaydi.`);
      return;
    }
    const held = safeLeads.filter((l) => l && l.status === colName).length;
    if (held > 0) {
      alert(
        `"${colName}" ustunida ${held} ta lid bor.\n\n` +
          'Avval ularni boshqa ustunga ko‘chiring, keyin ustunni o‘chiring.'
      );
      return;
    }
    if (columns.length <= 1) {
      alert('Kamida bitta ustun qolishi kerak.');
      return;
    }
    if (!confirm(`"${colName}" ustuni o‘chirilsinmi?`)) return;
    const err = await deleteKanbanColumn(colName);
    if (err) {
      alert(err);
      reloadColumns();
      return;
    }
    setColumns((prev) => prev.filter((c) => c !== colName));
    logActivity(actor, `Ustun o‘chirildi: ${colName}`, 'Kanban', colName, colName, null);
  };

  /**
   * Renaming a column moves its leads with it. That happens in the database
   * (ON UPDATE CASCADE on leads.status) in the same statement, so no lead is
   * ever left on a name that no longer exists; here only the local copies
   * are brought in line.
   */
  const handleRenameColumn = async (oldName: string, newName: string): Promise<string | null> => {
    const trimmed = newName.trim();
    if (trimmed === oldName) return null;
    if (isSystemColumn(oldName)) return `"${oldName}" tizim bosqichi: uning nomini o‘zgartirib bo‘lmaydi.`;
    const invalid = validateColumnName(trimmed, oldName);
    if (invalid) return invalid;
    const err = await renameKanbanColumn(oldName, trimmed);
    if (err) return err;
    setColumns((prev) => prev.map((c) => (c === oldName ? trimmed : c)));
    applyLeadStatusRename(oldName, trimmed);
    const moved = safeLeads.filter((l) => l?.status === oldName).length;
    logActivity(actor, `Ustun nomi o‘zgartirildi: ${oldName} → ${trimmed} (${moved} ta lid)`, 'Kanban', trimmed, oldName, trimmed);
    return null;
  };

  /**
   * Column reordering. Only the order changes: names stay as they are, so the
   * status each lead matches on is untouched and no lead data moves.
   * The new order is written to kanban_columns, and realtime carries it to
   * every other device.
   */
  const [draggedCol, setDraggedCol] = useState<number | null>(null);
  const [dragOverCol, setDragOverCol] = useState<number | null>(null);

  const commitOrder = async (next: string[]) => {
    setColumns(next);
    const err = await saveKanbanColumnOrder(next);
    if (err) {
      alert(`Ustunlar tartibi saqlanmadi: ${err}`);
      reloadColumns();
    }
  };

  const handleColumnDrop = (targetIndex: number) => {
    const from = draggedCol;
    setDraggedCol(null);
    setDragOverCol(null);
    if (!canEdit || from === null || from === targetIndex) return;
    const next = [...columns];
    const [moved] = next.splice(from, 1);
    next.splice(targetIndex, 0, moved);
    commitOrder(next);
  };

  /** Keyboard equivalent, so reordering is not drag-only. */
  const nudgeColumn = (colIndex: number, direction: -1 | 1) => {
    const target = colIndex + direction;
    if (target < 0 || target >= columns.length) return;
    const next = [...columns];
    [next[colIndex], next[target]] = [next[target], next[colIndex]];
    commitOrder(next);
  };

  const handleConfirmConvert = async (
    customUsername: string,
    customPassword: string,
    customContractAmount: number | undefined,
    email: string,
    tariffName: string
  ): Promise<ConvertLeadResult | undefined> => {
    if (!selectedLeadForConvert) return undefined;
    // The window stays open on its result step; it closes itself.
    return await onConvertToStudent(
      selectedLeadForConvert.id,
      customUsername,
      customPassword,
      customContractAmount,
      email,
      tariffName
    );
  };

  /**
   * Scrolls the board itself to a column. scrollIntoView() was used here, but
   * it also scrolls every ancestor - including the overflow-x-hidden <main> -
   * which shoved the whole page sideways and left a blank strip on the right.
   */
  const boardRef = useRef<HTMLDivElement>(null);
  const freshLeads = useFreshIds(safeLeads.map((l) => l?.id).filter(Boolean) as string[]);

  const scrollToColumn = (index: number) => {
    const board = boardRef.current;
    const col = document.getElementById(`kanban-col-${index}`);
    if (!board || !col) return;
    board.scrollTo({ left: col.offsetLeft - 4, behavior: 'smooth' });
    const top = board.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.6) {
      window.scrollTo({ top: window.scrollY + top - 96, behavior: 'smooth' });
    }
  };

  const pipeline = columns.map((col) => ({ col, count: safeLeads.filter((l) => inColumn(l, col)).length }));
  const pipelineTotal = Math.max(
    pipeline.reduce((sum, p) => sum + p.count, 0),
    1
  );

  const menuItem =
    'flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-ink hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent';

  return (
    <div className="flex h-full flex-col space-y-4">
      {/* Pipeline: where the leads are, stage by stage. Click to jump. */}
      {columns.length > 0 && (
        <section className={`${ui.card} p-4 sm:p-5`} aria-label="Lidlar bosqichlar bo‘yicha">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className={ui.cardTitle}>Sotuv bosqichlari</h3>
            <span className="text-[13px] text-slate-500 tabular-nums">{safeLeads.length} ta lid</span>
          </div>
          <div className="mt-3 flex h-2.5 overflow-hidden rounded-full bg-line-soft" aria-hidden="true">
            {pipeline.map((p) =>
              p.count > 0 ? (
                <span key={p.col} className={`${stageDot(p.col)} transition-[width] duration-500 ease-out`} style={{ width: `${(p.count / pipelineTotal) * 100}%` }} />
              ) : null
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {pipeline.map((p, i) => (
              <button
                key={p.col}
                type="button"
                onClick={() => scrollToColumn(i)}
                className="inline-flex h-8 cursor-pointer items-center gap-2 rounded-lg px-2.5 text-[13px] text-slate-600 ring-1 ring-inset ring-line transition-colors hover:text-ink hover:ring-brand focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/20"
              >
                <span className={`h-2 w-2 rounded-full ${stageDot(p.col)}`} />
                {p.col}
                <span className={`font-semibold tabular-nums ${p.count ? 'text-ink' : 'text-slate-400'}`}>{p.count}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Toolbar */}
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <label className="relative lg:w-80">
          <span className="sr-only">Lidlarni qidirish</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            placeholder="Ism, telefon yoki dastur"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`${ui.input} pl-9`}
          />
        </label>
        <label className="lg:w-56">
          <span className="sr-only">Manba bo‘yicha saralash</span>
          <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)} className={`${ui.input} cursor-pointer`}>
            {SOURCE_FILTERS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        {canEdit && (
        <div className="flex gap-2 lg:ml-auto">
          <button type="button" onClick={() => setIsColumnModalOpen(true)} className={`${ui.secondaryButton} h-10 flex-1 lg:flex-none`}>
            <Columns3 className="h-4 w-4" />
            Ustun qo‘shish
          </button>
          <button type="button" onClick={() => onOpenLeadModal()} className={`${ui.primaryButton} flex-1 lg:flex-none`}>
            <Plus className="h-4 w-4" />
            Yangi lid
          </button>
        </div>
        )}
      </div>

      {/* Board */}
      <div ref={boardRef} className="relative flex-1 overflow-x-auto pb-3">
        <div className="inline-flex min-w-full items-start gap-3">
          {columns.map((columnStatus, colIndex) => {
            const columnLeads = filteredLeads.filter((l) => inColumn(l, columnStatus));
            const isDragOver = dragOverCol === colIndex && draggedCol !== colIndex;

            return (
              <div
                id={`kanban-col-${colIndex}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (draggedCol !== null) setDragOverCol(colIndex);
                }}
                onDragLeave={() => setDragOverCol((c) => (c === colIndex ? null : c))}
                onDrop={(e) => {
                  e.preventDefault();
                  handleColumnDrop(colIndex);
                }}
                data-drag-over={isDragOver ? 'true' : undefined}
                key={columnStatus}
                className={`flex h-[calc(100dvh-9rem)] min-h-[26rem] w-72 flex-shrink-0 flex-col rounded-2xl p-2.5 transition-colors ${
                  isDragOver ? 'bg-brand-tint ring-2 ring-inset ring-brand/40' : 'bg-line-soft'
                } ${draggedCol === colIndex ? 'opacity-50' : ''}`}
              >
                {/* Column header - also the drag handle for reordering */}
                <div
                  draggable={canEdit}
                  onDragStart={(e) => {
                    setDraggedCol(colIndex);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragEnd={() => {
                    setDraggedCol(null);
                    setDragOverCol(null);
                  }}
                  title={canEdit ? 'Ustunni surib tartibini o‘zgartiring' : undefined}
                  className={`relative mb-2.5 flex items-center gap-2 px-1.5 pt-1 ${canEdit ? 'cursor-grab active:cursor-grabbing' : ''}`}
                >
                  {canEdit && <GripVertical className="h-4 w-4 flex-shrink-0 text-slate-400" aria-hidden="true" />}
                  <span className={`h-2.5 w-2.5 flex-shrink-0 rounded-full ${stageDot(columnStatus)}`} aria-hidden="true" />
                  <h3 className="min-w-0 flex-1 truncate text-[14px] font-bold text-ink">{columnStatus}</h3>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[12px] font-semibold text-slate-600 tabular-nums">
                    {columnLeads.length}
                  </span>
                  {canEdit && (
                  <div className="relative" ref={menuFor === columnStatus ? menuRef : undefined}>
                    <button
                      type="button"
                      onClick={() => setMenuFor(menuFor === columnStatus ? null : columnStatus)}
                      className={`${ui.iconButton} h-8 w-8 hover:bg-white`}
                      aria-label={`${columnStatus} ustuni amallari`}
                      aria-expanded={menuFor === columnStatus}
                    >
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                    {menuFor === columnStatus && (
                      <div className="de-drop absolute right-0 top-9 z-20 w-56 rounded-xl border border-line bg-white p-1.5 shadow-[0_12px_32px_rgba(15,27,61,0.14)]">
                        <button
                          type="button"
                          className={menuItem}
                          disabled={isSystemColumn(columnStatus)}
                          title={isSystemColumn(columnStatus) ? 'Tizim bosqichi - nomi o‘zgarmaydi' : undefined}
                          onClick={() => {
                            setMenuFor(null);
                            setRenamingColumn(columnStatus);
                          }}
                        >
                          <Pencil className="h-4 w-4 text-slate-400" />
                          Nomini o‘zgartirish
                        </button>
                        <button
                          type="button"
                          className={menuItem}
                          disabled={colIndex === 0}
                          onClick={() => {
                            setMenuFor(null);
                            nudgeColumn(colIndex, -1);
                          }}
                        >
                          <ArrowLeft className="h-4 w-4 text-slate-400" />
                          Chapga surish
                        </button>
                        <button
                          type="button"
                          className={menuItem}
                          disabled={colIndex === columns.length - 1}
                          onClick={() => {
                            setMenuFor(null);
                            nudgeColumn(colIndex, 1);
                          }}
                        >
                          <ArrowRight className="h-4 w-4 text-slate-400" />
                          O‘ngga surish
                        </button>
                        <div className="my-1 border-t border-line-soft" />
                        <button
                          type="button"
                          className={`${menuItem} text-danger hover:bg-danger-tint`}
                          disabled={isSystemColumn(columnStatus)}
                          onClick={() => {
                            setMenuFor(null);
                            handleDeleteColumn(columnStatus);
                          }}
                        >
                          <Trash2 className="h-4 w-4" />
                          {isSystemColumn(columnStatus)
                            ? 'Tizim bosqichi'
                            : columnLeads.length > 0
                              ? `O‘chirish (avval ${columnLeads.length} ta lidni ko‘chiring)`
                              : 'Ustunni o‘chirish'}
                        </button>
                      </div>
                    )}
                  </div>
                  )}
                </div>

                {/* Cards. Every column is one screen tall (minus the top bar) and
                    scrolls its own cards, so a long column never makes the page
                    and the column scroll at once. */}
                <div className="custom-scrollbar min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain pr-0.5">
                  {columnLeads.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-line-strong px-3 py-6 text-center text-[13px] text-slate-400">
                      Bu bosqichda lid yo‘q
                    </p>
                  ) : (
                    columnLeads.map((lead) => {
                      const unis = lead.desired_universities?.length
                        ? lead.desired_universities
                        : lead.desired_university
                          ? [lead.desired_university]
                          : [];
                      const attempts = Array.isArray(lead.call_attempts) ? lead.call_attempts : [];
                      const lastCall = attempts[attempts.length - 1];
                      const levels = [
                        lead.topik_level && lead.topik_level !== 'Yo‘q' ? lead.topik_level : null,
                        lead.ska_level && lead.ska_level !== 'Yo‘q' ? lead.ska_level : null,
                        lead.ielts_score && lead.ielts_score !== 'Yo‘q' ? `IELTS ${lead.ielts_score}` : null,
                      ].filter(Boolean) as string[];
                      const contractReady = lead.status === 'Shartnoma Tuzildi';

                      return (
                        <article
                          key={lead.id}
                          className={`rounded-xl bg-white p-3.5 shadow-[0_1px_2px_rgba(15,27,61,0.06)] ring-1 ring-inset ${freshLeads.has(lead.id) ? 'de-enter' : ''} ${
                            contractReady ? 'ring-emerald-500/50' : 'ring-line'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h4 className="break-words text-[14px] font-bold leading-snug text-ink">
                                {lead.first_name} {lead.last_name}
                              </h4>
                              {lead.phone && (
                                <a
                                  href={`tel:${lead.phone.replace(/[^\d+]/g, '')}`}
                                  className="mt-0.5 inline-flex items-center gap-1 text-[13px] font-medium text-brand tabular-nums hover:underline"
                                >
                                  <Phone className="h-3.5 w-3.5" />
                                  {lead.phone}
                                </a>
                              )}
                            </div>
                            {lead.lead_source && (
                              <span className="flex-shrink-0 rounded-md bg-mist px-1.5 py-0.5 text-[11px] font-semibold text-slate-500">
                                {lead.lead_source}
                              </span>
                            )}
                          </div>

                          <p className="mt-2.5 text-[13px] font-medium text-slate-700">{lead.interested_program}</p>

                          {unis.length > 0 && (
                            <p className="mt-1 flex items-center gap-1.5 text-[12px] text-slate-500" title={unis.join(', ')}>
                              <GraduationCap className="h-3.5 w-3.5 flex-shrink-0 text-brand" />
                              <span className="truncate">{unis[0]}</span>
                              {unis.length > 1 && <span className="flex-shrink-0 font-semibold text-slate-400">+{unis.length - 1}</span>}
                            </p>
                          )}

                          {levels.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1">
                              {levels.map((lv) => (
                                <span key={lv} className="rounded-md bg-brand-tint px-1.5 py-0.5 text-[11px] font-semibold text-brand">
                                  {lv}
                                </span>
                              ))}
                            </div>
                          )}

                          {attempts.length > 0 && (
                            <p className="mt-2 flex items-center justify-between gap-2 text-[12px]">
                              <span className="font-semibold text-slate-600 tabular-nums">Qo‘ng‘iroq {attempts.length}/5</span>
                              <span
                                className={`font-semibold ${
                                  lastCall?.call_status === 'Javob Berdi'
                                    ? 'text-emerald-700'
                                    : lastCall?.call_status === 'Gushakni ko‘tarmadi'
                                      ? 'text-danger'
                                      : 'text-amber-700'
                                }`}
                              >
                                {lastCall?.call_status || 'Gushakni ko‘tarmadi'}
                              </span>
                            </p>
                          )}

                          {lead.responsible_name && (
                            <p className="mt-2 flex items-center gap-1.5 text-[12px] text-slate-500">
                              <span className="grid h-5 w-5 place-items-center rounded-full bg-brand-tint text-[9px] font-bold text-brand">
                                {initials(lead.responsible_name)}
                              </span>
                              {lead.responsible_name}
                            </p>
                          )}

                          <LeadDates lead={lead} now={now} />

                          {canEdit && contractReady && (
                            <button
                              type="button"
                              onClick={() => setSelectedLeadForConvert(lead)}
                              className="mt-3 inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-[13px] font-bold text-white transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-600/30"
                            >
                              <Sparkles className="h-4 w-4" />
                              Talabaga aylantirish
                            </button>
                          )}

                          {!canEdit ? (
                            <div className="mt-3 border-t border-line-soft pt-3">
                              <button
                                type="button"
                                onClick={() => onOpenLeadModal(lead)}
                                className={`${ui.secondaryButton} h-8 w-full text-[13px]`}
                              >
                                <Eye className="h-4 w-4" />
                                Batafsil
                              </button>
                            </div>
                          ) : (
                          <div className="mt-3 flex items-center gap-1.5 border-t border-line-soft pt-3">
                            <label className="min-w-0 flex-1">
                              <span className="sr-only">Bosqichni o‘zgartirish</span>
                              <select
                                value={lead.status}
                                onChange={(e) => {
                                  const next = e.target.value as LeadStatus;
                                  // Converting goes through the window that
                                  // creates the student; it is never a bare
                                  // status change.
                                  if (next === 'Talabaga Aylantirildi') {
                                    if (contractReady) setSelectedLeadForConvert(lead);
                                    return;
                                  }
                                  onUpdateStatus(lead.id, next);
                                }}
                                className="h-8 w-full cursor-pointer truncate rounded-lg border border-line-strong bg-canvas px-2 text-[12px] font-semibold text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                              >
                                {columns.map((st) => {
                                  const locked =
                                    st === 'Talabaga Aylantirildi' && lead.status !== st && !contractReady;
                                  return (
                                    <option key={st} value={st} disabled={locked}>
                                      {locked ? `${st} (shartnomadan keyin)` : st}
                                    </option>
                                  );
                                })}
                              </select>
                            </label>
                            <button
                              type="button"
                              onClick={() => onOpenLeadModal(lead)}
                              className={`${ui.iconButton} h-8 w-8`}
                              aria-label={`${lead.first_name} ${lead.last_name}ni tahrirlash`}
                              title="Tahrirlash"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            {onDeleteLead && (
                              <button
                                type="button"
                                // The page asks for confirmation; asking here too
                                // made deleting a lead a double prompt.
                                onClick={() => onDeleteLead(lead)}
                                className={`${ui.iconButton} h-8 w-8 hover:bg-danger-tint hover:text-danger`}
                                aria-label={`${lead.first_name} ${lead.last_name}ni o‘chirish`}
                                title="O‘chirish"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                          )}
                        </article>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add a column */}
      <DynamicColumnModal
        isOpen={isColumnModalOpen}
        onClose={() => setIsColumnModalOpen(false)}
        onSubmit={handleAddCustomColumn}
      />

      {/* Rename a column */}
      <DynamicColumnModal
        isOpen={!!renamingColumn}
        onClose={() => setRenamingColumn(null)}
        onSubmit={(name) => (renamingColumn ? handleRenameColumn(renamingColumn, name) : Promise.resolve(null))}
        renaming={renamingColumn}
      />

      {/* Convert a lead to a student */}
      {selectedLeadForConvert && (
        <ConvertLeadModal
          isOpen={!!selectedLeadForConvert}
          onClose={() => setSelectedLeadForConvert(null)}
          lead={selectedLeadForConvert}
          onConfirmConvert={handleConfirmConvert}
        />
      )}
    </div>
  );
};
