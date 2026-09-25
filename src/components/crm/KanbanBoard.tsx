import React, { useState, useEffect } from 'react';
import { Lead, LeadStatus, LEAD_STATUSES } from '../../types';
import { getLeadStatusBadgeColor, formatDate } from '../../utils/formatters';
import { migrateLocalStores, fetchKanbanColumns, saveKanbanColumns } from '../../lib/cloudSync';
import { ChevronLeft, ChevronRight, Edit3, Filter, GraduationCap, GripVertical, Kanban as KanbanIcon, Phone, Plus, Search, Sparkles, Trash2, UserCheck } from 'lucide-react';
import { Button } from '../common/Button';
import { DynamicColumnModal } from './DynamicColumnModal';
import { ConvertLeadModal } from './ConvertLeadModal';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';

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
  ) => void;
  onOpenLeadModal: (lead?: Lead) => void;
  onDeleteLead?: (lead: Lead) => void;
}

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  leads = [],
  onUpdateStatus,
  onConvertToStudent,
  onOpenLeadModal,
  onDeleteLead,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [columns, setColumns] = useState<string[]>([]);
  // Nothing may write the column set back until it has been read once.
  const [columnsLoaded, setColumnsLoaded] = useState(false);

  const safeLeads = Array.isArray(leads) ? leads : [];

  // Surfaces a lead whose status has no column yet, so it cannot become
  // invisible. Deliberately gated on columnsLoaded: before the real set
  // arrives, `columns` is empty and this would otherwise reduce it to just the
  // statuses present in the data.
  useEffect(() => {
    if (!columnsLoaded) return;
    if (!safeLeads || safeLeads.length === 0) return;
    setColumns((prev) => {
      const existingSet = new Set(prev);
      let changed = false;
      safeLeads.forEach((l) => {
        if (l && l.status && !existingSet.has(l.status)) {
          existingSet.add(l.status);
          changed = true;
        }
      });
      return changed ? Array.from(existingSet) : prev;
    });
  }, [safeLeads, columnsLoaded]);


  // Load the shared column set once this browser's own copy has been uploaded.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await migrateLocalStores();
      const dbColumns = await fetchKanbanColumns();
      if (cancelled) return;
      if (dbColumns?.length) setColumns(dbColumns);
      setColumnsLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Live column changes from other devices. The storage-event listener that
  // used to sit alongside this is gone: the column set is a table now, so
  // cross-tab sync comes from the same broadcast every other client receives.
  useEffect(() => {
    if (!isSupabaseConfigured() || !supabase) return;

    const channel = supabase.channel('global-kanban-columns-channel');
    channel
      .on('broadcast', { event: 'COLUMN_SYNC' }, (payload: any) => {
        if (payload?.payload && Array.isArray(payload.payload) && payload.payload.length > 0) {
          setColumns(payload.payload);
        }
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const broadcastColumns = (newCols: string[]) => {
    if (isSupabaseConfigured() && supabase) {
      supabase.channel('global-kanban-columns-channel').send({
        type: 'broadcast',
        event: 'COLUMN_SYNC',
        payload: newCols,
      });
    }
  };

  const [isColumnModalOpen, setIsColumnModalOpen] = useState(false);
  const [selectedLeadForConvert, setSelectedLeadForConvert] = useState<Lead | null>(null);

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

  /**
   * leads.status is constrained to LEAD_STATUSES, so a column with any other
   * name can be created but never receive a lead — the drop would be rejected
   * by the database. Refuse it up front instead of letting someone build a
   * column that silently does nothing.
   */
  const isUsableColumnName = (name: string) =>
    (LEAD_STATUSES as readonly string[]).includes(name);

  const handleAddCustomColumn = (colName: string) => {
    const trimmed = colName.trim();
    if (!trimmed || columns.includes(trimmed)) return;
    if (!isUsableColumnName(trimmed)) {
      alert(
        `"${trimmed}" nomi bilan ustun qo‘shib bo‘lmaydi.\n\n` +
          'Lid holatlari quyidagi ro‘yxat bilan cheklangan:\n\n' +
          LEAD_STATUSES.join('\n')
      );
      return;
    }
    commitOrder([...columns, trimmed]);
  };

  /**
    * Removing a column.
    *
    * A lead only appears on the board if its status matches a column name, so
    * deleting a column that still holds leads would make them invisible rather
    * than deleting them — the exact failure that hid 32 leads earlier. The
    * column is therefore only removable once it is empty.
    *
    * Auto-discovery re-creates a column for any status found in the data, so a
    * column cannot be deleted out from under a lead even by another device.
    */
   const handleDeleteColumn = (colName: string) => {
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
     commitOrder(columns.filter((c) => c !== colName));
   };

  const handleRenameColumn = (oldName: string) => {
    const newName = window.prompt(`"${oldName}" ustunining yangi nomini kiriting:`, oldName);
    if (!newName || !newName.trim() || newName.trim() === oldName) return;

    const trimmedNewName = newName.trim();
    if (!isUsableColumnName(trimmedNewName)) {
      alert(
        `"${trimmedNewName}" nomi bilan ustun bo‘lishi mumkin emas.\n\n` +
          'Lid holatlari quyidagi ro‘yxat bilan cheklangan:\n\n' +
          LEAD_STATUSES.join('\n')
      );
      return;
    }
    if (columns.includes(trimmedNewName)) {
      alert(`"${trimmedNewName}" ustuni allaqachon mavjud.`);
      return;
    }
    commitOrder(columns.map((col) => (col === oldName ? trimmedNewName : col)));

    safeLeads.forEach((lead) => {
      if (lead && lead.status === oldName) {
        onUpdateStatus(lead.id, trimmedNewName as LeadStatus);
      }
    });
  };

  /**
   * Column reordering. Only the order changes: names stay as they are, so the
   * status each lead matches on is untouched and no lead data moves.
   * The new order is written to kanban_columns and broadcast, so it persists
   * across reloads and reaches every other device.
   */
  const [draggedCol, setDraggedCol] = useState<number | null>(null);
  const [dragOverCol, setDragOverCol] = useState<number | null>(null);

  const commitOrder = (next: string[]) => {
    setColumns(next);
    saveKanbanColumns(next);
    broadcastColumns(next);
  };

  const handleColumnDrop = (targetIndex: number) => {
    const from = draggedCol;
    setDraggedCol(null);
    setDragOverCol(null);
    if (from === null || from === targetIndex) return;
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

  const handleConfirmConvert = (
    customUsername: string,
    customPassword: string,
    customContractAmount: number | undefined,
    email: string,
    tariffName: string
  ) => {
    if (selectedLeadForConvert) {
      onConvertToStudent(
        selectedLeadForConvert.id,
        customUsername,
        customPassword,
        customContractAmount,
        email,
        tariffName
      );
      setSelectedLeadForConvert(null);
    }
  };

  return (
    <div className="flex flex-col h-full space-y-4">
      {/* Top Filter & Action Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          {/* Search Box */}
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Lidlarni qidirish (Ism, Tel...)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-slate-900 focus:outline-none focus:border-dongeun-royal"
            />
          </div>

          {/* Lead Source Filter */}
          <div className="flex items-center gap-1.5 text-xs text-slate-600 font-medium">
            <Filter className="w-3.5 h-3.5 text-dongeun-royal" />
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="text-xs rounded-lg border border-slate-300 bg-white p-2 focus:outline-none cursor-pointer"
            >
              <option value="ALL">Barcha Manbalar</option>
              <option value="Website">Website / So‘rovnoma</option>
              <option value="Instagram">Instagram</option>
              <option value="Telegram">Telegram</option>
              <option value="Call Center">Call Center</option>
              <option value="Referral">Tavsiya (Referral)</option>
              <option value="Other">Boshqa</option>
            </select>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsColumnModalOpen(true)}
            icon={<KanbanIcon className="w-3.5 h-3.5 text-dongeun-royal" />}
            className="w-full sm:w-auto"
          >
            + Ustun Qo‘shish
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => onOpenLeadModal()}
            icon={<Plus className="w-4 h-4" />}
            className="w-full sm:w-auto shadow-md"
          >
            Yangi Lid Qo‘shish
          </Button>
        </div>
      </div>

      {/* Dynamic Kanban Columns Board */}
      <div className="flex-1 overflow-x-auto pb-2">
        <div className="inline-flex gap-3 min-w-full items-start">
          {columns.map((columnStatus, colIndex) => {
            const columnLeads = filteredLeads.filter((l) => {
              if (!l || !l.status) return false;
              const leadSt = String(l.status).trim();
              const colSt = String(columnStatus).trim();
              if (leadSt === colSt) return true;
              if (leadSt.toLowerCase() === colSt.toLowerCase()) return true;
              if (colSt.toLowerCase().includes('yangi') && leadSt.toLowerCase().includes('yangi')) return true;
              return false;
            });

            return (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  if (draggedCol !== null) setDragOverCol(colIndex);
                }}
                onDragLeave={() => setDragOverCol((c) => (c === colIndex ? null : c))}
                onDrop={(e) => {
                  e.preventDefault();
                  handleColumnDrop(colIndex);
                }}
                data-drag-over={dragOverCol === colIndex && draggedCol !== colIndex ? 'true' : undefined}
                key={columnStatus}
                className="w-72 flex-shrink-0 bg-slate-100/80 rounded-xl border border-slate-200/80 p-3 flex flex-col min-h-[500px]"
              >
                {/* Column Header — also the drag handle for reordering */}
                <div
                  draggable
                  onDragStart={(e) => {
                    setDraggedCol(colIndex);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragEnd={() => {
                    setDraggedCol(null);
                    setDragOverCol(null);
                  }}
                  title="Ustunni surib tartibini o‘zgartiring"
                  className={`flex items-center justify-between pb-2.5 mb-2 border-b px-1 cursor-grab active:cursor-grabbing transition-colors ${
                    draggedCol === colIndex
                      ? 'opacity-50 border-dongeun-royal'
                      : dragOverCol === colIndex
                      ? 'border-dongeun-royal bg-blue-50/60'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <GripVertical className="w-3.5 h-3.5 text-slate-300 flex-shrink-0" />
                    <span
                      className={`text-xs font-extrabold uppercase px-2 py-0.5 rounded-md border ${getLeadStatusBadgeColor(
                        columnStatus as LeadStatus
                      )}`}
                    >
                      {columnStatus}
                    </span>
                    <button
                      onClick={() => handleRenameColumn(columnStatus)}
                      title="Ustun nomini o‘zgartirish"
                      className="p-1 text-slate-400 hover:text-dongeun-royal hover:bg-white rounded transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteColumn(columnStatus)}
                      title={
                        columnLeads.length > 0
                          ? `Avval ${columnLeads.length} ta lidni ko‘chiring`
                          : 'Ustunni o‘chirish'
                      }
                      className={`p-1 rounded transition-colors ${
                        columnLeads.length > 0
                          ? 'text-slate-200 cursor-not-allowed'
                          : 'text-slate-400 hover:text-red-600 hover:bg-white'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={colIndex === 0}
                      onClick={() => nudgeColumn(colIndex, -1)}
                      title="Ustunni chapga surish"
                      className={`p-0.5 rounded transition-colors ${
                        colIndex === 0
                          ? 'text-slate-300 cursor-not-allowed opacity-40'
                          : 'text-slate-500 hover:text-dongeun-royal hover:bg-white'
                      }`}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={colIndex === columns.length - 1}
                      onClick={() => nudgeColumn(colIndex, 1)}
                      title="Ustunni o‘ngga surish"
                      className={`p-0.5 rounded transition-colors ${
                        colIndex === columns.length - 1
                          ? 'text-slate-300 cursor-not-allowed opacity-40'
                          : 'text-slate-500 hover:text-dongeun-royal hover:bg-white'
                      }`}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                  <span className="text-xs font-bold text-slate-500 bg-white px-2 py-0.5 rounded-full border border-slate-200">
                    {columnLeads.length}
                  </span>
                </div>

                {/* Column Lead Cards Container */}
                <div className="flex-1 space-y-3 pr-1 overflow-y-auto max-h-[600px] custom-scrollbar">
                  {columnLeads.length === 0 ? (
                    <div className="p-4 text-center text-[11px] text-slate-400 italic">
                      Lidlar yo‘q
                    </div>
                  ) : (
                    columnLeads.map((lead) => (
                      <div
                        key={lead.id}
                        className={`group relative rounded-xl bg-white p-3.5 shadow-xs border transition-all duration-200 hover:shadow-md hover:border-dongeun-royal ${
                          lead.status === 'Shartnoma Tuzildi'
                            ? 'border-emerald-400 bg-emerald-50/20'
                            : 'border-slate-200'
                        }`}
                      >
                        {/* Lead Card Content */}
                        <div className="flex items-start justify-between">
                          <div>
                            <h4 className="text-xs font-extrabold text-slate-900 group-hover:text-dongeun-royal transition-colors">
                              {lead.first_name} {lead.last_name}
                            </h4>
                            <p className="text-[11px] text-slate-500 font-mono flex items-center gap-1 mt-0.5">
                              <Phone className="w-3 h-3 text-slate-400" />
                              {lead.phone}
                            </p>
                          </div>
                          <span className="text-[9px] font-semibold text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                            {lead.lead_source}
                          </span>
                        </div>

                        {/* Program & Qualifications */}
                        <div className="mt-2.5 pt-2 border-t border-slate-100 text-[11px] space-y-1">
                          <p className="font-semibold text-slate-700 truncate">{lead.interested_program}</p>
                          {/* Target universities. Falls back to the single
                              field for leads created before multi-select. */}
                          {(() => {
                            const unis = lead.desired_universities?.length
                              ? lead.desired_universities
                              : lead.desired_university
                              ? [lead.desired_university]
                              : [];
                            if (unis.length === 0) return null;
                            return (
                              <p
                                className="text-[10px] text-dongeun-royal font-semibold truncate"
                                title={unis.join(', ')}
                              >
                                <GraduationCap className="w-3 h-3 inline-block mr-1 -mt-0.5" />{unis[0]}
                                {unis.length > 1 && (
                                  <span className="text-slate-400 font-bold"> +{unis.length - 1}</span>
                                )}
                              </p>
                            );
                          })()}
                          <div className="flex items-center gap-2 text-[10px] text-slate-500">
                            <span className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                              TOPIK: <strong>{lead.topik_level}</strong>
                            </span>
                            {lead.ska_level && lead.ska_level !== 'Yo‘q' && (
                              <span className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                                <strong>{lead.ska_level}</strong>
                              </span>
                            )}
                            <span className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                              IELTS: <strong>{lead.ielts_score}</strong>
                            </span>
                          </div>
                        </div>

                        {/* 📞 1-5 Call Attempts Audit Badge (For Rahbar & Consultant Audit) */}
                        {(() => {
                          const attempts = Array.isArray(lead.call_attempts) ? lead.call_attempts : [];
                          const count = attempts.length;
                          const last = attempts[attempts.length - 1];

                          if (count === 0) return null;

                          return (
                            <div className="mt-2 flex items-center justify-between text-[10px] bg-slate-900 text-white p-1.5 rounded-lg border border-slate-800 shadow-xs">
                              <span className="font-bold text-amber-400 flex items-center gap-1">
                                <Phone className="w-3 h-3 inline-block mr-1 -mt-0.5" />Qo‘ng‘iroq: {count}/5
                              </span>
                              <span
                                className={`font-extrabold px-1.5 py-0.5 rounded text-[9px] ${
                                  last?.call_status === 'Javob Berdi'
                                    ? 'bg-emerald-500 text-slate-950 font-black'
                                    : last?.call_status === 'Gushakni ko‘tarmadi'
                                    ? 'bg-red-500 text-white font-black'
                                    : 'bg-amber-400 text-slate-950 font-black'
                                }`}
                              >
                                {last?.call_status || 'Gushakni ko‘tarmadi'}
                              </span>
                            </div>
                          );
                        })()}

                        {/* Responsible Employee */}
                        {lead.responsible_name && (
                          <div className="mt-2 flex items-center gap-1 text-[10px] text-slate-500">
                            <UserCheck className="w-3 h-3 text-dongeun-royal" />
                            <span>{lead.responsible_name}</span>
                          </div>
                        )}

                        {/* Special Action: Requirement 21 - TALABAGA AYLANTIRISH */}
                        {lead.status === 'Shartnoma Tuzildi' && (
                          <div className="mt-3 pt-2 border-t border-emerald-200">
                            <Button
                              variant="success"
                              size="sm"
                              onClick={() => setSelectedLeadForConvert(lead)}
                              icon={<Sparkles className="w-3.5 h-3.5 text-amber-300" />}
                              className="w-full text-xs font-bold py-1.5 justify-center bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-900/20"
                            >
                              TALABAGA AYLANTIRISH
                            </Button>
                          </div>
                        )}

                        {/* Quick Status Shift Controls */}
                        <div className="mt-3 pt-2 border-t border-slate-100 space-y-2">
                          <div className="flex items-center justify-between text-[10px]">
                            <div className="flex items-center gap-2 font-bold">
                              <button
                                onClick={() => onOpenLeadModal(lead)}
                                className="text-slate-500 hover:text-dongeun-royal"
                              >
                                Tahrirlash
                              </button>
                              {onDeleteLead && (
                                <button
                                  onClick={() => {
                                    if (confirm(`"${lead.first_name} ${lead.last_name}" lidini o‘chirishni tasdiqlaysizmi?`)) {
                                      onDeleteLead(lead);
                                    }
                                  }}
                                  className="text-red-400 hover:text-red-600"
                                  title="Lidni O‘chirish"
                                >
                                  O‘chirish
                                </button>
                              )}
                            </div>
                            <span className="text-[9px] font-mono text-slate-400">Ustunga o‘tkazish:</span>
                          </div>

                          <select
                            value={lead.status}
                            onChange={(e) => onUpdateStatus(lead.id, e.target.value as LeadStatus)}
                            className="w-full text-[10px] bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 font-bold text-slate-700 focus:outline-none focus:border-dongeun-royal cursor-pointer truncate shadow-xs"
                          >
                            {columns.map((st) => (
                              <option key={st} value={st}>
                                → {st}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Custom Column Modal */}
      <DynamicColumnModal
        isOpen={isColumnModalOpen}
        onClose={() => setIsColumnModalOpen(false)}
        onAddColumn={handleAddCustomColumn}
      />

      {/* Custom Convert Lead to Student Modal */}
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
