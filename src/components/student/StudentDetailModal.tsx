import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Student, Contract } from '../../types';
import { Button } from '../common/Button';
import { useCentralData } from '../../hooks/useCentralData';
import { useAuth } from '../../contexts/AuthContext';
import { RoadmapTracker } from './RoadmapTracker';
import { DocumentChecklist } from './DocumentChecklist';
import { PaymentModal } from '../finance/PaymentModal';
import {
  User,
  Phone,
  Send,
  Calendar,
  CreditCard,
  Award,
  BookOpen,
  GraduationCap,
  Building,
  UserCheck,
  DollarSign,
  Layers,
  FileCheck,
  Edit3,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  Copy,
  Check,
  ShieldCheck,
  Sparkles,
  ExternalLink,
  ArrowLeft,
} from 'lucide-react';
import { formatDate, formatCurrency, generateTempPassword } from '../../utils/formatters';

interface StudentDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: Student | null;
  contract?: Contract | null;
  onOpenRoadmap?: () => void;
  onOpenDocuments?: () => void;
  onOpenPayment?: () => void;
  onSaveStudent?: (updated: Student) => void;
}

export const StudentDetailModal: React.FC<StudentDetailModalProps> = ({
  isOpen,
  onClose,
  student,
  contract: propContract,
  onOpenRoadmap,
  onOpenDocuments,
  onOpenPayment,
  onSaveStudent,
}) => {
  const { user, role } = useAuth();
  const centralData = useCentralData();

  const [activeTab, setActiveTab] = useState<'info' | 'roadmap' | 'documents'>('info');
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<Partial<Student>>({});
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

  if (!student) return null;

  // Fetch contracts & helper functions directly from centralData
  const contracts = centralData?.contracts || [];
  const activeContract = propContract || contracts.find((c) => c.student_id === student.id) || null;
  const getStudentRoadmap = centralData?.getStudentRoadmap;
  const updateRoadmapStage = centralData?.updateRoadmapStage;
  const getStudentDocuments = centralData?.getStudentDocuments;
  const updateDocumentStatus = centralData?.updateDocumentStatus;
  const updateStudent = centralData?.updateStudent;
  const addPayment = centralData?.addPayment;
  const updateContract = centralData?.updateContract;
  const createUser = centralData?.createUser;
  const resetPassword = centralData?.resetPassword;
  const consultants = centralData?.consultants || [];

  // consultant_id is what the students_delete policy checks, so an unassigned
  // student belongs to nobody and no consultant can act on them. Managers set
  // it here.
  const canAssignConsultant = role === 'ADMIN' || role === 'DIRECTOR';
  const assignedConsultant = consultants.find((c) => c.id === student.consultant_id) || null;

  const handleAssignConsultant = async (consultantId: string) => {
    if (!updateStudent) return;
    const next = consultants.find((c) => c.id === consultantId) || null;
    await updateStudent(
      {
        ...student,
        consultant_id: next ? next.id : undefined,
        consultant_name: next ? next.full_name : undefined,
      },
      user?.full_name || 'Xodim'
    );
  };

  const roadmap = getStudentRoadmap ? getStudentRoadmap(student.id) : [];
  const documents = getStudentDocuments ? getStudentDocuments(student.id) : [];

  const handleCopy = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleStartEdit = () => {
    setEditForm({ ...student });
    setIsEditing(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editForm.full_name) {
      const updatedStudentRecord: Student = {
        ...student,
        ...editForm,
        updated_at: new Date().toISOString(),
      } as Student;

      if (updateStudent) {
        await updateStudent(updatedStudentRecord, user?.full_name || 'Xodim');
      }

      if (onSaveStudent) {
        onSaveStudent(updatedStudentRecord);
      }

      setIsEditing(false);
      alert('O‘quvchi ma’lumotlari muvaffaqiyatli saqlandi va yangilandi!');
    }
  };

  /**
   * Students converted from a lead get an account automatically. These two are
   * for the ones that have none — conversions made while create-staff-user
   * still required an ADMIN left every student without a login.
   *
   * Both go through Edge Functions, which allow staff to act on STUDENT
   * accounts only. A non-staff caller is refused there, not here.
   */
  const [accountBusy, setAccountBusy] = useState(false);

  /**
   * Contract editing is for ADMIN and DIRECTOR only — it changes what a student
   * owes. Staff below that record payments instead, which adjusts the totals
   * through addPayment rather than rewriting the agreement.
   */
  const canEditContract = role === 'ADMIN' || role === 'DIRECTOR';
  const [isEditingContract, setIsEditingContract] = useState(false);
  const [contractForm, setContractForm] = useState({ code: '', amount: 0, paid: 0, tariff: '' });
  const [contractBusy, setContractBusy] = useState(false);

  const openContractEditor = () => {
    if (!activeContract) return;
    setContractForm({
      code: activeContract.contract_code || '',
      amount: activeContract.contract_amount || 0,
      paid: activeContract.paid_amount || 0,
      tariff: activeContract.tariff_name || '',
    });
    setIsEditingContract(true);
  };

  const saveContract = async () => {
    if (!activeContract || !updateContract) return;
    if (contractForm.amount < 0 || contractForm.paid < 0) {
      alert('Summalar manfiy bo‘lishi mumkin emas.');
      return;
    }
    if (contractForm.paid > contractForm.amount) {
      alert('To‘langan summa shartnoma summasidan katta bo‘lishi mumkin emas.');
      return;
    }
    setContractBusy(true);
    const result = await updateContract(
      activeContract.id,
      {
        contract_code: contractForm.code.trim(),
        contract_amount: contractForm.amount,
        paid_amount: contractForm.paid,
        tariff_name: contractForm.tariff.trim(),
      },
      user?.full_name || 'Rahbar'
    );
    setContractBusy(false);
    if (!result.success) {
      alert(`Shartnoma saqlanmadi:\n\n${result.error}`);
      return;
    }
    setIsEditingContract(false);
  };

  const handleCreateStudentAccount = async () => {
    if (!student || !createUser) return;
    const email = window.prompt(
      `${student.full_name} uchun email kiriting — u tizimga kirish logini bo‘ladi:`
    );
    if (!email || !email.includes('@')) {
      if (email !== null) alert('Haqiqiy email manzili kerak.');
      return;
    }
    const password = generateTempPassword();
    setAccountBusy(true);
    const result = await createUser({
      email: email.trim(),
      full_name: student.full_name,
      role: 'STUDENT',
      phone: student.phone,
      password,
      student_id: student.id,
    });
    setAccountBusy(false);
    if (!result.success) {
      alert(`Hisob yaratilmadi:\n\n${result.error}`);
      return;
    }
    alert(
      `${student.full_name} uchun hisob yaratildi.\n\n` +
        `EMAIL: ${email.trim()}\nPAROL: ${password}\n\n` +
        'Parolni talabaga xavfsiz yetkazing — u boshqa hech qayerda saqlanmaydi.'
    );
  };

  const handleResetStudentPassword = async () => {
    if (!student?.user_id || !resetPassword) return;
    const password = generateTempPassword();
    if (!confirm(`${student.full_name} uchun yangi parol o‘rnatilsinmi?`)) return;
    setAccountBusy(true);
    const result = await resetPassword(student.user_id, password);
    setAccountBusy(false);
    if (!result.success) {
      alert(`Parol almashtirilmadi:\n\n${result.error}`);
      return;
    }
    alert(`Yangi parol: ${password}\n\nTalabaga xavfsiz yetkazing.`);
  };

  const handleSavePayment = async (paymentData: any) => {
    if (!addPayment) return;
    const result = await addPayment(paymentData, user?.full_name || 'Xodim');
    if (!result?.success) {
      alert(`To‘lov qabul qilinmadi:\n\n${result?.error || 'Noma’lum xatolik'}`);
      return;
    }
    alert(`$${paymentData.amount} miqdoridagi to‘lov muvaffaqiyatli qabul qilindi! Kvitansiya: ${paymentData.receipt_ref}`);
    setIsPaymentModalOpen(false);
  };

  // Financial calculations
  // Placeholder figures here misreported a student's balance to staff as well;
  // without a contract there is nothing to owe or to have paid.
  const totalAmount = activeContract ? activeContract.contract_amount : 0;
  const paidAmount = activeContract ? activeContract.paid_amount : 0;
  const remainingAmount = activeContract ? activeContract.remaining_amount : Math.max(0, totalAmount - paidAmount);
  const paymentPercentage = Math.round((paidAmount / (totalAmount || 1)) * 100);

  const handleMarkAsInKorea = async () => {
    if (!student) return;
    const confirmMove = window.confirm(`Talaba "${student.full_name}" vizasi tasdiqlanib, Koreyaga ketgan deb belgilansinmi?`);
    if (!confirmMove) return;

    const updated: Student = {
      ...student,
      contract_status: 'Completed',
      notes: 'Koreyaga ketgan va o‘qishni boshlagan (100% Tugallangan)',
      updated_at: new Date().toISOString(),
    };

    if (updateStudent) {
      await updateStudent(updated, user?.full_name || 'Xodim');
    }
    if (onSaveStudent) {
      onSaveStudent(updated);
    }
    alert(`🎉 O‘quvchi ${student.full_name} "Koreyaga Ketgan Talabalar" bo‘limiga muvaffaqiyatli o‘tkazildi!`);
    onClose();
  };

  return (
    <>
      <Modal isOpen={isOpen} onClose={onClose} title="" maxWidth="5xl">
        <div className="bg-slate-900 text-slate-100 min-h-full">
          {/* Glowing Banner Header */}
          <div className="relative overflow-hidden bg-gradient-to-r from-slate-950 via-dongeun-navy to-dongeun-royal p-6 sm:p-8 text-white border-b border-slate-800 shadow-2xl">
            {/* Glass mesh decorative blur circles */}
            <div className="absolute top-0 right-0 w-80 h-80 bg-sky-500/15 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-10 left-1/3 w-60 h-60 bg-blue-600/20 rounded-full blur-2xl pointer-events-none" />

            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-5">
                {/* Avatar Initial Ring */}
                <div className="relative">
                  <div className="h-20 w-20 rounded-2xl bg-gradient-to-br from-sky-400 to-dongeun-royal border-2 border-white/30 text-white text-3xl font-black flex items-center justify-center shadow-xl shadow-sky-950/60 ring-4 ring-sky-400/20">
                    {student.full_name ? student.full_name.charAt(0) : 'T'}
                  </div>
                  <div className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-emerald-500 border-2 border-slate-950 shadow-md ring-2 ring-emerald-400/30" />
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-mono font-bold bg-white/10 text-sky-300 px-3 py-0.5 rounded-full border border-sky-400/30 backdrop-blur-md">
                      🆔 {student.student_code}
                    </span>
                    <span className="text-xs font-extrabold bg-blue-500/20 text-blue-200 px-3 py-0.5 rounded-full border border-blue-400/30 backdrop-blur-md">
                      🎓 {student.program}
                    </span>
                  </div>

                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight mt-1.5 text-white flex items-center gap-2">
                    <span>{student.full_name}</span>
                  </h2>

                  <p className="text-xs sm:text-sm text-slate-300 mt-1 flex flex-wrap items-center gap-3">
                    <span className="flex items-center gap-1.5 text-sky-200 font-semibold">
                      <Building className="w-4 h-4 text-sky-400" />
                      <span>{student.desired_university || 'Kookmin University'}</span>
                    </span>
                    <span className="text-slate-500">•</span>
                    <span className="text-slate-300">
                      Yo‘nalish: <strong className="text-white">{student.desired_major || 'Koreys Tili / Biznes'}</strong>
                    </span>
                  </p>
                </div>
              </div>

              {/* Header Status Badges */}
              <div className="flex flex-wrap md:flex-col items-start md:items-end gap-2.5 shrink-0">
                <div
                  className={`text-xs font-black px-4 py-1.5 rounded-xl border flex items-center gap-2 shadow-lg backdrop-blur-md ${
                    student.payment_status === 'To‘liq to‘langan'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-emerald-950/40'
                      : student.payment_status === 'Qisman to‘langan'
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-amber-950/40'
                      : 'bg-rose-500/20 text-rose-300 border-rose-500/40 shadow-rose-950/40'
                  }`}
                >
                  <DollarSign className="w-4 h-4" />
                  <span>To‘lov: {student.payment_status}</span>
                </div>

                <div className="text-xs font-extrabold px-4 py-1.5 rounded-xl bg-blue-500/20 text-blue-200 border border-blue-400/40 shadow-lg backdrop-blur-md flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-blue-400" />
                  <span>Shartnoma: {student.contract_status}</span>
                </div>
              </div>
            </div>

            {/* Navigation Tabs Bar inside Modal Header */}
            <div className="flex items-center gap-2 mt-6 pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('info');
                  setIsEditing(false);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
                  activeTab === 'info'
                    ? 'bg-white text-dongeun-navy shadow-md'
                    : 'bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white'
                }`}
              >
                <User className="w-4 h-4" />
                <span>Asosiy Profil</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('roadmap');
                  setIsEditing(false);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
                  activeTab === 'roadmap'
                    ? 'bg-dongeun-royal text-white shadow-md ring-2 ring-sky-400/40'
                    : 'bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white'
                }`}
              >
                <Layers className="w-4 h-4 text-sky-300" />
                <span>16-Bosqich Yo‘l Xaritasi</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('documents');
                  setIsEditing(false);
                }}
                className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-2 transition-all cursor-pointer ${
                  activeTab === 'documents'
                    ? 'bg-purple-600 text-white shadow-md ring-2 ring-purple-400/40'
                    : 'bg-white/10 text-slate-300 hover:bg-white/20 hover:text-white'
                }`}
              >
                <FileCheck className="w-4 h-4 text-purple-300" />
                <span>Hujjatlar Tekshiruvi</span>
              </button>
            </div>
          </div>

          {/* Modal Main Content Container */}
          <div className="p-6 sm:p-8 space-y-6 bg-slate-900">
            {isEditing ? (
              <form onSubmit={handleSaveEdit} className="space-y-5 bg-slate-800/80 p-6 rounded-2xl border border-slate-700 shadow-xl">
                <h3 className="text-base font-black text-white flex items-center gap-2 pb-3 border-b border-slate-700">
                  <Edit3 className="w-5 h-5 text-dongeun-royal" />
                  <span>O‘quvchi Ma’lumotlarini Tahrirlash</span>
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">F.I.SH (Ism-Familiya)</label>
                    <input
                      type="text"
                      value={editForm.full_name || ''}
                      onChange={(e) => setEditForm({ ...editForm, full_name: e.target.value })}
                      className="w-full rounded-xl bg-slate-900 border border-slate-700 p-2.5 font-bold text-white focus:border-sky-400 focus:outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Telefon Raqami</label>
                    <input
                      type="text"
                      value={editForm.phone || ''}
                      onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                      className="w-full rounded-xl bg-slate-900 border border-slate-700 p-2.5 font-mono text-white focus:border-sky-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Telegram Nik</label>
                    <input
                      type="text"
                      value={editForm.telegram || ''}
                      onChange={(e) => setEditForm({ ...editForm, telegram: e.target.value })}
                      className="w-full rounded-xl bg-slate-900 border border-slate-700 p-2.5 text-white focus:border-sky-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Pasport Ma'lumoti</label>
                    <input
                      type="text"
                      value={editForm.passport_info || ''}
                      onChange={(e) => setEditForm({ ...editForm, passport_info: e.target.value })}
                      className="w-full rounded-xl bg-slate-900 border border-slate-700 p-2.5 font-mono uppercase text-white focus:border-sky-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-300 mb-1">TOPIK Darajasi</label>
                    <input
                      type="text"
                      value={editForm.topik_level || ''}
                      onChange={(e) => setEditForm({ ...editForm, topik_level: e.target.value })}
                      className="w-full rounded-xl bg-slate-900 border border-slate-700 p-2.5 text-white focus:border-sky-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-300 mb-1">IELTS Bali</label>
                    <input
                      type="text"
                      value={editForm.ielts_score || ''}
                      onChange={(e) => setEditForm({ ...editForm, ielts_score: e.target.value })}
                      className="w-full rounded-xl bg-slate-900 border border-slate-700 p-2.5 text-white focus:border-sky-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Maqsad Qilingan Universitet</label>
                    <input
                      type="text"
                      value={editForm.desired_university || ''}
                      onChange={(e) => setEditForm({ ...editForm, desired_university: e.target.value })}
                      className="w-full rounded-xl bg-slate-900 border border-slate-700 p-2.5 text-white focus:border-sky-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Tanlangan Mutaxassislik/Yo‘nalish</label>
                    <input
                      type="text"
                      value={editForm.desired_major || ''}
                      onChange={(e) => setEditForm({ ...editForm, desired_major: e.target.value })}
                      className="w-full rounded-xl bg-slate-900 border border-slate-700 p-2.5 text-white focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-700">
                  <Button variant="outline" size="sm" type="button" onClick={() => setIsEditing(false)} className="text-slate-300 border-slate-600">
                    Bekor Qilish
                  </Button>
                  <Button variant="primary" size="sm" type="submit" className="bg-sky-600 hover:bg-sky-500 font-bold">
                    💾 Saqlash
                  </Button>
                </div>
              </form>
            ) : activeTab === 'roadmap' ? (
              <div className="space-y-4 bg-slate-950 p-6 rounded-2xl border border-slate-800 shadow-xl">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <h3 className="text-base font-black text-sky-400 flex items-center gap-2">
                    <Layers className="w-5 h-5 text-sky-400" />
                    <span>{student.full_name} — 16-Bosqichli Yo‘l Xaritasi</span>
                  </h3>
                  <Button variant="outline" size="sm" onClick={() => setActiveTab('info')} className="text-xs text-slate-300 border-slate-700">
                    ← Asosiy Profilga Qaytish
                  </Button>
                </div>
                <RoadmapTracker
                  roadmap={roadmap}
                  canEdit={true}
                  onUpdateStage={(stageNum, status, pct) => updateRoadmapStage && updateRoadmapStage(student.id, stageNum, status, pct, user?.full_name)}
                />
              </div>
            ) : activeTab === 'documents' ? (
              <div className="space-y-4 bg-slate-950 p-6 rounded-2xl border border-slate-800 shadow-xl">
                <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                  <h3 className="text-base font-black text-purple-400 flex items-center gap-2">
                    <FileCheck className="w-5 h-5 text-purple-400" />
                    <span>{student.full_name} — Hujjatlar Tekshiruvi</span>
                  </h3>
                  <Button variant="outline" size="sm" onClick={() => setActiveTab('info')} className="text-xs text-slate-300 border-slate-700">
                    ← Asosiy Profilga Qaytish
                  </Button>
                </div>
                <DocumentChecklist
                  documents={documents}
                  canEdit={true}
                  onUpdateStatus={(docType, status, notes, fileName) =>
                    updateDocumentStatus && updateDocumentStatus(student.id, docType, status, notes, user?.full_name, fileName)
                  }
                />
              </div>
            ) : (
              <>
                {/* 3 Top Metric Highlight Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Metric 1: Mas'ul Konsultant */}
                  <div className="bg-slate-800/90 p-4 rounded-2xl border border-slate-700/80 shadow-lg relative overflow-hidden group hover:border-sky-500/50 transition-all">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md">
                        <UserCheck className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Mas'ul Konsultant</span>
                        {canAssignConsultant ? (
                          <select
                            value={student.consultant_id || ''}
                            onChange={(e) => handleAssignConsultant(e.target.value)}
                            className="mt-1 w-full bg-slate-900/80 border border-slate-600 rounded-lg px-2 py-1 text-sm font-bold text-white focus:outline-none focus:border-sky-500"
                          >
                            <option value="">Biriktirilmagan</option>
                            {consultants.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.full_name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <h4 className="text-sm font-black text-white mt-0.5 truncate">
                            {assignedConsultant?.full_name || student.consultant_name || 'Biriktirilmagan'}
                          </h4>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Metric 2: Shartnoma Balansi & Progress */}
                  <div className="bg-slate-800/90 p-4 rounded-2xl border border-slate-700/80 shadow-lg relative overflow-hidden group hover:border-emerald-500/50 transition-all">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-md">
                        <DollarSign className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Moliya Balansi</span>
                          <span className="text-[10px] font-extrabold text-emerald-400 font-mono">{paymentPercentage}%</span>
                        </div>
                        <h4 className="text-sm font-black text-emerald-400 font-mono mt-0.5">
                          ${paidAmount.toLocaleString()} <span className="text-slate-500 font-normal text-xs">/ ${totalAmount.toLocaleString()}</span>
                        </h4>
                      </div>
                    </div>
                    {/* Financial Bar */}
                    <div className="w-full h-1.5 bg-slate-700 rounded-full mt-3 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, paymentPercentage)}%` }}
                      />
                    </div>
                  </div>

                  {/* Metric 3: Hozirgi Bosqich */}
                  <div className="bg-slate-800/90 p-4 rounded-2xl border border-slate-700/80 shadow-lg relative overflow-hidden group hover:border-amber-500/50 transition-all">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center text-white shadow-md">
                        <Layers className="w-5 h-5" />
                      </div>
                      <div>
                        <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Hozirgi Bosqich</span>
                        <h4 className="text-xs font-bold text-amber-300 mt-0.5 truncate max-w-[180px]">
                          {student.notes || '16-Bosqichli Yo‘l Xaritasi'}
                        </h4>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4 Detail Grid Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Card 1: Shaxsiy Ma'lumotlar */}
                  <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700/80 shadow-xl space-y-3.5 hover:border-sky-500/40 transition-all">
                    <div className="flex items-center justify-between border-b border-slate-700 pb-3">
                      <div className="flex items-center gap-2 text-sky-400 font-black text-xs uppercase tracking-wider">
                        <User className="w-4 h-4 text-sky-400" />
                        <span>Shaxsiy Ma’lumotlar</span>
                      </div>
                      <span className="text-[10px] bg-sky-950/80 text-sky-300 px-2 py-0.5 rounded border border-sky-800 font-mono">
                        DE-PROFILE
                      </span>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between py-1.5 border-b border-slate-700/50">
                        <span className="text-slate-400 font-medium">F.I.SH:</span>
                        <span className="font-extrabold text-white text-sm">{student.full_name}</span>
                      </div>

                      <div className="flex items-center justify-between py-1.5 border-b border-slate-700/50">
                        <span className="text-slate-400 font-medium">Telefon:</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold font-mono text-sky-300 text-sm">{student.phone}</span>
                          <button
                            onClick={() => handleCopy(student.phone, 'phone')}
                            className="p-1 rounded bg-slate-700 text-slate-300 hover:text-white hover:bg-slate-600 transition-all"
                            title="Nusxalash"
                          >
                            {copiedField === 'phone' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between py-1.5 border-b border-slate-700/50">
                        <span className="text-slate-400 font-medium">Telegram:</span>
                        <a
                          href={`https://t.me/${(student.telegram || 'user').replace('@', '')}`}
                          target="_blank"
                          rel="noreferrer"
                          className="font-bold text-sky-400 hover:underline flex items-center gap-1"
                        >
                          <Send className="w-3 h-3 text-sky-400" />
                          <span>{student.telegram || '@ko_user'}</span>
                        </a>
                      </div>

                      <div className="flex items-center justify-between py-1.5 border-b border-slate-700/50">
                        <span className="text-slate-400 font-medium">Tug‘ilgan Sana:</span>
                        <span className="font-mono text-slate-200 font-bold">{student.dob || '2003-05-10'}</span>
                      </div>

                      <div className="flex items-center justify-between py-1.5">
                        <span className="text-slate-400 font-medium">Pasport Seriyasi:</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-black text-amber-300 text-sm tracking-wider uppercase">
                            {student.passport_info || 'FA1234567'}
                          </span>
                          <button
                            onClick={() => handleCopy(student.passport_info || 'FA1234567', 'passport')}
                            className="p-1 rounded bg-slate-700 text-slate-300 hover:text-white hover:bg-slate-600 transition-all"
                            title="Nusxalash"
                          >
                            {copiedField === 'passport' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card 2: Akademik va Til Tayyorgarligi */}
                  <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700/80 shadow-xl space-y-3.5 hover:border-purple-500/40 transition-all">
                    <div className="flex items-center justify-between border-b border-slate-700 pb-3">
                      <div className="flex items-center gap-2 text-purple-400 font-black text-xs uppercase tracking-wider">
                        <GraduationCap className="w-4 h-4 text-purple-400" />
                        <span>Akademik va Til Tayyorgarligi</span>
                      </div>
                      <span className="text-[10px] bg-purple-950/80 text-purple-300 px-2 py-0.5 rounded border border-purple-800 font-mono">
                        QUALIFICATIONS
                      </span>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between py-1.5 border-b border-slate-700/50">
                        <span className="text-slate-400 font-medium">TOPIK Darajasi:</span>
                        <span className="font-black px-2.5 py-0.5 rounded-lg bg-purple-900/60 text-purple-300 border border-purple-700/60 font-mono">
                          {student.topik_level || 'TOPIK Yo‘q'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between py-1.5 border-b border-slate-700/50">
                        <span className="text-slate-400 font-medium">IELTS Bali:</span>
                        <span className="font-black px-2.5 py-0.5 rounded-lg bg-sky-900/60 text-sky-300 border border-sky-700/60 font-mono">
                          {student.ielts_score || 'IELTS Yo‘q'}
                        </span>
                      </div>

                      <div className="flex items-center justify-between py-1.5 border-b border-slate-700/50">
                        <span className="text-slate-400 font-medium">Tamomlagan Dargohi:</span>
                        <span className="font-semibold text-slate-200">{student.education || 'O‘rta maxsus kollej/maktab'}</span>
                      </div>

                      <div className="flex items-center justify-between py-1.5 border-b border-slate-700/50">
                        <span className="text-slate-400 font-medium">Koreya Universiteti:</span>
                        <span className="font-black text-sky-300 text-sm">{student.desired_university || 'Dong-A University'}</span>
                      </div>

                      <div className="flex items-center justify-between py-1.5">
                        <span className="text-slate-400 font-medium">Mutaxassislik:</span>
                        <span className="font-bold text-white">{student.desired_major || 'Law & Politics'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Card 3: Shartnoma va Moliya Balansi */}
                  <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700/80 shadow-xl space-y-3.5 hover:border-emerald-500/40 transition-all">
                    <div className="flex items-center justify-between border-b border-slate-700 pb-3">
                      <div className="flex items-center gap-2 text-emerald-400 font-black text-xs uppercase tracking-wider">
                        <FileText className="w-4 h-4 text-emerald-400" />
                        <span>Shartnoma va Moliya Balansi</span>
                      </div>
                      <span className="text-[10px] bg-emerald-950/80 text-emerald-300 px-2 py-0.5 rounded border border-emerald-800 font-mono">
                        CONTRACT & CASH
                      </span>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between py-1.5 border-b border-slate-700/50">
                        <span className="text-slate-400 font-medium">Shartnoma Kodi:</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-white bg-slate-900 px-2 py-0.5 rounded border border-slate-700">
                            {activeContract ? activeContract.contract_code : 'Shartnoma tuzilmagan'}
                          </span>
                          {canEditContract && activeContract && !isEditingContract && (
                            <button
                              type="button"
                              onClick={openContractEditor}
                              className="text-[10px] font-bold uppercase tracking-wider text-amber-300 hover:text-amber-200"
                            >
                              Tahrirlash
                            </button>
                          )}
                        </div>
                      </div>

                      {isEditingContract && activeContract && (
                        <div className="my-2 p-3 rounded-lg bg-slate-950 border border-amber-500/40 space-y-2">
                          <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                            Shartnomani tahrirlash
                          </div>

                          <label className="block text-[10px] text-slate-400">
                            Shartnoma kodi
                            <input
                              value={contractForm.code}
                              onChange={(e) => setContractForm({ ...contractForm, code: e.target.value })}
                              className="mt-0.5 w-full text-xs rounded border border-slate-700 bg-slate-900 px-2 py-1.5 font-mono text-white"
                            />
                          </label>

                          <label className="block text-[10px] text-slate-400">
                            Tarif paketi
                            <input
                              value={contractForm.tariff}
                              onChange={(e) => setContractForm({ ...contractForm, tariff: e.target.value })}
                              className="mt-0.5 w-full text-xs rounded border border-slate-700 bg-slate-900 px-2 py-1.5 text-white"
                            />
                          </label>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <label className="block text-[10px] text-slate-400">
                              Shartnoma summasi ($)
                              <input
                                type="number"
                                min={0}
                                value={contractForm.amount}
                                onChange={(e) =>
                                  setContractForm({ ...contractForm, amount: Number(e.target.value) })
                                }
                                className="mt-0.5 w-full text-xs rounded border border-slate-700 bg-slate-900 px-2 py-1.5 font-mono text-white"
                              />
                            </label>
                            <label className="block text-[10px] text-slate-400">
                              To‘langan ($)
                              <input
                                type="number"
                                min={0}
                                value={contractForm.paid}
                                onChange={(e) =>
                                  setContractForm({ ...contractForm, paid: Number(e.target.value) })
                                }
                                className="mt-0.5 w-full text-xs rounded border border-slate-700 bg-slate-900 px-2 py-1.5 font-mono text-white"
                              />
                            </label>
                          </div>

                          {/* Derived, never typed — the balance and status are
                              recomputed on save so the figures cannot disagree. */}
                          <p className="text-[10px] text-slate-400">
                            Qoldiq:{' '}
                            <span className="font-mono font-bold text-amber-300">
                              {formatCurrency(Math.max(0, contractForm.amount - contractForm.paid))}
                            </span>
                          </p>

                          <div className="flex gap-2 pt-1">
                            <button
                              type="button"
                              disabled={contractBusy}
                              onClick={saveContract}
                              className="flex-1 text-[11px] font-bold rounded bg-emerald-600 hover:bg-emerald-700 text-white py-1.5 disabled:opacity-50"
                            >
                              {contractBusy ? 'Saqlanmoqda...' : 'Saqlash'}
                            </button>
                            <button
                              type="button"
                              disabled={contractBusy}
                              onClick={() => setIsEditingContract(false)}
                              className="flex-1 text-[11px] font-bold rounded border border-slate-600 text-slate-300 py-1.5 disabled:opacity-50"
                            >
                              Bekor qilish
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="flex items-center justify-between py-1.5 border-b border-slate-700/50">
                        <span className="text-slate-400 font-medium">Tarif Paketi:</span>
                        <span className="font-bold text-sky-300">{student.program}</span>
                      </div>

                      <div className="flex items-center justify-between py-1.5 border-b border-slate-700/50">
                        <span className="text-slate-400 font-medium">Jami Summa:</span>
                        <span className="font-mono font-black text-white text-sm">${totalAmount.toLocaleString()}</span>
                      </div>

                      <div className="flex items-center justify-between py-1.5 border-b border-slate-700/50">
                        <span className="text-slate-400 font-medium">To‘langan Summa:</span>
                        <span className="font-mono font-extrabold text-emerald-400 text-sm">${paidAmount.toLocaleString()}</span>
                      </div>

                      <div className="flex items-center justify-between py-1.5">
                        <span className="text-slate-400 font-medium">Qolgan Qarz Balansi:</span>
                        <span className={`font-mono font-black text-sm ${remainingAmount > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                          ${remainingAmount.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Card 4: Konsultatsiya Holati & Tizim Registratsiyasi */}
                  <div className="bg-slate-800/80 p-5 rounded-2xl border border-slate-700/80 shadow-xl space-y-3.5 hover:border-amber-500/40 transition-all">
                    <div className="flex items-center justify-between border-b border-slate-700 pb-3">
                      <div className="flex items-center gap-2 text-amber-400 font-black text-xs uppercase tracking-wider">
                        <Clock className="w-4 h-4 text-amber-400" />
                        <span>Konsultatsiya Holati & Tizim Registratsiyasi</span>
                      </div>
                      <span className="text-[10px] bg-amber-950/80 text-amber-300 px-2 py-0.5 rounded border border-amber-800 font-mono">
                        SYSTEM STATUS
                      </span>
                    </div>

                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between py-1.5 border-b border-slate-700/50">
                        <span className="text-slate-400 font-medium">Registratsiya Sanasi:</span>
                        <span className="font-mono text-slate-300 font-bold">{formatDate(student.created_at)}</span>
                      </div>

                      <div className="flex items-center justify-between py-1.5 border-b border-slate-700/50">
                        <span className="text-slate-400 font-medium">So‘nggi Yangilanish:</span>
                        <span className="font-mono text-slate-300 font-bold">{formatDate(student.updated_at)}</span>
                      </div>

                      <div className="flex items-center justify-between py-1.5 border-b border-slate-700/50">
                        <span className="text-slate-400 font-medium">Tizim Logini:</span>
                        {/* Only the login. Passwords are no longer stored in
                            notes — they are set once at account creation and
                            handed to the student directly. */}
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-extrabold text-sky-400 bg-sky-950/80 px-2 py-0.5 rounded border border-sky-800">
                            {student.user_id
                              ? student.notes && student.notes.includes('Login:')
                                ? student.notes
                                : 'Hisob mavjud'
                              : 'Hisob yaratilmagan'}
                          </span>
                          {student.user_id ? (
                            <button
                              type="button"
                              disabled={accountBusy}
                              onClick={handleResetStudentPassword}
                              className="text-[10px] font-bold uppercase tracking-wider text-amber-300 hover:text-amber-200 disabled:opacity-50"
                            >
                              Parolni tiklash
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={accountBusy}
                              onClick={handleCreateStudentAccount}
                              className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 hover:text-emerald-200 disabled:opacity-50"
                            >
                              Hisob yaratish
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center justify-between py-1.5">
                        <span className="text-slate-400 font-medium">Hujjatlar Statusi:</span>
                        <span className="font-extrabold text-emerald-400 flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          <span>Apostille & Bank Shot Aktiv</span>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Bar - ALWAYS ACTIVE BUTTONS */}
                <div className="pt-6 border-t border-slate-800 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleStartEdit}
                      icon={<Edit3 className="w-4 h-4 text-amber-400" />}
                      className="text-xs font-bold text-amber-300 border-amber-500/30 bg-amber-950/30 hover:bg-amber-900/50 cursor-pointer"
                    >
                      ✏️ Tahrirlash
                    </Button>

                    <Button
                      variant="primary"
                      size="sm"
                      onClick={handleMarkAsInKorea}
                      className="text-xs font-black bg-gradient-to-r from-sky-500 to-indigo-600 hover:from-sky-400 hover:to-indigo-500 text-white shadow-lg shadow-sky-950/50 cursor-pointer border border-sky-400/40"
                    >
                      ✈️ Koreyaga Ketgan Deb Belgilash
                    </Button>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        if (onOpenRoadmap) onOpenRoadmap();
                        setActiveTab('roadmap');
                      }}
                      icon={<Layers className="w-4 h-4" />}
                      className="bg-gradient-to-r from-dongeun-royal to-blue-600 hover:from-blue-600 hover:to-indigo-600 text-white font-black shadow-lg shadow-blue-950/50 cursor-pointer"
                    >
                      🗺️ 16-Bosqich Yo‘l Xaritasi
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (onOpenDocuments) onOpenDocuments();
                        setActiveTab('documents');
                      }}
                      icon={<FileCheck className="w-4 h-4 text-purple-400" />}
                      className="text-xs font-bold text-purple-300 border-purple-500/30 bg-purple-950/30 hover:bg-purple-900/50 cursor-pointer"
                    >
                      📁 Hujjatlar Tekshiruvi
                    </Button>

                    <Button
                      variant="success"
                      size="sm"
                      onClick={() => {
                        if (onOpenPayment) onOpenPayment();
                        setIsPaymentModalOpen(true);
                      }}
                      icon={<DollarSign className="w-4 h-4" />}
                      className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black shadow-lg shadow-emerald-950/50 cursor-pointer"
                    >
                      +$ To‘lov Qabul Qilish
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </Modal>

      {/* Embedded Payment Modal */}
      {student && (
        <PaymentModal
          isOpen={isPaymentModalOpen}
          onClose={() => setIsPaymentModalOpen(false)}
          studentId={student.id}
          studentName={student.full_name}
          onSavePayment={handleSavePayment}
        />
      )}
    </>
  );
};
