import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useCentralData } from '../../hooks/useCentralData';
import { RoadmapTracker } from '../../components/student/RoadmapTracker';
import { DocumentChecklist } from '../../components/student/DocumentChecklist';
import { TariffChangeRequestModal } from '../../components/student/TariffChangeRequestModal';
import { KdbBankInfoPage } from '../kdb/KdbBankInfoPage';
import { GraduationCap, Phone, User, FileText, CreditCard, Layers, ExternalLink, ShieldCheck, Globe, RefreshCw, Camera, Upload, Landmark } from 'lucide-react';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { Button } from '../../components/common/Button';
import { uploadAvatarFile, getSignedAvatarUrl, supabase, isSupabaseConfigured } from '../../lib/supabase';

export const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const centralData = useCentralData();
  const location = useLocation();

  const students = centralData?.students || [];
  const contracts = centralData?.contracts || [];
  const payments = centralData?.payments || [];
  const tariffRequests = centralData?.tariffRequests || [];
  const getStudentRoadmap = centralData?.getStudentRoadmap;
  const getStudentDocuments = centralData?.getStudentDocuments;
  const updateDocumentStatus = centralData?.updateDocumentStatus;

  const currentStudent = React.useMemo(() => {
    if (!students || students.length === 0) return null;
    if (!user) return students[0];

    const cleanUserName = (user.full_name || '').toLowerCase().replace(/\s+/g, '');
    const cleanUserUsername = (user.username || '').toLowerCase();
    const cleanUserPhone = (user.phone || '').replace(/\D/g, '');

    // 1. Match by id or user_id
    let match = students.find((s) => s.id === user.id || s.user_id === user.id);
    if (match) return match;

    // 2. Match by student_code
    match = students.find((s) => (s.student_code || '').toLowerCase() === cleanUserUsername);
    if (match) return match;

    // 3. Match by notes login
    match = students.find((s) => {
      if (s.notes) {
        const loginMatch = s.notes.match(/Login:\s*([^\s|]+)/i);
        if (loginMatch && loginMatch[1].toLowerCase() === cleanUserUsername) return true;
      }
      return false;
    });
    if (match) return match;

    // 4. Match by full_name
    match = students.find((s) => (s.full_name || '').toLowerCase().replace(/\s+/g, '') === cleanUserName);
    if (match) return match;

    // 5. Match by phone
    if (cleanUserPhone.length > 5) {
      match = students.find((s) => (s.phone || '').replace(/\D/g, '').endsWith(cleanUserPhone));
      if (match) return match;
    }

    return students[0];
  }, [students, user]);

  const roadmap = currentStudent && getStudentRoadmap ? getStudentRoadmap(currentStudent.id) : [];
  const docs = currentStudent && getStudentDocuments ? getStudentDocuments(currentStudent.id) : [];
  const contract = currentStudent ? (contracts.find((c) => c.student_id === currentStudent.id) || null) : null;
  const studentPayments = currentStudent ? (payments || []).filter((p) => p && p.student_id === currentStudent.id) : [];

  const [activeTab, setActiveTab] = useState<'roadmap' | 'documents' | 'payments' | 'kdb-bank'>('roadmap');
  const [isTariffModalOpen, setIsTariffModalOpen] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);

  const pendingRequest = currentStudent
    ? (tariffRequests || []).find((r) => r && r.student_id === currentStudent.id && r.status === 'PENDING')
    : null;

  // avatar_url holds a storage path in a private bucket, so it has to be
  // exchanged for a signed URL before it can be rendered.
  useEffect(() => {
    let cancelled = false;
    const path = (currentStudent as any)?.avatar_url;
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
  }, [currentStudent]);

  useEffect(() => {
    if (location.pathname.includes('/progress')) {
      setActiveTab('roadmap');
      const elem = document.getElementById('student-tab-section');
      if (elem) elem.scrollIntoView({ behavior: 'smooth' });
    } else if (location.pathname.includes('/documents')) {
      setActiveTab('documents');
      const elem = document.getElementById('student-tab-section');
      if (elem) elem.scrollIntoView({ behavior: 'smooth' });
    } else if (location.pathname.includes('/payments')) {
      setActiveTab('payments');
      const elem = document.getElementById('student-tab-section');
      if (elem) elem.scrollIntoView({ behavior: 'smooth' });
    } else if (location.pathname.includes('/kdb-bank')) {
      setActiveTab('kdb-bank');
      const elem = document.getElementById('student-tab-section');
      if (elem) elem.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [location.pathname]);

  const handleOpenVisaPortal = () => {
    window.open('https://www.visa.go.kr/openPage.do?MENU_ID=10301', '_blank', 'noopener,noreferrer');
  };

  // Handle Photo Upload
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentStudent) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('Rasm hajmi 5MB dan oshmasligi kerak!');
      return;
    }
    if (!isSupabaseConfigured() || !supabase) {
      alert('Supabase ulanmagan — rasm saqlanmadi.');
      return;
    }

    // The storage policies parse the first path segment, so it must be the
    // student id.
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
    const path = await uploadAvatarFile(file, `${currentStudent.id}/avatar.${ext}`);
    if (!path) {
      alert('Rasm yuklanmadi. Qaytadan urinib ko‘ring.');
      return;
    }

    // Show it immediately via a signed URL; persist the path, never the URL.
    setAvatarUrl(await getSignedAvatarUrl(path));
    const { error } = await supabase.from('students').update({ avatar_url: path }).eq('id', currentStudent.id);
    if (error) {
      console.error('[StudentDashboard] Avatarni saqlashda xatolik:', error.message);
      alert('Rasm yuklandi, lekin profilga bog‘lanmadi.');
    }
  };

  if (!currentStudent) {
    return (
      <div className="p-6 bg-white rounded-2xl border border-slate-200 text-center text-slate-500">
        Talaba ma’lumotlari yuklanmoqda...
      </div>
    );
  }

  // Exact Financial Calculator Logic (Contract Amount - Paid Amount)
  // No contract means nothing is owed. This defaulted to 1800, so a student
  // without an agreement was shown a debt that had never been agreed.
  const contractTotal = contract?.contract_amount ?? 0;
  const paidTotal = contract?.paid_amount ?? 0;
  const remainingTotal = Math.max(0, contractTotal - paidTotal);
  const hasContract = !!contract;
  const isFullyPaid = hasContract && contractTotal > 0 && remainingTotal === 0;

  return (
    <div className="space-y-6 font-sans">
      {/* Student Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-dongeun-navy via-slate-900 to-dongeun-royal text-white p-6 shadow-xl border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {/* Clickable Photo Upload Avatar */}
            <div className="relative group">
              <input
                type="file"
                ref={avatarInputRef}
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <div
                onClick={() => avatarInputRef.current?.click()}
                className="flex h-20 w-20 items-center justify-center rounded-2xl bg-slate-950 text-sky-400 font-extrabold text-2xl shadow-lg border-2 border-sky-400/60 overflow-hidden cursor-pointer relative transition-transform hover:scale-105"
                title="Rasmni alishtirish uchun bosing"
              >
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Talaba surati" className="h-full w-full object-cover" />
                ) : (
                  <span>🎓</span>
                )}
                {/* Overlay Camera Icon on Hover */}
                <div className="absolute inset-0 bg-slate-950/70 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center text-white transition-opacity">
                  <Camera className="w-5 h-5 text-sky-400" />
                  <span className="text-[9px] font-bold mt-0.5">Yuklash</span>
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-sky-300 uppercase tracking-wider bg-sky-400/20 px-2.5 py-0.5 rounded-full border border-sky-400/30">
                  Talaba Kabineti
                </span>
              </div>
              {/* Clear Bright White Student Name */}
              <h2 className="text-2xl font-black mt-1 text-white tracking-wide drop-shadow-md">
                {user?.full_name || currentStudent.full_name}
              </h2>
              <p className="text-xs text-slate-300 mt-0.5 font-medium">
                {currentStudent.program} | {currentStudent.desired_university || 'Koreya Universitetlari'}
              </p>
            </div>
          </div>

          {/* Actions Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <Button
              variant="outline"
              size="md"
              type="button"
              onClick={() => {
                if (pendingRequest) {
                  alert(
                    'Sizning tarif o‘zgartirish so‘rovingiz allaqachon ko‘rib chiqilmoqda. ' +
                      'Javobni kuting.'
                  );
                  return;
                }
                setIsTariffModalOpen(true);
              }}
              icon={<RefreshCw className={`w-4 h-4 text-sky-400 ${pendingRequest ? 'animate-spin' : ''}`} />}
              className="bg-slate-900/90 border-sky-400/50 text-sky-300 font-bold hover:bg-slate-800 text-xs py-2.5"
            >
              {pendingRequest ? '⏳ So‘rov Yuborildi (Kutilmoqda)' : '🔄 Tarifimni O‘zgartirish So‘rovi'}
            </Button>

            <Button
              variant="success"
              size="md"
              type="button"
              onClick={handleOpenVisaPortal}
              icon={<Globe className="w-4 h-4" />}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-lg shadow-emerald-950/40 text-xs py-2.5"
            >
              Viza Natijasini Tekshirish
            </Button>
          </div>
        </div>
      </div>

      {/* Financial & Contract Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase text-slate-400">Shartnoma Summasi</span>
            <span className="text-[9px] font-extrabold text-dongeun-royal bg-blue-50 px-2 py-0.5 rounded">
              {contract?.tariff_name || currentStudent.program}
            </span>
          </div>
          <div className="text-xl font-black text-slate-900 mt-1">{formatCurrency(contractTotal)}</div>
          <div className="text-xs text-slate-500 mt-0.5">
            {hasContract
              ? `Shartnoma kodi: ${contract?.contract_code || '—'}`
              : 'Shartnoma hali tuzilmagan — konsultantingizga murojaat qiling'}
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <div className="text-[10px] font-bold uppercase text-slate-400">To‘langan Summa</div>
          <div className="text-xl font-black text-emerald-600 mt-1">{formatCurrency(paidTotal)}</div>
          <div className="text-xs text-emerald-700 font-semibold mt-0.5">
            Status:{' '}
            {!hasContract
              ? 'Shartnoma tuzilmagan'
              : isFullyPaid
              ? 'To‘liq to‘langan'
              : contract?.payment_status || 'To‘lanmagan'}
          </div>
        </div>

        <div className={`bg-white p-4 rounded-xl border shadow-xs ${isFullyPaid ? 'border-emerald-200 bg-emerald-50/20' : 'border-amber-200 bg-amber-50/20'}`}>
          <div className={`text-[10px] font-bold uppercase ${isFullyPaid ? 'text-emerald-800' : 'text-amber-900'}`}>
            To‘lanishi Kerak (Qoldiq Balans)
          </div>
          <div className={`text-xl font-black mt-1 ${isFullyPaid ? 'text-emerald-600' : 'text-amber-600'}`}>
            {formatCurrency(remainingTotal)}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            (To‘lanishi kerak bo‘lgan qoldiq summa)
          </div>
        </div>
      </div>

      {/* Tabs Selection (Including KDB Bank Sho't Ma'lumotlari) */}
      <div id="student-tab-section" className="flex border-b border-slate-200 space-x-2 sm:space-x-4 bg-white px-4 rounded-t-xl overflow-x-auto whitespace-nowrap">
        <button
          type="button"
          onClick={() => setActiveTab('roadmap')}
          className={`py-3 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors cursor-pointer flex-shrink-0 ${
            activeTab === 'roadmap'
              ? 'border-dongeun-royal text-dongeun-royal'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>16-Bosqich Yo‘l Xaritasi</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('documents')}
          className={`py-3 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors cursor-pointer flex-shrink-0 ${
            activeTab === 'documents'
              ? 'border-dongeun-royal text-dongeun-royal'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Hujjatlarim ({docs.filter((d) => d && d.status === 'Verified').length}/{docs.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('payments')}
          className={`py-3 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors cursor-pointer flex-shrink-0 ${
            activeTab === 'payments'
              ? 'border-dongeun-royal text-dongeun-royal'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>To‘lovlar & Shartnoma</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('kdb-bank')}
          className={`py-3 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors cursor-pointer flex-shrink-0 ${
            activeTab === 'kdb-bank'
              ? 'border-dongeun-royal text-dongeun-royal'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Landmark className="w-4 h-4 text-sky-600" />
          <span>KDB Bank Sho‘t Ma’lumotlari</span>
        </button>
      </div>

      {/* Tab Panels */}
      <div className="bg-white p-5 rounded-b-xl border-x border-b border-slate-200 shadow-xs">
        {activeTab === 'roadmap' && <RoadmapTracker roadmap={roadmap} canEdit={false} />}
        {activeTab === 'documents' && (
          <DocumentChecklist
            documents={docs}
            canEdit={false}
            onUpdateStatus={(docType, status, notes, fileName) =>
              updateDocumentStatus &&
              updateDocumentStatus(currentStudent.id, docType, status, notes, user?.full_name, fileName)
            }
          />
        )}
        {activeTab === 'payments' && (
          <div className="space-y-4 text-xs">
            <h3 className="text-sm font-extrabold text-slate-900">Barcha Amalga Oshirilgan To‘lovlar:</h3>
            <div className="divide-y divide-slate-100">
              {studentPayments.length > 0 ? (
                studentPayments.map((p) => (
                  <div key={p.id} className="py-2.5 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-slate-900">{p.payment_method}</div>
                      <div className="text-[10px] text-slate-400">{formatDate(p.payment_date)} | Kvitansiya: {p.receipt_ref}</div>
                    </div>
                    <div className="text-right font-black text-emerald-600 text-sm">${p.amount} USD</div>
                  </div>
                ))
              ) : (
                <div className="py-4 text-slate-400 italic">Hali to‘lovlar amalga oshirilmagan.</div>
              )}
            </div>
          </div>
        )}
        {activeTab === 'kdb-bank' && <KdbBankInfoPage />}
      </div>

      {/* Tariff Change Request Modal */}
      <TariffChangeRequestModal
        isOpen={isTariffModalOpen}
        onClose={() => setIsTariffModalOpen(false)}
        studentId={currentStudent.id}
        studentName={currentStudent.full_name}
        currentPackage={contract?.tariff_name || currentStudent.program}
      />
    </div>
  );
};
