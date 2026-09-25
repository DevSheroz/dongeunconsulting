import React from 'react';
import { DocumentItem, DocumentStatus } from '../../types';
import { formatDate, OFFICIAL_DOCUMENT_TYPES } from '../../utils/formatters';
import { CheckCircle2, Clock, FileCheck, ShieldCheck } from 'lucide-react';

interface DocumentChecklistProps {
  documents?: DocumentItem[];
  onUpdateStatus?: (docType: string, newStatus: DocumentStatus, notes?: string, fileName?: string) => void;
  canEdit?: boolean;
}

export const DocumentChecklist: React.FC<DocumentChecklistProps> = ({
  documents = [],
  onUpdateStatus,
  canEdit = false,
}) => {
  const safeDocs = Array.isArray(documents) ? documents : [];

  // Calculate counts for Topshirildi (Verified / Uploaded) vs Hali topshirmadi (Required / Pending)
  const submittedCount = safeDocs.filter((d) => d && (d.status === 'Verified' || d.status === 'Uploaded')).length;
  const pendingCount = OFFICIAL_DOCUMENT_TYPES.length - submittedCount;

  return (
    <div className="space-y-4">
      {/* Security Notice */}
      <div className="bg-slate-900 text-white p-3.5 sm:p-4 rounded-xl border border-slate-800 flex items-start gap-3 shadow-md">
        <ShieldCheck className="w-5 h-5 text-dongeun-gold flex-shrink-0 mt-0.5" />
        <div>
          <h4 className="text-xs font-bold text-dongeun-gold uppercase tracking-wider">
            Maxfiy va Xavfsiz Hujjatlar Ombori
          </h4>
          <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
            Talaba hujjatlari o‘ta maxfiy hisoblanadi va faqat vakolatli xodimlar uchun ochiqdir.
          </p>
        </div>
      </div>

      {/* Summary Stat Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-slate-800">
          <FileCheck className="w-4.5 h-4.5 text-dongeun-royal flex-shrink-0" />
          <span>Talaba Hujjatlari ({OFFICIAL_DOCUMENT_TYPES.length} Hujjat)</span>
        </div>
        <div className="flex items-center gap-2 text-xs font-extrabold w-full sm:w-auto justify-between sm:justify-end">
          <span className="bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full border border-emerald-300">
            Topshirildi: {submittedCount} / {OFFICIAL_DOCUMENT_TYPES.length}
          </span>
          <span className="bg-amber-100 text-amber-800 px-3 py-1 rounded-full border border-amber-300">
            Hali topshirmadi: {pendingCount} / {OFFICIAL_DOCUMENT_TYPES.length}
          </span>
        </div>
      </div>

      {/* MOBILE RESPONSIVE CARD VIEW (visible on small mobile screens < sm) */}
      <div className="block sm:hidden space-y-2.5">
        {OFFICIAL_DOCUMENT_TYPES.map((officialDocName, idx) => {
          const doc: DocumentItem = safeDocs[idx] || {
            id: `doc_${idx}`,
            student_id: '',
            doc_type: officialDocName,
            status: 'Required',
            updated_at: new Date().toISOString(),
          };

          const isSubmitted = doc.status === 'Verified' || doc.status === 'Uploaded';

          return (
            <div
              key={officialDocName}
              className={`p-3.5 rounded-xl border transition-all space-y-2 ${
                isSubmitted
                  ? 'bg-emerald-50/40 border-emerald-200'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <span className="font-mono font-bold text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded border border-slate-200 flex-shrink-0">
                    #{idx + 1}
                  </span>
                  <h4 className="text-xs font-bold text-slate-900 leading-snug">
                    {officialDocName}
                  </h4>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                <span className="text-[10px] text-slate-500 font-mono flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-400" />
                  {formatDate(doc.updated_at)}
                </span>

                {canEdit && onUpdateStatus ? (
                  <select
                    value={isSubmitted ? 'Verified' : 'Required'}
                    onChange={(e) =>
                      onUpdateStatus(
                        doc.doc_type,
                        e.target.value as DocumentStatus,
                        e.target.value === 'Verified' ? 'Topshirildi' : 'Hali topshirmadi'
                      )
                    }
                    className={`text-xs px-2.5 py-1 rounded-lg border font-bold shadow-xs focus:outline-none transition-all cursor-pointer ${
                      isSubmitted
                        ? 'bg-emerald-600 text-white border-emerald-700'
                        : 'bg-amber-500 text-slate-950 border-amber-600'
                    }`}
                  >
                    <option value="Verified">Topshirildi</option>
                    <option value="Required">⏳ Hali topshirmadi</option>
                  </select>
                ) : (
                  <span
                    className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                      isSubmitted
                        ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                        : 'bg-amber-100 text-amber-800 border-amber-300'
                    }`}
                  >
                    {isSubmitted
                      ? <span className="inline-flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Topshirildi</span>
                      : <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> Hali topshirmadi</span>}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* DESKTOP TABLE VIEW (hidden on mobile, visible on sm and up) */}
      <div className="hidden sm:block bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="p-3 w-12">#</th>
                <th className="p-3">Hujjat Nomi</th>
                <th className="p-3 w-40">Yangilangan Vaqt</th>
                <th className="p-3 text-right w-48">Hujjat Holati</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {OFFICIAL_DOCUMENT_TYPES.map((officialDocName, idx) => {
                const doc: DocumentItem = safeDocs[idx] || {
                  id: `doc_${idx}`,
                  student_id: '',
                  doc_type: officialDocName,
                  status: 'Required',
                  updated_at: new Date().toISOString(),
                };

                const isSubmitted = doc.status === 'Verified' || doc.status === 'Uploaded';

                return (
                  <tr key={officialDocName} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3 font-mono font-bold text-slate-400">{idx + 1}</td>
                    <td className="p-3 font-semibold text-slate-900">{officialDocName}</td>
                    <td className="p-3 text-slate-500 text-[11px] font-mono">{formatDate(doc.updated_at)}</td>
                    <td className="p-3 text-right">
                      {canEdit && onUpdateStatus ? (
                        <select
                          value={isSubmitted ? 'Verified' : 'Required'}
                          onChange={(e) =>
                            onUpdateStatus(
                              doc.doc_type,
                              e.target.value as DocumentStatus,
                              e.target.value === 'Verified' ? 'Topshirildi' : 'Hali topshirmadi'
                            )
                          }
                          className={`text-xs px-3 py-1.5 rounded-lg border font-bold shadow-xs focus:outline-none transition-all cursor-pointer ${
                            isSubmitted
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                              : 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                          }`}
                        >
                          <option value="Verified">Topshirildi</option>
                          <option value="Required">⏳ Hali topshirmadi</option>
                        </select>
                      ) : (
                        <span
                          className={`text-xs font-extrabold px-3 py-1 rounded-full border inline-block ${
                            isSubmitted
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              : 'bg-amber-100 text-amber-800 border-amber-300'
                          }`}
                        >
                          {isSubmitted
                            ? <span className="inline-flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Topshirildi</span>
                            : <span className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> Hali topshirmadi</span>}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
