import React, { useRef, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useCentralData } from '../../hooks/useCentralData';
import { RoadmapTracker } from '../../components/student/RoadmapTracker';
import { DocumentChecklist } from '../../components/student/DocumentChecklist';
import { PaymentModal } from '../../components/finance/PaymentModal';
import { StudentDetailModal } from '../../components/student/StudentDetailModal';
import { PendingTariffRequestsWidget } from '../../components/crm/PendingTariffRequestsWidget';
import { PageHeader } from '../../components/common/PageHeader';
import { Student } from '../../types';
import { CreditCard, FileCheck, GraduationCap, Layers, Phone, Plane, Search, Trash2, User as UserIcon, UserCheck } from 'lucide-react';
import { formatCurrency, OFFICIAL_DOCUMENT_TYPES } from '../../utils/formatters';
import { initials, ui } from '../../components/layout/admin/adminUi';
import { useFreshIds } from '../../hooks/useFreshIds';
import { useCanEdit } from '../../hooks/useCanEdit';

type Filter = 'active' | 'korea' | 'all';

export const ConsultantDashboard: React.FC = () => {
  const { user, role } = useAuth();
  // ACCOUNTANT: every student, contract and payment visible; no payments
  // taken, stages or documents changed, or students removed.
  const canEdit = useCanEdit();
  const centralData = useCentralData();

  const students = centralData?.students || [];
  const contracts = centralData?.contracts || [];
  const payments = centralData?.payments || [];
  const getStudentRoadmap = centralData?.getStudentRoadmap;
  const updateRoadmapStage = centralData?.updateRoadmapStage;
  const getStudentDocuments = centralData?.getStudentDocuments;
  const updateDocumentStatus = centralData?.updateDocumentStatus;
  const addPayment = centralData?.addPayment;
  const deleteStudent = centralData?.deleteStudent;
  const consultants = centralData?.consultants || [];

  /** The consultants row for whoever is signed in - what RLS matches on. */
  const myConsultantId = consultants.find((c: any) => c?.user_id === user?.id)?.id;

  /**
   * Removing a student takes their contracts, payments, documents, follow-ups
   * and roadmap progress with them, so the confirmation spells that out. The
   * server refuses anything the caller may not delete - a consultant may only
   * remove a student assigned to them.
   */
  const handleDeleteStudent = async (student: any) => {
    if (!deleteStudent) return;
    const paid = (contracts || [])
      .filter((c: any) => c?.student_id === student.id)
      .reduce((sum: number, c: any) => sum + (c?.paid_amount || 0), 0);

    const warning = paid > 0
      ? `\n\nDIQQAT: bu talaba ${formatCurrency(paid)} to‘lagan. O‘chirilsa, bu to‘lov hisobotlardan butunlay yo‘qoladi.`
      : '';

    if (
      !confirm(
        `${student.full_name} butunlay o‘chiriladi.\n\n` +
          'Shartnoma, to‘lovlar, hujjatlar va yo‘l xaritasi ham o‘chadi. ' +
          'Bu amalni ortga qaytarib bo‘lmaydi.' +
          warning +
          '\n\nDavom etasizmi?'
      )
    ) {
      return;
    }
    const result = await deleteStudent(student.id, user?.full_name || 'Konsultant');
    if (!result.success) {
      alert(`O‘chirilmadi:\n\n${result.error}`);
    }
  };

  const safeStudents = Array.isArray(students) ? students : [];
  const safeContracts = Array.isArray(contracts) ? contracts : [];

  // The selection is kept as an id, so the workspace always shows the latest
  // copy of the student (realtime updates replace the object).
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Opens on the roadmap; documents are one tab away.
  const [activeTab, setActiveTab] = useState<'roadmap' | 'documents'>('roadmap');
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [studentFilterTab, setStudentFilterTab] = useState<Filter>('active');
  const [query, setQuery] = useState('');
  const workspaceRef = useRef<HTMLElement>(null);

  const inKorea = (s: Student) => s.contract_status === 'Completed' || !!s.notes?.includes('Koreyaga ketgan');
  const activeStudentsList = safeStudents.filter((s) => !inKorea(s));
  const koreaStudentsList = safeStudents.filter(inKorea);

  /** Mirrors student_has_payments(): a payment row, or a contract with money paid. */
  const hasPayments = (studentId: string) =>
    (Array.isArray(payments) ? payments : []).some((p: any) => p?.student_id === studentId) ||
    (Array.isArray(contracts) ? contracts : []).some(
      (c: any) => c?.student_id === studentId && (c?.paid_amount || 0) > 0
    );

  /**
   * ADMIN and DIRECTOR may remove anyone; a consultant their own students,
   * plus unassigned ones that have not paid anything. Mirrors the
   * students_delete policy - the server is still the authority, this just
   * hides a button that would always be refused.
   */
  const canDelete = (student: any) =>
    role === 'ADMIN' ||
    role === 'DIRECTOR' ||
    (role === 'CONSULTANT' &&
      ((!!myConsultantId && student?.consultant_id === myConsultantId) ||
        (!student?.consultant_id && !hasPayments(student?.id))));

  const byFilter = studentFilterTab === 'active' ? activeStudentsList : studentFilterTab === 'korea' ? koreaStudentsList : safeStudents;
  const q = query.trim().toLowerCase();
  const filteredStudents = byFilter.filter((s) =>
    `${s.full_name || ''} ${s.phone || ''} ${s.program || ''} ${s.desired_university || ''} ${s.student_code || ''}`.toLowerCase().includes(q)
  );

  const activeStudent =
    safeStudents.find((s) => s.id === selectedId) || (filteredStudents.length > 0 ? filteredStudents[0] : null);
  const activeContract = activeStudent ? safeContracts.find((c) => c.student_id === activeStudent.id) : null;

  const roadmap = activeStudent && getStudentRoadmap ? getStudentRoadmap(activeStudent.id) : [];
  const documents = activeStudent && getStudentDocuments ? getStudentDocuments(activeStudent.id) : [];

  // Per-student progress for the list: roadmap stages and documents done.
  const progressOf = (id: string) => {
    const rm = getStudentRoadmap ? getStudentRoadmap(id) : [];
    const docs = getStudentDocuments ? getStudentDocuments(id) : [];
    const stages = rm.filter((r) => r?.status === 'Tugallangan').length;
    const docsDone = docs.filter((d) => d?.status === 'Verified' || d?.status === 'Uploaded').length;
    return { stages, stageTotal: rm.length || 16, docsDone, docTotal: OFFICIAL_DOCUMENT_TYPES.length };
  };

  const freshStudents = useFreshIds(safeStudents.map((s) => s.id));

  const handleSavePayment = async (paymentData: any) => {
    if (!addPayment) return;
    const result = await addPayment(paymentData, user?.full_name || 'Konsultant');
    if (!result?.success) {
      alert(`To‘lov qabul qilinmadi:\n\n${result?.error || 'Noma’lum xatolik'}`);
      return;
    }
    alert(`$${paymentData.amount} miqdoridagi to‘lov muvaffaqiyatli qabul qilindi! Kvitansiya: ${paymentData.receipt_ref}`);
  };

  const selectStudent = (student: Student) => {
    setSelectedId(student.id);
    // Below lg the workspace sits under the list; bring it into view.
    if (window.innerWidth < 1024 && workspaceRef.current) {
      const top = workspaceRef.current.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  };

  const visaRate = safeStudents.length > 0 ? `${Math.round((koreaStudentsList.length / safeStudents.length) * 100)}%` : '-';
  const stats = [
    { label: 'Jami talaba', value: safeStudents.length },
    { label: 'Jarayonda', value: activeStudentsList.length },
    { label: 'Koreyada', value: koreaStudentsList.length },
    { label: 'Viza natijasi', value: visaRate },
  ];

  const filters: { id: Filter; label: string; count: number }[] = [
    { id: 'active', label: 'Jarayonda', count: activeStudentsList.length },
    { id: 'korea', label: 'Koreyada', count: koreaStudentsList.length },
    { id: 'all', label: 'Barchasi', count: safeStudents.length },
  ];

  const firstName = (user?.full_name || 'Konsultant').split(' ')[0];
  // The same workspace serves call center, director and admin at their own
  // paths; only a consultant has students of their own.
  const isConsultant = role === 'CONSULTANT';
  const listTitle = isConsultant ? 'Talabalarim' : 'Talabalar';
  const roleLabel: Record<string, string> = { CONSULTANT: 'Konsultant', CALL_CENTER: 'Call center', DIRECTOR: 'Rahbar', ADMIN: 'Admin' };

  return (
    <div className={`${ui.page} space-y-6`}>
      <PageHeader
        shellLook
        icon={<UserCheck className="h-4 w-4" />}
        eyebrow={roleLabel[role || ''] || 'Talabalar'}
        title={`Salom, ${firstName}`}
        description={`${isConsultant ? 'Talabalaringizning' : 'Talabalarning'} yo‘l xaritasi, hujjatlari va to‘lovlari bir joyda.`}
        footer={
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {stats.map((st) => (
              <div key={st.label} className="rounded-xl bg-white/10 px-4 py-3 ring-1 ring-inset ring-white/15">
                <dt className="text-[12px] font-medium text-white/70">{st.label}</dt>
                <dd className="mt-0.5 text-[22px] font-extrabold leading-tight tabular-nums text-white">{st.value}</dd>
              </div>
            ))}
          </dl>
        }
      />

      <PendingTariffRequestsWidget />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[22rem_minmax(0,1fr)]">
        {/* Students */}
        <section className={`${ui.card} flex flex-col overflow-hidden lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)]`} aria-label={listTitle}>
          <div className="space-y-3 border-b border-line-soft p-4">
            <div className="flex items-baseline justify-between">
              <h3 className={ui.cardTitle}>{listTitle}</h3>
              <span className="text-[13px] text-slate-500 tabular-nums">{filteredStudents.length} ta</span>
            </div>
            <label className="relative block">
              <span className="sr-only">Talabani qidirish</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ism, telefon yoki ID"
                className={`${ui.input} pl-9`}
              />
            </label>
            <div role="tablist" aria-label="Talabalar" className="grid grid-cols-3 gap-1 rounded-xl bg-mist p-1">
              {filters.map((f) => {
                const active = studentFilterTab === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setStudentFilterTab(f.id)}
                    className={`inline-flex h-8 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-lg text-[12px] font-semibold transition-[background-color,color,box-shadow] duration-200 ${
                      active ? 'bg-white text-ink shadow-[0_1px_2px_rgba(15,27,61,0.1)]' : 'text-slate-500 hover:text-ink'
                    }`}
                  >
                    {f.label}
                    <span className={`tabular-nums ${active ? 'text-slate-400' : 'text-slate-400/80'}`}>{f.count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <ul key={studentFilterTab} className="de-swap min-h-0 flex-1 divide-y divide-line-soft overflow-y-auto">
            {filteredStudents.length === 0 ? (
              <li className="px-4 py-10 text-center text-[14px] text-slate-500">
                {q ? 'Bu qidiruvga mos talaba yo‘q.' : 'Bu bo‘limda talaba yo‘q.'}
              </li>
            ) : (
              filteredStudents.map((student) => {
                const selected = activeStudent?.id === student.id;
                const pr = progressOf(student.id);
                return (
                  <li key={student.id} className={freshStudents.has(student.id) ? 'de-enter' : ''}>
                    <button
                      type="button"
                      onClick={() => selectStudent(student)}
                      aria-current={selected ? 'true' : undefined}
                      className={`relative flex w-full cursor-pointer gap-3 px-4 py-3 text-left transition-colors duration-200 focus:outline-none focus-visible:bg-canvas ${
                        selected ? 'bg-brand-tint' : 'hover:bg-canvas'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-brand transition-opacity duration-200 ${selected ? 'opacity-100' : 'opacity-0'}`}
                      />
                      <span
                        className={`grid h-9 w-9 flex-shrink-0 place-items-center rounded-full text-[12px] font-bold transition-colors duration-200 ${
                          selected ? 'bg-brand text-white' : 'bg-brand-tint text-brand'
                        }`}
                      >
                        {initials(student.full_name)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="truncate text-[14px] font-semibold text-ink">{student.full_name}</span>
                          {inKorea(student) && <Plane className="h-3.5 w-3.5 flex-shrink-0 text-sky-600" aria-label="Koreyada" />}
                        </span>
                        <span className="block truncate text-[12px] text-slate-500">{student.program || 'Dastur kiritilmagan'}</span>
                        <span className="mt-2 grid grid-cols-2 gap-2" aria-hidden="true">
                          <span>
                            <span className="flex justify-between text-[10px] font-medium text-slate-400">
                              <span>Yo‘l</span>
                              <span className="tabular-nums">{pr.stages}/{pr.stageTotal}</span>
                            </span>
                            <span className="mt-0.5 block h-1 overflow-hidden rounded-full bg-line">
                              <span className="block h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${(pr.stages / pr.stageTotal) * 100}%` }} />
                            </span>
                          </span>
                          <span>
                            <span className="flex justify-between text-[10px] font-medium text-slate-400">
                              <span>Hujjat</span>
                              <span className="tabular-nums">{pr.docsDone}/{pr.docTotal}</span>
                            </span>
                            <span className="mt-0.5 block h-1 overflow-hidden rounded-full bg-line">
                              <span className="block h-full rounded-full bg-emerald-500 transition-[width] duration-500" style={{ width: `${(pr.docsDone / pr.docTotal) * 100}%` }} />
                            </span>
                          </span>
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </section>

        {/* Workspace for the selected student */}
        <section ref={workspaceRef} className="min-w-0 scroll-mt-24" aria-label="Tanlangan talaba">
          {activeStudent ? (
            <div key={activeStudent.id} className="de-swap space-y-4">
              <div className={`${ui.card} p-5`}>
                <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-full bg-brand text-[15px] font-bold text-white">
                      {initials(activeStudent.full_name)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[12px] font-semibold text-slate-400 tabular-nums">{activeStudent.student_code}</p>
                      <h3 className="text-[18px] font-bold leading-snug">{activeStudent.full_name}</h3>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-slate-600">
                        {activeStudent.program && <span className="font-medium text-brand">{activeStudent.program}</span>}
                        {activeStudent.desired_university && (
                          <span className="flex items-center gap-1">
                            <GraduationCap className="h-3.5 w-3.5 text-slate-400" />
                            {activeStudent.desired_university}
                          </span>
                        )}
                        {activeStudent.phone && (
                          <a
                            href={`tel:${activeStudent.phone.replace(/[^\d+]/g, '')}`}
                            className="flex items-center gap-1 font-medium text-brand tabular-nums hover:underline"
                          >
                            <Phone className="h-3.5 w-3.5" />
                            {activeStudent.phone}
                          </a>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-shrink-0 flex-wrap gap-2">
                    <button type="button" onClick={() => setIsDetailModalOpen(true)} className={`${ui.secondaryButton} h-10`}>
                      <UserIcon className="h-4 w-4" />
                      Profil
                    </button>
                    {canEdit && (
                    <button
                      type="button"
                      onClick={() => setIsPaymentModalOpen(true)}
                      className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-emerald-600 px-4 text-[14px] font-bold text-white transition-[background-color,transform] duration-150 hover:bg-emerald-700 active:scale-[0.97] focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-600/30"
                    >
                      <CreditCard className="h-4 w-4" />
                      To‘lov qabul qilish
                    </button>
                    )}
                    {canEdit && canDelete(activeStudent) && (
                      <button
                        type="button"
                        onClick={() => handleDeleteStudent(activeStudent)}
                        className={`${ui.iconButton} h-10 w-10 hover:bg-danger-tint hover:text-danger`}
                        aria-label={`${activeStudent.full_name}ni o‘chirish`}
                        title="Talabani o‘chirish"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                <div role="tablist" aria-label="Bo‘lim" className="mt-5 flex gap-1.5 border-t border-line-soft pt-4">
                  {([
                    { id: 'roadmap', label: 'Yo‘l xaritasi', icon: <Layers className="h-4 w-4" /> },
                    { id: 'documents', label: 'Hujjatlar', icon: <FileCheck className="h-4 w-4" /> },
                  ] as const).map((t) => {
                    const active = activeTab === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setActiveTab(t.id)}
                        className={`inline-flex h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-xl px-4 text-[14px] font-semibold transition-colors duration-200 active:scale-[0.97] ${
                          active ? 'bg-ink text-white' : 'bg-white text-slate-600 ring-1 ring-inset ring-line-strong hover:text-ink hover:ring-brand'
                        }`}
                      >
                        {t.icon}
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div key={activeTab} className={`${ui.card} de-swap p-5`}>
                {activeTab === 'roadmap' ? (
                  <RoadmapTracker
                    roadmap={roadmap}
                    canEdit={canEdit}
                    onUpdateStage={(stageNum, status, pct) =>
                      updateRoadmapStage && updateRoadmapStage(activeStudent.id, stageNum, status, pct, user?.full_name)
                    }
                  />
                ) : (
                  <DocumentChecklist
                    documents={documents}
                    canEdit={canEdit}
                    onUpdateStatus={(docType, status, notes) =>
                      updateDocumentStatus && updateDocumentStatus(activeStudent.id, docType, status, notes, user?.full_name)
                    }
                  />
                )}
              </div>
            </div>
          ) : (
            <div className={`${ui.card} flex flex-col items-center px-6 py-16 text-center`}>
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-tint text-brand">
                <UserCheck className="h-6 w-6" />
              </span>
              <p className="mt-4 max-w-sm text-[14px] text-slate-500">
                {safeStudents.length === 0
                  ? 'Sizga hali talaba biriktirilmagan. Lid shartnomaga o‘tgach, talaba shu yerda paydo bo‘ladi.'
                  : 'Yo‘l xaritasi va hujjatlarini ko‘rish uchun chapdan talabani tanlang.'}
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Student Full Detail Modal */}
      {activeStudent && (
        <StudentDetailModal
          isOpen={isDetailModalOpen}
          onClose={() => setIsDetailModalOpen(false)}
          student={activeStudent}
          contract={activeContract}
          onOpenRoadmap={() => setActiveTab('roadmap')}
          onOpenDocuments={() => setActiveTab('documents')}
          onOpenPayment={() => setIsPaymentModalOpen(true)}
        />
      )}

      {/* Payment Modal */}
      {canEdit && activeStudent && (
        <PaymentModal
          isOpen={isPaymentModalOpen}
          onClose={() => setIsPaymentModalOpen(false)}
          studentId={activeStudent.id}
          studentName={activeStudent?.full_name || ''}
          student={activeStudent}
          onSavePayment={handleSavePayment}
        />
      )}
    </div>
  );
};
