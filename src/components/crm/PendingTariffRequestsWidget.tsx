import React, { useState } from 'react';
import { useCentralDataContext } from '../../contexts/CentralDataContext';
import { useAuth } from '../../contexts/AuthContext';
import { Award, CheckCircle2, XCircle, Clock, ArrowRight } from 'lucide-react';
import { Button } from '../common/Button';
import { formatDate } from '../../utils/formatters';

export const PendingTariffRequestsWidget: React.FC = () => {
  const centralData = useCentralDataContext();
  const { user } = useAuth();

  const tariffRequests = centralData?.tariffRequests || [];
  const approveTariffChangeRequest = centralData?.approveTariffChangeRequest;
  const rejectTariffChangeRequest = centralData?.rejectTariffChangeRequest;

  const [busyId, setBusyId] = useState<string | null>(null);

  const pendingList = (tariffRequests || []).filter((r) => r && r.status === 'PENDING');

  /**
   * Approval moves a contract figure, so it can be refused — a student with no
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
    <div className="bg-white p-5 rounded-2xl border-2 border-amber-300 shadow-md space-y-3 animate-fade-in">
      <div className="flex items-center justify-between border-b border-amber-100 pb-2.5">
        <h3 className="text-xs font-black text-amber-900 uppercase tracking-wider flex items-center gap-2">
          <Clock className="w-4 h-4 text-amber-600 animate-pulse" />
          <span>Kutilayotgan Talaba Tarif O‘zgartirish So‘rovlari ({pendingList.length})</span>
        </h3>
        <span className="text-[10px] font-extrabold bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full border border-amber-300">
          Xodimlar Tasdiqlashi Kutilmoqda
        </span>
      </div>

      <div className="space-y-3">
        {pendingList.map((req) => (
          <div key={req.id} className="p-3.5 bg-amber-50/70 rounded-xl border border-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-slate-900 text-sm">{req?.student_name || 'Talaba'}</span>
                <span className="text-[10px] text-slate-400 font-semibold">{formatDate(req?.requested_at)}</span>
              </div>

              <div className="flex items-center gap-2 mt-1 font-bold text-slate-800">
                <span className="bg-slate-200 text-slate-700 px-2 py-0.5 rounded">{req?.old_package}</span>
                <ArrowRight className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                <span className="bg-dongeun-royal text-white px-2 py-0.5 rounded">{req?.new_package} ({req?.new_price})</span>
              </div>

              {req?.reason && (
                <p className="text-[11px] text-slate-600 italic mt-1.5">"{req.reason}"</p>
              )}
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => rejectTariffChangeRequest && rejectTariffChangeRequest(req.id, user?.full_name)}
                disabled={busyId === req.id}
                icon={<XCircle className="w-3.5 h-3.5 text-red-600" />}
                className="border-red-200 bg-red-50 text-red-700 font-bold hover:bg-red-100 text-xs"
              >
                Rad Etish
              </Button>

              <Button
                variant="primary"
                size="sm"
                onClick={() => handleApprove(req.id)}
                disabled={busyId === req.id}
                icon={<CheckCircle2 className="w-4 h-4" />}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm"
              >
                {busyId === req.id ? 'Tasdiqlanmoqda…' : '✅ Rozilik Berish (Tasdiqlash)'}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
