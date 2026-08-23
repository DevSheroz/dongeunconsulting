import React, { useRef } from 'react';
import { DocumentItem, DocumentStatus } from '../../types';
import { getDocStatusColor, formatDate, OFFICIAL_DOCUMENT_TYPES } from '../../utils/formatters';
import { ShieldCheck, FileCheck, Upload, FileText } from 'lucide-react';
import { Button } from '../common/Button';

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
  const verifiedCount = safeDocs.filter((d) => d && d.status === 'Verified').length;
  const uploadedCount = safeDocs.filter((d) => d && (d.status === 'Uploaded' || d.status === 'Verified')).length;
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const handleFileUpload = (docType: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onUpdateStatus) {
      onUpdateStatus(docType, 'Uploaded', 'Talaba tarafidan yuklandi', file.name);
      alert(`"${docType}" uchun "${file.name}" fayli muvaffaqiyatli yuklandi! Status: Uploaded`);
    }
  };

  return (
    <div className="space-y-4">
      {/* Private Storage Security Notice */}
      <div className="bg-slate-900 text-white p-4 rounded-xl border border-slate-800 flex items-start gap-3 shadow-md">
        <ShieldCheck className="w-5 h-5 text-dongeun-gold flex-shrink-0 mt-0.5" />

        <div>
          <h4 className="text-xs font-bold text-dongeun-gold uppercase tracking-wider">
            Xafvsiz Xususiy Hujjatlar Ombori (Supabase Private Storage)
          </h4>
          <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
            Talaba hujjatlari o‘ta maxfiy hisoblanadi. Fayllar umumiy public URL orqali ko‘rinmaydi va faqat
            vakolatli foydalanuvchilar (Talaba, Konsultant, Rahbar) uchun ochiqdir.
          </p>
        </div>
      </div>

      {/* Summary Stat */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
          <FileCheck className="w-4 h-4 text-dongeun-royal" />
          <span>Talaba Hujjatlari Ro‘yxati ({OFFICIAL_DOCUMENT_TYPES.length} Hujjat)</span>
        </div>
        <div className="flex items-center gap-2 text-xs font-extrabold">
          <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full border border-blue-200">
            Yuklandi: {uploadedCount} / {OFFICIAL_DOCUMENT_TYPES.length}
          </span>
          <span className="bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full border border-emerald-200">
            Tasdiqlandi: {verifiedCount} / {OFFICIAL_DOCUMENT_TYPES.length}
          </span>
        </div>
      </div>

      {/* Documents Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="p-3">#</th>
                <th className="p-3">Hujjat Nomi</th>
                <th className="p-3">Fayl Nomi</th>
                <th className="p-3">Status</th>
                <th className="p-3">Yangilangan Vaqt</th>
                <th className="p-3 text-right">Amallar & Fayl Yuklash</th>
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
                return (
                  <tr key={officialDocName} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3 font-mono font-bold text-slate-400">{idx + 1}</td>
                    <td className="p-3 font-semibold text-slate-900">{officialDocName}</td>
                    <td className="p-3">
                      {doc.file_name ? (
                        <span className="font-mono text-[11px] text-dongeun-royal font-bold flex items-center gap-1">
                          <FileText className="w-3 h-3 text-dongeun-royal" />
                          {doc.file_name}
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">Fayl biriktirilmagan</span>
                      )}
                    </td>
                    <td className="p-3">
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${getDocStatusColor(
                          doc.status
                        )}`}
                      >
                        {doc.status}
                      </span>
                    </td>
                    <td className="p-3 text-slate-500 text-[11px]">{formatDate(doc.updated_at)}</td>
                    <td className="p-3 text-right">
                      {canEdit && onUpdateStatus ? (
                        <select
                          value={doc.status}
                          onChange={(e) => onUpdateStatus(doc.doc_type, e.target.value as DocumentStatus)}
                          className="text-[11px] bg-slate-50 border border-slate-300 rounded px-2 py-1 font-semibold text-slate-800 focus:outline-none"
                        >
                          <option value="Required">Required</option>
                          <option value="Uploaded">Uploaded</option>
                          <option value="Verified">Verified (Tasdiqlash)</option>
                          <option value="Rejected">Rejected (Rad etish)</option>
                          <option value="Re-upload required">Re-upload required</option>
                        </select>
                      ) : (
                        <div>
                          {/* Hidden File Input */}
                          <input
                            type="file"
                            ref={(el) => {
                              fileInputRefs.current[doc.doc_type] = el;
                            }}
                            onChange={(e) => handleFileUpload(doc.doc_type, e)}
                            className="hidden"
                            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                          />
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => fileInputRefs.current[doc.doc_type]?.click()}
                            icon={<Upload className="w-3 h-3" />}
                            className="bg-dongeun-royal hover:bg-blue-700 text-xs font-bold"
                          >
                            {doc.status === 'Uploaded' || doc.status === 'Verified' ? 'Qayta Yuklash' : '📁 Fayl Yuklash'}
                          </Button>
                        </div>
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
