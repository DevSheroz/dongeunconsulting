import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useCentralData } from '../../hooks/useCentralData';
import { RoadmapTracker } from '../../components/student/RoadmapTracker';
import { DocumentChecklist } from '../../components/student/DocumentChecklist';
import { TariffChangeRequestModal } from '../../components/student/TariffChangeRequestModal';
import { KdbBankInfoPage } from '../kdb/KdbBankInfoPage';
import { PageHeader } from '../../components/common/PageHeader';
import { initials, ui } from '../../components/layout/admin/adminUi';
import {
  ArrowRight,
  Camera,
  CircleDashed,
  Clock,
  CreditCard,
  ExternalLink,
  FileText,
  GraduationCap,
  Layers,
  Loader2,
  Receipt,
  RefreshCw,
  UserRound,
} from 'lucide-react';
import { formatCurrency, formatDate, OFFICIAL_DOCUMENT_TYPES } from '../../utils/formatters';
import { uploadAvatarFile, getSignedAvatarUrl, supabase, isSupabaseConfigured } from '../../lib/supabase';
import { Contract, DocumentItem, Payment, RoadmapStage, Student } from '../../types';

const VISA_PORTAL_URL = 'https://www.visa.go.kr/openPage.do?MENU_ID=10301';

type Section = 'overview' | 'progress' | 'documents' | 'payments' | 'kdb-bank';

const sectionFor = (path: string): Section => {
  if (path.includes('/progress')) return 'progress';
  if (path.includes('/documents')) return 'documents';
  if (path.includes('/payments')) return 'payments';
  if (path.includes('/kdb-bank')) return 'kdb-bank';
  return 'overview';
};

const isSubmitted = (d?: DocumentItem) => d?.status === 'Verified' || d?.status === 'Uploaded';

/**
 * The student's own area. One component serves /student and its four
 * sub-paths, each a page of its own; the sidebar is the navigation, so there
 * is no tab bar inside the page any more.
 */
export const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const centralData = useCentralData();
  const location = useLocation();
  const section = sectionFor(location.pathname);

  const students = centralData?.students || [];
  const contracts = centralData?.contracts || [];
  const payments = centralData?.payments || [];
  const tariffRequests = centralData?.tariffRequests || [];
  const getStudentRoadmap = centralData?.getStudentRoadmap;
  const getStudentDocuments = centralData?.getStudentDocuments;

  /**
   * RLS gives a student exactly their own row, linked by user_id. The page
   * used to guess by login, name and phone and finally fall back to the first
   * row - which would have shown someone else's record had RLS ever let more
   * than one through.
   */
  const currentStudent: Student | null =
    students.find((s) => s.user_id === user?.id) || (students.length === 1 ? students[0] : null);

  const [isTariffModalOpen, setIsTariffModalOpen] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [section]);

  // KDB is reference information and needs no student record.
  if (section === 'kdb-bank') return <KdbBankInfoPage />;

  if (!currentStudent) {
    return (
      <div className={`${ui.page} ${ui.card} mx-auto max-w-lg px-6 py-12 text-center`}>
        {centralData?.loading ? (
          <>
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#1A47B8]" />
            <p className="mt-3 text-[15px] font-semibold">Ma’lumotlaringiz yuklanmoqda…</p>
          </>
        ) : (
          <>
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#EEF2FC] text-[#1A47B8]">
              <UserRound className="h-6 w-6" />
            </span>
            <p className="mt-3 text-[15px] font-semibold">Talaba yozuvingiz topilmadi</p>
            <p className="mt-1 text-[13px] text-slate-500">
              Hisobingiz hali talaba ma’lumotlariga bog‘lanmagan. Konsultantingizga murojaat qiling.
            </p>
          </>
        )}
      </div>
    );
  }

  const roadmap: RoadmapStage[] = getStudentRoadmap ? getStudentRoadmap(currentStudent.id) : [];
  const docs: DocumentItem[] = getStudentDocuments ? getStudentDocuments(currentStudent.id) : [];
  const contract: Contract | null = contracts.find((c) => c.student_id === currentStudent.id) || null;
  const studentPayments: Payment[] = payments
    .filter((p) => p && p.student_id === currentStudent.id)
    .sort((a, b) => (b.payment_date || '').localeCompare(a.payment_date || ''));
  const pendingRequest = tariffRequests.find((r) => r && r.student_id === currentStudent.id && r.status === 'PENDING') || null;

  const openTariffRequest = () => {
    if (!pendingRequest) setIsTariffModalOpen(true);
  };

  const tariffButton = (onBanner: boolean) => (
    <button
      type="button"
      onClick={openTariffRequest}
      disabled={!!pendingRequest}
      title={pendingRequest ? 'So‘rovingiz ko‘rib chiqilmoqda' : undefined}
      className={
        onBanner
          ? 'inline-flex h-10 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 text-[14px] font-semibold text-white ring-1 ring-inset ring-white/30 transition-[background-color,transform] duration-150 hover:bg-white/10 active:scale-[0.97] focus:outline-none focus-visible:ring-4 focus-visible:ring-white/40 disabled:cursor-default disabled:opacity-80 disabled:hover:bg-transparent disabled:active:scale-100'
          : `${ui.secondaryButton} h-10 disabled:cursor-default disabled:opacity-70`
      }
    >
      {pendingRequest ? <Clock className="h-4 w-4" /> : <RefreshCw className="h-4 w-4" />}
      {pendingRequest ? 'So‘rov kutilmoqda' : 'Tarifni o‘zgartirish'}
    </button>
  );

  const tariffModal = (
    <TariffChangeRequestModal
      isOpen={isTariffModalOpen}
      onClose={() => setIsTariffModalOpen(false)}
      studentId={currentStudent.id}
      studentName={currentStudent.full_name}
      currentPackage={contract?.tariff_name || currentStudent.program}
    />
  );

  if (section === 'progress') {
    return (
      <div className={`${ui.page} space-y-6`}>
        <PageHeader
          shellLook
          icon={<Layers className="h-4 w-4" />}
          eyebrow="Talaba kabineti"
          title="Yo‘l xaritasi"
          description="Birinchi maslahatdan Koreyada o‘qishgacha bo‘lgan 16 bosqich. Har bir bosqichni konsultantingiz yangilaydi."
        />
        <section className={`${ui.card} p-5 sm:p-6`}>
          <RoadmapTracker roadmap={roadmap} canEdit={false} />
        </section>
      </div>
    );
  }

  if (section === 'documents') {
    return (
      <div className={`${ui.page} space-y-6`}>
        <PageHeader
          shellLook
          icon={<FileText className="h-4 w-4" />}
          eyebrow="Talaba kabineti"
          title="Hujjatlarim"
          description="Hujjatlarni konsultantingizga topshirasiz; qaysilari qabul qilinganini shu yerda kuzatasiz."
        />
        <section className={`${ui.card} p-5 sm:p-6`}>
          <DocumentChecklist documents={docs} canEdit={false} />
        </section>
      </div>
    );
  }

  if (section === 'payments') {
    return (
      <div className={`${ui.page} space-y-6`}>
        <PageHeader
          shellLook
          icon={<CreditCard className="h-4 w-4" />}
          eyebrow="Talaba kabineti"
          title="To‘lovlar va shartnoma"
          description="Shartnoma summasi, to‘langan qism va qoldiq. To‘lovlarni markaz xodimlari kiritadi."
          actions={tariffButton(true)}
        />
        <ContractCard contract={contract} program={currentStudent.program} />
        <PaymentsCard payments={studentPayments} />
        {tariffModal}
      </div>
    );
  }

  // Overview
  const total = roadmap.length || 16;
  const done = roadmap.filter((r) => r.status === 'Tugallangan').length;
  const current = roadmap.find((r) => r.status === 'Jarayonda') || roadmap.find((r) => r.status !== 'Tugallangan') || null;
  const next = current ? roadmap.find((r) => r.stage_number === current.stage_number + 1) || null : null;

  const docFor = (name: string, idx: number) => docs.find((d) => d?.doc_type === name) || docs[idx];
  const missingDocs = OFFICIAL_DOCUMENT_TYPES.filter((name, idx) => !isSubmitted(docFor(name, idx)));
  const docsDone = OFFICIAL_DOCUMENT_TYPES.length - missingDocs.length;

  const contractTotal = contract?.contract_amount ?? 0;
  const paidTotal = contract?.paid_amount ?? 0;
  const remaining = Math.max(0, contractTotal - paidTotal);
  const firstName = (user?.full_name || currentStudent.full_name || '').trim().split(/\s+/)[0] || 'Talaba';

  const stats = [
    { label: 'Bosqich', value: `${done} / ${total}` },
    { label: 'Hujjatlar', value: `${docsDone} / ${OFFICIAL_DOCUMENT_TYPES.length}` },
    { label: 'To‘langan', value: formatCurrency(paidTotal) },
    { label: 'Qoldiq', value: contract ? formatCurrency(remaining) : '-' },
  ];

  return (
    <div className={`${ui.page} space-y-6`}>
      <PageHeader
        shellLook
        icon={<GraduationCap className="h-4 w-4" />}
        eyebrow="Talaba kabineti"
        title={`Salom, ${firstName}`}
        description={[currentStudent.program, currentStudent.desired_university].filter(Boolean).join(', ') || 'Koreyada o‘qish yo‘lingiz shu yerda.'}
        actions={
          <div className="flex flex-wrap gap-2">
            <a href={VISA_PORTAL_URL} target="_blank" rel="noopener noreferrer" className={ui.bannerButton}>
              <ExternalLink className="h-4 w-4" />
              Viza natijasini tekshirish
            </a>
            {tariffButton(true)}
          </div>
        }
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

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-5">
          {/* Where they are now */}
          <section className={ui.card}>
            <div className={ui.cardHeader}>
              <div>
                <h3 className={ui.cardTitle}>Hozirgi bosqich</h3>
                <p className={ui.cardSubtitle}>{done} / {total} bosqich tugallandi</p>
              </div>
              <Link to="/student/progress" className={`${ui.secondaryButton} group`}>
                Yo‘l xaritasi
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
            </div>
            <div className="space-y-4 p-5">
              {current ? (
                <div className="flex items-start gap-4">
                  <span className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-2xl bg-[#1A47B8] text-[17px] font-extrabold tabular-nums text-white">
                    {current.stage_number}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[17px] font-bold leading-snug">{current.stage_name}</p>
                    <p className="mt-0.5 text-[13px] text-slate-500">
                      {current.status === 'Muammo mavjud' ? 'Muammo bor - konsultantingiz bilan bog‘laning' : current.status}
                      {current.updated_at ? `, yangilangan ${formatDate(current.updated_at)}` : ''}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-[15px] font-semibold text-emerald-700">Barcha bosqichlar tugallandi.</p>
              )}
              <div className="h-2.5 overflow-hidden rounded-full bg-[#EDF1F7]">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-[width] duration-700 ease-out"
                  style={{ width: `${Math.round((done / total) * 100)}%` }}
                />
              </div>
              {next && (
                <p className="flex items-center gap-2 text-[13px] text-slate-500">
                  <CircleDashed className="h-4 w-4 flex-shrink-0 text-slate-400" />
                  Keyingisi: <span className="font-semibold text-[#0F1B3D]">{next.stage_name}</span>
                </p>
              )}
            </div>
          </section>

          {/* What is still missing */}
          <section className={ui.card}>
            <div className={ui.cardHeader}>
              <div>
                <h3 className={ui.cardTitle}>Hujjatlar</h3>
                <p className={ui.cardSubtitle}>
                  {missingDocs.length === 0 ? 'Barcha hujjatlar topshirildi' : `${missingDocs.length} ta hujjat hali topshirilmagan`}
                </p>
              </div>
              <Link to="/student/documents" className={`${ui.secondaryButton} group`}>
                Hammasi
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
            </div>
            {missingDocs.length > 0 && (
              <ul className="divide-y divide-[#F1F4FA]">
                {missingDocs.slice(0, 5).map((name) => (
                  <li key={name} className="flex items-center gap-3 px-5 py-3 text-[14px]">
                    <span className="h-2 w-2 flex-shrink-0 rounded-full bg-amber-400" aria-hidden="true" />
                    <span className="min-w-0 flex-1">{name}</span>
                  </li>
                ))}
                {missingDocs.length > 5 && (
                  <li className="px-5 py-3 text-[13px] text-slate-500">va yana {missingDocs.length - 5} ta</li>
                )}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-5">
          <ProfileCard student={currentStudent} displayName={user?.full_name || currentStudent.full_name} />

          {/* Money, briefly */}
          <section className={`${ui.card} p-5`}>
            <div className="flex items-center justify-between gap-2">
              <h3 className={ui.cardTitle}>Shartnoma</h3>
              <Link to="/student/payments" className="text-[13px] font-semibold text-[#1A47B8] hover:underline">
                Batafsil
              </Link>
            </div>
            {contract ? (
              <>
                <p className="mt-1 truncate text-[13px] text-slate-500">{contract.tariff_name || currentStudent.program}</p>
                <p className="mt-3 text-[13px] text-slate-500">
                  <span className="text-[22px] font-extrabold tabular-nums text-[#0F1B3D]">{formatCurrency(paidTotal)}</span>
                  {' '}/ {formatCurrency(contractTotal)}
                </p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#EDF1F7]">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-[width] duration-700 ease-out"
                    style={{ width: `${contractTotal > 0 ? Math.min(100, Math.round((paidTotal / contractTotal) * 100)) : 0}%` }}
                  />
                </div>
                <p className={`mt-2 text-[13px] font-semibold ${remaining === 0 && contractTotal > 0 ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {remaining === 0 && contractTotal > 0 ? 'To‘liq to‘langan' : `Qoldiq: ${formatCurrency(remaining)}`}
                </p>
              </>
            ) : (
              <p className="mt-2 text-[13px] text-slate-500">Shartnoma hali tuzilmagan. Konsultantingizga murojaat qiling.</p>
            )}
          </section>
        </div>
      </div>

      {tariffModal}
    </div>
  );
};

/** Photo, code and consultant. The photo is the students-row avatar staff see. */
const ProfileCard: React.FC<{ student: Student; displayName: string }> = ({ student, displayName }) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const path = (student as any)?.avatar_url as string | undefined;

  // avatar_url holds a storage path in a private bucket, so it has to be
  // exchanged for a signed URL before it can be rendered.
  useEffect(() => {
    let cancelled = false;
    if (!path) {
      setAvatarUrl(null);
      return;
    }
    getSignedAvatarUrl(path).then((url) => {
      if (!cancelled) setAvatarUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [path]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      alert('Rasm hajmi 5MB dan oshmasligi kerak.');
      return;
    }
    if (!isSupabaseConfigured() || !supabase) {
      alert('Server bilan aloqa yo‘q - rasm saqlanmadi.');
      return;
    }

    setUploading(true);
    try {
      // The storage policies parse the first path segment, so it must be the
      // student id.
      const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
      const newPath = await uploadAvatarFile(file, `${student.id}/avatar.${ext}`);
      if (!newPath) {
        alert('Rasm yuklanmadi. Qaytadan urinib ko‘ring.');
        return;
      }
      // Show it immediately via a signed URL; persist the path, never the URL.
      setAvatarUrl(await getSignedAvatarUrl(newPath));
      const { error } = await supabase.from('students').update({ avatar_url: newPath }).eq('id', student.id);
      if (error) {
        console.error('[StudentDashboard] Avatarni saqlashda xatolik:', error.message);
        alert('Rasm yuklandi, lekin profilga bog‘lanmadi.');
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <section className={`${ui.card} p-5`}>
      <div className="flex items-center gap-4">
        <input type="file" ref={inputRef} accept="image/*" onChange={handlePhotoUpload} className="hidden" />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="group relative h-16 w-16 flex-shrink-0 cursor-pointer overflow-hidden rounded-2xl bg-[#EEF2FC] text-[18px] font-bold text-[#1A47B8] transition-transform duration-150 active:scale-95 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1A47B8]/20 disabled:cursor-wait"
          title="Rasmni almashtirish"
          aria-label="Profil rasmini almashtirish"
        >
          {avatarUrl ? (
            <img key={avatarUrl} src={avatarUrl} alt="" className="animate-fade-in h-full w-full object-cover" />
          ) : (
            <span className="grid h-full w-full place-items-center">{initials(displayName)}</span>
          )}
          <span
            className={`absolute inset-0 grid place-items-center bg-[#0F1B3D]/55 text-white transition-opacity duration-200 ${
              uploading ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
            }`}
          >
            {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}
          </span>
        </button>
        <div className="min-w-0">
          <p className="truncate text-[15px] font-bold">{displayName}</p>
          <p className="font-mono text-[12px] text-slate-500">{student.student_code}</p>
        </div>
      </div>
      <dl className="mt-4 space-y-2 border-t border-[#EDF1F7] pt-4 text-[13px]">
        <div className="flex justify-between gap-3">
          <dt className="text-slate-500">Konsultant</dt>
          <dd className="truncate text-right font-semibold">{student.consultant_name || 'Biriktirilmagan'}</dd>
        </div>
        {student.desired_major && (
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Yo‘nalish</dt>
            <dd className="truncate text-right font-semibold">{student.desired_major}</dd>
          </div>
        )}
      </dl>
    </section>
  );
};

const ContractCard: React.FC<{ contract: Contract | null; program?: string }> = ({ contract, program }) => {
  if (!contract) {
    return (
      <section className={`${ui.card} px-6 py-10 text-center`}>
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#EEF2FC] text-[#1A47B8]">
          <FileText className="h-6 w-6" />
        </span>
        <p className="mt-3 text-[15px] font-semibold">Shartnoma hali tuzilmagan</p>
        <p className="mt-1 text-[13px] text-slate-500">Konsultantingizga murojaat qiling.</p>
      </section>
    );
  }

  const total = contract.contract_amount ?? 0;
  const paid = contract.paid_amount ?? 0;
  const remaining = Math.max(0, total - paid);
  const pct = total > 0 ? Math.min(100, Math.round((paid / total) * 100)) : 0;
  const fullyPaid = total > 0 && remaining === 0;

  return (
    <section className={ui.card}>
      <div className={ui.cardHeader}>
        <div className="min-w-0">
          <h3 className={`${ui.cardTitle} truncate`}>{contract.tariff_name || program}</h3>
          <p className={ui.cardSubtitle}>
            Shartnoma <span className="font-mono">{contract.contract_code}</span>
            {contract.contract_date ? `, ${formatDate(contract.contract_date)}` : ''}
          </p>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ring-1 ring-inset ${
            fullyPaid ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' : 'bg-amber-50 text-amber-700 ring-amber-600/20'
          }`}
        >
          {fullyPaid ? 'To‘liq to‘langan' : contract.payment_status || 'To‘lanmagan'}
        </span>
      </div>
      <div className="p-5">
        <dl className="grid grid-cols-3 gap-3">
          <div>
            <dt className="text-[13px] text-slate-500">Shartnoma</dt>
            <dd className="mt-0.5 text-[20px] font-extrabold tabular-nums">{formatCurrency(total)}</dd>
          </div>
          <div>
            <dt className="text-[13px] text-slate-500">To‘langan</dt>
            <dd className="mt-0.5 text-[20px] font-extrabold tabular-nums text-emerald-700">{formatCurrency(paid)}</dd>
          </div>
          <div>
            <dt className="text-[13px] text-slate-500">Qoldiq</dt>
            <dd className={`mt-0.5 text-[20px] font-extrabold tabular-nums ${fullyPaid ? 'text-emerald-700' : 'text-amber-700'}`}>
              {formatCurrency(remaining)}
            </dd>
          </div>
        </dl>
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-[#EDF1F7]">
          <div className="h-full rounded-full bg-emerald-500 transition-[width] duration-700 ease-out" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-[13px] text-slate-500 tabular-nums">{pct}% to‘langan</p>
      </div>
    </section>
  );
};

const PaymentsCard: React.FC<{ payments: Payment[] }> = ({ payments }) => (
  <section className={ui.card}>
    <div className={ui.cardHeader}>
      <div>
        <h3 className={ui.cardTitle}>To‘lovlar tarixi</h3>
        <p className={ui.cardSubtitle}>{payments.length > 0 ? `${payments.length} ta to‘lov` : 'Hali to‘lov yo‘q'}</p>
      </div>
      <Receipt className="h-5 w-5 text-slate-300" aria-hidden="true" />
    </div>
    {payments.length > 0 ? (
      <ul className="divide-y divide-[#F1F4FA]">
        {payments.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-4 px-5 py-3.5">
            <div className="min-w-0">
              <p className="text-[14px] font-semibold">{p.payment_method}</p>
              <p className="text-[12px] text-slate-500">
                {formatDate(p.payment_date)}
                {p.receipt_ref ? `, kvitansiya ${p.receipt_ref}` : ''}
              </p>
            </div>
            <p className="flex-shrink-0 text-[15px] font-extrabold tabular-nums text-emerald-700">{formatCurrency(p.amount)}</p>
          </li>
        ))}
      </ul>
    ) : (
      <p className="px-5 py-8 text-center text-[13px] text-slate-500">To‘lov qilinganda shu yerda ko‘rinadi.</p>
    )}
  </section>
);
