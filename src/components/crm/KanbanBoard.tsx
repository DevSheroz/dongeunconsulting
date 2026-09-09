import React, { useState, useEffect } from 'react';
import { Lead, LeadStatus } from '../../types';
import { getLeadStatusBadgeColor, formatDate } from '../../utils/formatters';
import {
  Phone,
  MessageSquare,
  UserCheck,
  UserPlus,
  ArrowRight,
  Search,
  Filter,
  Plus,
  Sparkles,
  Award,
  Edit3,
  ChevronLeft,
  ChevronRight,
  Kanban as KanbanIcon
} from 'lucide-react';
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
    customContractAmount?: number
  ) => void;
  onOpenLeadModal: (lead?: Lead) => void;
  onDeleteLead?: (lead: Lead) => void;
}

const DEFAULT_COLUMNS: string[] = [
  'Yangi Murojaat',
  'Aloqaga Chiqildi',
  'Qiziqish Bildirdi',
  'Konsultatsiyaga Yozildi',
  'Konsultatsiyada',
  'Taklif Berildi',
  'Qayta Bog‘lanish',
  'Shartnoma Tuzildi',
  'Talabaga Aylantirildi',
  'Rad Etildi',
];

export const KanbanBoard: React.FC<KanbanBoardProps> = ({
  leads = [],
  onUpdateStatus,
  onConvertToStudent,
  onOpenLeadModal,
  onDeleteLead,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [columns, setColumns] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('dongeun_kanban_columns');
      if (saved && saved !== 'undefined') {
        const parsed = JSON.parse(saved);
  const [columns, setColumns] = useState<string[]>(DEFAULT_COLUMNS);

  const safeLeads = Array.isArray(leads) ? leads : [];

  // Merge default columns with any additional custom/discovered statuses
  useEffect(() => {
    setColumns((prev) => {
      const merged = new Set([...DEFAULT_COLUMNS, ...(prev || [])]);
      if (safeLeads && safeLeads.length > 0) {
        safeLeads.forEach((l) => {
          if (l && l.status) merged.add(l.status);
        });
      }
      const arr = Array.from(merged);
      if (JSON.stringify(arr) !== JSON.stringify(prev)) {
        return arr;
      }
      return prev;
    });
  }, [safeLeads]);

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem('dongeun_kanban_columns', JSON.stringify(columns));
  }, [columns]);

  // Supabase Realtime Broadcast & Tab Storage Listener across all devices
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'dongeun_kanban_columns' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setColumns(parsed);
          }
        } catch {}
      }
    };
    window.addEventListener('storage', handleStorageChange);

    // Supabase Realtime Broadcast across all computers/devices
    if (isSupabaseConfigured() && supabase) {
      const channel = supabase.channel('global-kanban-columns-channel');
      channel
        .on('broadcast', { event: 'COLUMN_SYNC' }, (payload: any) => {
          if (payload?.payload && Array.isArray(payload.payload) && payload.payload.length > 0) {
            setColumns(payload.payload);
            localStorage.setItem('dongeun_kanban_columns', JSON.stringify(payload.payload));
          }
        })
        .subscribe();

      return () => {
        window.removeEventListener('storage', handleStorageChange);
        supabase.removeChannel(channel);
      };
    }

    return () => window.removeEventListener('storage', handleStorageChange);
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

  const handleAddCustomColumn = (colName: string) => {
    if (!columns.includes(colName)) {
      const updated = [...columns, colName];
      setColumns(updated);
      broadcastColumns(updated);
    }
  };

  const handleMoveColumnLeft = (colIndex: number) => {
    if (colIndex <= 0) return;
    setColumns((prev) => {
      const next = [...prev];
      const temp = next[colIndex];
      next[colIndex] = next[colIndex - 1];
      next[colIndex - 1] = temp;
      saveKanbanColumns(next);
      broadcastColumns(next);
      return next;
    });
  };

  const handleMoveColumnRight = (colIndex: number) => {
    if (colIndex >= columns.length - 1) return;
    setColumns((prev) => {
      const next = [...prev];
      const temp = next[colIndex];
      next[colIndex] = next[colIndex + 1];
      next[colIndex + 1] = temp;
      saveKanbanColumns(next);
      broadcastColumns(next);
      return next;
    });
  };

  const handleRenameColumn = (oldName: string) => {
    const newName = window.prompt(`"${oldName}" ustunining yangi nomini kiriting:`, oldName);
    if (!newName || !newName.trim() || newName.trim() === oldName) return;

    const trimmedNewName = newName.trim();
    const updated = columns.map((col) => (col === oldName ? trimmedNewName : col));
    setColumns(updated);
    broadcastColumns(updated);

    safeLeads.forEach((lead) => {
      if (lead && lead.status === oldName) {
        onUpdateStatus(lead.id, trimmedNewName as LeadStatus);
      }
    });
  };

  const handleConfirmConvert = (
    customUsername: string,
    customPassword: string,
    customContractAmount?: number
  ) => {
    if (selectedLeadForConvert) {
      onConvertToStudent(selectedLeadForConvert.id, customUsername, customPassword, customContractAmount);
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
                key={columnStatus}
                className="w-72 flex-shrink-0 bg-slate-100/80 rounded-xl border border-slate-200/80 p-3 flex flex-col min-h-[500px]"
              >
                {/* Column Header */}
                <div className="flex items-center justify-between pb-2.5 mb-2 border-b border-slate-200 px-1">
                  <div className="flex items-center gap-1">
                    {/* Reorder Left */}
                    <button
                      type="button"
                      disabled={colIndex === 0}
                      onClick={() => handleMoveColumnLeft(colIndex)}
                      title="Ustunni chapga surish ⬅️"
                      className={`p-0.5 rounded transition-colors ${
                        colIndex === 0 ? 'text-slate-300 cursor-not-allowed opacity-40' : 'text-slate-500 hover:text-dongeun-royal hover:bg-white cursor-pointer'
                      }`}
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    {/* Reorder Right */}
                    <button
                      type="button"
                      disabled={colIndex === columns.length - 1}
                      onClick={() => handleMoveColumnRight(colIndex)}
                      title="Ustunni o‘ngga surish ➡️"
                      className={`p-0.5 rounded transition-colors ${
                        colIndex === columns.length - 1 ? 'text-slate-300 cursor-not-allowed opacity-40' : 'text-slate-500 hover:text-dongeun-royal hover:bg-white cursor-pointer'
                      }`}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>

                    <span
                      className={`text-xs font-extrabold uppercase px-2 py-0.5 rounded-md border ${getLeadStatusBadgeColor(
                        columnStatus as LeadStatus
                      )}`}
                    >
                      {columnStatus}
                    </span>

                    <button
                      type="button"
                      onClick={() => handleRenameColumn(columnStatus)}
                      title="Ustun nomini o‘zgartirish"
                      className="p-1 text-slate-400 hover:text-dongeun-royal hover:bg-white rounded transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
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
                          <div className="flex items-center gap-2 text-[10px] text-slate-500">
                            <span className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                              TOPIK: <strong>{lead.topik_level}</strong>
                            </span>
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
                                📞 Qo‘ng‘iroq: {count}/5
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
