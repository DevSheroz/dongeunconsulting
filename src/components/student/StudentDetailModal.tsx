import React, { useState } from 'react';
import { Modal } from '../common/Modal';
import { Student, Contract } from '../../types';
import { useCentralData } from '../../hooks/useCentralData';
import { useAuth } from '../../contexts/AuthContext';
import { useCanEdit } from '../../hooks/useCanEdit';
import { RoadmapTracker } from './RoadmapTracker';
import { DocumentChecklist } from './DocumentChecklist';
import { PaymentModal } from '../finance/PaymentModal';
import {
  Check,
  Copy,
  CreditCard,
  FileCheck,
  FileText,
  GraduationCap,
  KeyRound,
  Layers,
  Pencil,
  Plane,
  Send,
  User,
  UserCheck,
} from 'lucide-react';
import { formatDate, formatCurrency, generateTempPassword, OFFICIAL_DOCUMENT_TYPES } from '../../utils/formatters';
import { initials, ui } from '../layout/admin/adminUi';

interface StudentDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: Student | null;
  contract?: Contract | null;
  onOpenRoadmap?: () => void;
  onOpenDocuments?: () => void;
  /** Kept for callers; payments are taken in this modal's own dialog. */
  onOpenPayment?: () => void;
  onSaveStudent?: (updated: Student) => void;
}

const KOREA_NOTE = 'Koreyaga ketgan va o‘qishni boshlagan (100% Tugallangan)';
const EMPTY = 'kiritilmagan';
const label = 'mb-1.5 block text-[13px] font-semibold text-ink';

/** One labelled value in a section. Missing values say so instead of inventing one. */
const Row: React.FC<{ k: string; v?: React.ReactNode; mono?: boolean; action?: React.ReactNode }> = ({ k, v, mono, action }) => (
  <div className="flex items-start justify-between gap-4 py-2.5">
    <dt className="flex-shrink-0 text-[13px] text-slate-500">{k}</dt>
    <dd className={`flex min-w-0 items-center justify-end gap-1.5 text-right text-[14px] font-semibold ${mono ? 'tabular-nums' : ''}`}>
      {v === undefined || v === null || v === '' ? <span className="font-normal text-slate-400">{EMPTY}</span> : <span className="min-w-0 break-words">{v}</span>}
      {action}
    </dd>
  </div>
);

const Section: React.FC<{ title: string; icon: React.ReactNode; children: React.ReactNode; aside?: React.ReactNode }> = ({ title, icon, children, aside }) => (
  <section className={`${ui.card} px-5 py-4`}>
    <div className="mb-1 flex items-center justify-between gap-3">
      <h3 className="flex items-center gap-2 text-[15px] font-bold">
        <span className="text-brand">{icon}</span>
        {title}
      </h3>
      {aside}
    </div>
    <dl className="divide-y divide-line-soft">{children}</dl>
  </section>
);

export const StudentDetailModal: React.FC<StudentDetailModalProps> = ({
  isOpen,
  onClose,
  student,
  contract: propContract,
  onOpenRoadmap,
  onOpenDocuments,
  onSaveStudent,
}) => {
  const { user, role } = useAuth();
  const centralData = useCentralData();
  // ACCOUNTANT sees the whole profile, contract and payments, and changes none
  // of it: no editing, payments, account actions, stages or documents.
  const canEdit = useCanEdit();

  // Every hook sits above the early return below; a hook after a conditional
  // return breaks React's call order when `student` goes from null to set.
  const [activeTab, setActiveTab] = useState<'info' | 'roadmap' | 'documents'>('info');
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<Partial<Student>>({});
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [accountBusy, setAccountBusy] = useState(false);
  const [isEditingContract, setIsEditingContract] = useState(false);
  const [contractForm, setContractForm] = useState({ code: '', amount: 0, paid: 0, tariff: '' });
  const [contractBusy, setContractBusy] = useState(false);

  if (!student) return null;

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
  const stagesDone = roadmap.filter((r) => r?.status === 'Tugallangan').length;
  const currentStage = roadmap.find((r) => r?.status === 'Jarayonda') || roadmap.find((r) => r?.status !== 'Tugallangan');
  const docsDone = documents.filter((d) => d?.status === 'Verified' || d?.status === 'Uploaded').length;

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
      // A retyped university name no longer matches the ids chosen on the
      // lead; drop them so the student cabinet goes by the new name.
      if ((editForm.desired_university || '') !== (student.desired_university || '')) {
        updatedStudentRecord.desired_university_ids = [];
      }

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
   * Contract editing is for ADMIN and DIRECTOR only - it changes what a student
   * owes. Staff below that record payments instead, which adjusts the totals
   * through addPayment rather than rewriting the agreement.
   */
  const canEditContract = role === 'ADMIN' || role === 'DIRECTOR';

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

  /**
   * Students converted from a lead get an account automatically. These two are
   * for the ones that have none - conversions made while create-staff-user
   * still required an ADMIN left every student without a login.
   *
   * Both go through Edge Functions, which allow staff to act on STUDENT
   * accounts only. A non-staff caller is refused there, not here.
   */
  const handleCreateStudentAccount = async () => {
    if (!student || !createUser) return;
    const email = window.prompt(`${student.full_name} uchun email kiriting - u tizimga kirish logini bo‘ladi:`);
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
        'Parolni talabaga xavfsiz yetkazing - u boshqa hech qayerda saqlanmaydi.'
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

  // Without a contract there is nothing to owe or to have paid.
  const totalAmount = activeContract ? activeContract.contract_amount : 0;
  const paidAmount = activeContract ? activeContract.paid_amount : 0;
  const remainingAmount = activeContract ? activeContract.remaining_amount : Math.max(0, totalAmount - paidAmount);
  const paymentPercentage = totalAmount > 0 ? Math.min(100, Math.round((paidAmount / totalAmount) * 100)) : 0;

  const isInKorea = student.contract_status === 'Completed' || !!student.notes?.includes('Koreyaga ketgan');

  const handleMarkAsInKorea = async () => {
    if (!student) return;
    const confirmMove = window.confirm(`Talaba "${student.full_name}" vizasi tasdiqlanib, Koreyaga ketgan deb belgilansinmi?`);
    if (!confirmMove) return;

    // Appended, not replaced: the notes also hold the student's "Login: ..."
    // line, which overwriting them erased.
    const updated: Student = {
      ...student,
      contract_status: 'Completed',
      notes: student.notes ? `${student.notes}\n${KOREA_NOTE}` : KOREA_NOTE,
      updated_at: new Date().toISOString(),
    };

    if (updateStudent) {
      await updateStudent(updated, user?.full_name || 'Xodim');
    }
    if (onSaveStudent) {
      onSaveStudent(updated);
    }
    alert(`O‘quvchi ${student.full_name} "Koreyaga ketgan talabalar" bo‘limiga o‘tkazildi.`);
    onClose();
  };

  const loginLine = student.notes?.split('\n').find((l) => l.includes('Login:'));
  const tg = (student.telegram || '').trim().replace(/^@/, '').replace(/^https?:\/\/t\.me\//, '');

  const paymentTone =
    student.payment_status === 'To‘liq to‘langan'
      ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
      : student.payment_status === 'Qisman to‘langan'
        ? 'bg-amber-50 text-amber-700 ring-amber-600/20'
        : 'bg-danger-tint text-danger-strong ring-danger/20';

  const copyBtn = (text: string, field: string, what: string) => (
    <button
      type="button"
      onClick={() => handleCopy(text, field)}
      className={`${ui.iconButton} h-7 w-7`}
      aria-label={`${what}ni nusxalash`}
      title="Nusxalash"
    >
      <span key={copiedField === field ? 'copied' : 'idle'} className="de-pop grid place-items-center">
        {copiedField === field ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
      </span>
    </button>
  );

  const tabs = [
    { id: 'info' as const, label: 'Profil', icon: <User className="h-4 w-4" /> },
    { id: 'roadmap' as const, label: 'Yo‘l xaritasi', icon: <Layers className="h-4 w-4" /> },
    { id: 'documents' as const, label: 'Hujjatlar', icon: <FileCheck className="h-4 w-4" /> },
  ];

  const field = (key: keyof Student, text: string, opts: { type?: string; placeholder?: string; mono?: boolean } = {}) => (
    <div>
      <label htmlFor={`sd-${String(key)}`} className={label}>{text}</label>
      <input
        id={`sd-${String(key)}`}
        type={opts.type || 'text'}
        value={(editForm[key] as string) || ''}
        onChange={(e) => setEditForm({ ...editForm, [key]: e.target.value })}
        placeholder={opts.placeholder}
        required={key === 'full_name'}
        className={`${ui.input} ${opts.mono ? 'tabular-nums' : ''}`}
      />
    </div>
  );

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={
          <span className="font-display inline-flex min-w-0 items-center gap-2.5 text-[15px] font-bold text-ink">
            <span className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-lg bg-brand-tint text-brand">
              <UserCheck className="h-4 w-4" />
            </span>
            <span className="truncate">Talaba profili</span>
          </span>
        }
        maxWidth="5xl"
      >
        <div className="font-display space-y-5 text-ink">
          {/* Who */}
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="flex min-w-0 items-start gap-4">
              <span className="grid h-16 w-16 flex-shrink-0 place-items-center rounded-2xl bg-brand text-[22px] font-extrabold text-white">
                {initials(student.full_name)}
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-slate-400 tabular-nums">{student.student_code}</p>
                <h2 className="text-[22px] font-extrabold leading-tight tracking-[-0.01em]">{student.full_name}</h2>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-slate-600">
                  {student.program && <span className="font-medium text-brand">{student.program}</span>}
                  {student.desired_university && (
                    <span className="flex items-center gap-1">
                      <GraduationCap className="h-4 w-4 text-slate-400" />
                      {student.desired_university}
                    </span>
                  )}
                  {student.desired_major && <span>{student.desired_major}</span>}
                </p>
              </div>
            </div>
            <div className="flex flex-shrink-0 flex-wrap gap-1.5 md:justify-end">
              <span className={`rounded-full px-2.5 py-1 text-[12px] font-semibold ring-1 ring-inset ${paymentTone}`}>{student.payment_status}</span>
              <span className="rounded-full bg-brand-tint px-2.5 py-1 text-[12px] font-semibold text-brand ring-1 ring-inset ring-brand/20">
                Shartnoma: {student.contract_status}
              </span>
              {isInKorea && (
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-[12px] font-semibold text-sky-700 ring-1 ring-inset ring-sky-600/20">
                  <Plane className="h-3.5 w-3.5" />
                  Koreyada
                </span>
              )}
            </div>
          </div>

          {!isEditing && (
            <div role="tablist" aria-label="Bo‘lim" className="flex flex-wrap gap-1.5 border-b border-line-soft pb-4">
              {tabs.map((t) => {
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setActiveTab(t.id);
                      if (t.id === 'roadmap' && onOpenRoadmap) onOpenRoadmap();
                      if (t.id === 'documents' && onOpenDocuments) onOpenDocuments();
                    }}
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
          )}

          {isEditing ? (
            <form onSubmit={handleSaveEdit} className="de-swap space-y-5">
              <h3 className="flex items-center gap-2 text-[16px] font-bold">
                <Pencil className="h-4 w-4 text-brand" />
                Ma’lumotlarni tahrirlash
              </h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {field('full_name', 'Ism-familiya')}
                {field('phone', 'Telefon', { type: 'tel', mono: true })}
                {field('telegram', 'Telegram', { placeholder: '@username' })}
                {field('dob', 'Tug‘ilgan sana', { type: 'date' })}
                {field('passport_info', 'Pasport', { mono: true, placeholder: 'AA1234567' })}
                {field('education', 'Tamomlagan ta’lim muassasasi')}
                {field('topik_level', 'TOPIK')}
                {field('ska_level', 'SKA')}
                {field('ielts_score', 'IELTS')}
                {field('desired_university', 'Universitet')}
                <div className="md:col-span-2">{field('desired_major', 'Mutaxassislik')}</div>
              </div>
              <div className="flex justify-end gap-2 border-t border-line-soft pt-4">
                <button type="button" onClick={() => setIsEditing(false)} className={`${ui.secondaryButton} h-10`}>
                  Bekor qilish
                </button>
                <button type="submit" className={ui.primaryButton}>
                  O‘zgarishlarni saqlash
                </button>
              </div>
            </form>
          ) : activeTab === 'roadmap' ? (
            <div className="de-swap">
              <RoadmapTracker
                roadmap={roadmap}
                canEdit={canEdit}
                onUpdateStage={(stageNum, status, pct) => updateRoadmapStage && updateRoadmapStage(student.id, stageNum, status, pct, user?.full_name)}
              />
            </div>
          ) : activeTab === 'documents' ? (
            <div className="de-swap">
              <DocumentChecklist
                documents={documents}
                canEdit={canEdit}
                onUpdateStatus={(docType, status, notes, fileName) =>
                  updateDocumentStatus && updateDocumentStatus(student.id, docType, status, notes, user?.full_name, fileName)
                }
              />
            </div>
          ) : (
            <div className="de-swap space-y-5">
              {/* Summary */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <div className="rounded-2xl bg-canvas px-4 py-3.5">
                  <p className="text-[13px] text-slate-500">Mas’ul konsultant</p>
                  {canAssignConsultant ? (
                    <select
                      value={student.consultant_id || ''}
                      onChange={(e) => handleAssignConsultant(e.target.value)}
                      aria-label="Mas’ul konsultant"
                      className={`${ui.input} mt-1.5 h-9 cursor-pointer text-[14px] font-semibold`}
                    >
                      <option value="">Biriktirilmagan</option>
                      {consultants.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.full_name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="mt-1 text-[16px] font-bold">{assignedConsultant?.full_name || student.consultant_name || 'Biriktirilmagan'}</p>
                  )}
                </div>
                <div className="rounded-2xl bg-canvas px-4 py-3.5">
                  <div className="flex items-baseline justify-between">
                    <p className="text-[13px] text-slate-500">To‘lov</p>
                    <p className="text-[12px] font-semibold text-slate-500 tabular-nums">{activeContract ? `${paymentPercentage}%` : ''}</p>
                  </div>
                  {activeContract ? (
                    <>
                      <p className="mt-1 text-[16px] font-bold tabular-nums">
                        {formatCurrency(paidAmount)} <span className="font-medium text-slate-400">/ {formatCurrency(totalAmount)}</span>
                      </p>
                      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
                        <div className="h-full rounded-full bg-emerald-500 transition-[width] duration-700 ease-out" style={{ width: `${paymentPercentage}%` }} />
                      </div>
                    </>
                  ) : (
                    <p className="mt-1 text-[15px] text-slate-400">Shartnoma tuzilmagan</p>
                  )}
                </div>
                <div className="rounded-2xl bg-canvas px-4 py-3.5">
                  <p className="text-[13px] text-slate-500">Hozirgi bosqich</p>
                  <p className="mt-1 text-[15px] font-bold leading-snug">
                    {stagesDone >= (roadmap.length || 16) ? 'Barcha bosqichlar tugallangan' : currentStage?.stage_name || 'Boshlanmagan'}
                  </p>
                  <p className="mt-1 text-[12px] text-slate-500 tabular-nums">
                    {stagesDone}/{roadmap.length || 16} bosqich, {docsDone}/{OFFICIAL_DOCUMENT_TYPES.length} hujjat
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <Section title="Shaxsiy ma’lumotlar" icon={<User className="h-4 w-4" />}>
                  <Row k="Ism-familiya" v={student.full_name} />
                  <Row
                    k="Telefon"
                    mono
                    v={
                      student.phone ? (
                        <a href={`tel:${student.phone.replace(/[^\d+]/g, '')}`} className="text-brand hover:underline">
                          {student.phone}
                        </a>
                      ) : undefined
                    }
                    action={student.phone ? copyBtn(student.phone, 'phone', 'Telefon') : undefined}
                  />
                  <Row
                    k="Telegram"
                    v={
                      tg ? (
                        <a href={`https://t.me/${encodeURIComponent(tg)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-brand hover:underline">
                          <Send className="h-3.5 w-3.5" />@{tg}
                        </a>
                      ) : undefined
                    }
                  />
                  <Row k="Tug‘ilgan sana" mono v={student.dob ? formatDate(student.dob) : undefined} />
                  <Row
                    k="Pasport"
                    mono
                    v={student.passport_info ? <span className="uppercase tracking-wider">{student.passport_info}</span> : undefined}
                    action={student.passport_info ? copyBtn(student.passport_info, 'passport', 'Pasport') : undefined}
                  />
                </Section>

                <Section title="Ta’lim va til" icon={<GraduationCap className="h-4 w-4" />}>
                  <Row k="TOPIK" v={student.topik_level} />
                  <Row k="SKA" v={student.ska_level} />
                  <Row k="IELTS" v={student.ielts_score} />
                  <Row k="Tamomlagan" v={student.education} />
                  <Row k="Universitet" v={student.desired_university} />
                  <Row k="Mutaxassislik" v={student.desired_major} />
                </Section>

                <Section
                  title="Shartnoma"
                  icon={<FileText className="h-4 w-4" />}
                  aside={
                    canEditContract && activeContract && !isEditingContract ? (
                      <button type="button" onClick={openContractEditor} className={ui.secondaryButton}>
                        <Pencil className="h-4 w-4" />
                        Tahrirlash
                      </button>
                    ) : undefined
                  }
                >
                  {isEditingContract && activeContract ? (
                    <div className="de-swap space-y-3 py-3">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label htmlFor="ct-code" className={label}>Shartnoma kodi</label>
                          <input id="ct-code" value={contractForm.code} onChange={(e) => setContractForm({ ...contractForm, code: e.target.value })} className={`${ui.input} tabular-nums`} />
                        </div>
                        <div>
                          <label htmlFor="ct-tariff" className={label}>Tarif paketi</label>
                          <input id="ct-tariff" value={contractForm.tariff} onChange={(e) => setContractForm({ ...contractForm, tariff: e.target.value })} className={ui.input} />
                        </div>
                        <div>
                          <label htmlFor="ct-amount" className={label}>Shartnoma summasi ($)</label>
                          <input id="ct-amount" type="number" min={0} value={contractForm.amount} onChange={(e) => setContractForm({ ...contractForm, amount: Number(e.target.value) })} className={`${ui.input} tabular-nums`} />
                        </div>
                        <div>
                          <label htmlFor="ct-paid" className={label}>To‘langan ($)</label>
                          <input id="ct-paid" type="number" min={0} value={contractForm.paid} onChange={(e) => setContractForm({ ...contractForm, paid: Number(e.target.value) })} className={`${ui.input} tabular-nums`} />
                        </div>
                      </div>
                      {/* Derived, never typed - the balance and status are
                          recomputed on save so the figures cannot disagree. */}
                      <p className="text-[13px] text-slate-500">
                        Qoldiq: <span className="font-semibold text-amber-700 tabular-nums">{formatCurrency(Math.max(0, contractForm.amount - contractForm.paid))}</span>
                      </p>
                      <div className="flex justify-end gap-2">
                        <button type="button" disabled={contractBusy} onClick={() => setIsEditingContract(false)} className={`${ui.secondaryButton} h-10 disabled:opacity-50`}>
                          Bekor qilish
                        </button>
                        <button type="button" disabled={contractBusy} onClick={saveContract} className={ui.primaryButton}>
                          {contractBusy ? 'Saqlanmoqda…' : 'Saqlash'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <Row k="Kod" mono v={activeContract?.contract_code || (activeContract ? undefined : 'Shartnoma tuzilmagan')} />
                      <Row k="Tarif" v={activeContract?.tariff_name || student.program} />
                      <Row k="Jami summa" mono v={activeContract ? formatCurrency(totalAmount) : undefined} />
                      <Row k="To‘langan" mono v={activeContract ? <span className="text-emerald-700">{formatCurrency(paidAmount)}</span> : undefined} />
                      <Row
                        k="Qarz"
                        mono
                        v={activeContract ? <span className={remainingAmount > 0 ? 'text-danger' : 'text-emerald-700'}>{formatCurrency(remainingAmount)}</span> : undefined}
                      />
                    </>
                  )}
                </Section>

                <Section title="Tizimdagi hisob" icon={<KeyRound className="h-4 w-4" />}>
                  <Row k="Ro‘yxatga olingan" mono v={formatDate(student.created_at)} />
                  <Row k="Yangilangan" mono v={formatDate(student.updated_at)} />
                  {/* Only the login. Passwords are never stored - they are set
                      once at account creation and handed to the student. */}
                  <Row
                    k="Kabinet"
                    v={student.user_id ? loginLine || 'Hisob mavjud' : 'Hisob yaratilmagan'}
                    action={
                      !canEdit ? undefined : student.user_id ? (
                        <button type="button" disabled={accountBusy} onClick={handleResetStudentPassword} className="ml-1 whitespace-nowrap text-[13px] font-semibold text-brand hover:underline disabled:opacity-50">
                          Parolni tiklash
                        </button>
                      ) : (
                        <button type="button" disabled={accountBusy} onClick={handleCreateStudentAccount} className="ml-1 whitespace-nowrap text-[13px] font-semibold text-emerald-700 hover:underline disabled:opacity-50">
                          Hisob yaratish
                        </button>
                      )
                    }
                  />
                  <Row k="Hujjatlar" mono v={`${docsDone} / ${OFFICIAL_DOCUMENT_TYPES.length} topshirilgan`} />
                </Section>
              </div>

              {/* Actions */}
              {canEdit && (
              <div className="flex flex-col gap-3 border-t border-line-soft pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={handleStartEdit} className={`${ui.secondaryButton} h-10`}>
                    <Pencil className="h-4 w-4" />
                    Tahrirlash
                  </button>
                  {!isInKorea && (
                    <button type="button" onClick={handleMarkAsInKorea} className={`${ui.secondaryButton} h-10 hover:border-sky-600 hover:text-sky-700`}>
                      <Plane className="h-4 w-4" />
                      Koreyaga ketdi
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(true)}
                  className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-emerald-600 px-4 text-[14px] font-bold text-white transition-[background-color,transform] duration-150 hover:bg-emerald-700 active:scale-[0.97] focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-600/30"
                >
                  <CreditCard className="h-4 w-4" />
                  To‘lov qabul qilish
                </button>
              </div>
              )}
            </div>
          )}
        </div>
      </Modal>

      {/* Payment - this modal's own; the parent's is not opened as well. */}
      {canEdit && (
      <PaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        studentId={student.id}
        studentName={student.full_name}
        student={student}
        onSavePayment={handleSavePayment}
      />
      )}
    </>
  );
};
