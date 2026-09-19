import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useCentralData } from '../../hooks/useCentralData';
import { GraduationCap, Phone, User, Award, BookOpen, FileText, ShieldCheck, Mail, Calendar, MapPin } from 'lucide-react';
import { formatDate } from '../../utils/formatters';

export const StudentProfilePage: React.FC = () => {
  const { user } = useAuth();
  const centralData = useCentralData();

  const students = centralData?.students || [];
  const contracts = centralData?.contracts || [];

  const safeStudents = Array.isArray(students) ? students : [];
  const safeContracts = Array.isArray(contracts) ? contracts : [];

  const student = safeStudents.length > 0 ? safeStudents[0] : null;
  const contract = student ? (safeContracts.find((c) => c && c.student_id === student.id) || safeContracts[0]) : null;

  if (!student) {
    return (
      <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center text-slate-500">
        Talaba ma’lumotlari yuklanmoqda...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Profile Banner - Royal Dark Navy Blue */}
      <div className="bg-gradient-to-r from-dongeun-navy via-slate-900 to-dongeun-royal text-white p-6 rounded-2xl shadow-xl border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-950 text-sky-400 font-extrabold text-2xl shadow-lg border border-sky-400/40">
            🎓
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-sky-400 uppercase tracking-wider bg-sky-400/20 px-2.5 py-0.5 rounded-full border border-sky-400/30">
                Talaba Profil Sahifasi
              </span>
              <span className="text-xs text-slate-300 font-mono">ID: {student.student_code}</span>
            </div>
            <h2 className="text-xl font-black mt-1 text-white">{user?.full_name || student.full_name}</h2>
            <p className="text-xs text-slate-300 mt-0.5">{student.program} | {student.desired_university || 'Koreya Universitetlari'}</p>
          </div>
        </div>

        <div className="bg-slate-800/80 p-3.5 rounded-xl border border-slate-700 backdrop-blur-xs text-xs">
          <div className="text-[10px] text-slate-400 font-semibold uppercase">Biriktirilgan Konsultant</div>
          <div className="font-bold text-white text-sm">{student.consultant_name || 'Hali biriktirilmagan'}</div>
          <div className="text-slate-300 font-mono text-xs">+998 91 234-56-78</div>
        </div>
      </div>

      {/* Profile Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Personal & Passport Info */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-3 flex items-center gap-2">
            <User className="w-4 h-4 text-dongeun-royal" />
            <span>Shaxsiy va Pasport Ma’lumotlari</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500 font-medium">To‘liq F.I.SH:</span>
              <span className="font-bold text-slate-900">{student.full_name}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500 font-medium">Telefon Raqami:</span>
              <span className="font-bold font-mono text-slate-900">{student.phone}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500 font-medium">Telegram Username:</span>
              <span className="font-semibold text-dongeun-royal">{student.telegram || '@valiyev_a'}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500 font-medium">Tug‘ilgan Sana:</span>
              <span className="font-mono text-slate-900">{formatDate(student.dob || '2003-08-12')}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500 font-medium">Pasport Seriya & Raqam:</span>
              <span className="font-mono font-bold text-slate-900">{student.passport_info || 'FA1234567'}</span>
            </div>
          </div>
        </div>

        {/* Academic Prerequisites & Program */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider border-b border-slate-100 pb-3 flex items-center gap-2">
            <Award className="w-4 h-4 text-dongeun-royal" />
            <span>Akademik Malaka va Maqsadlar</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500 font-medium">TOPIK Sertifikati:</span>
              <span className="font-extrabold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                {student.topik_level}
              </span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500 font-medium">IELTS Balli:</span>
              <span className="font-extrabold text-blue-700 bg-blue-100 px-2 py-0.5 rounded">
                {student.ielts_score}
              </span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500 font-medium">Tugallangan Ta’lim:</span>
              <span className="font-semibold text-slate-900">{student.education || 'Toshkent Kolleji'}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500 font-medium">Tanlangan Universitet:</span>
              <span className="font-bold text-dongeun-royal">{student.desired_university || 'Kookmin University'}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500 font-medium">Yo‘nalish / Mutaxassislik:</span>
              <span className="font-semibold text-slate-900">{student.desired_major || 'Computer Science'}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
