import React from 'react';
import { DocumentItem, DocumentStatus } from '../../types';
import { formatDate, OFFICIAL_DOCUMENT_TYPES } from '../../utils/formatters';
import { Check, Clock, ShieldCheck } from 'lucide-react';

interface DocumentChecklistProps {
  documents?: DocumentItem[];
  onUpdateStatus?: (docType: string, newStatus: DocumentStatus, notes?: string, fileName?: string) => void;
  canEdit?: boolean;
}

const isSubmitted = (d?: DocumentItem) => d?.status === 'Verified' || d?.status === 'Uploaded';

/** The 14 required documents, each submitted or not. */
export const DocumentChecklist: React.FC<DocumentChecklistProps> = ({
  documents = [],
  onUpdateStatus,
  canEdit = false,
}) => {
  const safeDocs = Array.isArray(documents) ? documents : [];
  const total = OFFICIAL_DOCUMENT_TYPES.length;

  // Matched by type, not by position, so a reordered list cannot pair a
  // document with the wrong status. Position stays as the fallback.
  const docFor = (name: string, idx: number): DocumentItem =>
    safeDocs.find((d) => d?.doc_type === name) ||
    safeDocs[idx] || {
      id: `doc_${idx}`,
      student_id: '',
      doc_type: name,
      status: 'Required',
      updated_at: new Date().toISOString(),
    };

  const submittedCount = OFFICIAL_DOCUMENT_TYPES.filter((name, idx) => isSubmitted(docFor(name, idx))).length;
  const pct = Math.round((submittedCount / total) * 100);

  return (
    <div className="font-display space-y-5 text-[#0F1B3D]">
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-[15px] font-bold">
            <span className="text-[22px] font-extrabold tabular-nums text-[#1A47B8]">{submittedCount}</span>
            <span className="text-slate-400"> / {total}</span> hujjat topshirildi
          </p>
          <p className="flex items-center gap-1.5 text-[12px] text-slate-500">
            <ShieldCheck className="h-4 w-4 text-slate-400" />
            Hujjatlar maxfiy, faqat vakolatli xodimlar ko‘radi
          </p>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[#EDF1F7]">
          <div className="h-full rounded-full bg-emerald-500 transition-[width] duration-700 ease-out" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <ul className="divide-y divide-[#EDF1F7] overflow-hidden rounded-xl ring-1 ring-inset ring-[#E3E8F2]">
        {OFFICIAL_DOCUMENT_TYPES.map((name, idx) => {
          const doc = docFor(name, idx);
          const done = isSubmitted(doc);
          return (
            <li key={name} className={`flex flex-col gap-2.5 px-4 py-3 transition-colors duration-300 sm:flex-row sm:items-center sm:justify-between ${done ? 'bg-emerald-50/40' : 'bg-white'}`}>
              <div className="flex min-w-0 items-start gap-3">
                <span
                  className={`mt-0.5 grid h-6 w-6 flex-shrink-0 place-items-center rounded-full text-[11px] font-bold tabular-nums transition-colors duration-300 ${
                    done ? 'bg-emerald-600 text-white' : 'bg-[#F1F4FA] text-slate-500'
                  }`}
                >
                  <span key={done ? 'done' : 'todo'} className="de-pop grid place-items-center">
                    {done ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                  </span>
                </span>
                <div className="min-w-0">
                  <p className="text-[14px] leading-snug">{name}</p>
                  <p className="mt-0.5 text-[12px] text-slate-400">{formatDate(doc.updated_at)}</p>
                </div>
              </div>

              {canEdit && onUpdateStatus ? (
                <button
                  type="button"
                  role="switch"
                  aria-checked={done}
                  aria-label={`${name}: ${done ? 'topshirildi' : 'hali topshirmadi'}`}
                  onClick={() =>
                    onUpdateStatus(doc.doc_type, done ? 'Required' : 'Verified', done ? 'Hali topshirmadi' : 'Topshirildi')
                  }
                  className={`inline-flex h-9 flex-shrink-0 cursor-pointer items-center justify-between gap-2.5 self-start whitespace-nowrap rounded-xl px-3 sm:w-[11.5rem] text-[13px] font-semibold ring-1 ring-inset transition-colors duration-200 active:scale-[0.97] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1A47B8]/20 sm:self-auto ${
                    done ? 'bg-emerald-50 text-emerald-800 ring-emerald-600/30' : 'bg-amber-50 text-amber-800 ring-amber-600/25'
                  }`}
                >
                  {/* Label first, switch last: the switches then line up at the
                      row's right edge however long the label is. */}
                  {done ? 'Topshirildi' : 'Hali topshirmadi'}
                  <span className={`relative h-5 w-9 flex-shrink-0 rounded-full transition-colors duration-200 ${done ? 'bg-emerald-600' : 'bg-amber-300'}`}>
                    <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-[left] duration-200 ${done ? 'left-[18px]' : 'left-0.5'}`} />
                  </span>
                </button>
              ) : (
                <span
                  className={`inline-flex flex-shrink-0 items-center gap-1 self-start rounded-full px-2.5 py-0.5 text-[12px] font-semibold ring-1 ring-inset sm:self-auto ${
                    done ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' : 'bg-amber-50 text-amber-700 ring-amber-600/20'
                  }`}
                >
                  {done ? <Check className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
                  {done ? 'Topshirildi' : 'Hali topshirmadi'}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};
