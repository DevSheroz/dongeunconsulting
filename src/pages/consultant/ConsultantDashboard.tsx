import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useCentralData } from '../../hooks/useCentralData';
import { RoadmapTracker } from '../../components/student/RoadmapTracker';
import { DocumentChecklist } from '../../components/student/DocumentChecklist';
import { PaymentModal } from '../../components/finance/PaymentModal';
import { StudentDetailModal } from '../../components/student/StudentDetailModal';
import { PendingTariffRequestsWidget } from '../../components/crm/PendingTariffRequestsWidget';
import { Student, StageStatus, DocumentStatus, Contract } from '../../types';
import { CircleDot, DollarSign, FileCheck, Filter, GraduationCap, Layers, Plane, Trash2, User as UserIcon, UserCheck, Users } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';
import { Button } from '../../components/common/Button';

export const ConsultantDashboard: React.FC = () => {
  const { user, role } = useAuth();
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

  /** The consultants row for whoever is signed in — what RLS matches on. */
  const myConsultantId = consultants.find((c: any) => c?.user_id === user?.id)?.id;

  /**
   * Removing a student takes their contracts, payments, documents, follow-ups
   * and roadmap progress with them, so the confirmation spells that out. The
   * server refuses anything the caller may not delete — a consultant may only
   * remove a student assigned to them.
   */
  const handleDeleteStudent = async (student: any, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!deleteStudent) return;
    const paid = (contracts || [])
      .filter((c: any) => c?.student_id === student.id)
      .reduce((sum: number, c: any) => sum + (c?.paid_amount || 0), 0);

    const warning = paid > 0
      ? `\n\n⚠️ DIQQAT: bu talaba ${formatCurrency(paid)} to‘lagan. O‘chirilsa, bu to‘lov hisobotlardan butunlay yo‘qoladi.`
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

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(safeStudents.length > 0 ? safeStudents[0] : null);
  const [activeTab, setActiveTab] = useState<'roadmap' | 'documents'>('roadmap');
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  const [studentFilterTab, setStudentFilterTab] = useState<'active' | 'korea' | 'all'>('active');

  const activeStudentsList = safeStudents.filter((s) => s.contract_status !== 'Completed' && !s.notes?.includes('Koreyaga ketgan'));
  const koreaStudentsList = safeStudents.filter((s) => s.contract_status === 'Completed' || s.notes?.includes('Koreyaga ketgan'));

  /** Mirrors student_has_payments(): a payment row, or a contract with money paid. */
  const hasPayments = (studentId: string) =>
    (Array.isArray(payments) ? payments : []).some((p: any) => p?.student_id === studentId) ||
    (Array.isArray(contracts) ? contracts : []).some(
      (c: any) => c?.student_id === studentId && (c?.paid_amount || 0) > 0
    );

  /**
   * ADMIN and DIRECTOR may remove anyone; a consultant their own students,
   * plus unassigned ones that have not paid anything. Mirrors the
   * students_delete policy — the server is still the authority, this just
   * hides a button that would always be refused.
   */
  const canDelete = (student: any) =>
    role === 'ADMIN' ||
    role === 'DIRECTOR' ||
    (role === 'CONSULTANT' &&
      ((!!myConsultantId && student?.consultant_id === myConsultantId) ||
        (!student?.consultant_id && !hasPayments(student?.id))));

  const filteredStudents =
    studentFilterTab === 'active'
      ? activeStudentsList
      : studentFilterTab === 'korea'
      ? koreaStudentsList
      : safeStudents;

  const activeStudent = selectedStudent || (filteredStudents.length > 0 ? filteredStudents[0] : null);
  const activeContract = activeStudent ? safeContracts.find((c) => c.student_id === activeStudent.id) : null;

  const roadmap = activeStudent && getStudentRoadmap ? getStudentRoadmap(activeStudent.id) : [];
  const documents = activeStudent && getStudentDocuments ? getStudentDocuments(activeStudent.id) : [];

  const handleSavePayment = async (paymentData: any) => {
    if (!addPayment) return;
    const result = await addPayment(paymentData, user?.full_name || 'Konsultant');
    if (!result?.success) {
      alert(`To‘lov qabul qilinmadi:\n\n${result?.error || 'Noma’lum xatolik'}`);
      return;
    }
    alert(`$${paymentData.amount} miqdoridagi to‘lov muvaffaqiyatli qabul qilindi! Kvitansiya: ${paymentData.receipt_ref}`);
  };

  const handleOpenDetailModal = (student: Student, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedStudent(student);
    setIsDetailModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-dongeun-navy via-slate-900 to-dongeun-royal text-white p-5 rounded-2xl shadow-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sky-400 font-bold text-xs uppercase tracking-widest">
            <UserCheck className="w-4 h-4 text-sky-400" />
            <span>Koreya Ta’lim Konsultanti Paneli</span>
          </div>
          <h2 className="text-xl font-black mt-1 text-white">Salom, {user?.full_name || 'Konsultant'}</h2>
          <p className="text-xs text-slate-300 mt-0.5">
            Sizga biriktirilgan talabalarni va 16-bosqichli yo‘l xaritasini boshqaring
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsDetailModalOpen(true)}
            icon={<UserIcon className="w-4 h-4 text-sky-400" />}
            className="border-slate-700 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs"
          >
            Profilim
          </Button>
          <Button
            variant="success"
            size="md"
            onClick={() => setIsPaymentModalOpen(true)}
            icon={<DollarSign className="w-4 h-4" />}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 shadow-lg shadow-emerald-950/40"
          >
            To‘lov Qabul Qilish (Kassa)
          </Button>
        </div>
      </div>

      {/* 📊 Consultant Student Performance Analytics */}
      <div className="bg-slate-900 text-white p-4 rounded-xl border border-slate-800 shadow-md">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3">
          <div className="flex items-center gap-2 text-xs font-black uppercase text-amber-400">
            <Layers className="w-4 h-4 text-amber-400" />
            <span>Talabalar Yo‘l Xaritasi va Viza Jarayoni Analitikasi</span>
          </div>
          <span className="text-[10px] text-slate-400 font-mono">Konsultatsiya ko‘rsatkichlari</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
            <div className="text-[10px] font-bold text-slate-400 uppercase">Jami Talabalar</div>
            <div className="text-base sm:text-lg font-black text-white mt-1">{safeStudents.length} ta</div>
          </div>

          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
            <div className="text-[10px] font-bold text-slate-400 uppercase">Aktiv Jarayonda</div>
            <div className="text-base sm:text-lg font-black text-amber-300 mt-1">{activeStudentsList.length} ta</div>
          </div>

          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
            <div className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1.5"><Plane className="w-3 h-3" /> Koreyaga Ketgan</div>
            <div className="text-base sm:text-lg font-black text-emerald-400 mt-1">{koreaStudentsList.length} ta</div>
          </div>

          <div className="bg-slate-950 p-3 rounded-lg border border-slate-800">
            <div className="text-[10px] font-bold text-slate-400 uppercase">Viza Natijasi (%)</div>
            <div className="text-base sm:text-lg font-black text-sky-400 mt-1">
              {safeStudents.length > 0 ? Math.round((koreaStudentsList.length / safeStudents.length) * 100) : 100}%
            </div>
          </div>
        </div>
      </div>

      {/* Pending Student Tariff Requests Widget */}
      <PendingTariffRequestsWidget />

      {/* Main Consultant Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Column: Assigned Students List */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3 lg:col-span-1 h-fit sticky top-4">
          <div className="border-b border-slate-100 pb-2.5 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase text-slate-900 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-dongeun-royal" />
                <span>Talabalarim ({filteredStudents.length})</span>
              </h3>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-[10px] font-bold">
              <button
                type="button"
                onClick={() => setStudentFilterTab('active')}
                className={`flex-1 py-1 px-1 rounded-lg text-center transition-all cursor-pointer ${
                  studentFilterTab === 'active'
                    ? 'bg-white text-emerald-600 shadow-xs font-black'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <CircleDot className="w-3.5 h-3.5" /> Aktiv ({activeStudentsList.length})
              </button>

              <button
                type="button"
                onClick={() => setStudentFilterTab('korea')}
                className={`flex-1 py-1 px-1 rounded-lg text-center transition-all cursor-pointer ${
                  studentFilterTab === 'korea'
                    ? 'bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow-xs font-black'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Plane className="w-3.5 h-3.5" /> Koreyada ({koreaStudentsList.length})
              </button>

              <button
                type="button"
                onClick={() => setStudentFilterTab('all')}
                className={`py-1 px-1.5 rounded-lg text-center transition-all cursor-pointer ${
                  studentFilterTab === 'all'
                    ? 'bg-white text-slate-900 shadow-xs font-black'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Barchasi ({safeStudents.length})
              </button>
            </div>
          </div>

          <div className="space-y-2 max-h-[calc(100vh-200px)] min-h-[650px] overflow-y-auto pr-1">
            {filteredStudents.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-400 italic">Ushbu bo‘limda talabalar mavjud emas</div>
            ) : (
              filteredStudents.map((student) => {
                const isSelected = activeStudent?.id === student?.id;
                const isInKorea = student?.contract_status === 'Completed' || student?.notes?.includes('Koreyaga ketgan');
                return (
                  <div
                    key={student?.id || Math.random()}
                    onClick={() => {
                      setSelectedStudent(student);
                      setIsDetailModalOpen(true);
                    }}
                    className={`p-3.5 rounded-xl cursor-pointer border transition-all text-xs flex flex-col justify-between group ${
                      isSelected
                        ? 'bg-dongeun-royal text-white font-bold border-dongeun-royal shadow-md'
                        : isInKorea
                        ? 'bg-sky-50/70 text-slate-800 border-sky-200 hover:border-sky-300 hover:shadow-xs'
                        : 'bg-slate-50 text-slate-800 border-slate-200 hover:border-slate-300 hover:shadow-xs'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-extrabold text-sm truncate">{student?.full_name || 'Talaba'}</span>
                        {isInKorea && (
                          <span className="text-[9px] font-black bg-sky-500 text-white px-1.5 py-0.2 rounded-full">
                            <Plane className="w-2.5 h-2.5" /> KOREYADA
                          </span>
                        )}
                      </div>
                      <div className={`text-[11px] mt-1 font-medium ${isSelected ? 'text-sky-100' : 'text-slate-600'}`}>
                        {student?.program || 'Dastur'}
                      </div>
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-white/10 flex items-center justify-between">
                      <span className={`text-[10px] font-semibold ${isSelected ? 'text-sky-200' : 'text-slate-400'}`}>
                        <GraduationCap className="w-3 h-3 inline-block mr-1 -mt-0.5" />{student?.desired_university || 'Koreya Univ.'}
                      </span>
                      {canDelete(student) && (
                      <button
                        onClick={(e) => handleDeleteStudent(student, e)}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold transition-all mr-1 ${
                          isSelected
                            ? 'text-sky-100 hover:bg-red-500 hover:text-white'
                            : 'text-slate-400 hover:bg-red-600 hover:text-white'
                        }`}
                        title="Talabani o‘chirish"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      )}
                      <button
                        onClick={(e) => handleOpenDetailModal(student, e)}
                        className={`px-2 py-0.5 rounded text-[10px] font-extrabold flex items-center gap-1 transition-all ${
                          isSelected
                            ? 'bg-white text-dongeun-navy hover:bg-sky-50 shadow-xs'
                            : 'bg-dongeun-royal/10 text-dongeun-royal hover:bg-dongeun-royal hover:text-white'
                        }`}
                        title="Talaba profilini ochish"
                      >
                        <UserIcon className="w-3 h-3" />
                        <span>Profil</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Selected Student Roadmap & Documents (Desktop Only side-by-side view) */}
        <div className="hidden lg:block lg:col-span-3 space-y-4">
          {activeStudent ? (
            <>
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold font-mono text-slate-400">ID: {activeStudent?.student_code}</span>
                    <span className="text-xs font-bold text-dongeun-royal bg-blue-50 px-2 py-0.5 rounded">
                      {activeStudent?.program}
                    </span>
                  </div>
                  <h3 className="text-lg font-black text-slate-900 mt-1 flex items-center gap-2">
                    <span>{activeStudent?.full_name}</span>
                    <button
                      onClick={() => setIsDetailModalOpen(true)}
                      className="text-xs font-bold text-dongeun-royal bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg border border-blue-200 flex items-center gap-1 transition-all"
                    >
                      <UserIcon className="w-3.5 h-3.5" />
                      <span>Barcha Ma'lumotlari (Profil)</span>
                    </button>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    O‘quv dargohi: {activeStudent?.desired_university || 'Koreya Universitetlari'} | Tel: {activeStudent?.phone}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant={activeTab === 'roadmap' ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => setActiveTab('roadmap')}
                    icon={<Layers className="w-3.5 h-3.5" />}
                  >
                    16-Bosqich Yo‘l Xaritasi
                  </Button>
                  <Button
                    variant={activeTab === 'documents' ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => setActiveTab('documents')}
                    icon={<FileCheck className="w-3.5 h-3.5" />}
                  >
                    Hujjatlar Tekshiruvi
                  </Button>
                </div>
              </div>

              {/* Active Panel View */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                {activeTab === 'roadmap' ? (
                  <RoadmapTracker
                    roadmap={roadmap}
                    canEdit={true}
                    onUpdateStage={(stageNum, status, pct) => updateRoadmapStage && updateRoadmapStage(activeStudent.id, stageNum, status, pct, user?.full_name)}
                  />
                ) : (
                  <DocumentChecklist
                    documents={documents}
                    canEdit={true}
                    onUpdateStatus={(docType, status, notes) => updateDocumentStatus && updateDocumentStatus(activeStudent.id, docType, status, notes, user?.full_name)}
                  />
                )}
              </div>
            </>
          ) : (
            <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center text-slate-400 italic">
              Ko‘rish uchun talabani tanlang
            </div>
          )}
        </div>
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
      {activeStudent && (
        <PaymentModal
          isOpen={isPaymentModalOpen}
          onClose={() => setIsPaymentModalOpen(false)}
          studentId={activeStudent.id}
          studentName={activeStudent?.full_name || ''}
          onSavePayment={handleSavePayment}
        />
      )}
    </div>
  );
};
