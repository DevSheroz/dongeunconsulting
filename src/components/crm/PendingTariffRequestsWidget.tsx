import React, { useState } from 'react';
import { useCentralDataContext } from '../../contexts/CentralDataContext';
import { useAuth } from '../../contexts/AuthContext';
import { useCanEdit } from '../../hooks/useCanEdit';
import { CheckCircle2, XCircle, Clock, ArrowRight } from 'lucide-react';
import { ui } from '../layout/admin/adminUi';
import { formatDate } from '../../utils/formatters';

export const PendingTariffRequestsWidget: React.FC = () => {
  const centralData = useCentralDataContext();
  const { user } = useAuth();
  const canEdit = useCanEdit();

  const tariffRequests = centralData?.tariffRequests || [];
  const approveTariffChangeRequest = centralData?.approveTariffChangeRequest;
  const rejectTariffChangeRequest = centralData?.rejectTariffChangeRequest;

  const [busyId, setBusyId] = useState<string | null>(null);

  const pendingList = (tariffRequests || []).filter((r) => r && r.status === 'PENDING');

  /**
   * Approval moves a contract figure, so it can be refused - a student with no
   * contract has nothing to change. Say so instead of reporting success and
   * leaving the request closed over a change that never happened.
   */
  const handleApprove = async (requestId: string) => {
    if (!approveTariffChangeRequest || busyId) return;
    setBusyId(requestId);
    try {
      const result = await approveTariffChangeRequest(requestId, user?.full_name);
      if (!result?.success) {
        alert(`Tasdiqlab bo‘lmadi:\n\n${result?.error || 'Noma’lum xatolik'}`);
      }
    } finally {
      setBusyId(null);
    }
  };

  if (pendingList.length === 0) return null;

  return (
    <section className={`${ui.card} font-display overflow-hidden text-ink`} aria-label="Tarif o‘zgartirish so‘rovlari">
      <div className="flex items-center gap-3 border-b border-amber-200/70 bg-amber-50 px-5 py-3.5">
        <Clock className="h-5 w-5 flex-shrink-0 text-amber-600" />
        <div className="min-w-0">
          <h3 className="text-[15px] font-bold text-amber-950">
            Tarif o‘zgartirish so‘rovlari <span className="tabular-nums text-amber-700">{pendingList.length}</span>
          </h3>
          <p className="text-[13px] text-amber-800">Talabalar paketini o‘zgartirishni so‘ramoqda. Tasdiqlansa, shartnoma summasi yangilanadi.</p>
        </div>
      </div>

      <ul className="divide-y divide-line-soft">
        {pendingList.map((req) => (
          <li key={req.id} className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-[15px] font-bold">{req?.student_name || 'Talaba'}</span>
                <span className="text-[12px] text-slate-400">{formatDate(req?.requested_at)}</span>
              </p>
              <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[13px]">
                <span className="rounded-md bg-mist px-2 py-0.5 text-slate-600 line-through decoration-slate-400">{req?.old_package}</span>
                <ArrowRight className="h-3.5 w-3.5 flex-shrink-0 text-slate-400" />
                <span className="rounded-md bg-brand-tint px-2 py-0.5 font-semibold text-brand">
                  {req?.new_package}
                  {req?.new_price ? ` (${req.new_price})` : ''}
                </span>
              </p>
              {req?.reason && <p className="mt-1.5 text-[13px] text-slate-600">“{req.reason}”</p>}
            </div>

            {canEdit && (
            <div className="flex flex-shrink-0 gap-2">
              <button
                type="button"
                onClick={() => rejectTariffChangeRequest && rejectTariffChangeRequest(req.id, user?.full_name)}
                disabled={busyId === req.id}
                className={`${ui.secondaryButton} h-10 flex-1 hover:border-danger hover:text-danger disabled:opacity-50 lg:flex-none`}
              >
                <XCircle className="h-4 w-4" />
                Rad etish
              </button>
              <button
                type="button"
                onClick={() => handleApprove(req.id)}
                disabled={busyId === req.id}
                className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-[14px] font-bold text-white transition-colors hover:bg-emerald-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-600/30 disabled:cursor-not-allowed disabled:opacity-60 lg:flex-none"
              >
                <CheckCircle2 className="h-4 w-4" />
                {busyId === req.id ? 'Tasdiqlanmoqda…' : 'Tasdiqlash'}
              </button>
            </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
};
