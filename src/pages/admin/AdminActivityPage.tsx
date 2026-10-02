import React, { useRef, useState } from 'react';
import { Activity, ChevronLeft, ChevronRight } from 'lucide-react';
import { useCentralData } from '../../hooks/useCentralData';
import { PageHeader } from '../../components/common/PageHeader';
import { ActivityLogList } from '../../components/admin/ActivityLogList';
import { ui } from '../../components/layout/admin/adminUi';

const LOGS_PER_PAGE = 100;

/** Page numbers to show: first, last, and a window around the current one, with gaps as null. */
const pageWindow = (current: number, total: number): (number | null)[] => {
  const pages = new Set([1, total, current - 1, current, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out: (number | null)[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push(null);
    out.push(p);
  });
  return out;
};

/** /admin/activity — every activity_logs row, read-only, 100 per page. */
export const AdminActivityPage: React.FC = () => {
  const centralData = useCentralData();
  const logs = Array.isArray(centralData?.logs) ? centralData.logs : [];

  // Logs arrive newest first; page through them 100 at a time.
  const [page, setPage] = useState(1);
  const listRef = useRef<HTMLElement>(null);
  const pageCount = Math.max(1, Math.ceil(logs.length / LOGS_PER_PAGE));
  const current = Math.min(page, pageCount);
  const start = (current - 1) * LOGS_PER_PAGE;
  const paged = logs.slice(start, start + LOGS_PER_PAGE);

  const goTo = (p: number) => {
    setPage(Math.min(Math.max(1, p), pageCount));
    listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const navButton = `${ui.secondaryButton} disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-[#D8E0EF] disabled:hover:text-[#0F1B3D]`;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={<Activity className="h-4 w-4" />}
        eyebrow="Tizim"
        title="Faoliyat jurnali"
        description="Tizimdagi har bir o‘zgarish: kim, nima va qachon. Yozuvlarni o‘zgartirib yoki o‘chirib bo‘lmaydi."
      />

      <section ref={listRef} className={`${ui.card} scroll-mt-24`}>
        <div className={ui.cardHeader}>
          <div>
            <h3 className={ui.cardTitle}>Barcha yozuvlar</h3>
            <p className={ui.cardSubtitle}>{logs.length} ta yozuv · faqat ko‘rish uchun</p>
          </div>
          {pageCount > 1 && (
            <span className="text-[13px] font-medium tabular-nums text-slate-500">
              {current}-sahifa / {pageCount}
            </span>
          )}
        </div>

        {logs.length === 0 ? (
          <p className="px-5 py-14 text-center text-[14px] text-slate-500">Hozircha yozuvlar yo‘q.</p>
        ) : (
          <ActivityLogList logs={paged} />
        )}

        {pageCount > 1 && (
          <nav
            aria-label="Jurnal sahifalari"
            className="flex flex-col items-center justify-between gap-3 border-t border-[#EDF1F7] px-5 py-4 sm:flex-row"
          >
            <p className="text-[13px] tabular-nums text-slate-500">
              <span className="font-semibold text-[#0F1B3D]">
                {start + 1}–{start + paged.length}
              </span>{' '}
              / {logs.length} ta yozuv
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => goTo(current - 1)}
                disabled={current === 1}
                className={navButton}
                aria-label="Oldingi sahifa"
              >
                <ChevronLeft className="h-4 w-4" />
                <span className="hidden sm:inline">Oldingi</span>
              </button>
              {pageWindow(current, pageCount).map((p, i) =>
                p === null ? (
                  <span key={`gap-${i}`} className="px-1 text-[13px] text-slate-400" aria-hidden="true">
                    …
                  </span>
                ) : (
                  <button
                    key={p}
                    type="button"
                    onClick={() => goTo(p)}
                    aria-current={p === current ? 'page' : undefined}
                    className={`grid h-9 min-w-9 place-items-center rounded-xl px-2 text-[13px] font-semibold tabular-nums transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1A47B8]/20 cursor-pointer ${
                      p === current
                        ? 'bg-[#1A47B8] text-white shadow-[0_1px_0_rgba(15,27,61,0.2)]'
                        : 'text-slate-600 hover:bg-[#F1F4FA] hover:text-[#0F1B3D]'
                    }`}
                  >
                    {p}
                  </button>
                )
              )}
              <button
                type="button"
                onClick={() => goTo(current + 1)}
                disabled={current === pageCount}
                className={navButton}
                aria-label="Keyingi sahifa"
              >
                <span className="hidden sm:inline">Keyingi</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </nav>
        )}
      </section>
    </div>
  );
};
