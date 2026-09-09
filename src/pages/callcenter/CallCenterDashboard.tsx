import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useCentralData } from '../../hooks/useCentralData';
import { KanbanBoard } from '../../components/crm/KanbanBoard';
import { LeadModal } from '../../components/crm/LeadModal';
import { Lead } from '../../types';
import { PhoneCall, UserPlus, CheckCircle2, TrendingUp, CalendarCheck, LogOut, BrainCircuit } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/common/Button';

import { SEED_LEADS } from '../../contexts/CentralDataContext';

export const CallCenterDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const centralData = useCentralData();

  const leads = centralData?.leads || [];
  const addLead = centralData?.addLead;
  const updateLeadStatus = centralData?.updateLeadStatus;
  const convertLeadToStudent = centralData?.convertLeadToStudent;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);

  const safeLeads = (Array.isArray(leads) && leads.length > 0) ? leads : SEED_LEADS;
  const totalLeads = safeLeads.length;
  const newLeads = safeLeads.filter((l) => l && l.status === 'Yangi Murojaat').length;
  const inProgressLeads = safeLeads.filter((l) => l && l.status === 'Konsultatsiyada').length;
  const convertedCount = safeLeads.filter((l) => l && (l.status === 'Talabaga Aylantirildi' || l.status === 'Shartnoma Tuzildi')).length;

  const handleOpenLeadModal = (lead?: Lead) => {
    setEditingLead(lead || null);
    setIsModalOpen(true);
  };

  const handleSaveLead = (leadData: any) => {
    if (editingLead && centralData?.updateLead) {
      centralData.updateLead(editingLead.id, leadData, user?.full_name);
      alert('Lid ma’lumotlari muvaffaqiyatli saqlandi va yangilandi!');
    } else if (editingLead && updateLeadStatus) {
      updateLeadStatus(editingLead.id, leadData.status, user?.full_name);
      alert('Lid statusi muvaffaqiyatli yangilandi!');
    } else if (addLead) {
      addLead(leadData, user?.full_name);
      alert('Yangi lid muvaffaqiyatli qo‘shildi!');
    }
  };

  const handleDeleteLead = (lead: Lead) => {
    if (confirm(`"${lead.first_name} ${lead.last_name}" lidini bazadan o‘chirishni tasdiqlaysizmi?`)) {
      if (centralData?.deleteLead) {
        centralData.deleteLead(lead.id, user?.full_name);
        alert('Lid muvaffaqiyatli o‘chirildi!');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Fallback Banner if leads array is temporarily empty */}
      {safeLeads.length === 0 && (
        <div className="bg-amber-500/10 border-2 border-amber-400 p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-3 text-amber-900 shadow-md animate-pulse">
          <div>
            <h4 className="text-sm font-black uppercase text-amber-800">⚠️ Seans Yangilanmadi yoki Lidlar Yuklanmadi</h4>
            <p className="text-xs text-amber-700 mt-0.5">
              Lidlarni to‘g‘ridan-to‘g‘ri ko‘rish uchun tepadagi <b>[Chiqish]</b> tugmasini bosib, qayta <b>callcenter / callcenter123</b> paroli bilan kiring.
            </p>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              if (logout) logout();
              navigate('/login');
            }}
            className="bg-amber-600 hover:bg-amber-700 text-white font-black text-xs whitespace-nowrap shadow-md"
          >
            Chiqib Qayta Kirish 🚀
          </Button>
        </div>
      )}
      {/* Top Banner Stats */}
      <div className="bg-gradient-to-r from-dongeun-navy via-slate-900 to-dongeun-royal text-white p-5 rounded-2xl shadow-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sky-400 font-bold text-xs uppercase tracking-widest">
            <PhoneCall className="w-4 h-4" />
            <span>Call Center Operator Paneli</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white mt-1">Markazlashgan CRM Tizimi</h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Murojaatlar va lidlar bilan ishlash bo‘limi
          </p>
        </div>

        {/* Quick Stat Counters & Logout */}
        <div className="flex items-center gap-3">
          <div className="grid grid-cols-3 gap-2">
            <div className="bg-white/10 p-2.5 rounded-xl border border-white/20 text-center min-w-[80px]">
              <div className="text-lg font-black text-white">{totalLeads}</div>
              <div className="text-[9px] text-slate-300 uppercase font-semibold">Jami</div>
            </div>
            <div className="bg-white/10 p-2.5 rounded-xl border border-white/20 text-center min-w-[80px]">
              <div className="text-lg font-black text-amber-300">{newLeads}</div>
              <div className="text-[9px] text-slate-300 uppercase font-semibold">Yangi</div>
            </div>
            <div className="bg-white/10 p-2.5 rounded-xl border border-white/20 text-center min-w-[80px]">
              <div className="text-lg font-black text-emerald-300">{convertedCount}</div>
              <div className="text-[9px] text-slate-300 uppercase font-semibold">Shartnoma</div>
            </div>
          </div>

          <Button
            variant="danger"
            size="md"
            onClick={logout}
            icon={<LogOut className="w-4 h-4" />}
            className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs py-2.5 shadow-lg shadow-red-950/40"
          >
            Chiqish
          </Button>
        </div>
      </div>

      {/* 📞 Call Center Call Performance & Outcomes Analytics */}
      <div className="bg-slate-900 text-white p-4 rounded-xl border border-slate-800 shadow-md">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
          <div className="flex items-center gap-2 text-xs font-black uppercase text-amber-400">
            <PhoneCall className="w-4 h-4 text-amber-400" />
            <span>Qo‘ng‘iroqlar va Operator Faoliyati Analitikasi</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(() => {
            let answered = 0;
            let noAnswer = 0;
            let callbackReq = 0;

            safeLeads.forEach((l) => {
              const attempts = Array.isArray(l.call_attempts) ? l.call_attempts : [];
              attempts.forEach((c) => {
                if (c.call_status === 'Javob Berdi') answered++;
                else if (c.call_status === 'Gushakni ko‘tarmadi') noAnswer++;
                else if (c.call_status === 'Qayta bog‘lanishni so‘radi') callbackReq++;
              });
            });

            const totalCalls = Math.max(answered + noAnswer + callbackReq, 1);
            const answeredPct = Math.round((answered / totalCalls) * 100);
            const noAnswerPct = Math.round((noAnswer / totalCalls) * 100);

            return (
              <>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-center">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">Javob Berdi (Gaplashildi)</div>
                  <div className="text-base sm:text-lg font-black text-emerald-400 mt-1">{answered} ta ({answeredPct}%)</div>
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-center">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">Gushakni Ko‘tarmadi / Band</div>
                  <div className="text-base sm:text-lg font-black text-red-400 mt-1">{noAnswer} ta ({noAnswerPct}%)</div>
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-center">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">Qayta Bog‘lanish So‘radi</div>
                  <div className="text-base sm:text-lg font-black text-sky-400 mt-1">{callbackReq} ta</div>
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-800 text-center">
                  <div className="text-[10px] font-bold text-slate-400 uppercase">Shartnomaga O‘tish (Conv)</div>
                  <div className="text-base sm:text-lg font-black text-amber-300 mt-1">
                    {Math.round((convertedCount / Math.max(safeLeads.length, 1)) * 100)}%
                  </div>
                </div>
              </>
            );
          })()}
        </div>
      </div>

      {/* 📚 Sotuv Skriptlari & Bilim Testi (Ko‘rsatkich) Banner */}
      <div className="bg-gradient-to-r from-[#1B2A4A] via-slate-900 to-dongeun-navy p-4 rounded-2xl border border-slate-800 shadow-md flex flex-col sm:flex-row items-center justify-between gap-3 text-white">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-400/30 flex-shrink-0">
            <BrainCircuit className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-sm font-black text-white uppercase tracking-wider">Sotuv Skriptlari & Bilim Testi (Ko‘rsatkich)</h3>
            <p className="text-xs text-slate-300">
              Mijoz e’tirozlariga javoblar, universitet ma’lumotnomalari va real-vaqt test ko‘rsatkichi
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/sales-scripts')}
          className="w-full sm:w-auto flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs px-5 py-2.5 rounded-xl uppercase tracking-wider transition-all shadow-md cursor-pointer border border-amber-300 whitespace-nowrap"
        >
          <BrainCircuit className="w-4 h-4" />
          <span>Skriptlar & Testni Ochish 🚀</span>
        </button>
      </div>

      {/* 10-Column Uzbek CRM Kanban Board */}
      <KanbanBoard
        leads={safeLeads}
        onUpdateStatus={(id, st) => updateLeadStatus && updateLeadStatus(id, st, user?.full_name)}
        onConvertToStudent={(id, customUser, customPass, customAmount) =>
          convertLeadToStudent && convertLeadToStudent(id, user?.full_name, customUser, customPass, customAmount)
        }
        onOpenLeadModal={handleOpenLeadModal}
        onDeleteLead={handleDeleteLead}
      />

      {/* Lead Create/Edit Modal */}
      <LeadModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveLead}
        initialLead={editingLead}
      />
    </div>
  );
};
