import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useCentralData } from '../../hooks/useCentralData';
import { useCanEdit } from '../../hooks/useCanEdit';
import { KanbanBoard } from '../../components/crm/KanbanBoard';
import { LeadModal } from '../../components/crm/LeadModal';
import { Lead } from '../../types';
import { BrainCircuit, Kanban, LogOut, PhoneCall } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/common/PageHeader';
import { ui, useInAdminShell } from '../../components/layout/admin/adminUi';

export const CallCenterDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const inAdminShell = useInAdminShell();
  const canEdit = useCanEdit();
  const centralData = useCentralData();

  const leads = centralData?.leads || [];
  const addLead = centralData?.addLead;
  const updateLeadStatus = centralData?.updateLeadStatus;
  const convertLeadToStudent = centralData?.convertLeadToStudent;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);

  const safeLeads = Array.isArray(leads) ? leads : [];
  const totalLeads = safeLeads.length;
  const newLeads = safeLeads.filter((l) => l && l.status === 'Yangi Murojaat').length;
  const convertedCount = safeLeads.filter((l) => l && (l.status === 'Talabaga Aylantirildi' || l.status === 'Shartnoma Tuzildi')).length;

  const handleOpenLeadModal = (lead?: Lead) => {
    setEditingLead(lead || null);
    setIsModalOpen(true);
  };

  const handleSaveLead = async (leadData: any) => {
    if (editingLead && centralData?.updateLead) {
      centralData.updateLead(editingLead.id, leadData, user?.full_name);
      alert('Lid ma’lumotlari muvaffaqiyatli saqlandi va yangilandi!');
    } else if (editingLead && updateLeadStatus) {
      updateLeadStatus(editingLead.id, leadData.status, user?.full_name);
      alert('Lid statusi muvaffaqiyatli yangilandi!');
    } else if (addLead) {

      try {
        await addLead(leadData, user?.full_name);
        alert('Yangi murojaat muvaffaqiyatli qo‘shildi!');
      } catch (err: any) {
        alert(`Lid saqlanmadi:\n\n${err?.message || err}`);
      }
    }
  };

  const handleDeleteLead = async (lead: Lead) => {
    if (confirm(`"${lead.first_name} ${lead.last_name}" lidini bazadan o‘chirishni tasdiqlaysizmi?`)) {
      if (centralData?.deleteLead) {
        // Awaited: "deleted" used to be shown before the server answered, so a
        // refused delete still reported success.
        try {
          await centralData.deleteLead(lead.id, user?.full_name);
          alert('Lid muvaffaqiyatli o‘chirildi!');
        } catch (err: any) {
          alert(`Lid o‘chirilmadi:\n\n${err?.message || err}`);
        }
      }
    }
  };

  // Call outcomes across every lead's logged attempts.
  let answered = 0;
  let noAnswer = 0;
  let callbackReq = 0;
  safeLeads.forEach((l) => {
    const attempts = Array.isArray(l?.call_attempts) ? l.call_attempts : [];
    attempts.forEach((c) => {
      if (c.call_status === 'Javob Berdi') answered++;
      else if (c.call_status === 'Gushakni ko‘tarmadi') noAnswer++;
      else if (c.call_status === 'Qayta bog‘lanishni so‘radi') callbackReq++;
    });
  });
  const totalCalls = Math.max(answered + noAnswer + callbackReq, 1);
  const answeredPct = Math.round((answered / totalCalls) * 100);
  const noAnswerPct = Math.round((noAnswer / totalCalls) * 100);
  const conversionPct = Math.round((convertedCount / Math.max(safeLeads.length, 1)) * 100);

  const headerStats = [
    { label: 'Jami', value: totalLeads },
    { label: 'Yangi', value: newLeads },
    { label: 'Shartnoma', value: convertedCount },
  ];
  const callStats = [
    { label: 'Javob berdi', value: `${answered}`, hint: `${answeredPct}%`, tone: 'text-emerald-700' },
    { label: 'Ko‘tarmadi yoki band', value: `${noAnswer}`, hint: `${noAnswerPct}%`, tone: 'text-danger' },
    { label: 'Qayta bog‘lanish so‘radi', value: `${callbackReq}`, hint: '', tone: 'text-amber-700' },
    { label: 'Shartnomaga o‘tish', value: `${conversionPct}%`, hint: '', tone: 'text-brand' },
  ];

  return (
    <div className={`${ui.page} space-y-6`}>
      <PageHeader
        shellLook
        icon={<Kanban className="h-4 w-4" />}
        eyebrow="Sotuv"
        title="Lidlar"
        description="Murojaatdan shartnomagacha: har bir lid qaysi bosqichda va kim bilan gaplashish kerak."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <dl className="flex gap-2">
              {headerStats.map((st) => (
                <div key={st.label} className="min-w-[5rem] rounded-xl bg-white/10 px-3 py-2 text-center ring-1 ring-inset ring-white/20">
                  <dd className="text-[20px] font-extrabold leading-none tabular-nums text-white">{st.value}</dd>
                  <dt className="mt-1 text-[12px] font-medium text-white/75">{st.label}</dt>
                </div>
              ))}
            </dl>

            {/* The admin shell already has logout in its top bar and sidebar */}
            {!inAdminShell && (
              <button
                type="button"
                onClick={logout}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl px-3.5 text-[14px] font-semibold text-white ring-1 ring-inset ring-white/30 transition-colors hover:bg-white/10 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40"
              >
                <LogOut className="h-4 w-4" />
                Chiqish
              </button>
            )}
          </div>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
        {/* Call outcomes */}
        <section className={ui.card} aria-label="Qo‘ng‘iroqlar natijasi">
          <div className={ui.cardHeader}>
            <div>
              <h3 className={ui.cardTitle}>Qo‘ng‘iroqlar natijasi</h3>
              <p className={ui.cardSubtitle}>Lidlarga yozilgan barcha urinishlar bo‘yicha</p>
            </div>
            <PhoneCall className="h-5 w-5 text-slate-300" aria-hidden="true" />
          </div>
          <dl className="grid grid-cols-2 divide-line-soft sm:grid-cols-4 sm:divide-x">
            {callStats.map((st) => (
              <div key={st.label} className="px-5 py-4">
                <dt className="text-[13px] text-slate-500">{st.label}</dt>
                <dd className="mt-1 flex items-baseline gap-1.5">
                  <span className={`text-[22px] font-extrabold leading-none tabular-nums ${st.tone}`}>{st.value}</span>
                  {st.hint && <span className="text-[13px] font-semibold text-slate-400 tabular-nums">{st.hint}</span>}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Sales scripts */}
        <section className={`${ui.card} flex flex-col justify-between gap-4 p-5`}>
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-xl bg-brand-tint text-brand">
              <BrainCircuit className="h-5 w-5" />
            </span>
            <div>
              <h3 className={ui.cardTitle}>Sotuv skriptlari va bilim testi</h3>
              <p className={ui.cardSubtitle}>E’tirozlarga javoblar, universitetlar haqida ma’lumot va test natijangiz.</p>
            </div>
          </div>
          <button type="button" onClick={() => navigate('/sales-scripts')} className={`${ui.secondaryButton} h-10 w-full`}>
            Skriptlar va testni ochish
          </button>
        </section>
      </div>

      <KanbanBoard
        leads={safeLeads}
        onUpdateStatus={(id, st) => updateLeadStatus && updateLeadStatus(id, st, user?.full_name)}
        onConvertToStudent={(id, customUser, customPass, customAmount, email, tariffName) =>
          convertLeadToStudent &&
          convertLeadToStudent(id, user?.full_name, customUser, customPass, customAmount, email, tariffName)
        }
        onOpenLeadModal={handleOpenLeadModal}
        onDeleteLead={canEdit ? handleDeleteLead : undefined}
      />

      <LeadModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveLead}
        initialLead={editingLead}
        readOnly={!canEdit}
      />
    </div>
  );
};
